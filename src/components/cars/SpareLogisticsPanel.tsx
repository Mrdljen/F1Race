import React from 'react';
import { AlertTriangle, Package, Zap } from 'lucide-react';
import { AeroPartType, CarPartUnit, PartWearWarning, Team } from '../../types';

export const CAR_PART_TYPES: { id: AeroPartType; label: string }[] = [
  { id: 'CHASSIS', label: 'Chassis' },
  { id: 'FRONT_WING', label: 'Front Wing' },
  { id: 'REAR_WING', label: 'Rear Wing' },
  { id: 'SIDEPODS', label: 'Sidepods' },
  { id: 'UNDERFLOOR', label: 'Underfloor' },
  { id: 'SUSPENSION', label: 'Suspension' },
];

interface SpareLogisticsPanelProps {
  team: Team;
  warehouseParts: CarPartUnit[];
  wearWarnings: PartWearWarning[];
  isF2: boolean;
  spareFeedback: { ok: boolean; msg: string } | null;
  onAdvanceOrder: (partType: AeroPartType) => void;
  onEmergencyOrder: (partType: AeroPartType) => void;
}

export const SpareLogisticsPanel: React.FC<SpareLogisticsPanelProps> = ({
  team,
  warehouseParts,
  wearWarnings,
  isF2,
  spareFeedback,
  onAdvanceOrder,
  onEmergencyOrder,
}) => {
  const advanceBatchCostUsd = (isF2 ? 210_000 : 480_000) * 2;
  const emergencyCostUsd = isF2 ? 460_000 : 1_050_000;

  return (
    <section className="border border-[#232B3A] bg-[#141923] p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#232B3A] pb-3">
        <div className="flex items-center gap-2">
          <Package className="h-4 w-4 text-[#FFB800]" aria-hidden="true" />
          <h2 className="font-display text-xl font-semibold">Spare Logistics: Advance vs Trackside Rush</h2>
        </div>
        <span className="text-xs text-[#8E9BAE]">
          Advance (2x): ${(advanceBatchCostUsd / 1_000_000).toFixed(2)}M · {isF2 ? '8d' : '10d'} · Rush (1x Instant): ${(emergencyCostUsd / 1_000_000).toFixed(2)}M
        </span>
      </div>

      {spareFeedback && (
        <div
          className={`border p-3 text-xs ${
            spareFeedback.ok ? 'border-[#00D26A] bg-[#00D26A]/10 text-[#00D26A]' : 'border-[#FF2E4C] bg-[#FF2E4C]/10 text-[#FF2E4C]'
          }`}
        >
          {spareFeedback.msg}
        </div>
      )}

      {wearWarnings.length > 0 && (
        <div className="border border-[#FFB800]/60 bg-[#FFB800]/10 p-3 text-xs text-[#FFB800] flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            {wearWarnings.length} fitted component warning(s): parts below 25% carry severe mid-race structural failure risk. Order Advance Spares early to avoid 2.2x Trackside Emergency prices!
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
        {CAR_PART_TYPES.map((pt) => {
          const stockCount = warehouseParts.filter((s) => s.partType === pt.id && s.conditionPct >= 50).length;
          const fittedList = team.partsInventory.filter((s) => s.partType === pt.id && s.fittedToCar !== null);
          const minCond = fittedList.length > 0 ? Math.min(...fittedList.map((f) => f.conditionPct)) : 100;
          const queuedSpares = team.activeProjects.filter((pr) => pr.partType === pt.id && pr.mode === 'MANUFACTURE').length;

          return (
            <div key={pt.id} className="border border-[#232B3A] bg-[#0B0E14] p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#F4F6F9]">{pt.label}</span>
                <span className={`font-mono-tabular font-bold ${stockCount === 0 ? 'text-[#FFB800]' : 'text-[#00D26A]'}`}>
                  {stockCount} Spare{stockCount === 1 ? '' : 's'}
                </span>
              </div>
              <div className="text-[11px] text-[#8E9BAE] flex justify-between">
                <span>
                  Lowest fitted:{' '}
                  <strong className={minCond <= 32 ? 'text-[#FF2E4C]' : minCond <= 45 ? 'text-[#FFB800]' : 'text-[#CBD5E1]'}>
                    {minCond}%
                  </strong>
                </span>
                {queuedSpares > 0 && <span className="text-[#00E5FF]">In Transit ({queuedSpares})</span>}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onAdvanceOrder(pt.id)}
                  className="min-h-[32px] border border-[#00E5FF]/60 bg-[#141923] px-2 py-1 text-[11px] font-semibold text-[#00E5FF] hover:bg-[#00E5FF] hover:text-[#0B0E14]"
                >
                  Advance (2x)
                </button>
                <button
                  type="button"
                  onClick={() => onEmergencyOrder(pt.id)}
                  className="min-h-[32px] border border-[#FFB800]/60 bg-[#141923] px-2 py-1 text-[11px] font-semibold text-[#FFB800] hover:bg-[#FFB800] hover:text-[#0B0E14] flex items-center justify-center gap-1"
                >
                  <Zap className="h-3 w-3" aria-hidden="true" />
                  <span>Rush Now</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export const TrackStatsCard: React.FC<{ team: Team; isF2: boolean }> = ({ team, isF2 }) => (
  <section className="border border-[#232B3A] bg-[#141923] p-5">
    <h2 className="font-display text-xl font-semibold border-b border-[#232B3A] pb-3">
      {isF2 ? 'Spec F2 Chassis Telemetry (10 Metrics)' : '10 Track Performance Ratings'}
    </h2>
    <div className="mt-3 space-y-2.5">
      {(
        [
          ['Top Speed', team.carStats.topSpeed],
          ['Acceleration', team.carStats.acceleration],
          ['DRS Effectiveness', team.carStats.drsEffectiveness],
          ['Low-Speed Cornering (<110 km/h)', team.carStats.lowSpeedCornering],
          ['Medium-Speed Cornering', team.carStats.mediumSpeedCornering],
          ['High-Speed Cornering (>190 km/h)', team.carStats.highSpeedCornering],
          ['Dirty Air Tolerance', team.carStats.dirtyAirTolerance],
          ['Tyre Preservation', team.carStats.tyrePreservation],
          ['Engine Cooling', team.carStats.engineCooling],
          ['Brake Cooling', team.carStats.brakeCooling],
        ] as const
      ).map(([label, val]) => (
        <div key={label} className="text-xs">
          <div className="flex justify-between mb-1">
            <span className="text-[#CBD5E1]">{label}</span>
            <span className="font-mono-tabular font-semibold text-[#F4F6F9]">{val}/100</span>
          </div>
          <div className="h-1.5 bg-[#0B0E14]">
            <div className="h-full bg-[#00E5FF]" style={{ width: `${Math.min(100, val)}%` }} />
          </div>
        </div>
      ))}
    </div>
  </section>
);
