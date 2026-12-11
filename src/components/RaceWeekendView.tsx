import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Bot,
  CloudRain,
  FastForward,
  Flag,
  Fuel,
  Pause,
  Play,
  Plus,
  Radio,
  Sliders,
  Thermometer,
  Trash2,
  Video,
  Wrench,
} from 'lucide-react';
import {
  buildStrategyPresets,
  calculateRaceFuelForecast,
  computeSetupBalanceSummary,
  createSeededRng,
  estimateTyreLife,
  evaluateStrategyPlan,
  FUEL_MODE_MODIFIERS,
  getSeriesBaseFuelKg,
  getSeriesRaceLaps,
  initializeLiveRaceState,
  PACE_MODE_MODIFIERS,
  simulateFullRaceHeadless,
  stepLiveRaceTick,
  TYRE_SPECS,
} from '../engine/physics';
import {
  CareerState,
  ErsMode,
  FuelMode,
  LiveCarState,
  PaceMode,
  PlannedStint,
  SetupValues,
  TyreCompound,
} from '../types/game';
import { ConfirmModal } from './ConfirmModal';
import { TrackCanvas } from './TrackCanvas';

interface RaceWeekendViewProps {
  career: CareerState;
  onUpdateWeekend: (updater: (prev: NonNullable<CareerState['activeWeekend']>) => NonNullable<CareerState['activeWeekend']>) => void;
  onRunPracticeStint: (carSlot: 1 | 2) => void;
  onAutoSetup: (carSlot: 1 | 2) => void;
  onUpdateSetup: (carSlot: 1 | 2, setup: SetupValues) => void;
  onEnterQualifying: () => void;
  onRunQualifyingAttempt: (options: { runCar1?: boolean; runCar2?: boolean; runAi?: boolean }) => void;
  onAdvanceQualifyingStage: () => void;
  onRunQualifying: (riskDial: 'SAFE' | 'BALANCED' | 'MAXIMUM') => void;
  onDelegateWeekend: () => void;
  onFinalizeWeekend: () => void;
}

function formatLapTime(sec: number | null): string {
  if (sec === null) return '—';
  const mins = Math.floor(sec / 60);
  const rem = (sec % 60).toFixed(3).padStart(6, '0');
  return `${mins}:${rem}`;
}

function formatRaceDuration(sec: number): string {
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const rem = Math.round(sec % 60);
  if (hrs > 0) return `${hrs}h ${String(mins).padStart(2, '0')}m`;
  return `${mins}m ${String(rem).padStart(2, '0')}s`;
}

function getTempLabel(carcassC: number, compound: TyreCompound): { text: string; colorClass: string } {
  const spec = TYRE_SPECS[compound];
  if (carcassC < spec.optimalMinC) return { text: 'Cold', colorClass: 'text-[#38BDF8]' };
  if (carcassC > spec.overheatThresholdC) return { text: 'Overheating', colorClass: 'text-[#FF2E4C]' };
  if (carcassC > spec.optimalMaxC) return { text: 'Warm', colorClass: 'text-[#FFB800]' };
  return { text: 'Optimal', colorClass: 'text-[#00D26A]' };
}

function normalizeStintLaps(stints: PlannedStint[], raceLaps: number): PlannedStint[] {
  if (stints.length === 0) return [{ compound: 'MEDIUM', startLap: 1, endLap: raceLaps }];
  const copy = stints.map((s) => ({ ...s }));
  copy[0].startLap = 1;
  for (let i = 0; i < copy.length; i++) {
    if (i === copy.length - 1) {
      copy[i].endLap = raceLaps;
    } else {
      const minEnd = copy[i].startLap + 3;
      const maxEnd = raceLaps - (copy.length - 1 - i) * 4;
      copy[i].endLap = Math.max(minEnd, Math.min(maxEnd, copy[i].endLap));
      copy[i + 1].startLap = copy[i].endLap + 1;
    }
  }
  return copy;
}

