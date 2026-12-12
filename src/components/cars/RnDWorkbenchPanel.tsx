import React from 'react';
import { AlertCircle, CheckCircle2, Layers } from 'lucide-react';
import { AeroPartType, Team } from '../../types';
import { CAR_PART_TYPES, TrackStatsCard } from './SpareLogisticsPanel';
import { ActiveProjectsQueue } from './CarsSummaryPanels';

interface FocusProfile {
  lowSpeed: number;
  mediumSpeed: number;
  highSpeed: number;
  topSpeed: number;
  cooling: number;
  tyrePreservation: number;
}

interface RnDWorkbenchPanelProps {
  team: Team;
  isF2: boolean;
  partType: AeroPartType;
  mode: 'DESIGN' | 'RESEARCH' | 'MANUFACTURE';
  pace: 'NORMAL' | 'INTENSE' | 'RUSHED';
  engineersAssigned: number;
  effectiveWindTunnelHours: number;
  effectiveCfdUnits: number;
  weightReductionKg: number;
  unitsToProduce: number;
  focusProfile: FocusProfile;
  estimatedCost: number;
  hasDiminishingPenalty: boolean;
  showDiminishingWarning: boolean;
  errorMsg: string | null;
  successMsg: string | null;
  onChangePartType: (pt: AeroPartType) => void;
  onChangeMode: (m: 'DESIGN' | 'RESEARCH' | 'MANUFACTURE') => void;
  onChangePace: (p: 'NORMAL' | 'INTENSE' | 'RUSHED') => void;
  onChangeEngineers: (n: number) => void;
  onChangeWindTunnel: (n: number) => void;
  onChangeCfd: (n: number) => void;
  onChangeWeight: (n: number) => void;
  onChangeUnits: (n: number) => void;
  onChangeFocus: (f: FocusProfile) => void;
  onShiftFocus: () => void;
  onLaunchProject: () => void;
}

