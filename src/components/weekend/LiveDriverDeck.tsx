import React from 'react';
import { Bot, Info, Thermometer } from 'lucide-react';
import {
  calculateRaceFuelForecast,
  estimateTyreLife,
  FUEL_MODE_MODIFIERS,
  PACE_MODE_MODIFIERS,
  TYRE_SPECS,
} from '../../physics';
import { Circuit, Driver, ErsMode, FuelMode, LiveCarState, PaceMode, Team, TyreCompound } from '../../types';
import { getTempLabel } from '../../ui';

interface LiveDriverDeckProps {
  car: LiveCarState;
  totalLaps: number;
  circuit: Circuit;
  activeSeries: 'GP2' | 'GP1';
  wearMultiplier: number;
  driverObj?: Driver;
  teamObj?: Team;
  onMutateCar: (carId: string, fn: (car: LiveCarState, totalLaps: number) => void) => void;
}

const ORDERS_CFG = [
  { ordKey: 'holdPosition' as const, ordLabel: 'Hold', tip: 'Hold Position: driver holds behind car ahead and saves battery/tyres instead of overtaking.' },
  { ordKey: 'dontFightTeammate' as const, ordLabel: 'No Fight', tip: 'No Fight: yield smoothly when teammate attacks rather than losing time battling wheel-to-wheel.' },
  { ordKey: 'cleanAir' as const, ordLabel: 'Clean Air', tip: 'Clean Air: drop ~1.8s out of dirty air wake to cool overheating tyres & save fuel.' },
];

