import React from 'react';
import { Lock, Wrench } from 'lucide-react';
import { ProgressionUnlocks } from '../../engine/economy';
import {
  AeroPartType,
  CareerState,
  CarPartUnit,
  PartWearWarning,
  PowertrainSupplier,
  PrivateTestFocusArea,
  PrivateTestIntensity,
  Team,
} from '../../types';
import { CarsPrivateTestPanel } from '../CarsPrivateTestPanel';
import { SpareLogisticsPanel, TrackStatsCard } from './SpareLogisticsPanel';

interface F2SpecGarageViewProps {
  career: CareerState;
  team: Team;
  ptSupplier?: PowertrainSupplier;
  unlocks: ProgressionUnlocks;
  warehouseParts: CarPartUnit[];
  wearWarnings: PartWearWarning[];
  spareFeedback: { ok: boolean; msg: string } | null;
  transitionMsg: string | null;
  onFitPart: (partId: string, carSlot: 1 | 2) => void;
  onAdvanceOrder: (partType: AeroPartType) => void;
  onEmergencyOrder: (partType: AeroPartType, carSlot?: 1 | 2) => void;
  onEarlyTransitionBid?: () => void;
  onRunPrivateTest?: (params: {
    driverId: string;
    focusArea: PrivateTestFocusArea;
    intensity: PrivateTestIntensity;
    circuitId?: string;
  }) => string | null;
  onConvertEngineeringPoints?: (params: { projectId?: string; partType?: AeroPartType }) => string | null;
}