export const RnDWorkbenchPanel: React.FC<RnDWorkbenchPanelProps> = ({
  team,
  isF2,
  partType,
  mode,
  pace,
  engineersAssigned,
  effectiveWindTunnelHours,
  effectiveCfdUnits,
  weightReductionKg,
  unitsToProduce,
  focusProfile,
  estimatedCost,
  hasDiminishingPenalty,
  showDiminishingWarning,
  errorMsg,
  successMsg,
  onChangePartType,
  onChangeMode,
  onChangePace,
  onChangeEngineers,
  onChangeWindTunnel,
  onChangeCfd,
  onChangeWeight,
  onChangeUnits,
  onChangeFocus,
  onShiftFocus,
  onLaunchProject,
}) => (
  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
    <section className="lg:col-span-7 border border-[#232B3A] bg-[#141923] p-5 space-y-5">
      <div className="flex items-center justify-between border-b border-[#232B3A] pb-3">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-[#00E5FF]" aria-hidden="true" />
          <h2 className="font-display text-xl font-semibold">Engineering Workbench</h2>
        </div>
        {team.aeroFreezeDaysRemaining > 0 && (
          <span className="text-xs font-semibold text-[#FF2E4C]">
            Aero Freeze: {team.aeroFreezeDaysRemaining}d remaining
          </span>
        )}
      </div>

      {errorMsg && (
        <div className="border border-[#FF2E4C] bg-[#FF2E4C]/10 p-3 text-xs text-[#FF2E4C] flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && !errorMsg && (
        <div className="border border-[#00D26A] bg-[#00D26A]/10 p-3 text-xs text-[#00D26A] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{successMsg}</span>
          </span>
          {hasDiminishingPenalty && (
            <button
              type="button"
              onClick={onShiftFocus}
              className="min-h-[32px] shrink-0 border border-[#00D26A] bg-[#0B0E14] px-3 py-1 text-[11px] font-semibold text-[#00D26A] hover:bg-[#00D26A] hover:text-[#0B0E14] whitespace-nowrap"
            >
              Adjust Sliders for Next Spec
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <label className="block">
          <span className="text-xs text-[#8E9BAE]">Component</span>
          <select
            value={partType}
            onChange={(e) => onChangePartType(e.target.value as AeroPartType)}
            className="mt-1 w-full border border-[#232B3A] bg-[#0B0E14] px-3 py-2 text-sm text-[#F4F6F9]"
          >
            {CAR_PART_TYPES.map((p) => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-xs text-[#8E9BAE]">Project Mode</span>
          <select
            value={mode}
            onChange={(e) => onChangeMode(e.target.value as 'DESIGN' | 'RESEARCH' | 'MANUFACTURE')}
            className="mt-1 w-full border border-[#232B3A] bg-[#0B0E14] px-3 py-2 text-sm text-[#F4F6F9]"
          >
            {isF2 ? (
              <>
                <option value="RESEARCH">Research (Next-Season F1 Car)</option>
                <option value="DESIGN">Design (Current F2 Spec)</option>
                <option value="MANUFACTURE">Manufacture F2 Spares</option>
              </>
            ) : (
              <>
                <option value="DESIGN">Design (Current Season)</option>
                <option value="RESEARCH">Research (Next Season Base)</option>
                <option value="MANUFACTURE">Manufacture Warehouse Spares</option>
              </>
            )}
          </select>
        </label>

        <label className="block">
          <span className="text-xs text-[#8E9BAE]">Urgency / Pace</span>
          <select
            value={pace}
            onChange={(e) => onChangePace(e.target.value as 'NORMAL' | 'INTENSE' | 'RUSHED')}
            className="mt-1 w-full border border-[#232B3A] bg-[#0B0E14] px-3 py-2 text-sm text-[#F4F6F9]"
          >
            <option value="NORMAL">Normal (1.0x Cost · Standard)</option>
            <option value="INTENSE">Intense (1.5x Cost · 1.5x Expertise)</option>
            <option value="RUSHED">Rushed (2.0x Cost · Fastest)</option>
          </select>
        </label>
      </div>

      {mode !== 'MANUFACTURE' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-[#232B3A] pt-4">
            <label className="block text-xs">
              <span className="flex justify-between text-[#8E9BAE]">
                <span>Engineers</span>
                <span className="font-mono-tabular text-[#F4F6F9]">{engineersAssigned}</span>
              </span>
              <input type="range" min={1} max={6} value={engineersAssigned} onChange={(e) => onChangeEngineers(Number(e.target.value))} className="mt-2 w-full accent-[#00E5FF]" />
            </label>
            <label className="block text-xs">
              <span className="flex justify-between text-[#8E9BAE]">
                <span>Wind Tunnel Hrs</span>
                <span className="font-mono-tabular text-[#F4F6F9]">{effectiveWindTunnelHours}h</span>
              </span>
              <input type="range" min={0} max={Math.min(60, team.atrPool.windTunnelHoursRemaining)} value={effectiveWindTunnelHours} onChange={(e) => onChangeWindTunnel(Number(e.target.value))} className="mt-2 w-full accent-[#00E5FF]" />
            </label>
            <label className="block text-xs">
              <span className="flex justify-between text-[#8E9BAE]">
                <span>CFD Allocation</span>
                <span className="font-mono-tabular text-[#F4F6F9]">{effectiveCfdUnits} MAUh</span>
              </span>
              <input type="range" min={0} max={Math.min(250, team.atrPool.cfdUnitsRemaining)} step={10} value={effectiveCfdUnits} onChange={(e) => onChangeCfd(Number(e.target.value))} className="mt-2 w-full accent-[#00E5FF]" />
            </label>
          </div>

          <div className="space-y-3 border-t border-[#232B3A] pt-4">
            <label className="block text-xs">
              <span className="flex justify-between text-[#8E9BAE]">
                <span>Weight Reduction (Saves ~0.03s/lap/kg, Reduces Lifespan)</span>
                <span className="font-mono-tabular text-[#FFB800]">
                  -{weightReductionKg.toFixed(1)} kg ({Math.max(3, 6.5 - weightReductionKg * 1.8).toFixed(1)} races lifespan)
                </span>
              </span>
              <input type="range" min={0} max={1.5} step={0.1} value={weightReductionKg} onChange={(e) => onChangeWeight(Number(e.target.value))} className="mt-2 w-full accent-[#FFB800]" />
            </label>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
              {(
                [
                  { key: 'lowSpeed', label: 'Low-Speed DF' },
                  { key: 'mediumSpeed', label: 'Medium-Speed DF' },
                  { key: 'highSpeed', label: 'High-Speed DF' },
                  { key: 'topSpeed', label: 'Drag Reduction' },
                  { key: 'cooling', label: 'Cooling Airflow' },
                  { key: 'tyrePreservation', label: 'Tyre Preservation' },
                ] as const
              ).map((s) => {
                const val = focusProfile[s.key];
                const delta = (val - 50) / 10;
                const badge = val >= 60 ? { text: `+${delta.toFixed(1)}`, cls: 'text-[#00D26A]' } : val <= 40 ? { text: `${delta.toFixed(1)}`, cls: 'text-[#FFB800]' } : { text: '0.0', cls: 'text-[#8E9BAE]' };
                return (
                  <label key={s.key} className="block text-xs">
                    <span className="flex justify-between text-[#8E9BAE]">
                      <span>{s.label}</span>
                      <span className="font-mono-tabular text-[#F4F6F9]">
                        {val} <span className={`text-[10px] ${badge.cls}`}>({badge.text})</span>
                      </span>
                    </span>
                    <input
                      type="range"
                      min={20}
                      max={90}
                      step={5}
                      value={val}
                      onChange={(e) => onChangeFocus({ ...focusProfile, [s.key]: Number(e.target.value) })}
                      className="mt-1 w-full accent-[#00D26A]"
                    />
                  </label>
                );
              })}
            </div>
          </div>

          {showDiminishingWarning && (
            <div className="border border-[#FFB800] bg-[#FFB800]/10 p-3 text-xs text-[#FFB800] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span>
                Anti-Meta Notice: Repeating the exact same 6 Focus Slider values on consecutive {partType.replace('_', ' ')} designs applies -25% efficiency. Shift any slider above to restore 100% yield.
              </span>
              <button
                type="button"
                onClick={onShiftFocus}
                className="min-h-[34px] shrink-0 border border-[#FFB800] bg-[#0B0E14] px-3 py-1 font-semibold text-[#FFB800] hover:bg-[#FFB800] hover:text-[#0B0E14] whitespace-nowrap"
              >
                Vary Focus Sliders
              </button>
            </div>
          )}
        </>
      )}

      {mode === 'MANUFACTURE' && (
        <div className="border-t border-[#232B3A] pt-4 space-y-2">
          <label className="block text-xs">
            <span className="flex justify-between text-[#8E9BAE]">
              <span>Physical Units to Manufacture (Stored in Warehouse, Excluded from Cost Cap until fitted)</span>
              <span className="font-mono-tabular text-[#F4F6F9]">{unitsToProduce} units</span>
            </span>
            <input type="range" min={1} max={6} value={unitsToProduce} onChange={(e) => onChangeUnits(Number(e.target.value))} className="mt-2 w-full accent-[#00D26A]" />
          </label>
        </div>
      )}

      <div className="border-t border-[#232B3A] pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="text-xs space-y-0.5">
          <div className="text-[#8E9BAE]">
            Cash Cost: <strong className="font-mono-tabular text-[#F4F6F9]">${(estimatedCost / 1_000_000).toFixed(2)}M</strong> · Cost Cap Impact:{' '}
            <strong className="font-mono-tabular text-[#00D26A]">
              {isF2 ? '$0.00M (F2 Transition — Cap Exempt)' : mode === 'MANUFACTURE' ? '$0.00M (Warehouse Exempt)' : `+$${(estimatedCost / 1_000_000).toFixed(2)}M`}
            </strong>
          </div>
          <div className="text-[#8E9BAE]">
            {mode === 'RESEARCH' && isF2
              ? 'Completes in 10–16 days and permanently boosts your Season 2 F1 rookie chassis.'
              : 'Correlation variance revealed on track during FP1 or Private Testing.'}
          </div>
        </div>
        <button type="button" onClick={onLaunchProject} className="min-h-[44px] bg-[#00D26A] px-5 py-2.5 text-sm font-bold text-[#0B0E14] hover:bg-[#00E575] whitespace-nowrap shrink-0">
          Start {mode === 'DESIGN' ? 'Design' : mode === 'RESEARCH' ? 'Research' : 'Manufacturing'}
        </button>
      </div>
    </section>

    <div className="lg:col-span-5 space-y-6">
      <TrackStatsCard team={team} isF2={isF2} />
      <ActiveProjectsQueue team={team} />
    </div>
  </div>
);