export const LiveDriverDeck: React.FC<LiveDriverDeckProps> = ({
  car,
  totalLaps,
  circuit,
  activeSeries,
  wearMultiplier,
  driverObj,
  teamObj,
  onMutateCar,
}) => {
  const tempState = getTempLabel(car.tyreCarcassTempC, car.tyreCompound);
  const spec = TYRE_SPECS[car.tyreCompound];
  const tyreLife = estimateTyreLife(car.tyreCompound, car.tyreWearPct, car.paceMode, circuit, teamObj, driverObj, car.tyreCarcassTempC, wearMultiplier, activeSeries);
  const lapsRemaining = Math.max(0, totalLaps - car.lap + (1 - (car.splineProgress % 1)));
  const fuelForecast = calculateRaceFuelForecast(car.fuelRemainingKg, car.fuelMode, lapsRemaining, car.orders.cleanAir);
  const isManualBoxing = car.pitPlannedLap !== null && car.pitPlannedLap <= car.lap + 1 && !car.pitWallAiEnabled;

  return (
    <section className="border border-[#232B3A] bg-[#141923] p-3 space-y-2.5" aria-label={`Car ${car.carSlot} Control Deck`}>
      <div className="flex items-center justify-between gap-2 border-b border-[#232B3A] pb-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="h-6 w-1.5 shrink-0" style={{ backgroundColor: car.teamColor }} />
          <div className="min-w-0">
            <div className="text-sm font-bold text-[#F4F6F9] truncate flex items-center gap-2">
              <span>P{car.position} · {car.driverName} ({car.driverCode})</span>
              {car.drsActive && <span className="bg-[#00E5FF] text-[#0B0E14] px-1.5 py-0.5 text-[10px] font-mono-tabular font-bold">DRS OPEN {car.speedKph} km/h</span>}
              {!car.drsActive && car.inDrsRange && <span className="border border-[#00E5FF]/60 text-[#00E5FF] px-1.5 py-0.5 text-[10px] font-mono-tabular">IN DRS (&lt;1.0s)</span>}
            </div>
            <div className="text-[11px] text-[#8E9BAE]">
              Car {car.carSlot} · Stops: {car.pitStops} ·{' '}
              {car.pitPlannedLap !== null ? `Planned Box: L${car.pitPlannedLap} → ${TYRE_SPECS[car.pitRequestedCompound].short}` : 'Final Stint to Finish'}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onMutateCar(car.carId, (c) => (c.pitWallAiEnabled = !c.pitWallAiEnabled))}
          className={`min-h-[34px] px-2.5 py-1 text-[11px] font-bold border flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
            car.pitWallAiEnabled ? 'border-[#00E5FF] bg-[#00E5FF] text-[#0B0E14]' : 'border-[#232B3A] bg-[#0B0E14] text-[#8E9BAE] hover:text-[#F4F6F9]'
          }`}
        >
          <Bot className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Pit Wall AI: {car.pitWallAiEnabled ? 'AUTO' : 'OFF'}</span>
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <div className="border border-[#232B3A] bg-[#0B0E14] p-2">
          <div className="text-[10px] text-[#8E9BAE] flex justify-between">
            <span>Tyre ({spec.label})</span>
            <span className="font-mono-tabular">{tyreLife.wearPerLapPct.toFixed(1)}%/L</span>
          </div>
          <div className={`font-mono-tabular font-bold ${car.tyreWearPct < 22 ? 'text-[#FF2E4C]' : 'text-[#F4F6F9]'}`}>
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
          <div className={`font-mono-tabular font-bold ${tempState.colorClass}`}>{Math.round(car.tyreSurfaceTempC)}° / {Math.round(car.tyreCarcassTempC)}°</div>
          <div className={`text-[10px] font-semibold ${tempState.colorClass}`}>{tempState.text}</div>
        </div>

        <div className="border border-[#232B3A] bg-[#0B0E14] p-2">
          <div className="text-[10px] text-[#8E9BAE] flex justify-between">
            <span>Fuel Tank</span>
            <span className="font-mono-tabular">{fuelForecast.burnPerLapKg.toFixed(2)}kg/L</span>
          </div>
          <div className="font-mono-tabular font-bold text-[#F4F6F9]">{car.fuelRemainingKg.toFixed(1)} kg ({fuelForecast.fuelLapsRange.toFixed(1)}L)</div>
          <div className={`text-[10px] font-mono-tabular font-bold ${fuelForecast.projectedDeltaLaps < 0 ? 'text-[#FF2E4C]' : 'text-[#00D26A]'}`}>
            Delta: {fuelForecast.projectedDeltaLaps >= 0 ? '+' : ''}{fuelForecast.projectedDeltaLaps.toFixed(1)} L
          </div>
        </div>

        <div className="border border-[#232B3A] bg-[#0B0E14] p-2">
          <div className="text-[10px] text-[#8E9BAE]">ERS (4.0 MJ)</div>
          <div className="font-mono-tabular font-bold text-[#00E5FF]">{Math.round(car.ersChargePct)}%</div>
          <div className="text-[10px] text-[#8E9BAE] font-mono-tabular">{car.ersMode} · {car.speedKph} kph</div>
        </div>
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-[11px] text-[#8E9BAE]">
          <span>Tyre Pace</span>
          <span className="font-mono-tabular text-[#CBD5E1]">
            {PACE_MODE_MODIFIERS[car.paceMode].lapDeltaSec >= 0 ? '+' : ''}{PACE_MODE_MODIFIERS[car.paceMode].lapDeltaSec.toFixed(2)}s/L · {Math.round(PACE_MODE_MODIFIERS[car.paceMode].wearMult * 100)}% wear rate
          </span>
        </div>
        <div className="grid grid-cols-5 gap-1">
          {(['CONSERVE', 'LIGHT', 'STANDARD', 'AGGRESSIVE', 'ATTACK'] as PaceMode[]).map((pm) => (
            <button key={pm} type="button" onClick={() => onMutateCar(car.carId, (c) => (c.paceMode = pm))} className={`min-h-[34px] text-[11px] font-semibold border transition-colors truncate px-1 ${car.paceMode === pm ? 'border-[#00D26A] bg-[#00D26A] text-[#0B0E14]' : 'border-[#232B3A] bg-[#0B0E14] text-[#CBD5E1] hover:border-[#3A465E]'}`}>
              {pm.slice(0, 1) + pm.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] text-[#8E9BAE]">
            <span>Fuel Mode</span>
            <span className="font-mono-tabular text-[#FFB800]">
              {FUEL_MODE_MODIFIERS[car.fuelMode].lapDeltaSec >= 0 ? '+' : ''}{FUEL_MODE_MODIFIERS[car.fuelMode].lapDeltaSec.toFixed(2)}s/L
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {(['CONSERVE', 'BALANCED', 'PUSH'] as FuelMode[]).map((fm) => (
              <button key={fm} type="button" onClick={() => onMutateCar(car.carId, (c) => (c.fuelMode = fm))} className={`min-h-[32px] text-[11px] font-semibold border ${car.fuelMode === fm ? 'border-[#FFB800] bg-[#FFB800] text-[#0B0E14]' : 'border-[#232B3A] bg-[#0B0E14] text-[#CBD5E1]'}`}>
                {fm.slice(0, 1) + fm.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <span className="text-[11px] text-[#8E9BAE]">ERS Deployment</span>
          <div className="grid grid-cols-4 gap-1">
            {(['HARVEST', 'NEUTRAL', 'DEPLOY', 'TOP_UP'] as ErsMode[]).map((em) => (
              <button key={em} type="button" onClick={() => onMutateCar(car.carId, (c) => (c.ersMode = em))} className={`min-h-[32px] text-[10px] font-semibold border px-0.5 ${car.ersMode === em ? 'border-[#00E5FF] bg-[#00E5FF] text-[#0B0E14]' : 'border-[#232B3A] bg-[#0B0E14] text-[#CBD5E1]'}`}>
                {em === 'TOP_UP' ? 'TopUp' : em.slice(0, 1) + em.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-2 pt-1.5 border-t border-[#232B3A]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {ORDERS_CFG.map(({ ordKey, ordLabel, tip }) => (
              <button key={ordKey} type="button" title={tip} onClick={() => onMutateCar(car.carId, (c) => (c.orders[ordKey] = !c.orders[ordKey]))} className={`min-h-[32px] px-2.5 py-1 text-[11px] font-medium border ${car.orders[ordKey] ? 'border-[#FFB800] bg-[#FFB800]/15 text-[#FFB800]' : 'border-[#232B3A] bg-[#0B0E14] text-[#8E9BAE] hover:text-[#F4F6F9]'}`}>
                {ordLabel}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <select
              value={car.pitRequestedCompound}
              onChange={(e) => onMutateCar(car.carId, (c) => { c.pitRequestedCompound = e.target.value as TyreCompound; c.pitRequestedSetId = undefined; })}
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
              onClick={() => onMutateCar(car.carId, (c) => {
                if (c.pitBoxApprovedLap === c.lap && c.pitPlannedLap === c.lap) {
                  const nextIdx = c.currentStintIndex ?? 0;
                  c.pitPlannedLap = c.plannedStints && nextIdx < c.plannedStints.length - 1 ? c.plannedStints[nextIdx].endLap : null;
                  c.pitBoxApprovedLap = null;
                } else {
                  c.pitPlannedLap = c.lap; c.pitBoxApprovedLap = c.lap; c.pendingPitPrompt = null;
                }
              })}
              className={`min-h-[34px] px-3 py-1 text-xs font-bold whitespace-nowrap ${car.pitPlannedLap === car.lap ? 'bg-[#FFB800] text-[#0B0E14]' : isManualBoxing ? 'bg-[#FF2E4C] text-white' : 'bg-[#FF2E4C] text-white hover:bg-[#E11D48]'}`}
            >
              {car.pitPlannedLap === car.lap ? 'Boxing This Lap (Cancel)' : 'Box This Lap'}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-[10px] text-[#8E9BAE]">
          <Info className="h-3 w-3 shrink-0 text-[#00E5FF]" aria-hidden="true" />
          <span><strong>Hold</strong>: No overtakes · <strong>No Fight</strong>: Let teammate pass · <strong>Clean Air</strong>: Drop wake to cool tyres &amp; save fuel</span>
        </div>
      </div>
    </section>
  );
};