export const F2SpecGarageView: React.FC<F2SpecGarageViewProps> = ({
  career,
  team,
  ptSupplier,
  unlocks,
  warehouseParts,
  wearWarnings,
  spareFeedback,
  transitionMsg,
  onFitPart,
  onAdvanceOrder,
  onEmergencyOrder,
  onEarlyTransitionBid,
  onRunPrivateTest,
  onConvertEngineeringPoints,
}) => {
  const canSubmitLateBid = career.currentRoundIndex >= 5 && !career.f1TransitionUnlocked;
  const emergencyCostUsd = 460_000;

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#232B3A] pb-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Spec Formula 2 Garage</h1>
          <p className="text-xs text-[#8E9BAE] mt-1">
            Dallara F2 Chassis · Engine: {ptSupplier?.name} · Streamlined Spec Rules (No Cost Cap or ATR Limits)
          </p>
        </div>
        <span className="border border-[#00E5FF]/40 bg-[#00E5FF]/10 px-3 py-1.5 text-xs font-semibold text-[#00E5FF]">
          {unlocks.stageLabel}
        </span>
      </div>

      <section className="border border-[#FFB800]/50 bg-[#141923] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex items-center gap-2 text-xs font-bold text-[#FFB800]">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>6-Slider Aero R&amp;D &amp; F1 Transition Window Unlocks at Round 6</span>
          </div>
          <p className="text-xs text-[#CBD5E1] leading-relaxed">
            Early F2 rounds use standardized spec Dallara parts so you can focus on Friday setup confidence, driver mentality, and race strategy without overwhelming sliders or Cost Cap penalties. Reach <strong>Round 6 in the F2 Top 3</strong> (currently Round {career.currentRoundIndex + 1}/{career.calendar.length}) to unlock F1 Powertrain selection, Aero Campus upgrades, and Next-Season F1 Research!
          </p>
          {transitionMsg && <div className="text-xs text-[#FF2E4C] font-semibold pt-1">{transitionMsg}</div>}
        </div>
        {canSubmitLateBid && onEarlyTransitionBid && (
          <button
            type="button"
            onClick={onEarlyTransitionBid}
            className="min-h-[42px] bg-[#FFB800] px-4 py-2 text-xs font-bold text-[#0B0E14] hover:bg-[#FFC933] whitespace-nowrap shrink-0"
          >
            Submit F1 Entry Bond ($1.50M) to Open F1 R&amp;D Now
          </button>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          <section className="border border-[#232B3A] bg-[#141923] p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-[#232B3A] pb-3">
              <div className="flex items-center gap-2">
                <Wrench className="h-4 w-4 text-[#00E5FF]" aria-hidden="true" />
                <h2 className="font-display text-xl font-semibold">Fitted F2 Car Parts (Car 1 &amp; Car 2)</h2>
              </div>
              <span className="text-xs text-[#8E9BAE]">Spec Parity · Replace Worn Parts Below 45%</span>
            </div>
            <div className="divide-y divide-[#232B3A]">
              {team.partsInventory
                .filter((p) => p.fittedToCar !== null)
                .map((p) => {
                  const spareForPart = warehouseParts.find((s) => s.partType === p.partType && s.conditionPct >= 50);
                  return (
                    <div key={p.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                      <div>
                        <div className="font-semibold text-[#F4F6F9]">Car {p.fittedToCar} · {p.specName}</div>
                        <div className="text-[#8E9BAE]">
                          {p.partType.replace('_', ' ')} · Used {p.racesUsed}/{p.minLifespanRaces} races · Spec Rating {p.actualRating}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {p.conditionPct <= 45 && spareForPart && (
                          <button
                            type="button"
                            onClick={() => onFitPart(spareForPart.id, p.fittedToCar as 1 | 2)}
                            className="min-h-[30px] border border-[#00D26A] bg-[#0B0E14] px-2.5 py-1 text-[11px] font-semibold text-[#00D26A] hover:bg-[#00D26A] hover:text-[#0B0E14]"
                          >
                            Fit Spare ({spareForPart.conditionPct}%)
                          </button>
                        )}
                        {p.conditionPct <= 45 && !spareForPart && (
                          <button
                            type="button"
                            onClick={() => onEmergencyOrder(p.partType, p.fittedToCar as 1 | 2)}
                            className="min-h-[30px] border border-[#FFB800] bg-[#0B0E14] px-2.5 py-1 text-[11px] font-semibold text-[#FFB800] hover:bg-[#FFB800] hover:text-[#0B0E14]"
                          >
                            Rush Fit (${(emergencyCostUsd / 1_000_000).toFixed(2)}M)
                          </button>
                        )}
                        <span className={`font-mono-tabular font-bold w-10 text-right ${p.conditionPct <= 32 ? 'text-[#FF2E4C]' : p.conditionPct <= 45 ? 'text-[#FFB800]' : 'text-[#00D26A]'}`}>
                          {p.conditionPct}%
                        </span>
                      </div>
                    </div>
                  );
                })}
            </div>
          </section>

          <SpareLogisticsPanel
            team={team}
            warehouseParts={warehouseParts}
            wearWarnings={wearWarnings}
            isF2
            spareFeedback={spareFeedback}
            onAdvanceOrder={onAdvanceOrder}
            onEmergencyOrder={onEmergencyOrder}
          />
        </div>

        <div className="lg:col-span-5 space-y-6">
          <TrackStatsCard team={team} isF2 />
          <CarsPrivateTestPanel
            career={career}
            onRunPrivateTest={onRunPrivateTest}
            onConvertEngineeringPoints={onConvertEngineeringPoints}
          />
          {team.activeProjects.length > 0 && (
            <section className="border border-[#232B3A] bg-[#141923] p-5 space-y-2.5 text-xs">
              <h2 className="font-display text-lg font-semibold border-b border-[#232B3A] pb-2">Incoming Spare Shipments</h2>
              {team.activeProjects.map((proj) => (
                <div key={proj.id} className="border border-[#232B3A] bg-[#0B0E14] p-2.5 flex justify-between">
                  <span className="font-semibold text-[#F4F6F9]">{proj.unitsToProduce}x {proj.specName}</span>
                  <span className="font-mono-tabular text-[#00E5FF]">{proj.daysRemaining}d left</span>
                </div>
              ))}
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
