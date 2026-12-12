import React, { useState } from 'react';
import { Flag, Fuel } from 'lucide-react';
import {
  buildStrategyPresets,
  calculateRaceFuelForecast,
  evaluateStrategyPlan,
  TYRE_SPECS,
} from '../../physics';
import { CareerState, Circuit, Driver, PlannedStint, RaceWeekendState, Team, TyreCompound } from '../../types';
import { formatLapTime, formatRaceDuration, normalizeStintLaps } from '../../ui';
import { StrategyTimelinePanel } from './StrategyTimelinePanel';

interface StrategyPhaseViewProps {
  career: CareerState;
  weekend: RaceWeekendState;
  circuit: Circuit;
  playerTeam: Team;
  car1Driver?: Driver;
  car2Driver?: Driver;
  activeSeries: 'GP2' | 'GP1';
  raceLaps: number;
  minFuelCapacity: number;
  maxFuelCapacity: number;
  stintsCar1: PlannedStint[];
  stintsCar2: PlannedStint[];
  fuelKg1: number;
  fuelKg2: number;
  startPausedOnGrid: boolean;
  useFormationLap: boolean;
  onSetStintsCar1: (s: PlannedStint[]) => void;
  onSetStintsCar2: (s: PlannedStint[]) => void;
  onSetFuelKg1: (kg: number) => void;
  onSetFuelKg2: (kg: number) => void;
  onSetStartPausedOnGrid: (v: boolean) => void;
  onSetUseFormationLap: (v: boolean) => void;
  onReEnterQualifying: () => void;
  onStartRace: () => void;
}

