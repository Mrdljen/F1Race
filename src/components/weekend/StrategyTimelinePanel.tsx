import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { estimateTyreLife, evaluateStrategyPlan, TYRE_SPECS } from '../../physics';
import { Circuit, Driver, PlannedStint, Team, TyreSet } from '../../types';
import { formatRaceDuration } from '../../ui';

interface StrategyTimelinePanelProps {
  strategyCar: 1 | 2;
  raceLaps: number;
  activeSeries: 'GP2' | 'GP1';
  circuit: Circuit;
  playerTeam: Team;
  activeDriver?: Driver;
  activeTyrePool: TyreSet[];
  wearMultiplier: number;
  presets: Array<{ id: string; name: string; tag: string; stints: PlannedStint[]; predictedRaceTimeSec: number; cliffWarning: boolean }>;
  currentEval: ReturnType<typeof evaluateStrategyPlan>;
  getStintSet: (stint: PlannedStint) => TyreSet | undefined;
  onApplyPreset: (stints: PlannedStint[]) => void;
  onAddStop: () => void;
  onRemoveStop: () => void;
  onUpdateStintSet: (idx: number, setIdOrCompound: string) => void;
  onUpdateStintPitLap: (idx: number, newEndLap: number) => void;
}

export const StrategyTimelinePanel: React.FC<StrategyTimelinePanelProps> = ({
  strategyCar,
  raceLaps,
  activeSeries,
  circuit,
  playerTeam,
  activeDriver,
  activeTyrePool,
  wearMultiplier,
  presets,
  currentEval,
  getStintSet,
  onApplyPreset,
  onAddStop,
  onRemoveStop,
  onUpdateStintSet,
  onUpdateStintPitLap,
}) => (
  <>
    <div className="space-y-2">
      <div className="text-xs font-semibold text-[#8E9BAE]">Engineer Recommended Strategies (Click to Apply)</div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        {presets.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onApplyPreset(p.stints.map((s) => ({ ...s })))}
            className="border border-[#232B3A] bg-[#0B0E14] p-3 text-left hover:border-[#00E5FF] transition-colors space-y-1.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#F4F6F9]">{p.name}</span>
              <span className="font-mono-tabular text-[11px] text-[#00D26A]">{formatRaceDuration(p.predictedRaceTimeSec)}</span>
            </div>
            <div className="text-[11px] text-[#8E9BAE]">
              {p.tag} · {p.cliffWarning ? <span className="text-[#FFB800]">Cliff Risk (&lt;20%)</span> : 'Healthy Stints'}
            </div>
          </button>
        ))}
      </div>
    </div>

    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-[#F4F6F9]">Stint Timeline ({raceLaps} Laps)</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRemoveStop}
            disabled={currentEval.stintEvaluations.length <= 1}
            className="min-h-[28px] border border-[#232B3A] bg-[#0B0E14] px-2.5 text-[11px] text-[#CBD5E1] disabled:opacity-40 flex items-center gap-1"
          >
            <Trash2 className="h-3 w-3" /> Remove Stop
          </button>
          <button
            type="button"
            onClick={onAddStop}
            disabled={currentEval.stintEvaluations.length >= 4}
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
                {spec.short} ({ev.startWearPct}%) · {ev.laps}L
              </span>
              <span className={`font-mono-tabular text-[10px] ${ev.hitsCliff ? 'text-[#FF2E4C]' : 'text-[#8E9BAE]'}`}>
                L{ev.stint.startLap}–{ev.stint.endLap} ({ev.endWearPct}% left)
              </span>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
        {currentEval.stintEvaluations.map((ev, idx) => {
          const selectedSet = getStintSet(ev.stint);
          return (
            <div key={idx} className="border border-[#232B3A] bg-[#0B0E14] p-3 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#F4F6F9]">
                  Stint {idx + 1} (L{ev.stint.startLap}–L{ev.stint.endLap} · {ev.laps}L · {ev.startWearPct}% Start)
                </span>
                <span className={`font-mono-tabular font-semibold ${ev.hitsCliff ? 'text-[#FF2E4C]' : 'text-[#00D26A]'}`}>
                  End: {ev.endWearPct}%{ev.hitsCliff ? ' (<20% CLIFF!)' : ''}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 items-center">
                <select
                  value={selectedSet?.id ?? ev.stint.compound}
                  onChange={(e) => onUpdateStintSet(idx, e.target.value)}
                  aria-label={`Car ${strategyCar} Stint ${idx + 1} Compound`}
                  className="border border-[#232B3A] bg-[#141923] px-2 py-1.5 text-xs text-[#F4F6F9]"
                >
                  {activeTyrePool.map((ts) => {
                    const life = estimateTyreLife(ts.compound, ts.conditionPct, 'STANDARD', circuit, playerTeam, activeDriver, undefined, wearMultiplier, activeSeries);
                    return (
                      <option key={ts.id} value={ts.id} disabled={ts.conditionPct < 15}>
                        {ts.id.replace('_', '#')} {TYRE_SPECS[ts.compound].label} {Math.round(ts.conditionPct)}% (~{Math.round(life.lapsToCliff)}L cliff)
                      </option>
                    );
                  })}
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
                      onChange={(e) => onUpdateStintPitLap(idx, Number(e.target.value))}
                      aria-label={`Car ${strategyCar} Pit Lap ${idx + 1}`}
                      className="w-full accent-[#00E5FF]"
                    />
                  </div>
                ) : (
                  <div className="text-[11px] text-[#8E9BAE] text-right">Runs to Checkered Flag (L{raceLaps})</div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {!currentEval.twoCompoundsValid ? (
        <div className="border border-[#FFB800] bg-[#FFB800]/10 px-3 py-2 text-xs text-[#FFB800]">
          {activeSeries === 'GP1'
            ? 'F1 Regulation Alert: Dry races require at least 1 mandatory pit stop using 2 distinct dry slick compounds.'
            : 'F2 Feature Race Rule: Dry Feature Races mandate 1 pit stop switching between 2 distinct slick compounds.'}
        </div>
      ) : (
        <div className="border border-[#00D26A]/40 bg-[#00D26A]/5 px-3 py-2 text-xs text-[#00D26A]">
          {activeSeries === 'GP2'
            ? `F2 Feature Race Valid (${currentEval.stopsCount}-Stop · 2 Compounds Used). Each extra pit stop costs ~${(circuit.pitLaneLossSec + 3.5).toFixed(1)}s.`
            : `F1 Grand Prix Strategy Valid (${currentEval.stopsCount}-Stop · Full Pit Loss ~${(circuit.pitLaneLossSec + 3.5).toFixed(1)}s per stop).`}
        </div>
      )}
    </div>
  </>
);
