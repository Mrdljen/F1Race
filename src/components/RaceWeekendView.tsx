import React, { useEffect, useRef, useState } from 'react';
import {
  buildStrategyPresets,
  calculateRaceFuelForecast,
  createSeededRng,
  getSeriesBaseFuelKg,
  getSeriesRaceLaps,
  initializeLiveRaceState,
  simulateFullRaceHeadless,
  stepLiveRaceTick,
} from '../physics';
import {
  AeroPartType,
  CareerState,
  LiveCarState,
  PlannedStint,
  RaceWeekendState,
  SetupValues,
} from '../types';
import { normalizeStintLaps } from '../ui';
import { LiveRacePhaseView } from './weekend/LiveRacePhaseView';
import { PostRaceResultsView } from './weekend/PostRaceResultsView';
import { PracticePhaseView } from './weekend/PracticePhaseView';
import { PrepPhaseView } from './weekend/PrepPhaseView';
import { QualifyingPhaseView } from './weekend/QualifyingPhaseView';
import { StrategyPhaseView } from './weekend/StrategyPhaseView';

interface RaceWeekendViewProps {
  career: CareerState;
  onUpdateWeekend: (updater: (prev: RaceWeekendState) => RaceWeekendState) => void;
  onRunPracticeStint: (carSlot: 1 | 2) => void;
  onAutoSetup: (carSlot: 1 | 2) => void;
  onUpdateSetup: (carSlot: 1 | 2, setup: SetupValues) => void;
  onEnterQualifying: () => void;
  onSendQualifyingCarOut: (carSlot: 1 | 2 | 'BOTH', tyreSetId?: string) => string | null;
  onTickQualifying: (dtSec: number) => void;
  onRunQualifyingAttempt: (options: { runCar1?: boolean; runCar2?: boolean; runAi?: boolean }) => void;
  onAdvanceQualifyingStage: () => void;
  onRunQualifying: (riskDial: 'SAFE' | 'BALANCED' | 'MAXIMUM') => void;
  onFitPart?: (partId: string, carSlot: 1 | 2) => void;
  onOrderEmergencySpare?: (partType: AeroPartType, carSlot?: 1 | 2) => string | null;
  onDelegateWeekend: () => void;
  onFinalizeWeekend: () => void;
}

