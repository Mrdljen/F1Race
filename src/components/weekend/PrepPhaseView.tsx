import React, { useState } from 'react';
import { AlertTriangle, CloudRain, Zap } from 'lucide-react';
import { getPartWearWarnings } from '../../engine/economy';
import { TYRE_SPECS } from '../../physics';
import { AeroPartType, CareerState, Circuit, RaceWeekendState, Team, TyreCompound } from '../../types';

interface PrepPhaseViewProps {
  weekend: RaceWeekendState;
  circuit: Circuit;
  playerTeam: Team;
  activeSeries: 'GP2' | 'GP1';
  raceLaps: number;
  onDelegateWeekend: () => void;
  onBeginPractice: () => void;
  onFitPart?: (partId: string, carSlot: 1 | 2) => void;
  onOrderEmergencySpare?: (partType: AeroPartType, carSlot?: 1 | 2) => string | null;
}

export const PrepPhaseView: React.FC<PrepPhaseViewProps> = ({
  weekend,
  circuit,
  playerTeam,
  activeSeries,
  raceLaps,
  onDelegateWeekend,
  onBeginPractice,
  onFitPart,
  onOrderEmergencySpare,
}) => {
  const [prepSpareNotice, setPrepSpareNotice] = useState<string | null>(null);
  const countFresh = (sets: typeof weekend.car1Tyres, comp: TyreCompound) =>
    sets.filter((s) => s.compound === comp && s.conditionPct === 100).length;
  const wearWarnings = getPartWearWarnings(playerTeam);
  const warehouseSpares = playerTeam.partsInventory.filter((p) => p.fittedToCar === null && p.conditionPct >= 50);

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#232B3A] pb-4">
        <div>
          <div className="text-xs text-[#00E5FF] font-mono-tabular">
            Round {weekend.roundIndex + 1} · {circuit.location}, {circuit.countryCode}{' '}
            {circuit.isSprintWeekend ? '· Sprint Format' : ''}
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
            onClick={onBeginPractice}
            className="min-h-[44px] bg-[#00D26A] px-5 py-2 text-sm font-bold text-[#0B0E14] hover:bg-[#00E575] whitespace-nowrap"
          >
            Begin Practice &amp; Setup
          </button>
        </div>
      </div>

      {wearWarnings.length > 0 && (
        <section className="border border-[#FFB800]/70 bg-[#141923] p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-[#FFB800]">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              <span>Chief Mechanic Pre-Weekend Part Alert ({wearWarnings.length} Worn / Low Spares)</span>
            </div>
            <span className="text-[#8E9BAE]">Parts &lt;25% carry heavy mid-race breakage risk</span>
          </div>
          {prepSpareNotice && (
            <div className="border border-[#00D26A] bg-[#00D26A]/10 px-3 py-2 text-[#00D26A]">{prepSpareNotice}</div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {wearWarnings.map((w) => {
              const spare = warehouseSpares.find((s) => s.partType === w.partType);
              return (
                <div
                  key={w.partId}
                  className={`border p-3 flex items-center justify-between gap-2 ${
                    w.severity === 'CRITICAL' ? 'border-[#FF2E4C]/60 bg-[#FF2E4C]/10' : 'border-[#232B3A] bg-[#0B0E14]'
                  }`}
                >
                  <div>
                    <div className="font-semibold text-[#F4F6F9]">
                      Car {w.carSlot} · {w.specName} ({w.conditionPct}%)
                    </div>
                    <div className="text-[#CBD5E1]">
                      ~{w.racesLeft} races left · {w.sparesInStock} warehouse spares
                    </div>
                  </div>
                  {spare && onFitPart ? (
                    <button
                      type="button"
                      onClick={() => {
                        onFitPart(spare.id, w.carSlot);
                        setPrepSpareNotice(`Fitted spare ${spare.specName} onto Car ${w.carSlot}.`);
                      }}
                      className="min-h-[32px] border border-[#00D26A] bg-[#0B0E14] px-2.5 py-1 text-[11px] font-semibold text-[#00D26A] hover:bg-[#00D26A] hover:text-[#0B0E14]"
                    >
                      Fit Spare
                    </button>
                  ) : onOrderEmergencySpare ? (
                    <button
                      type="button"
                      onClick={() => {
                        const err = onOrderEmergencySpare(w.partType, w.carSlot);
                        setPrepSpareNotice(
                          err ?? `Emergency Trackside ${w.partType.replace('_', ' ')} rushed & fitted to Car ${w.carSlot}!`
                        );
                      }}
                      className="min-h-[32px] border border-[#FFB800] bg-[#0B0E14] px-2.5 py-1 text-[11px] font-semibold text-[#FFB800] hover:bg-[#FFB800] hover:text-[#0B0E14] flex items-center gap-1"
                    >
                      <Zap className="h-3 w-3" aria-hidden="true" />
                      <span>Rush Fit ({activeSeries === 'GP2' ? '$0.46M' : '$1.05M'})</span>
                    </button>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="border border-[#232B3A] bg-[#141923] p-5 space-y-3 text-xs">
          <h2 className="font-display text-xl font-semibold border-b border-[#232B3A] pb-2">Circuit Telemetry Profile</h2>
          <div className="flex justify-between py-1">
            <span className="text-[#8E9BAE]">Race Distance</span>
            <span className="font-mono-tabular font-semibold">
              {raceLaps} laps ({circuit.lapLengthKm} km){activeSeries === 'GP2' ? ' · F2 Feature' : ''}
            </span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-[#8E9BAE]">Pit Lane Loss</span>
            <span className="font-mono-tabular font-semibold">{circuit.pitLaneLossSec}s (+~3s box stop)</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-[#8E9BAE]">Downforce Demand</span>
            <span className="font-semibold">{circuit.downforceDemand}</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-[#8E9BAE]">Tyre Stress</span>
            <span className="font-semibold">{circuit.tyreStress}</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-[#8E9BAE]">Overtake Difficulty</span>
            <span className="font-semibold">{circuit.overtakeDifficulty}</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-[#8E9BAE]">Stored Circuit Telemetry</span>
            <span className="font-mono-tabular text-[#00E5FF] font-bold">{circuit.telemetryKnowledgePct}%</span>
          </div>
        </section>

        <section className="border border-[#232B3A] bg-[#141923] p-5 space-y-3 text-xs">
          <div className="flex items-center gap-2 border-b border-[#232B3A] pb-2">
            <CloudRain className="h-4 w-4 text-[#00E5FF]" aria-hidden="true" />
            <h2 className="font-display text-xl font-semibold">Weather Radar &amp; Surface</h2>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-[#8E9BAE]">Condition</span>
            <span className="font-bold text-[#F4F6F9]">{weekend.weatherCondition}</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-[#8E9BAE]">Track / Air Temp</span>
            <span className="font-mono-tabular">
              {weekend.trackTempC}°C / {weekend.airTempC}°C
            </span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-[#8E9BAE]">Water Depth</span>
            <span className="font-mono-tabular">{weekend.trackWaterDepthMm.toFixed(1)} mm</span>
          </div>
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
              <span className="font-semibold" style={{ color: TYRE_SPECS[c].color }}>
                {TYRE_SPECS[c].label}
              </span>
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
};
