import React from 'react';
import { Building2, Lock, Wrench } from 'lucide-react';
import { ProgressionUnlocks } from '../../engine/economy';
import { FacilityCategory, Team } from '../../types';

interface FacilitiesCampusViewProps {
  team: Team;
  unlocks: ProgressionUnlocks;
  onUpgradeFacility: (facilityId: string) => void;
  onRefurbishFacility: (facilityId: string) => void;
}

export const FacilitiesCampusView: React.FC<FacilitiesCampusViewProps> = ({
  team,
  unlocks,
  onUpgradeFacility,
  onRefurbishFacility,
}) => {
  const categories: { id: FacilityCategory; title: string; unlocked: boolean; unlockHint: string }[] = [
    { id: 'STAFF_DRIVERS', title: 'Staff & Drivers Facilities (3)', unlocked: unlocks.canAccessFacilitiesOps, unlockHint: 'Unlocks at Round 3' },
    { id: 'OPS_REVENUE', title: 'Operations & Revenue Facilities (6)', unlocked: unlocks.canAccessFacilitiesOps, unlockHint: 'Unlocks at Round 3' },
    { id: 'CAR_DEV', title: 'Car Development & F1 Aero Campus (6)', unlocked: unlocks.canAccessFacilitiesAero, unlockHint: 'Unlocks at Round 6 (F1 Transition)' },
  ];

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6 space-y-6">
      <div className="border-b border-[#232B3A] pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="font-display text-3xl font-bold">Headquarters Campus (15 Facilities)</h1>
          <p className="text-xs text-[#8E9BAE] mt-1">
            Keep Wind Tunnel &amp; CFD condition above 75% to preserve CFD-to-track correlation accuracy.
          </p>
        </div>
        <span className="font-mono-tabular text-sm font-semibold text-[#00D26A]">
          Cash: ${(team.cashUsd / 1_000_000).toFixed(2)}M
        </span>
      </div>

      {!unlocks.canAccessFacilitiesOps && (
        <section className="border border-[#FFB800]/50 bg-[#141923] p-5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#FFB800]">
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span>HQ Facilities Unlock Progressively (Operations at Round 3 · Aero Campus at Round 6)</span>
          </div>
          <p className="text-xs text-[#CBD5E1] leading-relaxed">
            In Stage 1 (Rounds 1–2), upgrades are locked so you don&apos;t accidentally spend your F2 operating cash before Race Day. Driver &amp; Operations buildings unlock at <strong>Round 3</strong>, and the F1 Aero R&amp;D Campus opens at <strong>Round 6</strong>.
          </p>
        </section>
      )}

      {categories.map((cat) => {
        const list = team.facilities.filter((f) => f.category === cat.id);
        return (
          <section key={cat.id} className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-[#00E5FF]" aria-hidden="true" />
                <h2 className="font-display text-xl font-semibold">{cat.title}</h2>
              </div>
              {!cat.unlocked && (
                <span className="flex items-center gap-1 text-xs font-semibold text-[#FFB800]">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{cat.unlockHint}</span>
                </span>
              )}
            </div>
            <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 ${!cat.unlocked ? 'opacity-65' : ''}`}>
              {list.map((fac) => (
                <div key={fac.id} className="border border-[#232B3A] bg-[#141923] p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-semibold text-[#F4F6F9]">{fac.name}</h3>
                      <span className="font-mono-tabular text-xs font-bold text-[#00E5FF]">LVL {fac.level}/{fac.maxLevel}</span>
                    </div>
                    <p className="text-xs text-[#8E9BAE] leading-relaxed">{fac.effectSummary}</p>
                  </div>

                  <div className="space-y-2.5 pt-2 border-t border-[#232B3A]">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#8E9BAE]">Condition</span>
                      <span className={`font-mono-tabular font-semibold ${fac.conditionPct < 70 ? 'text-[#FFB800]' : 'text-[#00D26A]'}`}>
                        {fac.conditionPct}%
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={!cat.unlocked || fac.conditionPct >= 98}
                        onClick={() => onRefurbishFacility(fac.id)}
                        className="flex-1 min-h-[36px] border border-[#232B3A] bg-[#0B0E14] px-2.5 py-1.5 text-xs font-medium text-[#CBD5E1] hover:border-[#00E5FF] disabled:opacity-40 flex items-center justify-center gap-1"
                      >
                        <Wrench className="h-3 w-3" aria-hidden="true" />
                        <span>Refurbish ($350k)</span>
                      </button>
                      <button
                        type="button"
                        disabled={!cat.unlocked || fac.level >= fac.maxLevel || fac.upgradeDaysRemaining > 0}
                        onClick={() => onUpgradeFacility(fac.id)}
                        className="flex-1 min-h-[36px] bg-[#00E5FF] px-2.5 py-1.5 text-xs font-bold text-[#0B0E14] hover:bg-[#33ECFF] disabled:opacity-40"
                      >
                        {!cat.unlocked
                          ? cat.unlockHint
                          : fac.upgradeDaysRemaining > 0
                            ? `Building (${fac.upgradeDaysRemaining}d)`
                            : fac.level >= fac.maxLevel
                              ? 'Max Level'
                              : `Upgrade ($${(fac.upgradeCostUsd / 1_000_000).toFixed(1)}M)`}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
};