export const RaceWeekendView: React.FC<RaceWeekendViewProps> = ({
  career,
  onUpdateWeekend,
  onRunPracticeStint,
  onAutoSetup,
  onUpdateSetup,
  onEnterQualifying,
  onSendQualifyingCarOut,
  onTickQualifying,
  onRunQualifyingAttempt,
  onAdvanceQualifyingStage,
  onRunQualifying,
  onFitPart,
  onOrderEmergencySpare,
  onDelegateWeekend,
  onFinalizeWeekend,
}) => {
  const weekend = career.activeWeekend;
  const [stintsCar1, setStintsCar1] = useState<PlannedStint[]>([]);
  const [stintsCar2, setStintsCar2] = useState<PlannedStint[]>([]);
  const [fuelKg1, setFuelKg1] = useState<number>(95);
  const [fuelKg2, setFuelKg2] = useState<number>(95);
  const [startPausedOnGrid, setStartPausedOnGrid] = useState<boolean>(true);
  const [useFormationLap, setUseFormationLap] = useState<boolean>(true);
  const [tickRender, setTickRender] = useState(0);

  const rngRef = useRef(createSeededRng(career.seed + (weekend?.roundIndex ?? 0) * 555));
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
    const presets1 = buildStrategyPresets(raceLaps, weekend.weatherCondition, circuit, playerTeam, car1Driver, career.tuning.tyre_wear_multiplier, baseFuelTarget, weekend.car1Tyres, activeSeries);
    const presets2 = buildStrategyPresets(raceLaps, weekend.weatherCondition, circuit, playerTeam, car2Driver, career.tuning.tyre_wear_multiplier, baseFuelTarget, weekend.car2Tyres, activeSeries);
    setStintsCar1(presets1[0].stints);
    setStintsCar2((presets2[1] ?? presets2[0]).stints);
  }, [weekend?.circuitId, weekend?.weatherCondition, weekend?.qualifyingSession?.stage === 'FINISHED', baseFuelTarget, raceLaps, activeSeries]);

  useEffect(() => {
    if (!weekend || !circuit || weekend.phase !== 'RACE' || !weekend.liveRace?.isRunning) return;
    const interval = window.setInterval(() => {
      onUpdateWeekend((prev) => {
        if (!prev.liveRace || !prev.liveRace.isRunning) return prev;
        const dt = 0.05 * prev.liveRace.speedMultiplier;
        stepLiveRaceTick(prev.liveRace, prev, circuit, career.teams, career.drivers, career.tuning, career.difficulty.raceAI, career.difficulty.chaosMultiplier, career.difficulty.mentalityMultiplier, dt, rngRef.current);
        if (!prev.liveRace.isRunning && prev.liveRace.cars.every((c) => c.status === 'FINISHED' || c.status === 'DNF')) {
          return { ...prev, phase: 'POST_RACE' };
        }
        return { ...prev, liveRace: { ...prev.liveRace } };
      });
      setTickRender((t) => (t + 1) % 1000);
    }, 50);
    return () => window.clearInterval(interval);
  }, [weekend?.phase, weekend?.liveRace?.isRunning, weekend?.liveRace?.speedMultiplier, weekend?.circuitId]);

  useEffect(() => {
    const qs = weekend?.qualifyingSession;
    if (!weekend || !circuit || weekend.phase !== 'QUALIFYING' || !qs || !qs.isRunning || qs.stage === 'FINISHED') return;
    const interval = window.setInterval(() => {
      onTickQualifying(0.05 * qs.speedMultiplier);
    }, 50);
    return () => window.clearInterval(interval);
  }, [weekend?.phase, weekend?.qualifyingSession?.isRunning, weekend?.qualifyingSession?.speedMultiplier, weekend?.qualifyingSession?.stage, weekend?.circuitId]);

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
          <p className="text-sm text-[#8E9BAE]">Advance calendar days using the Continue button in the top bar until Race Day arrives.</p>
        </div>
      </div>
    );
  }

  const handleStartRace = () => {
    const plan1 = normalizeStintLaps(stintsCar1, raceLaps);
    const plan2 = normalizeStintLaps(stintsCar2, raceLaps);
    const c1 = plan1[0]?.compound ?? (weekend.weatherCondition === 'WET' ? 'WET' : weekend.weatherCondition === 'DAMP' ? 'INTER' : 'MEDIUM');
    const c2 = plan2[0]?.compound ?? (weekend.weatherCondition === 'WET' ? 'WET' : weekend.weatherCondition === 'DAMP' ? 'INTER' : 'SOFT');
    const live = initializeLiveRaceState(career.teams, career.drivers, circuit, weekend, c1, c2, fuelKg1, fuelKg2, activeSeries, {
      startPaused: startPausedOnGrid,
      formationLap: useFormationLap,
      plannedStints1: plan1,
      plannedStints2: plan2,
    });
    onUpdateWeekend((prev) => ({ ...prev, plannedStintsCar1: plan1, plannedStintsCar2: plan2, phase: 'RACE', liveRace: live }));
  };

  const handleSimToFinish = () => {
    onUpdateWeekend((prev) => {
      if (!prev.liveRace) return prev;
      const clonedLive = structuredClone(prev.liveRace);
      const clonedWeekend = { ...prev, liveRace: clonedLive };
      simulateFullRaceHeadless(clonedLive, clonedWeekend, circuit, career.teams, career.drivers, career.tuning, career.difficulty.raceAI, career.difficulty.chaosMultiplier, career.difficulty.mentalityMultiplier, career.seed);
      return { ...clonedWeekend, phase: 'POST_RACE', liveRace: clonedLive };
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
        const lapsLeft = Math.max(0, totalLaps - copy.lap + (1 - (copy.splineProgress % 1)));
        copy.fuelTargetDeltaLaps = calculateRaceFuelForecast(copy.fuelRemainingKg, copy.fuelMode, lapsLeft, copy.orders.cleanAir).projectedDeltaLaps;
        return copy;
      });
      return { ...prev, liveRace: { ...prev.liveRace, cars } };
    });
  };

  if (weekend.phase === 'PREP') {
    return <PrepPhaseView weekend={weekend} circuit={circuit} playerTeam={playerTeam} activeSeries={activeSeries} raceLaps={raceLaps} onDelegateWeekend={onDelegateWeekend} onBeginPractice={() => onUpdateWeekend((prev) => ({ ...prev, phase: 'PRACTICE' }))} onFitPart={onFitPart} onOrderEmergencySpare={onOrderEmergencySpare} />;
  }
  if (weekend.phase === 'PRACTICE') {
    return <PracticePhaseView weekend={weekend} circuit={circuit} car1Driver={car1Driver} car2Driver={car2Driver} onRunPracticeStint={onRunPracticeStint} onAutoSetup={onAutoSetup} onUpdateSetup={onUpdateSetup} onEnterQualifying={onEnterQualifying} />;
  }
  if (weekend.phase === 'QUALIFYING' && weekend.qualifyingSession && weekend.qualifyingSession.stage !== 'FINISHED') {
    return <QualifyingPhaseView weekend={weekend} qSession={weekend.qualifyingSession} circuit={circuit} activeSeries={activeSeries} reducedMotion={career.difficulty.reducedMotion} car1Driver={car1Driver} car2Driver={car2Driver} onUpdateWeekend={onUpdateWeekend} onSendQualifyingCarOut={onSendQualifyingCarOut} onRunQualifyingAttempt={onRunQualifyingAttempt} onAdvanceQualifyingStage={onAdvanceQualifyingStage} onRunQualifying={onRunQualifying} />;
  }
  if (weekend.phase === 'QUALIFYING') {
    return <StrategyPhaseView career={career} weekend={weekend} circuit={circuit} playerTeam={playerTeam} car1Driver={car1Driver} car2Driver={car2Driver} activeSeries={activeSeries} raceLaps={raceLaps} minFuelCapacity={minFuelCapacity} maxFuelCapacity={maxFuelCapacity} stintsCar1={stintsCar1} stintsCar2={stintsCar2} fuelKg1={fuelKg1} fuelKg2={fuelKg2} startPausedOnGrid={startPausedOnGrid} useFormationLap={useFormationLap} onSetStintsCar1={setStintsCar1} onSetStintsCar2={setStintsCar2} onSetFuelKg1={setFuelKg1} onSetFuelKg2={setFuelKg2} onSetStartPausedOnGrid={setStartPausedOnGrid} onSetUseFormationLap={setUseFormationLap} onReEnterQualifying={onEnterQualifying} onStartRace={handleStartRace} />;
  }
  if (weekend.phase === 'RACE' && weekend.liveRace) {
    return <LiveRacePhaseView career={career} weekend={weekend} live={weekend.liveRace} circuit={circuit} activeSeries={activeSeries} tickRender={tickRender} onUpdateWeekend={onUpdateWeekend} onMutateCar={mutateCar} onSimToFinish={handleSimToFinish} />;
  }
  return <PostRaceResultsView weekend={weekend} circuit={circuit} onFinalizeWeekend={onFinalizeWeekend} />;
};