export const RaceWeekendView: React.FC<RaceWeekendViewProps> = ({
  career,
  onUpdateWeekend,
  onRunPracticeStint,
  onAutoSetup,
  onUpdateSetup,
  onEnterQualifying,
  onRunQualifyingAttempt,
  onAdvanceQualifyingStage,
  onRunQualifying,
  onDelegateWeekend,
  onFinalizeWeekend,
}) => {
  const weekend = career.activeWeekend;
  const [practiceCar, setPracticeCar] = useState<1 | 2>(1);
  const [parcFermeConfirmOpen, setParcFermeConfirmOpen] = useState(false);

  const [strategyCar, setStrategyCar] = useState<1 | 2>(1);
  const [stintsCar1, setStintsCar1] = useState<PlannedStint[]>([]);
  const [stintsCar2, setStintsCar2] = useState<PlannedStint[]>([]);
  const [fuelKg1, setFuelKg1] = useState<number>(95);
  const [fuelKg2, setFuelKg2] = useState<number>(95);
  const [startPausedOnGrid, setStartPausedOnGrid] = useState<boolean>(true);
  const [useFormationLap, setUseFormationLap] = useState<boolean>(true);

  const [mobileDeckCar, setMobileDeckCar] = useState<1 | 2>(1);
  const [cameraMode, setCameraMode] = useState<'TV_DIRECTOR' | 'OVERVIEW' | 'CAR_1' | 'CAR_2'>('OVERVIEW');

  const rngRef = useRef(createSeededRng(career.seed + (weekend?.roundIndex ?? 0) * 555));
  const [tickRender, setTickRender] = useState(0);

  const activeSeries = career.activeSeries ?? 'GP1';
  const circuit = weekend ? career.circuits.find((c) => c.id === weekend.circuitId) : undefined;
  const raceLaps = circuit ? getSeriesRaceLaps(circuit, activeSeries) : 50;
  const baseFuelTarget = circuit ? getSeriesBaseFuelKg(circuit, activeSeries) : 95;
  const maxFuelCapacity = activeSeries === 'GP2' ? 85 : 110;
  const minFuelCapacity = Math.max(20, Math.round(raceLaps * 1.32));

  const playerTeam = career.teams.find((t) => t.id === career.playerTeamId)!;
  const car1Driver = career.drivers.find((d) => d.teamId === playerTeam.id && d.contractType === 'MAIN' && d.seatIndex === 1);
  const car2Driver = career.drivers.find((d) => d.teamId === playerTeam.id && d.contractType === 'MAIN' && d.seatIndex === 2);

  useEffect(() => {
    if (!weekend || !circuit) return;
    setFuelKg1(baseFuelTarget);
    setFuelKg2(baseFuelTarget);
    const presets = buildStrategyPresets(raceLaps, weekend.weatherCondition, circuit, playerTeam, car1Driver, career.tuning.tyre_wear_multiplier);
    setStintsCar1(presets[0].stints);
    setStintsCar2((presets[1] ?? presets[0]).stints);
  }, [weekend?.circuitId, weekend?.weatherCondition, baseFuelTarget, raceLaps]);

  // Live 20 Hz Simulation Loop
  useEffect(() => {
    if (!weekend || !circuit || weekend.phase !== 'RACE' || !weekend.liveRace?.isRunning) return;

    const interval = window.setInterval(() => {
      onUpdateWeekend((prev) => {
        if (!prev.liveRace || !prev.liveRace.isRunning) return prev;
        const dt = 0.05 * prev.liveRace.speedMultiplier;
        stepLiveRaceTick(
          prev.liveRace,
          prev,
          circuit,
          career.teams,
          career.drivers,
          career.tuning,
          career.difficulty.raceAI,
          career.difficulty.chaosMultiplier,
          career.difficulty.mentalityMultiplier,
          dt,
          rngRef.current
        );
        if (!prev.liveRace.isRunning) {
          return { ...prev, phase: 'POST_RACE' };
        }
        return { ...prev, liveRace: { ...prev.liveRace } };
      });
      setTickRender((t) => (t + 1) % 1000);
    }, 50);

    return () => window.clearInterval(interval);
  }, [weekend?.phase, weekend?.liveRace?.isRunning, weekend?.liveRace?.speedMultiplier, weekend?.circuitId]);

  useEffect(() => {
    if (weekend?.phase === 'RACE' && weekend.liveRace) {
      document.body.dataset.state = weekend.liveRace.isRunning ? 'playing' : 'paused';
    }
    return () => {
      document.body.dataset.state = 'playing';
    };
  }, [weekend?.phase, weekend?.liveRace?.isRunning]);

  if (!weekend || !circuit) {
    return (
      <div className="mx-auto max-w-4xl p-6">
        <div className="border border-[#232B3A] bg-[#141923] p-8 text-center space-y-3">
          <h1 className="font-display text-2xl font-bold">No Active Race Weekend</h1>
          <p className="text-sm text-[#8E9BAE]">
            Advance calendar days using the Continue button in the top bar until Race Day arrives.
          </p>
        </div>
      </div>
    );
  }

  const handleStartRace = () => {
    const plan1 = normalizeStintLaps(stintsCar1, raceLaps);
    const plan2 = normalizeStintLaps(stintsCar2, raceLaps);
    const c1 = plan1[0]?.compound ?? (weekend.weatherCondition === 'WET' ? 'WET' : weekend.weatherCondition === 'DAMP' ? 'INTER' : 'MEDIUM');
    const c2 = plan2[0]?.compound ?? (weekend.weatherCondition === 'WET' ? 'WET' : weekend.weatherCondition === 'DAMP' ? 'INTER' : 'SOFT');
    const live = initializeLiveRaceState(
      career.teams,
      career.drivers,
      circuit,
      weekend,
      c1,
      c2,
      fuelKg1,
      fuelKg2,
      activeSeries,
      {
        startPaused: startPausedOnGrid,
        formationLap: useFormationLap,
        plannedStints1: plan1,
        plannedStints2: plan2,
      }
    );
    onUpdateWeekend((prev) => ({
      ...prev,
      plannedStintsCar1: plan1,
      plannedStintsCar2: plan2,
      phase: 'RACE',
      liveRace: live,
    }));
  };

  const handleSimToFinish = () => {
    onUpdateWeekend((prev) => {
      if (!prev.liveRace) return prev;
      const clonedLive = structuredClone(prev.liveRace);
      const clonedWeekend = { ...prev, liveRace: clonedLive };
      simulateFullRaceHeadless(
        clonedLive,
        clonedWeekend,
        circuit,
        career.teams,
        career.drivers,
        career.tuning,
        career.difficulty.raceAI,
        career.difficulty.chaosMultiplier,
        career.difficulty.mentalityMultiplier,
        career.seed
      );
      return {
        ...clonedWeekend,
        phase: 'POST_RACE',
        liveRace: clonedLive,
      };
    });
  };

  const mutateCar = (carId: string, fn: (car: LiveCarState, totalLaps: number) => void) => {
    onUpdateWeekend((prev) => {
      if (!prev.liveRace) return prev;
      const totalLaps = prev.liveRace.totalLaps;
      const cars = prev.liveRace.cars.map((c) => {
        if (c.carId !== carId) return c;
        const copy = { ...c, orders: { ...c.orders } };
        fn(copy, totalLaps);
        // Recompute live fuelTargetDeltaLaps immediately on any mode/order button click!
        const lapsLeft = Math.max(0, totalLaps - copy.lap + (1 - (copy.splineProgress % 1)));
        copy.fuelTargetDeltaLaps = calculateRaceFuelForecast(
          copy.fuelRemainingKg,
          copy.fuelMode,
          lapsLeft,
          copy.orders.cleanAir
        ).projectedDeltaLaps;
        return copy;
      });
      return { ...prev, liveRace: { ...prev.liveRace, cars } };
    });
  };

  // ============================================================================
  // PHASE 1: PRE-WEEKEND PREPARATION
  // ============================================================================
  if (weekend.phase === 'PREP') {
    const countFresh = (sets: typeof weekend.car1Tyres, comp: TyreCompound) =>
      sets.filter((s) => s.compound === comp && s.conditionPct === 100).length;

    return (
      <div className="mx-auto max-w-6xl p-4 sm:p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#232B3A] pb-4">
          <div>
            <div className="text-xs text-[#00E5FF] font-mono-tabular">
              Round {weekend.roundIndex + 1} · {circuit.location}, {circuit.countryCode} {circuit.isSprintWeekend ? '· Sprint Format' : ''}
            </div>
            <h1 className="font-display text-3xl font-bold">{circuit.name}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onDelegateWeekend}
              className="min-h-[44px] border border-[#232B3A] bg-[#141923] px-4 py-2 text-xs font-semibold text-[#CBD5E1] hover:border-[#00E5FF] whitespace-nowrap"
            >
              Delegate Weekend to Staff (Quick Sim)
            </button>
            <button
              type="button"
              onClick={() => onUpdateWeekend((prev) => ({ ...prev, phase: 'PRACTICE' }))}
              className="min-h-[44px] bg-[#00D26A] px-5 py-2 text-sm font-bold text-[#0B0E14] hover:bg-[#00E575] whitespace-nowrap"
            >
              Begin Practice &amp; Setup
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <section className="border border-[#232B3A] bg-[#141923] p-5 space-y-3 text-xs">
            <h2 className="font-display text-xl font-semibold border-b border-[#232B3A] pb-2">Circuit Telemetry Profile</h2>
            <div className="flex justify-between py-1"><span className="text-[#8E9BAE]">Race Distance</span><span className="font-mono-tabular font-semibold">{raceLaps} laps ({circuit.lapLengthKm} km){activeSeries === 'GP2' ? ' · F2 Feature' : ''}</span></div>
            <div className="flex justify-between py-1"><span className="text-[#8E9BAE]">Pit Lane Loss</span><span className="font-mono-tabular font-semibold">{circuit.pitLaneLossSec}s</span></div>
            <div className="flex justify-between py-1"><span className="text-[#8E9BAE]">Downforce Demand</span><span className="font-semibold">{circuit.downforceDemand}</span></div>
            <div className="flex justify-between py-1"><span className="text-[#8E9BAE]">Tyre Stress</span><span className="font-semibold">{circuit.tyreStress}</span></div>
            <div className="flex justify-between py-1"><span className="text-[#8E9BAE]">Overtake Difficulty</span><span className="font-semibold">{circuit.overtakeDifficulty}</span></div>
            <div className="flex justify-between py-1"><span className="text-[#8E9BAE]">Stored Circuit Telemetry</span><span className="font-mono-tabular text-[#00E5FF] font-bold">{circuit.telemetryKnowledgePct}%</span></div>
          </section>

          <section className="border border-[#232B3A] bg-[#141923] p-5 space-y-3 text-xs">
            <div className="flex items-center gap-2 border-b border-[#232B3A] pb-2">
              <CloudRain className="h-4 w-4 text-[#00E5FF]" aria-hidden="true" />
              <h2 className="font-display text-xl font-semibold">Weather Radar &amp; Surface</h2>
            </div>
            <div className="flex justify-between py-1"><span className="text-[#8E9BAE]">Condition</span><span className="font-bold text-[#F4F6F9]">{weekend.weatherCondition}</span></div>
            <div className="flex justify-between py-1"><span className="text-[#8E9BAE]">Track / Air Temp</span><span className="font-mono-tabular">{weekend.trackTempC}°C / {weekend.airTempC}°C</span></div>
            <div className="flex justify-between py-1"><span className="text-[#8E9BAE]">Water Depth</span><span className="font-mono-tabular">{weekend.trackWaterDepthMm.toFixed(1)} mm</span></div>
            <div className="pt-2 border-t border-[#232B3A] grid grid-cols-4 gap-2 text-center">
              {weekend.rainForecastMinutes.map((f) => (
                <div key={f.minOffset} className="border border-[#232B3A] bg-[#0B0E14] p-2">
                  <div className="text-[#8E9BAE]">+{f.minOffset}m</div>
                  <div className="font-mono-tabular font-semibold text-[#00E5FF]">{f.intensityMm}mm</div>
                </div>
              ))}
            </div>
          </section>

          <section className="border border-[#232B3A] bg-[#141923] p-5 space-y-3 text-xs">
            <h2 className="font-display text-xl font-semibold border-b border-[#232B3A] pb-2">Weekend Tyre Allocation (13 Sets)</h2>
            {(['SOFT', 'MEDIUM', 'HARD', 'INTER', 'WET'] as TyreCompound[]).map((c) => (
              <div key={c} className="flex items-center justify-between py-1">
                <span className="font-semibold" style={{ color: TYRE_SPECS[c].color }}>{TYRE_SPECS[c].label}</span>
                <span className="font-mono-tabular text-[#CBD5E1]">
                  Car 1: {countFresh(weekend.car1Tyres, c)} fresh · Car 2: {countFresh(weekend.car2Tyres, c)} fresh
                </span>
              </div>
            ))}
            {(weekend.car1GridPenalty > 0 || weekend.car2GridPenalty > 0) && (
              <div className="border border-[#FFB800] bg-[#FFB800]/10 p-2.5 text-[#FFB800] font-semibold">
                Pending Grid Penalties: Car 1 (+{weekend.car1GridPenalty}), Car 2 (+{weekend.car2GridPenalty})
              </div>
            )}
          </section>
        </div>
      </div>
    );
  }

  // ============================================================================
  // PHASE 2: PRACTICE & DRIVER-SPECIFIC SETUP PUZZLE (F1M24 BALANCE)
  // ============================================================================
  if (weekend.phase === 'PRACTICE') {
    const activeSetup = practiceCar === 1 ? weekend.car1Setup : weekend.car2Setup;
    const activeFeedbackList = practiceCar === 1 ? weekend.car1SetupFeedback : weekend.car2SetupFeedback;
    const latestFeedback = activeFeedbackList[0] ?? null;
    const activeConf = practiceCar === 1 ? weekend.car1SetupConfidencePct : weekend.car2SetupConfidencePct;
    const activeAcclim = practiceCar === 1 ? weekend.car1AcclimatisationPct : weekend.car2AcclimatisationPct;
    const activeDriver = practiceCar === 1 ? car1Driver : car2Driver;
    const balance = computeSetupBalanceSummary(activeSetup);

    const traitBiasHint = activeDriver
      ? activeDriver.aggression === 'HIGH'
        ? `${activeDriver.code} attacks kerbs & late braking — prefers sharper front-wing bite & toe-out.`
        : activeDriver.aggression === 'LOW'
          ? `${activeDriver.code} prioritizes smooth exits — prefers higher rear-wing traction stability.`
          : `${activeDriver.code} favors balanced neutral rotation matched to smoothness (${activeDriver.attributes.smoothness}).`
      : '';

    return (
      <div className="mx-auto max-w-6xl p-4 sm:p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#232B3A] pb-4">
          <div>
            <h1 className="font-display text-3xl font-bold">Free Practice &amp; Setup Calibration</h1>
            <p className="text-xs text-[#8E9BAE] mt-1">
              {circuit.name} · Car 1 and Car 2 have distinct sweet spots based on each driver&apos;s braking, smoothness, and aggression traits.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex border border-[#232B3A] bg-[#141923] p-1">
              <button
                type="button"
                onClick={() => setPracticeCar(1)}
                className={`min-h-[36px] px-3 py-1 text-xs font-semibold ${practiceCar === 1 ? 'bg-[#00E5FF] text-[#0B0E14]' : 'text-[#8E9BAE]'}`}
              >
                Car 1 · {car1Driver?.code} ({weekend.car1SetupConfidencePct}%)
              </button>
              <button
                type="button"
                onClick={() => setPracticeCar(2)}
                className={`min-h-[36px] px-3 py-1 text-xs font-semibold ${practiceCar === 2 ? 'bg-[#00E5FF] text-[#0B0E14]' : 'text-[#8E9BAE]'}`}
              >
                Car 2 · {car2Driver?.code} ({weekend.car2SetupConfidencePct}%)
              </button>
            </div>

            <button
              type="button"
              onClick={() => setParcFermeConfirmOpen(true)}
              className="min-h-[42px] bg-[#00D26A] px-5 py-2 text-sm font-bold text-[#0B0E14] hover:bg-[#00E575] whitespace-nowrap"
            >
              Proceed to Qualifying
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-7 border border-[#232B3A] bg-[#141923] p-5 space-y-5">
            <div className="flex items-center justify-between border-b border-[#232B3A] pb-3">
              <div className="flex items-center gap-2">
                <Sliders className="h-4 w-4 text-[#00E5FF]" aria-hidden="true" />
                <h2 className="font-display text-xl font-semibold">Car {practiceCar} Setup ({activeDriver?.name})</h2>
              </div>
              <div className="text-xs font-mono-tabular">
                Confidence: <strong className="text-[#00D26A]">{activeConf}%</strong> · Acclim: <strong>{activeAcclim}%</strong>
              </div>
            </div>

            {traitBiasHint && (
              <div className="border border-[#232B3A] bg-[#0B0E14] px-3 py-2 text-xs text-[#CBD5E1]">
                <strong className="text-[#00E5FF]">Driver Bias:</strong> {traitBiasHint}
              </div>
            )}

            <div className="space-y-4">
              {(
                [
                  { key: 'frontWing', label: 'Front Wing Angle', hint: 'Higher = Oversteer / Turn-in bite · Lower = Understeer / +Top Speed' },
                  { key: 'rearWing', label: 'Rear Wing Balance', hint: 'Higher = Traction & Braking Stability · Lower = Straight Speed' },
                  { key: 'antiRoll', label: 'Anti-Roll Distribution', hint: 'Higher = Responsive Apex · Lower = Kerb Compliance' },
                  { key: 'camber', label: 'Tyre Camber', hint: 'Higher = Mid-corner Grip, +Inner Wear · Lower = Braking Bite' },
                  { key: 'toeOut', label: 'Toe-Out Geometry', hint: 'Higher = Sharp Entry · Lower = Straight Stability' },
                ] as const
              ).map((item) => {
                const note = latestFeedback?.notes.find((n) => n.parameter === item.key);
                return (
                  <div key={item.key} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#F4F6F9]">{item.label}</span>
                      <div className="flex items-center gap-3">
                        {note && (
                          <span className="font-mono-tabular text-[#00E5FF]">
                            Target Band: {note.targetRange[0]}–{note.targetRange[1]}
                          </span>
                        )}
                        <span className="font-mono-tabular font-bold text-[#F4F6F9] w-8 text-right">
                          {activeSetup[item.key]}
                        </span>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={activeSetup[item.key]}
                      onChange={(e) =>
                        onUpdateSetup(practiceCar, { ...activeSetup, [item.key]: Number(e.target.value) })
                      }
                      aria-label={item.label}
                      className="w-full accent-[#00E5FF]"
                    />
                    <div className="flex justify-between text-[11px] text-[#8E9BAE]">
                      <span>{item.hint}</span>
                      {note && <span className={note.verdict === 'OPTIMAL' ? 'text-[#00D26A]' : 'text-[#FFB800]'}>{note.verdict}</span>}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#232B3A] pt-4">
              <button
                type="button"
                onClick={() => onAutoSetup(practiceCar)}
                className="min-h-[40px] border border-[#232B3A] bg-[#0B0E14] px-4 py-2 text-xs font-semibold text-[#CBD5E1] hover:border-[#00E5FF]"
              >
                Auto-Setup for {activeDriver?.code} (~82–94% Conf)
              </button>
              <button
                type="button"
                onClick={() => onRunPracticeStint(practiceCar)}
                className="min-h-[40px] bg-[#00E5FF] px-5 py-2 text-xs font-bold text-[#0B0E14] hover:bg-[#33ECFF]"
              >
                Run Calibration Stint ($65k · Get Driver Feedback)
              </button>
            </div>
          </section>

          <section className="lg:col-span-5 border border-[#232B3A] bg-[#141923] p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-[#232B3A] pb-3">
              <Wrench className="h-4 w-4 text-[#00D26A]" aria-hidden="true" />
              <h2 className="font-display text-xl font-semibold">Car Balance &amp; Driver Feedback</h2>
            </div>

            {/* Live F1M24 Balance Characteristics */}
            <div className="border border-[#232B3A] bg-[#0B0E14] p-3.5 space-y-2.5 text-xs">
              <div className="text-[11px] font-semibold text-[#8E9BAE] uppercase tracking-wider">Live Car Handling Characteristics</div>
              {(
                [
                  ['Oversteer Balance', balance.oversteerPct, '#00E5FF'],
                  ['Braking Stability', balance.brakingStabilityPct, '#00D26A'],
                  ['Corner Exit Traction', balance.tractionPct, '#FFB800'],
                  ['Straight-Line Speed', balance.straightSpeedPct, '#A78BFA'],
                ] as const
              ).map(([label, val, color]) => (
                <div key={label} className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-[#CBD5E1]">{label}</span>
                    <span className="font-mono-tabular font-semibold" style={{ color }}>{val}%</span>
                  </div>
                  <div className="h-1.5 bg-[#141923] overflow-hidden">
                    <div className="h-full transition-all" style={{ width: `${val}%`, backgroundColor: color }} />
                  </div>
                </div>
              ))}
            </div>

            {!latestFeedback ? (
              <div className="border border-[#232B3A] bg-[#0B0E14] p-5 text-xs text-[#8E9BAE]">
                Run a Calibration Stint ($65k) to collect {activeDriver?.code}&apos;s sector balance feedback and reveal the Race Engineer&apos;s target band.
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs text-[#8E9BAE]">
                  <span>Attempt #{latestFeedback.attempt}</span>
                  <span className="font-mono-tabular font-bold text-[#00D26A]">
                    Confidence: {latestFeedback.overallConfidencePct}%
                  </span>
                </div>
                <div className="space-y-2">
                  {latestFeedback.notes.map((n) => (
                    <div key={n.parameter} className="border border-[#232B3A] bg-[#0B0E14] p-3 text-xs space-y-1">
                      <div className="flex justify-between font-semibold">
                        <span className="text-[#F4F6F9]">{n.label}</span>
                        <span className={n.verdict === 'OPTIMAL' ? 'text-[#00D26A]' : 'text-[#FFB800]'}>{n.verdict}</span>
                      </div>
                      <p className="text-[#CBD5E1]">{n.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>

        <ConfirmModal
          open={parcFermeConfirmOpen}
          title="Lock Parc Fermé & Enter Qualifying?"
          severity="WARNING"
          summary="Entering Qualifying locks chassis, wing, suspension, and geometry setups under Parc Fermé rules. You will run Q1, Q2, and Q3 live from the pit wall."
          consequences={[
            { label: `Car 1 (${car1Driver?.code}) Setup Confidence`, value: `${weekend.car1SetupConfidencePct}%` },
            { label: `Car 2 (${car2Driver?.code}) Setup Confidence`, value: `${weekend.car2SetupConfidencePct}%` },
          ]}
          confirmLabel="Lock Setup & Enter Qualifying"
          onConfirm={() => {
            setParcFermeConfirmOpen(false);
            onEnterQualifying();
          }}
          onCancel={() => setParcFermeConfirmOpen(false)}
        />
      </div>
    );
  }

  // ============================================================================
  // PHASE 3A: INTERACTIVE KNOCKOUT QUALIFYING (Q1 -> Q2 -> Q3) IN F2 & F1
  // ============================================================================
  const qSession = weekend.qualifyingSession;
  if (weekend.phase === 'QUALIFYING' && qSession && qSession.stage !== 'FINISHED') {
    const stage = qSession.stage as 'Q1' | 'Q2' | 'Q3';
    const c1Row = weekend.qualifyingResults.find((r) => r.driverId === car1Driver?.id);
    const c2Row = weekend.qualifyingResults.find((r) => r.driverId === car2Driver?.id);
    const cutoffPos = stage === 'Q1' ? Math.min(15, Math.max(10, weekend.qualifyingResults.length - 5)) : stage === 'Q2' ? 10 : 1;

    const updateQualOption = (
      fn: (qs: NonNullable<NonNullable<CareerState['activeWeekend']>['qualifyingSession']>) => void
    ) => {
      onUpdateWeekend((prev) => {
        if (!prev.qualifyingSession) return prev;
        const copy = {
          ...prev.qualifyingSession,
          log: [...prev.qualifyingSession.log],
          aiSimulatedStages: [...prev.qualifyingSession.aiSimulatedStages],
        };
        fn(copy);
        return { ...prev, qualifyingSession: copy };
      });
    };

    const getStageTime = (row: (typeof weekend.qualifyingResults)[number] | undefined) =>
      !row ? null : stage === 'Q1' ? row.q1Time : stage === 'Q2' ? row.q2Time : row.q3Time;

    return (
      <div className="mx-auto max-w-6xl p-4 sm:p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#232B3A] pb-4">
          <div>
            <div className="text-xs font-mono-tabular text-[#00E5FF]">
              {activeSeries === 'GP2' ? 'Formula 2' : 'Formula 1'} · Interactive Knockout Qualifying
            </div>
            <h1 className="font-display text-3xl font-bold">
              {stage} Session — {stage === 'Q1' ? `Top ${cutoffPos} Advance to Q2` : stage === 'Q2' ? 'Top 10 Advance to Q3' : 'Top 10 Pole Position Shootout'}
            </h1>
            <p className="text-xs text-[#8E9BAE] mt-1">
              Parc Fermé Locked · Weather: {weekend.weatherCondition} · Track Grip {(weekend.trackGripLevel * 100).toFixed(0)}%
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onRunQualifying('BALANCED')}
              className="min-h-[40px] border border-[#232B3A] bg-[#141923] px-4 py-2 text-xs font-semibold text-[#CBD5E1] hover:border-[#00E5FF]"
            >
              Quick Sim Remaining Qualifying
            </button>
            <button
              type="button"
              onClick={onAdvanceQualifyingStage}
              className="min-h-[40px] bg-[#00D26A] px-5 py-2 text-xs sm:text-sm font-bold text-[#0B0E14] hover:bg-[#00E575]"
            >
              {stage === 'Q1' ? 'End Q1 & Advance → Q2' : stage === 'Q2' ? 'End Q2 & Advance → Q3' : 'Finalize Starting Grid → Race Strategy'}
            </button>
          </div>
        </div>

        {/* Pit Wall Run Dispatchers */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[
            {
              slot: 1 as const,
              drv: car1Driver,
              row: c1Row,
              runs: qSession.car1RunsInStage,
              risk: qSession.riskCar1,
              comp: qSession.compoundCar1,
              setRisk: (r: 'SAFE' | 'BALANCED' | 'MAXIMUM') => updateQualOption((q) => (q.riskCar1 = r)),
              setComp: (c: TyreCompound) => updateQualOption((q) => (q.compoundCar1 = c)),
            },
            {
              slot: 2 as const,
              drv: car2Driver,
              row: c2Row,
              runs: qSession.car2RunsInStage,
              risk: qSession.riskCar2,
              comp: qSession.compoundCar2,
              setRisk: (r: 'SAFE' | 'BALANCED' | 'MAXIMUM') => updateQualOption((q) => (q.riskCar2 = r)),
              setComp: (c: TyreCompound) => updateQualOption((q) => (q.compoundCar2 = c)),
            },
          ].map((item) => {
            const isOut = Boolean(item.row?.eliminatedIn);
            const bestStageTime = getStageTime(item.row);
            return (
              <section key={item.slot} className="border border-[#232B3A] bg-[#141923] p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between border-b border-[#232B3A] pb-2">
                  <div>
                    <div className="font-display text-lg font-bold text-[#F4F6F9]">
                      Car {item.slot} · {item.drv?.name} ({item.drv?.code})
                    </div>
                    <div className="text-[#8E9BAE] font-mono-tabular">
                      {isOut
                        ? `Eliminated in ${item.row?.eliminatedIn} (Grid P${item.row?.gridPosition})`
                        : `Current ${stage}: ${bestStageTime ? formatLapTime(bestStageTime) : 'No Time Set'} · Runs: ${item.runs}`}
                    </div>
                  </div>
                  {!isOut && item.row && (
                    <span className={`font-mono-tabular font-bold text-sm ${item.row.gridPosition <= cutoffPos || stage === 'Q3' ? 'text-[#00D26A]' : 'text-[#FF2E4C]'}`}>
                      P{item.row.gridPosition}
                    </span>
                  )}
                </div>

                {isOut ? (
                  <div className="border border-[#232B3A] bg-[#0B0E14] p-3 text-[#8E9BAE]">
                    Driver knocked out in {item.row?.eliminatedIn}. Parked in Parc Fermé garage for Grand Prix prep.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
                    <label className="block">
                      <span className="text-[#8E9BAE]">Tyre Compound</span>
                      <select
                        value={item.comp}
                        onChange={(e) => item.setComp(e.target.value as TyreCompound)}
                        className="mt-1 w-full border border-[#232B3A] bg-[#0B0E14] px-2.5 py-2 text-xs text-[#F4F6F9]"
                      >
                        <option value="SOFT">Soft (Quali Pace)</option>
                        <option value="MEDIUM">Medium (+0.78s, Save Soft)</option>
                        <option value="HARD">Hard (+1.36s)</option>
                        <option value="INTER">Inter (Damp)</option>
                        <option value="WET">Full Wet (Rain)</option>
                      </select>
                    </label>
                    <label className="block">
                      <span className="text-[#8E9BAE]">Push / Risk</span>
                      <select
                        value={item.risk}
                        onChange={(e) => item.setRisk(e.target.value as 'SAFE' | 'BALANCED' | 'MAXIMUM')}
                        className="mt-1 w-full border border-[#232B3A] bg-[#0B0E14] px-2.5 py-2 text-xs text-[#F4F6F9]"
                      >
                        <option value="SAFE">Safe Banker (+0.16s)</option>
                        <option value="BALANCED">Balanced Push</option>
                        <option value="MAXIMUM">Max Attack (-0.28s)</option>
                      </select>
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        onRunQualifyingAttempt(
                          item.slot === 1 ? { runCar1: true, runAi: true } : { runCar2: true, runAi: true }
                        )
                      }
                      className="min-h-[36px] bg-[#00E5FF] px-3 py-2 text-xs font-bold text-[#0B0E14] hover:bg-[#33ECFF]"
                    >
                      Send Out ({stage} Lap)
                    </button>
                  </div>
                )}
              </section>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border border-[#232B3A] bg-[#141923] px-4 py-3">
          <div className="text-xs text-[#CBD5E1]">
            Tip: Run a 1st banker lap early, then send cars out again for a 2nd run to exploit track rubber evolution (-0.14s grip boost).
          </div>
          <button
            type="button"
            onClick={() => onRunQualifyingAttempt({ runCar1: true, runCar2: true, runAi: true })}
            className="min-h-[38px] bg-[#00E5FF] px-4 py-2 text-xs font-bold text-[#0B0E14] hover:bg-[#33ECFF]"
          >
            Send Both Cars Out ({stage})
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-8 border border-[#232B3A] bg-[#141923]">
            <div className="border-b border-[#232B3A] px-5 py-3 flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold">{stage} Live Classification</h2>
              <span className="text-xs text-[#8E9BAE]">
                {stage === 'Q1' ? `Knockout Line: P${cutoffPos}` : stage === 'Q2' ? 'Knockout Line: P10' : 'Top 10 Grid Order'}
              </span>
            </div>
            <div className="divide-y divide-[#232B3A] max-h-[420px] overflow-y-auto text-xs">
              {weekend.qualifyingResults.map((r, idx) => {
                const pos = idx + 1;
                const isDropZone = (stage === 'Q1' && pos > cutoffPos) || (stage === 'Q2' && pos > 10 && !r.eliminatedIn);
                return (
                  <div
                    key={r.driverId}
                    className={`px-4 py-2 flex items-center justify-between gap-2 ${
                      r.isPlayer ? 'bg-[#00E5FF]/10' : ''
                    } ${pos === cutoffPos && stage !== 'Q3' ? 'border-b-2 border-[#FF2E4C]' : ''}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`font-mono-tabular font-bold w-6 ${isDropZone || r.eliminatedIn ? 'text-[#FF2E4C]' : 'text-[#8E9BAE]'}`}>
                        P{pos}
                      </span>
                      <span className="h-4 w-1.5 shrink-0" style={{ backgroundColor: r.teamColor }} />
                      <span className="font-semibold text-[#F4F6F9] truncate">{r.driverName} ({r.driverCode})</span>
                      <span className="text-[#8E9BAE] hidden sm:inline">· {r.teamCode}</span>
                    </div>
                    <div className="font-mono-tabular flex items-center gap-3 text-[#CBD5E1] shrink-0">
                      <span className="text-[#8E9BAE]">Q1 {formatLapTime(r.q1Time)}</span>
                      <span className="text-[#8E9BAE]">Q2 {formatLapTime(r.q2Time)}</span>
                      <span className="font-bold text-[#F4F6F9]">
                        {r.eliminatedIn ? r.eliminatedIn : stage === 'Q3' ? formatLapTime(r.q3Time) : ''}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="lg:col-span-4 border border-[#232B3A] bg-[#141923] p-4 space-y-2.5 text-xs">
            <h2 className="font-display text-lg font-semibold border-b border-[#232B3A] pb-2">Qualifying Pit Wall Log</h2>
            <div className="space-y-2 max-h-[360px] overflow-y-auto">
              {qSession.log.map((entry, idx) => (
                <div key={idx} className="border border-[#232B3A] bg-[#0B0E14] p-2.5 text-[#CBD5E1]">
                  {entry}
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    );
  }

  // ============================================================================
  // PHASE 3B: OFFICIAL STARTING GRID & F1 MANAGER 2024 STRATEGY PLANNER
  // ============================================================================
  if (weekend.phase === 'QUALIFYING') {
    const activeStints = strategyCar === 1 ? stintsCar1 : stintsCar2;
    const setActiveStints = strategyCar === 1 ? setStintsCar1 : setStintsCar2;
    const activeFuel = strategyCar === 1 ? fuelKg1 : fuelKg2;
    const setActiveFuel = strategyCar === 1 ? setFuelKg1 : setFuelKg2;
    const activeDrv = strategyCar === 1 ? car1Driver : car2Driver;

    const presets = buildStrategyPresets(raceLaps, weekend.weatherCondition, circuit, playerTeam, activeDrv, career.tuning.tyre_wear_multiplier);
    const currentEval = evaluateStrategyPlan(activeStints, raceLaps, circuit, playerTeam, activeDrv, career.tuning.tyre_wear_multiplier);
    const fuelForecast = calculateRaceFuelForecast(activeFuel, 'BALANCED', raceLaps, false);

    const updateStintCompound = (idx: number, comp: TyreCompound) => {
      const next = activeStints.map((s, i) => (i === idx ? { ...s, compound: comp } : s));
      setActiveStints(normalizeStintLaps(next, raceLaps));
    };

    const updateStintPitLap = (idx: number, newEndLap: number) => {
      const next = activeStints.map((s, i) => (i === idx ? { ...s, endLap: newEndLap } : { ...s }));
      setActiveStints(normalizeStintLaps(next, raceLaps));
    };

    const addStop = () => {
      if (activeStints.length >= 4) return;
      const last = activeStints[activeStints.length - 1];
      const splitLap = Math.max(last.startLap + 4, Math.floor((last.startLap + last.endLap) / 2));
      if (splitLap >= raceLaps - 3) return;
      const nextCompound: TyreCompound = last.compound === 'SOFT' ? 'MEDIUM' : 'SOFT';
      const next = [
        ...activeStints.slice(0, -1),
        { compound: last.compound, startLap: last.startLap, endLap: splitLap },
        { compound: nextCompound, startLap: splitLap + 1, endLap: raceLaps },
      ];
      setActiveStints(normalizeStintLaps(next, raceLaps));
    };

    const removeStop = () => {
      if (activeStints.length <= 1) return;
      const next = activeStints.slice(0, -1);
      next[next.length - 1].endLap = raceLaps;
      setActiveStints(normalizeStintLaps(next, raceLaps));
    };

    return (
      <div className="mx-auto max-w-6xl p-4 sm:p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#232B3A] pb-4">
          <div>
            <div className="text-xs font-mono-tabular text-[#00D26A]">
              Parc Fermé Locked · Qualifying Complete · {raceLaps} Laps ({circuit.name})
            </div>
            <h1 className="font-display text-3xl font-bold">Grand Prix Starting Strategy</h1>
            <p className="text-xs text-[#8E9BAE] mt-1">
              Build each driver&apos;s stint plan, pit lap windows, and race fuel load — modelled on F1 Manager 2024.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onEnterQualifying}
              className="min-h-[40px] border border-[#232B3A] bg-[#141923] px-3 py-2 text-xs text-[#CBD5E1] hover:border-[#00E5FF]"
            >
              View / Re-Run Qualifying
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 4: Official Starting Grid */}
          <section className="lg:col-span-4 border border-[#232B3A] bg-[#141923]">
            <div className="border-b border-[#232B3A] px-4 py-3 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">Starting Grid</h2>
              <span className="text-[11px] text-[#8E9BAE]">{weekend.weatherCondition}</span>
            </div>
            <div className="divide-y divide-[#232B3A] max-h-[540px] overflow-y-auto text-xs">
              {weekend.qualifyingResults.map((r) => (
                <div
                  key={r.driverId}
                  className={`px-3.5 py-2 flex items-center justify-between gap-2 ${r.isPlayer ? 'bg-[#00E5FF]/10' : ''}`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono-tabular font-bold w-6 text-[#8E9BAE]">P{r.gridPosition}</span>
                    <span className="h-3.5 w-1 shrink-0" style={{ backgroundColor: r.teamColor }} />
                    <span className="font-semibold text-[#F4F6F9] truncate">{r.driverCode}</span>
                    <span className="text-[#8E9BAE] truncate">{r.teamCode}</span>
                  </div>
                  <div className="font-mono-tabular text-[#CBD5E1] shrink-0">
                    {formatLapTime(r.q3Time ?? r.q2Time ?? r.q1Time)}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Right 8: F1 Manager 2024 Strategy & Fuel Builder */}
          <section className="lg:col-span-8 border border-[#232B3A] bg-[#141923] p-5 space-y-5">
            {/* Driver Strategy Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#232B3A] pb-3">
              <div className="flex border border-[#232B3A] bg-[#0B0E14] p-1">
                <button
                  type="button"
                  onClick={() => setStrategyCar(1)}
                  className={`min-h-[36px] px-3.5 py-1 text-xs font-bold ${strategyCar === 1 ? 'bg-[#00E5FF] text-[#0B0E14]' : 'text-[#8E9BAE]'}`}
                >
                  Car 1 · {car1Driver?.code} ({stintsCar1.length - 1}-Stop · {fuelKg1} kg)
                </button>
                <button
                  type="button"
                  onClick={() => setStrategyCar(2)}
                  className={`min-h-[36px] px-3.5 py-1 text-xs font-bold ${strategyCar === 2 ? 'bg-[#00E5FF] text-[#0B0E14]' : 'text-[#8E9BAE]'}`}
                >
                  Car 2 · {car2Driver?.code} ({stintsCar2.length - 1}-Stop · {fuelKg2} kg)
                </button>
              </div>
              <div className="text-xs font-mono-tabular text-[#CBD5E1]">
                Predicted Race Time: <strong className="text-[#00D26A]">{formatRaceDuration(currentEval.predictedRaceTimeSec)}</strong> ·{' '}
                Pit Loss: <strong>{currentEval.stopsCount} × {circuit.pitLaneLossSec}s</strong>
              </div>
            </div>

            {/* Strategy Presets (Option A / B / C) */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#8E9BAE]">Engineer Recommended Strategies (Click to Apply)</div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {presets.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setActiveStints(p.stints.map((s) => ({ ...s })))}
                    className="border border-[#232B3A] bg-[#0B0E14] p-3 text-left hover:border-[#00E5FF] transition-colors space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#F4F6F9]">{p.name}</span>
                      <span className="font-mono-tabular text-[11px] text-[#00D26A]">{formatRaceDuration(p.predictedRaceTimeSec)}</span>
                    </div>
                    <div className="text-[11px] text-[#8E9BAE]">
                      {p.tag} · {p.cliffWarning ? <span className="text-[#FFB800]">Tight Wear</span> : 'Healthy Stints'}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Visual Multi-Stint Timeline Bar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#F4F6F9]">Stint Timeline ({raceLaps} Laps)</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={removeStop}
                    disabled={activeStints.length <= 1}
                    className="min-h-[28px] border border-[#232B3A] bg-[#0B0E14] px-2.5 text-[11px] text-[#CBD5E1] disabled:opacity-40 flex items-center gap-1"
                  >
                    <Trash2 className="h-3 w-3" /> Remove Stop
                  </button>
                  <button
                    type="button"
                    onClick={addStop}
                    disabled={activeStints.length >= 4}
                    className="min-h-[28px] border border-[#00E5FF]/50 bg-[#0B0E14] px-2.5 text-[11px] text-[#00E5FF] disabled:opacity-40 flex items-center gap-1"
                  >
                    <Plus className="h-3 w-3" /> Add Pit Stop
                  </button>
                </div>
              </div>

              <div className="flex h-10 w-full overflow-hidden border border-[#232B3A] bg-[#0B0E14]">
                {currentEval.stintEvaluations.map((ev, idx) => {
                  const widthPct = (ev.laps / Math.max(1, raceLaps)) * 100;
                  const spec = TYRE_SPECS[ev.stint.compound];
                  return (
                    <div
                      key={idx}
                      style={{ width: `${widthPct}%`, borderRight: idx < currentEval.stintEvaluations.length - 1 ? '2px solid #0B0E14' : undefined }}
                      className="flex flex-col items-center justify-center px-1 text-[11px] font-bold bg-[#141923] relative"
                    >
                      <div className="absolute inset-x-0 top-0 h-1.5" style={{ backgroundColor: spec.color }} />
                      <span style={{ color: spec.color }}>
                        {spec.short} · {ev.laps}L
                      </span>
                      <span className={`font-mono-tabular text-[10px] ${ev.hitsCliff ? 'text-[#FF2E4C]' : 'text-[#8E9BAE]'}`}>
                        L{ev.stint.startLap}–{ev.stint.endLap} ({ev.endWearPct}% left)
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Per-Stint Controls */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
                {currentEval.stintEvaluations.map((ev, idx) => (
                  <div key={idx} className="border border-[#232B3A] bg-[#0B0E14] p-3 text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#F4F6F9]">
                        Stint {idx + 1} (L{ev.stint.startLap}–L{ev.stint.endLap} · {ev.laps} Laps)
                      </span>
                      <span className={`font-mono-tabular font-semibold ${ev.hitsCliff ? 'text-[#FF2E4C]' : 'text-[#00D26A]'}`}>
                        End Wear: {ev.endWearPct}%{ev.hitsCliff ? ' (CLIFF!)' : ''}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 items-center">
                      <select
                        value={ev.stint.compound}
                        onChange={(e) => updateStintCompound(idx, e.target.value as TyreCompound)}
                        aria-label={`Car ${strategyCar} Stint ${idx + 1} Compound`}
                        className="border border-[#232B3A] bg-[#141923] px-2 py-1.5 text-xs text-[#F4F6F9]"
                      >
                        <option value="SOFT">Soft (~{Math.round(estimateTyreLife('SOFT', 100, 'STANDARD', circuit, playerTeam, activeDrv).lapsToCliff)}L to cliff)</option>
                        <option value="MEDIUM">Medium (~{Math.round(estimateTyreLife('MEDIUM', 100, 'STANDARD', circuit, playerTeam, activeDrv).lapsToCliff)}L to cliff)</option>
                        <option value="HARD">Hard (~{Math.round(estimateTyreLife('HARD', 100, 'STANDARD', circuit, playerTeam, activeDrv).lapsToCliff)}L to cliff)</option>
                        <option value="INTER">Intermediate</option>
                        <option value="WET">Full Wet</option>
                      </select>

                      {idx < currentEval.stintEvaluations.length - 1 ? (
                        <div>
                          <div className="flex justify-between text-[11px] text-[#8E9BAE]">
                            <span>Box Lap</span>
                            <span className="font-mono-tabular text-[#00E5FF]">Lap {ev.stint.endLap}</span>
                          </div>
                          <input
                            type="range"
                            min={ev.stint.startLap + 3}
                            max={raceLaps - (currentEval.stintEvaluations.length - 1 - idx) * 4}
                            value={ev.stint.endLap}
                            onChange={(e) => updateStintPitLap(idx, Number(e.target.value))}
                            aria-label={`Car ${strategyCar} Pit Lap ${idx + 1}`}
                            className="w-full accent-[#00E5FF]"
                          />
                        </div>
                      ) : (
                        <div className="text-[11px] text-[#8E9BAE] text-right">Runs to Checkered Flag (L{raceLaps})</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {!currentEval.twoCompoundsValid && (
                <div className="border border-[#FFB800] bg-[#FFB800]/10 px-3 py-2 text-xs text-[#FFB800]">
                  {activeSeries === 'GP1'
                    ? 'F1 Regulation Warning: Dry races require at least 2 distinct dry slick compounds.'
                    : 'Note: Using 2 compounds or a scheduled pit stop is recommended for fresh grip over the final stint.'}
                </div>
              )}
            </div>

            {/* Fixed Starting Fuel Load Planner */}
            <div className="border border-[#232B3A] bg-[#0B0E14] p-4 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold text-[#F4F6F9]">
                  <Fuel className="h-4 w-4 text-[#FFB800]" aria-hidden="true" />
                  <span>Car {strategyCar} Starting Fuel Load (0.035s/kg weight penalty)</span>
                </div>
                <div className="font-mono-tabular flex flex-wrap items-center gap-3">
                  <span className="text-[#F4F6F9] font-bold">{activeFuel} kg</span>
                  <span className="text-[#00E5FF] font-semibold">
                    Range: {fuelForecast.fuelLapsRange.toFixed(1)} / {raceLaps} Laps
                  </span>
                  <span className={`font-bold ${fuelForecast.projectedDeltaLaps < 0 ? 'text-[#FF2E4C]' : 'text-[#00D26A]'}`}>
                    {fuelForecast.projectedDeltaLaps >= 0 ? '+' : ''}
                    {fuelForecast.projectedDeltaLaps.toFixed(1)} L margin
                  </span>
                </div>
              </div>
              <input
                type="range"
                min={minFuelCapacity}
                max={maxFuelCapacity}
                value={activeFuel}
                onChange={(e) => setActiveFuel(Number(e.target.value))}
                aria-label={`Car ${strategyCar} Starting Fuel kg`}
                className="w-full accent-[#FFB800]"
              />
              <div className="flex flex-wrap justify-between text-[11px] text-[#8E9BAE]">
                <span>
                  Grid Weight Penalty: +{(activeFuel * career.tuning.fuel_mass_penalty_sec_per_kg).toFixed(2)}s/lap at start
                </span>
                <span>
                  {fuelForecast.projectedDeltaLaps < 0
                    ? 'Underfueled at Balanced burn — requires Fuel Conserve mode during the race!'
                    : `Balanced Burn: ${fuelForecast.burnPerLapKg.toFixed(2)} kg/lap · Safe to finish`}
                </span>
              </div>
            </div>

            {/* Race Launch Options */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[#232B3A] pt-4">
              <div className="flex flex-wrap items-center gap-4 text-xs text-[#CBD5E1]">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={startPausedOnGrid}
                    onChange={(e) => setStartPausedOnGrid(e.target.checked)}
                    className="accent-[#00E5FF]"
                  />
                  <span>Start Paused on Grid (set opening Pace/Fuel/ERS)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useFormationLap}
                    onChange={(e) => setUseFormationLap(e.target.checked)}
                    className="accent-[#00E5FF]"
                  />
                  <span>Formation Lap Warm-Up</span>
                </label>
              </div>

              <button
                type="button"
                onClick={handleStartRace}
                className="min-h-[48px] bg-[#00D26A] px-6 py-3 text-sm font-bold text-[#0B0E14] hover:bg-[#00E575] flex items-center justify-center gap-2 shrink-0"
              >
                <Flag className="h-4 w-4" aria-hidden="true" />
                <span>Start {activeSeries === 'GP2' ? 'F2 Feature Race' : 'Grand Prix'} ({raceLaps} Laps)</span>
              </button>
            </div>
          </section>
        </div>
      </div>
    );
  }

  // ============================================================================
  // PHASE 4: LIVE 20 HZ PIT WALL SIMULATION HUD
  // ============================================================================
  if (weekend.phase === 'RACE' && weekend.liveRace) {
    const live = weekend.liveRace;
    const playerCar1 = live.cars.find((c) => c.isPlayer && c.carSlot === 1) ?? live.cars[0];
    const playerCar2 = live.cars.find((c) => c.isPlayer && c.carSlot === 2) ?? live.cars[1];
    const activeTargetCarId =
      cameraMode === 'TV_DIRECTOR'
        ? live.tvDirectorCarId
        : cameraMode === 'CAR_1'
          ? playerCar1.carId
          : cameraMode === 'CAR_2'
            ? playerCar2.carId
            : null;

    const relReferenceCar =
      live.focusCarId ? live.cars.find((c) => c.carId === live.focusCarId) ?? playerCar1 : playerCar1;

    const renderDriverDeck = (car: LiveCarState) => {
      const tempState = getTempLabel(car.tyreCarcassTempC, car.tyreCompound);
      const spec = TYRE_SPECS[car.tyreCompound];
      const driverObj = career.drivers.find((d) => d.id === car.driverId);
      const teamObj = career.teams.find((t) => t.id === car.teamId);
      const tyreLife = estimateTyreLife(
        car.tyreCompound,
        car.tyreWearPct,
        car.paceMode,
        circuit,
        teamObj,
        driverObj,
        car.tyreCarcassTempC,
        career.tuning.tyre_wear_multiplier
      );
      const lapsRemaining = Math.max(0, live.totalLaps - car.lap + (1 - (car.splineProgress % 1)));
      const fuelForecast = calculateRaceFuelForecast(car.fuelRemainingKg, car.fuelMode, lapsRemaining, car.orders.cleanAir);
      const isManualBoxing = car.pitPlannedLap !== null && car.pitPlannedLap <= car.lap + 1 && !car.pitWallAiEnabled;

      return (
        <section
          key={car.carId}
          className="border border-[#232B3A] bg-[#141923] p-3 space-y-2.5"
          aria-label={`Car ${car.carSlot} Control Deck`}
        >
          {/* Header Row */}
          <div className="flex items-center justify-between gap-2 border-b border-[#232B3A] pb-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="h-6 w-1.5 shrink-0" style={{ backgroundColor: car.teamColor }} />
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#F4F6F9] truncate">
                  P{car.position} · {car.driverName} ({car.driverCode})
                </div>
                <div className="text-[11px] text-[#8E9BAE]">
                  Car {car.carSlot} · Stops: {car.pitStops} ·{' '}
                  {car.pitPlannedLap !== null
                    ? `Planned Box: L${car.pitPlannedLap} → ${TYRE_SPECS[car.pitRequestedCompound].short}`
                    : 'Final Stint to Finish'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => mutateCar(car.carId, (c) => (c.pitWallAiEnabled = !c.pitWallAiEnabled))}
              className={`min-h-[34px] px-2.5 py-1 text-[11px] font-bold border flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                car.pitWallAiEnabled
                  ? 'border-[#00E5FF] bg-[#00E5FF] text-[#0B0E14]'
                  : 'border-[#232B3A] bg-[#0B0E14] text-[#8E9BAE] hover:text-[#F4F6F9]'
              }`}
            >
              <Bot className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Pit Wall AI: {car.pitWallAiEnabled ? 'AUTO' : 'OFF'}</span>
            </button>
          </div>

          {/* Live Telemetry Readouts */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="border border-[#232B3A] bg-[#0B0E14] p-2">
              <div className="text-[10px] text-[#8E9BAE] flex justify-between">
                <span>Tyre ({spec.label})</span>
                <span className="font-mono-tabular">{tyreLife.wearPerLapPct.toFixed(1)}%/L</span>
              </div>
              <div className={`font-mono-tabular font-bold ${car.tyreWearPct < 32 ? 'text-[#FF2E4C]' : 'text-[#F4F6F9]'}`}>
                {Math.round(car.tyreWearPct)}% · {tyreLife.lapsToCliff}L cliff
              </div>
              <div className="text-[10px] text-[#8E9BAE] font-mono-tabular">
                {tyreLife.lapsToZero}L max · {tyreLife.wearSavePctVsStandard >= 0 ? `${tyreLife.wearSavePctVsStandard}% saved` : `+${Math.abs(tyreLife.wearSavePctVsStandard)}% wear`}
              </div>
            </div>

            <div className="border border-[#232B3A] bg-[#0B0E14] p-2">
              <div className="text-[10px] text-[#8E9BAE] flex items-center gap-1">
                <Thermometer className="h-3 w-3" aria-hidden="true" />
                <span>Surf / Carc</span>
              </div>
              <div className={`font-mono-tabular font-bold ${tempState.colorClass}`}>
                {Math.round(car.tyreSurfaceTempC)}° / {Math.round(car.tyreCarcassTempC)}°
              </div>
              <div className={`text-[10px] font-semibold ${tempState.colorClass}`}>{tempState.text}</div>
            </div>

            <div className="border border-[#232B3A] bg-[#0B0E14] p-2">
              <div className="text-[10px] text-[#8E9BAE] flex justify-between">
                <span>Fuel Tank</span>
                <span className="font-mono-tabular">{fuelForecast.burnPerLapKg.toFixed(2)}kg/L</span>
              </div>
              <div className="font-mono-tabular font-bold text-[#F4F6F9]">
                {car.fuelRemainingKg.toFixed(1)} kg ({fuelForecast.fuelLapsRange.toFixed(1)}L)
              </div>
              <div className={`text-[10px] font-mono-tabular font-bold ${fuelForecast.projectedDeltaLaps < 0 ? 'text-[#FF2E4C]' : 'text-[#00D26A]'}`}>
                Delta: {fuelForecast.projectedDeltaLaps >= 0 ? '+' : ''}
                {fuelForecast.projectedDeltaLaps.toFixed(1)} L
              </div>
            </div>

            <div className="border border-[#232B3A] bg-[#0B0E14] p-2">
              <div className="text-[10px] text-[#8E9BAE]">ERS (4.0 MJ)</div>
              <div className="font-mono-tabular font-bold text-[#00E5FF]">{Math.round(car.ersChargePct)}%</div>
              <div className="text-[10px] text-[#8E9BAE] font-mono-tabular">{car.ersMode}</div>
            </div>
          </div>

          {/* 5 Tyre Pace Buttons */}
          <div className="space-y-1">
            <div className="flex justify-between text-[11px] text-[#8E9BAE]">
              <span>Tyre Pace</span>
              <span className="font-mono-tabular text-[#CBD5E1]">
                {PACE_MODE_MODIFIERS[car.paceMode].lapDeltaSec >= 0 ? '+' : ''}
                {PACE_MODE_MODIFIERS[car.paceMode].lapDeltaSec.toFixed(2)}s/L ·{' '}
                {Math.round(PACE_MODE_MODIFIERS[car.paceMode].wearMult * 100)}% wear rate
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1">
              {(['CONSERVE', 'LIGHT', 'STANDARD', 'AGGRESSIVE', 'ATTACK'] as PaceMode[]).map((pm) => (
                <button
                  key={pm}
                  type="button"
                  onClick={() => mutateCar(car.carId, (c) => (c.paceMode = pm))}
                  className={`min-h-[34px] text-[11px] font-semibold border transition-colors truncate px-1 ${
                    car.paceMode === pm
                      ? 'border-[#00D26A] bg-[#00D26A] text-[#0B0E14]'
                      : 'border-[#232B3A] bg-[#0B0E14] text-[#CBD5E1] hover:border-[#3A465E]'
                  }`}
                >
                  {pm.slice(0, 1) + pm.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
          </div>

          {/* Fuel + ERS Modes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-[#8E9BAE]">
                <span>Fuel Mode</span>
                <span className="font-mono-tabular text-[#FFB800]">
                  {FUEL_MODE_MODIFIERS[car.fuelMode].lapDeltaSec >= 0 ? '+' : ''}
                  {FUEL_MODE_MODIFIERS[car.fuelMode].lapDeltaSec.toFixed(2)}s/L
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(['CONSERVE', 'BALANCED', 'PUSH'] as FuelMode[]).map((fm) => (
                  <button
                    key={fm}
                    type="button"
                    onClick={() => mutateCar(car.carId, (c) => (c.fuelMode = fm))}
                    className={`min-h-[32px] text-[11px] font-semibold border ${
                      car.fuelMode === fm
                        ? 'border-[#FFB800] bg-[#FFB800] text-[#0B0E14]'
                        : 'border-[#232B3A] bg-[#0B0E14] text-[#CBD5E1]'
                    }`}
                  >
                    {fm.slice(0, 1) + fm.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-[11px] text-[#8E9BAE]">ERS Deployment</span>
              <div className="grid grid-cols-4 gap-1">
                {(['HARVEST', 'NEUTRAL', 'DEPLOY', 'TOP_UP'] as ErsMode[]).map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => mutateCar(car.carId, (c) => (c.ersMode = em))}
                    className={`min-h-[32px] text-[10px] font-semibold border px-0.5 ${
                      car.ersMode === em
                        ? 'border-[#00E5FF] bg-[#00E5FF] text-[#0B0E14]'
                        : 'border-[#232B3A] bg-[#0B0E14] text-[#CBD5E1]'
                    }`}
                  >
                    {em === 'TOP_UP' ? 'TopUp' : em.slice(0, 1) + em.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Driver Orders & Pit Call */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#232B3A]">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ['holdPosition', 'Hold'],
                  ['dontFightTeammate', 'No Fight'],
                  ['cleanAir', 'Clean Air'],
                ] as const
              ).map(([ordKey, ordLabel]) => (
                <button
                  key={ordKey}
                  type="button"
                  onClick={() => mutateCar(car.carId, (c) => (c.orders[ordKey] = !c.orders[ordKey]))}
                  className={`min-h-[32px] px-2 py-1 text-[11px] font-medium border ${
                    car.orders[ordKey]
                      ? 'border-[#FFB800] bg-[#FFB800]/15 text-[#FFB800]'
                      : 'border-[#232B3A] bg-[#0B0E14] text-[#8E9BAE]'
                  }`}
                >
                  {ordLabel}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <select
                value={car.pitRequestedCompound}
                onChange={(e) => mutateCar(car.carId, (c) => (c.pitRequestedCompound = e.target.value as TyreCompound))}
                aria-label={`Car ${car.carSlot} Next Pit Tyre`}
                className="min-h-[34px] border border-[#232B3A] bg-[#0B0E14] px-2 text-xs text-[#F4F6F9]"
              >
                <option value="SOFT">Soft</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
                <option value="INTER">Inter</option>
                <option value="WET">Wet</option>
              </select>
              <button
                type="button"
                onClick={() =>
                  mutateCar(car.carId, (c) => {
                    if (c.pitPlannedLap === c.lap) {
                      const nextIdx = c.currentStintIndex ?? 0;
                      c.pitPlannedLap = c.plannedStints && nextIdx < c.plannedStints.length - 1 ? c.plannedStints[nextIdx].endLap : null;
                    } else {
                      c.pitPlannedLap = c.lap;
                    }
                  })
                }
                className={`min-h-[34px] px-3 py-1 text-xs font-bold whitespace-nowrap ${
                  car.pitPlannedLap === car.lap
                    ? 'bg-[#FFB800] text-[#0B0E14]'
                    : isManualBoxing
                      ? 'bg-[#FF2E4C] text-white'
                      : 'bg-[#FF2E4C] text-white hover:bg-[#E11D48]'
                }`}
              >
                {car.pitPlannedLap === car.lap ? 'Boxing This Lap (Cancel)' : 'Box This Lap'}
              </button>
            </div>
          </div>
        </section>
      );
    };

    return (
      <div className="mx-auto max-w-[1440px] p-3 sm:p-4 space-y-3" data-tick={tickRender}>
        {/* Paused Grid Prep Banner */}
        {!live.isRunning && (
          <div className="border border-[#FFB800] bg-[#FFB800]/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="font-semibold text-[#FFB800]">
              {live.simTimeSec === 0
                ? 'RACE PAUSED ON GRID — Set opening Tyre Pace, Fuel Mode, and ERS for both cars below, then press Resume to start.'
                : 'RACE PAUSED — Adjust strategy or pit calls, then press Resume.'}
            </span>
            <button
              type="button"
              onClick={() =>
                onUpdateWeekend((prev) => ({
                  ...prev,
                  liveRace: prev.liveRace ? { ...prev.liveRace, isRunning: true } : null,
                }))
              }
              className="min-h-[34px] bg-[#00D26A] px-4 py-1 font-bold text-[#0B0E14] hover:bg-[#00E575] flex items-center gap-1.5"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{live.simTimeSec === 0 ? 'Start Race / Resume' : 'Resume Race'}</span>
            </button>
          </div>
        )}

        {/* Top Session & Flag Control Banner */}
        <div className="border border-[#232B3A] bg-[#141923] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <span className="font-display text-lg sm:text-xl font-bold text-[#F4F6F9]">
              {live.isFormationLap ? 'FORMATION LAP' : `LAP ${live.currentLap} / ${live.totalLaps}`}
            </span>
            <span
              className={`px-2.5 py-0.5 text-xs font-bold font-mono-tabular ${
                live.flagState === 'GREEN'
                  ? 'bg-[#00D26A]/20 text-[#00D26A]'
                  : live.flagState === 'RED_FLAG'
                    ? 'bg-[#FF2E4C]/20 text-[#FF2E4C]'
                    : 'bg-[#FFB800]/20 text-[#FFB800]'
              }`}
            >
              {live.flagState.replace('_', ' ')}
            </span>
            <span className="hidden md:inline text-xs text-[#8E9BAE]">
              {circuit.name} · {weekend.weatherCondition} ({weekend.trackWaterDepthMm.toFixed(1)}mm) · Grip {Math.round(weekend.trackGripLevel * 100)}%
            </span>
          </div>

          {/* Simulation Speed, Camera & View Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onUpdateWeekend((prev) => ({
                  ...prev,
                  liveRace: prev.liveRace ? { ...prev.liveRace, isRunning: !prev.liveRace.isRunning } : null,
                }))
              }
              aria-label={live.isRunning ? 'Pause Race' : 'Resume Race'}
              className="min-h-[36px] border border-[#232B3A] bg-[#0B0E14] px-3 py-1 text-xs font-semibold flex items-center gap-1.5"
            >
              {live.isRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 text-[#00D26A]" />}
              <span>{live.isRunning ? 'Pause' : 'Resume'}</span>
            </button>

            <div className="flex border border-[#232B3A] bg-[#0B0E14]">
              {([1, 2, 4, 8, 16] as const).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() =>
                    onUpdateWeekend((prev) => ({
                      ...prev,
                      liveRace: prev.liveRace ? { ...prev.liveRace, speedMultiplier: spd } : null,
                    }))
                  }
                  className={`min-h-[36px] px-2 font-mono-tabular text-xs font-semibold ${
                    live.speedMultiplier === spd ? 'bg-[#00E5FF] text-[#0B0E14]' : 'text-[#8E9BAE]'
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                onUpdateWeekend((prev) => ({
                  ...prev,
                  liveRace: prev.liveRace
                    ? {
                        ...prev.liveRace,
                        renderMode: prev.liveRace.renderMode === '3D_BROADCAST' ? '2D_TACTICAL' : '3D_BROADCAST',
                      }
                    : null,
                }))
              }
              className="min-h-[36px] border border-[#232B3A] bg-[#0B0E14] px-3 py-1 text-xs font-semibold flex items-center gap-1.5"
            >
              <Video className="h-3.5 w-3.5 text-[#00E5FF]" aria-hidden="true" />
              <span>{live.renderMode === '3D_BROADCAST' ? '3D Broadcast' : '2D Tactical'}</span>
            </button>

            <select
              value={cameraMode}
              onChange={(e) => setCameraMode(e.target.value as typeof cameraMode)}
              aria-label="Camera Focus"
              className="min-h-[36px] border border-[#232B3A] bg-[#0B0E14] px-2.5 py-1 text-xs text-[#F4F6F9]"
            >
              <option value="OVERVIEW">Track Overview</option>
              <option value="TV_DIRECTOR">TV Broadcast Director</option>
              <option value="CAR_1">Follow {playerCar1.driverCode}</option>
              <option value="CAR_2">Follow {playerCar2.driverCode}</option>
            </select>

            <button
              type="button"
              onClick={handleSimToFinish}
              className="min-h-[36px] bg-[#00E5FF] px-3 py-1 text-xs font-bold text-[#0B0E14] flex items-center gap-1 whitespace-nowrap"
            >
              <FastForward className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sim to Finish</span>
            </button>
          </div>
        </div>

        {/* Main 3-Column Race Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
          <section className="lg:col-span-4 border border-[#232B3A] bg-[#141923] flex flex-col max-h-[345px]">
            <div className="border-b border-[#232B3A] px-3 py-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                {(['LEADER', 'INTERVAL', 'RELATIVE'] as const).map((tm) => (
                  <button
                    key={tm}
                    type="button"
                    onClick={() =>
                      onUpdateWeekend((prev) => ({
                        ...prev,
                        liveRace: prev.liveRace ? { ...prev.liveRace, timingMode: tm } : null,
                      }))
                    }
                    className={`px-2 py-1 text-[11px] font-semibold ${
                      live.timingMode === tm ? 'bg-[#00E5FF] text-[#0B0E14]' : 'text-[#8E9BAE] hover:text-[#F4F6F9]'
                    }`}
                  >
                    {tm}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdateWeekend((prev) => ({
                    ...prev,
                    liveRace: prev.liveRace ? { ...prev.liveRace, timingExpanded: !prev.liveRace.timingExpanded } : null,
                  }))
                }
                className="text-[11px] text-[#00E5FF] hover:underline whitespace-nowrap"
              >
                {live.timingExpanded ? 'Compact' : 'Extended'}
              </button>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[#232B3A] text-xs">
              {live.cars.map((car) => {
                const gapDisplay =
                  car.status === 'DNF'
                    ? 'OUT'
                    : live.timingMode === 'LEADER'
                      ? car.position === 1
                        ? 'LDR'
                        : `+${car.gapToLeaderSec.toFixed(1)}s`
                      : live.timingMode === 'INTERVAL'
                        ? car.position === 1
                          ? 'INT'
                          : `+${car.intervalSec.toFixed(1)}s`
                        : `${car.gapToLeaderSec - relReferenceCar.gapToLeaderSec >= 0 ? '+' : ''}${(
                            car.gapToLeaderSec - relReferenceCar.gapToLeaderSec
                          ).toFixed(1)}s`;

                return (
                  <button
                    key={car.carId}
                    type="button"
                    onClick={() =>
                      onUpdateWeekend((prev) => ({
                        ...prev,
                        liveRace: prev.liveRace ? { ...prev.liveRace, focusCarId: car.carId } : null,
                      }))
                    }
                    className={`w-full px-3 py-1.5 flex items-center justify-between text-left hover:bg-[#1C2331] ${
                      car.isPlayer ? 'bg-[#00D26A]/10' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono-tabular font-bold w-5 text-[#8E9BAE]">{car.position}</span>
                      <span className="h-3.5 w-1 shrink-0" style={{ backgroundColor: car.teamColor }} />
                      <span className="font-mono-tabular font-bold text-[#F4F6F9] w-8">{car.driverCode}</span>
                      <span
                        className="font-mono-tabular font-bold w-4 text-center"
                        style={{ color: TYRE_SPECS[car.tyreCompound].color }}
                      >
                        {TYRE_SPECS[car.tyreCompound].short}
                      </span>
                      <span className="text-[11px] text-[#8E9BAE] font-mono-tabular">{Math.round(car.tyreWearPct)}%</span>
                      {car.inPitLane && <span className="text-[10px] font-bold text-[#FFB800]">PIT</span>}
                      {car.drsActive && <span className="text-[10px] font-bold text-[#00E5FF]">DRS</span>}
                    </div>

                    <div className="font-mono-tabular flex items-center gap-2 shrink-0">
                      {live.timingExpanded && (
                        <span className="text-[11px] text-[#8E9BAE]">{formatLapTime(car.lastLapTimeSec)}</span>
                      )}
                      <span className="text-[#CBD5E1] w-14 text-right">{gapDisplay}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="lg:col-span-5 border border-[#232B3A] bg-[#0B0E14] h-[280px] sm:h-[320px] lg:h-[345px] relative">
            <TrackCanvas
              circuit={circuit}
              cars={live.cars}
              flagState={live.flagState}
              waterDepthMm={weekend.trackWaterDepthMm}
              gripLevel={weekend.trackGripLevel}
              renderMode={live.renderMode}
              cameraTargetCarId={activeTargetCarId}
              reducedMotion={career.difficulty.reducedMotion}
            />
          </section>

          <section className="lg:col-span-3 border border-[#232B3A] bg-[#141923] flex flex-col max-h-[345px]">
            <div className="border-b border-[#232B3A] px-3 py-2 flex items-center gap-2">
              <Radio className="h-3.5 w-3.5 text-[#00E5FF]" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold">Team Radio &amp; Race Control</h2>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2 text-xs">
              {live.radioMessages.slice(0, 4).map((r) => (
                <div key={r.id} className="border border-[#232B3A] bg-[#0B0E14] p-2.5 space-y-0.5">
                  <div className="flex justify-between font-semibold">
                    <span style={{ color: r.teamColor }}>{r.driverCode} ({r.speaker})</span>
                    <span className="font-mono-tabular text-[#8E9BAE]">L{r.lap}</span>
                  </div>
                  <p className="text-[#CBD5E1]">{r.text}</p>
                </div>
              ))}

              {live.pitWallAiLogs.slice(0, 3).map((log, i) => (
                <div key={i} className="border border-[#00E5FF]/40 bg-[#00E5FF]/5 p-2 text-[#00E5FF] flex items-start gap-1.5">
                  <Bot className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{log}</span>
                </div>
              ))}

              <div className="space-y-1.5 pt-1">
                {live.events.slice(0, 12).map((ev) => (
                  <div key={ev.id} className="text-[11px] text-[#8E9BAE] leading-snug border-b border-[#232B3A]/60 pb-1">
                    <Activity className="inline h-3 w-3 mr-1 text-[#00D26A]" aria-hidden="true" />
                    <span>{ev.text}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* Mobile Tabbed Car Switcher */}
        <div className="lg:hidden grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setMobileDeckCar(1)}
            className={`min-h-[40px] text-xs font-bold border ${
              mobileDeckCar === 1 ? 'border-[#00E5FF] bg-[#00E5FF] text-[#0B0E14]' : 'border-[#232B3A] bg-[#141923] text-[#CBD5E1]'
            }`}
          >
            Car 1 · {playerCar1.driverCode} (P{playerCar1.position})
          </button>
          <button
            type="button"
            onClick={() => setMobileDeckCar(2)}
            className={`min-h-[40px] text-xs font-bold border ${
              mobileDeckCar === 2 ? 'border-[#00E5FF] bg-[#00E5FF] text-[#0B0E14]' : 'border-[#232B3A] bg-[#141923] text-[#CBD5E1]'
            }`}
          >
            Car 2 · {playerCar2.driverCode} (P{playerCar2.position})
          </button>
        </div>

        <div className="hidden lg:grid grid-cols-2 gap-3">
          {renderDriverDeck(playerCar1)}
          {renderDriverDeck(playerCar2)}
        </div>
        <div className="lg:hidden">{renderDriverDeck(mobileDeckCar === 1 ? playerCar1 : playerCar2)}</div>
      </div>
    );
  }

  // ============================================================================
  // PHASE 5: POST-RACE ANALYSIS & CLASSIFICATION
  // ============================================================================
  const finalCars = [...(weekend.liveRace?.cars ?? [])].sort((a, b) => a.position - b.position);
  const playerResults = finalCars.filter((c) => c.isPlayer);

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#232B3A] pb-4">
        <div>
          <div className="text-xs text-[#00D26A] font-semibold">Grand Prix Classification &amp; Post-Race Analysis</div>
          <h1 className="font-display text-3xl font-bold">{circuit.name} — Official Results</h1>
        </div>
        <button
          type="button"
          onClick={onFinalizeWeekend}
          className="min-h-[44px] bg-[#00D26A] px-6 py-2.5 text-sm font-bold text-[#0B0E14] hover:bg-[#00E575]"
        >
          Complete Weekend &amp; Return to HQ
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-8 border border-[#232B3A] bg-[#141923]">
          <div className="divide-y divide-[#232B3A] text-xs">
            {finalCars.map((c) => (
              <div key={c.carId} className={`px-4 py-2.5 flex items-center justify-between ${c.isPlayer ? 'bg-[#00E5FF]/10' : ''}`}>
                <div className="flex items-center gap-3">
                  <span className="font-mono-tabular font-bold w-6 text-[#8E9BAE]">P{c.position}</span>
                  <span className="h-4 w-1.5" style={{ backgroundColor: c.teamColor }} />
                  <span className="font-semibold text-[#F4F6F9]">{c.driverName}</span>
                  <span className="text-[#8E9BAE]">({c.teamCode})</span>
                </div>
                <div className="font-mono-tabular flex items-center gap-4 text-[#CBD5E1]">
                  <span>
                    Stints: {c.stintHistory.map((s) => `${TYRE_SPECS[s.compound].short}`).join(' → ')}
                  </span>
                  <span className="w-20 text-right font-bold text-[#F4F6F9]">
                    {c.status === 'DNF' ? `DNF (${c.dnfReason ?? 'Ret'})` : c.position === 1 ? 'WINNER' : `+${c.gapToLeaderSec.toFixed(1)}s`}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-4 border border-[#232B3A] bg-[#141923] p-5 space-y-4 text-xs">
          <h2 className="font-display text-xl font-semibold border-b border-[#232B3A] pb-2">Team Performance Debrief</h2>
          {playerResults.map((pr) => (
            <div key={pr.carId} className="border border-[#232B3A] bg-[#0B0E14] p-3.5 space-y-1.5">
              <div className="font-semibold text-sm text-[#F4F6F9]">
                P{pr.position} · {pr.driverName} (Grid P{pr.gridPosition})
              </div>
              <div className="text-[#8E9BAE]">
                Best Lap: <span className="font-mono-tabular text-[#CBD5E1]">{formatLapTime(pr.bestLapTimeSec)}</span> · Pit Stops: {pr.pitStops} · Fuel Left: {pr.fuelRemainingKg.toFixed(1)} kg
              </div>
              <div className="text-[#00E5FF]">
                Position Delta: {pr.gridPosition - pr.position >= 0 ? `+${pr.gridPosition - pr.position}` : pr.gridPosition - pr.position} places
              </div>
            </div>
          ))}
          <div className="text-[#8E9BAE] leading-relaxed">
            Circuit telemetry knowledge for {circuit.name} increased by +12% for future season visits. Sponsor retainers and race-day target bonuses will settle upon returning to HQ.
          </div>
        </section>
      </div>
    </div>
  );
};