export const StrategyPhaseView: React.FC<StrategyPhaseViewProps> = ({
  career,
  weekend,
  circuit,
  playerTeam,
  car1Driver,
  car2Driver,
  activeSeries,
  raceLaps,
  minFuelCapacity,
  maxFuelCapacity,
  stintsCar1,
  stintsCar2,
  fuelKg1,
  fuelKg2,
  startPausedOnGrid,
  useFormationLap,
  onSetStintsCar1,
  onSetStintsCar2,
  onSetFuelKg1,
  onSetFuelKg2,
  onSetStartPausedOnGrid,
  onSetUseFormationLap,
  onReEnterQualifying,
  onStartRace,
}) => {
  const [strategyCar, setStrategyCar] = useState<1 | 2>(1);
  const activeStints = strategyCar === 1 ? stintsCar1 : stintsCar2;
  const setActiveStints = strategyCar === 1 ? onSetStintsCar1 : onSetStintsCar2;
  const activeFuel = strategyCar === 1 ? fuelKg1 : fuelKg2;
  const setActiveFuel = strategyCar === 1 ? onSetFuelKg1 : onSetFuelKg2;
  const activeDrv = strategyCar === 1 ? car1Driver : car2Driver;
  const activeTyrePool = strategyCar === 1 ? weekend.car1Tyres : weekend.car2Tyres;

  const getStintSet = (stint: PlannedStint) =>
    (stint.tyreSetId ? activeTyrePool.find((ts) => ts.id === stint.tyreSetId) : undefined) ??
    activeTyrePool.filter((ts) => ts.compound === stint.compound).sort((a, b) => b.conditionPct - a.conditionPct)[0];

  const startWearByStint = activeStints.map((s) => getStintSet(s)?.conditionPct ?? 100);
  const presets = buildStrategyPresets(raceLaps, weekend.weatherCondition, circuit, playerTeam, activeDrv, career.tuning.tyre_wear_multiplier, activeFuel, activeTyrePool, activeSeries);
  const currentEval = evaluateStrategyPlan(activeStints, raceLaps, circuit, playerTeam, activeDrv, career.tuning.tyre_wear_multiplier, activeFuel, career.tuning.fuel_mass_penalty_sec_per_kg, startWearByStint, activeSeries);
  const baselineTimeSec = presets[0]?.predictedRaceTimeSec ?? currentEval.predictedRaceTimeSec;
  const timeDeltaVsBestPreset = Number((currentEval.predictedRaceTimeSec - baselineTimeSec).toFixed(1));
  const fuelForecast = calculateRaceFuelForecast(activeFuel, 'BALANCED', raceLaps, false);

  const updateStintSetOrCompound = (idx: number, setIdOrCompound: string) => {
    const matchedSet = activeTyrePool.find((ts) => ts.id === setIdOrCompound);
    const next = activeStints.map((s, i) =>
      i === idx
        ? matchedSet
          ? { ...s, compound: matchedSet.compound, tyreSetId: matchedSet.id }
          : { ...s, compound: setIdOrCompound as TyreCompound, tyreSetId: undefined }
        : s
    );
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
    setActiveStints(normalizeStintLaps([...activeStints.slice(0, -1), { ...last, endLap: splitLap }, { compound: nextCompound, startLap: splitLap + 1, endLap: raceLaps }], raceLaps));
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
            Build each driver&apos;s stint plan, conserved tyre sets, pit windows, and race fuel load.
          </p>
        </div>
        <button
          type="button"
          onClick={onReEnterQualifying}
          className="min-h-[40px] border border-[#232B3A] bg-[#141923] px-3 py-2 text-xs text-[#CBD5E1] hover:border-[#00E5FF]"
        >
          View / Re-Run Qualifying
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-4 border border-[#232B3A] bg-[#141923]">
          <div className="border-b border-[#232B3A] px-4 py-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Starting Grid</h2>
            <span className="text-[11px] text-[#8E9BAE]">{weekend.weatherCondition}</span>
          </div>
          <div className="divide-y divide-[#232B3A] max-h-[540px] overflow-y-auto text-xs">
            {weekend.qualifyingResults.map((r) => (
              <div key={r.driverId} className={`px-3.5 py-2 flex items-center justify-between gap-2 ${r.isPlayer ? 'bg-[#00E5FF]/10' : ''}`}>
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-mono-tabular font-bold w-6 text-[#8E9BAE]">P{r.gridPosition}</span>
                  <span className="h-3.5 w-1 shrink-0" style={{ backgroundColor: r.teamColor }} />
                  <span className="font-semibold text-[#F4F6F9] truncate">{r.driverCode}</span>
                  <span className="text-[#8E9BAE] truncate">{r.teamCode}</span>
                </div>
                <div className="font-mono-tabular text-[#CBD5E1] shrink-0">
                  {formatLapTime(r.q3Time ?? r.q2Time ?? r.q1Time ?? r.bestQualiTime ?? null)}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-8 border border-[#232B3A] bg-[#141923] p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#232B3A] pb-3">
            <div className="flex border border-[#232B3A] bg-[#0B0E14] p-1">
              <button type="button" onClick={() => setStrategyCar(1)} className={`min-h-[36px] px-3.5 py-1 text-xs font-bold ${strategyCar === 1 ? 'bg-[#00E5FF] text-[#0B0E14]' : 'text-[#8E9BAE]'}`}>
                Car 1 · {car1Driver?.code} ({stintsCar1.length - 1}-Stop · {fuelKg1} kg)
              </button>
              <button type="button" onClick={() => setStrategyCar(2)} className={`min-h-[36px] px-3.5 py-1 text-xs font-bold ${strategyCar === 2 ? 'bg-[#00E5FF] text-[#0B0E14]' : 'text-[#8E9BAE]'}`}>
                Car 2 · {car2Driver?.code} ({stintsCar2.length - 1}-Stop · {fuelKg2} kg)
              </button>
            </div>
            <div className="text-xs font-mono-tabular text-[#CBD5E1] flex flex-wrap items-center gap-2" data-testid="strategy-predicted-time">
              <span>Predicted Total: <strong className="text-[#00D26A]">{formatRaceDuration(currentEval.predictedRaceTimeSec)}</strong></span>
              <span className={timeDeltaVsBestPreset <= 0 ? 'text-[#00D26A]' : 'text-[#FFB800]'}>
                ({timeDeltaVsBestPreset >= 0 ? `+${timeDeltaVsBestPreset.toFixed(1)}s` : `${timeDeltaVsBestPreset.toFixed(1)}s`} vs Opt A)
              </span>
              <span>· Pit Loss: <strong>{currentEval.stopsCount} stops (-{currentEval.totalPitLossSec.toFixed(1)}s)</strong></span>
            </div>
          </div>

          <div className="space-y-1.5" data-testid="strategy-tyre-inventory">
            <div className="flex items-center justify-between text-xs text-[#8E9BAE]">
              <span className="font-semibold">Remaining Tyre Sets (Conserved in Qualifying → Fresh for Race)</span>
              <span className="font-mono-tabular">
                {activeTyrePool.filter((t) => t.conditionPct === 100 && (t.compound === 'SOFT' || t.compound === 'MEDIUM' || t.compound === 'HARD')).length} Fresh Slicks Left
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {activeTyrePool.filter((t) => t.compound === 'SOFT' || t.compound === 'MEDIUM' || t.compound === 'HARD').map((ts) => {
                const isFresh = ts.conditionPct >= 99.5;
                return (
                  <span key={ts.id} className={`border px-2 py-1 font-mono-tabular text-[11px] flex items-center gap-1.5 ${isFresh ? 'border-[#232B3A] bg-[#0B0E14] text-[#F4F6F9]' : 'border-[#FFB800]/50 bg-[#FFB800]/10 text-[#FFB800]'}`}>
                    <span className="font-bold" style={{ color: TYRE_SPECS[ts.compound].color }}>{ts.id.replace('_', '#')}</span>
                    <span>{Math.round(ts.conditionPct)}%</span>
                    {ts.usedInSession && <span className="text-[10px] text-[#8E9BAE]">({ts.usedInSession})</span>}
                  </span>
                );
              })}
            </div>
          </div>

          <StrategyTimelinePanel
            strategyCar={strategyCar}
            raceLaps={raceLaps}
            activeSeries={activeSeries}
            circuit={circuit}
            playerTeam={playerTeam}
            activeDriver={activeDrv}
            activeTyrePool={activeTyrePool}
            wearMultiplier={career.tuning.tyre_wear_multiplier}
            presets={presets}
            currentEval={currentEval}
            getStintSet={getStintSet}
            onApplyPreset={(stints) => setActiveStints(stints)}
            onAddStop={addStop}
            onRemoveStop={removeStop}
            onUpdateStintSet={updateStintSetOrCompound}
            onUpdateStintPitLap={updateStintPitLap}
          />

          <div className="border border-[#232B3A] bg-[#0B0E14] p-4 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-semibold text-[#F4F6F9]">
                <Fuel className="h-4 w-4 text-[#FFB800]" aria-hidden="true" />
                <span>Car {strategyCar} Starting Fuel Load (0.035s/kg weight penalty)</span>
              </div>
              <div className="font-mono-tabular flex flex-wrap items-center gap-3">
                <span className="text-[#F4F6F9] font-bold">{activeFuel} kg</span>
                <span className="text-[#00E5FF] font-semibold">Range: {fuelForecast.fuelLapsRange.toFixed(1)} / {raceLaps} Laps</span>
                <span className={`font-bold ${fuelForecast.projectedDeltaLaps < 0 ? 'text-[#FF2E4C]' : 'text-[#00D26A]'}`}>
                  {fuelForecast.projectedDeltaLaps >= 0 ? '+' : ''}{fuelForecast.projectedDeltaLaps.toFixed(1)} L margin
                </span>
              </div>
            </div>
            <input type="range" min={minFuelCapacity} max={maxFuelCapacity} value={activeFuel} onChange={(e) => setActiveFuel(Number(e.target.value))} aria-label={`Car ${strategyCar} Starting Fuel kg`} className="w-full accent-[#FFB800]" />
            <div className="flex flex-wrap justify-between text-[11px] text-[#8E9BAE]">
              <span>Grid Weight Penalty: +{(activeFuel * career.tuning.fuel_mass_penalty_sec_per_kg).toFixed(2)}s/lap at start</span>
              <span>{fuelForecast.projectedDeltaLaps < 0 ? 'Underfueled at Balanced burn — requires Fuel Conserve mode during the race!' : `Balanced Burn: ${fuelForecast.burnPerLapKg.toFixed(2)} kg/lap · Safe to finish`}</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[#232B3A] pt-4">
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#CBD5E1]">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={startPausedOnGrid} onChange={(e) => onSetStartPausedOnGrid(e.target.checked)} className="accent-[#00E5FF]" />
                <span>Start Paused on Grid (set opening Pace/Fuel/ERS)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={useFormationLap} onChange={(e) => onSetUseFormationLap(e.target.checked)} className="accent-[#00E5FF]" />
                <span>Formation Lap Warm-Up</span>
              </label>
            </div>

            <button type="button" onClick={onStartRace} className="min-h-[48px] bg-[#00D26A] px-6 py-3 text-sm font-bold text-[#0B0E14] hover:bg-[#00E575] flex items-center justify-center gap-2 shrink-0">
              <Flag className="h-4 w-4" aria-hidden="true" />
              <span>Start {activeSeries === 'GP2' ? 'F2 Feature Race' : 'Grand Prix'} ({raceLaps} Laps)</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
