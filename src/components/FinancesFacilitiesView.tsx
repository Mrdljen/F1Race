import React from 'react';
import { Building2, DollarSign, Lock, ShieldAlert, Wrench } from 'lucide-react';
import { SPONSOR_CATALOG } from '../data/worldData';
import { evaluateCostCapStatus, getProgressionUnlocks } from '../engine/economy';
import { CareerState, FacilityCategory } from '../types/game';

interface FinancesFacilitiesViewProps {
  career: CareerState;
  mode: 'FINANCES' | 'FACILITIES';
  onToggleSponsorEngagement: (sponsorId: string) => void;
  onSignSponsor: (sponsorId: string) => void;
  onUpgradeFacility: (facilityId: string) => void;
  onRefurbishFacility: (facilityId: string) => void;
}

export const FinancesFacilitiesView: React.FC<FinancesFacilitiesViewProps> = ({
  career,
  mode,
  onToggleSponsorEngagement,
  onSignSponsor,
  onUpgradeFacility,
  onRefurbishFacility,
}) => {
  const team = career.teams.find((t) => t.id === career.playerTeamId)!;
  const unlocks = getProgressionUnlocks(career);

  if (mode === 'FINANCES') {
    const capReport = evaluateCostCapStatus({ ...team, costCap: { ...team.costCap } }, career.tuning);
    const capUsedPct = Math.min(100, Math.round((team.costCap.spentToDateUsd / team.costCap.limitUsd) * 100));
    const availableSponsors = SPONSOR_CATALOG.filter(
      (s) => s.tier === 'SECONDARY' && !team.sponsors.some((ts) => ts.id === s.id)
    );

    return (
      <div className="mx-auto max-w-6xl p-4 sm:p-6 space-y-6">
        <div className="border-b border-[#232B3A] pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-3xl font-bold">
              {unlocks.isF2 ? 'Team Finances & Commercial Sponsors' : 'Dual Financial Ledgers & Sponsorships'}
            </h1>
            <p className="text-xs text-[#8E9BAE] mt-1">
              {!unlocks.canAccessCostCap
                ? 'Formula 2 Operating Cashflow · $135M F1 Cost Cap does not apply until promotion'
                : unlocks.stage === 'F2_F1_TRANSITION'
                  ? 'F2 Cashflow + F1 Transition Prep Budget ($0 counted toward next year’s $135M Cost Cap)'
                  : `Operating Cashflow vs. WMC Cost Cap ($${(team.costCap.limitUsd / 1_000_000).toFixed(1)}M Limit · Unused Warehouse Spares Excluded)`}
            </p>
          </div>
          <span className="border border-[#232B3A] bg-[#141923] px-3 py-1.5 text-xs font-semibold text-[#00E5FF]">
            {unlocks.stageLabel}
          </span>
        </div>

        {/* Ledgers Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Ledger: Stage-Aware Cost Cap / Preview / F2 Roadmap */}
          {!unlocks.canAccessCostCap ? (
            <section className="border border-[#232B3A] bg-[#141923] p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-[#232B3A] pb-3">
                <div className="flex items-center gap-2">
                  <Lock className="h-4 w-4 text-[#FFB800]" aria-hidden="true" />
                  <h2 className="font-display text-xl font-semibold">F1 Cost Cap &amp; Transition Reserve</h2>
                </div>
                <span className="font-mono-tabular text-xs font-bold text-[#00D26A]">NO F2 CAP</span>
              </div>
              <p className="text-xs text-[#CBD5E1] leading-relaxed">
                Formula 2 teams race under standardized spec budgets—you do <strong>not</strong> have to juggle the $135M Cost Cap ledger yet.
              </p>
              <div className="border border-[#232B3A] bg-[#0B0E14] p-4 space-y-2 text-xs">
                <div className="font-semibold text-[#F4F6F9]">Upcoming Financial Milestones</div>
                <div className="text-[#8E9BAE]">
                  • <strong>Round 3:</strong> Secondary Sponsor slots &amp; HQ Operations buildings unlock.
                </div>
                <div className="text-[#8E9BAE]">
                  • <strong>Round 6:</strong> Spend spare F2 cash on Next-Gen F1 Research (exempt from next year’s cap!).
                </div>
                <div className="text-[#8E9BAE]">
                  • <strong>Formula 1:</strong> Full Dual Ledgers ($135M Cost Cap vs Operating Cash) activate.
                </div>
              </div>
            </section>
          ) : unlocks.stage === 'F2_F1_TRANSITION' ? (
            <section className="border border-[#00E5FF]/50 bg-[#141923] p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-[#232B3A] pb-3">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-[#00E5FF]" aria-hidden="true" />
                  <h2 className="font-display text-xl font-semibold">F1 Transition &amp; $135M Cost Cap Preview</h2>
                </div>
                <span className="font-mono-tabular text-xs font-bold text-[#00D26A]">CAP EXEMPT PREP</span>
              </div>
              <p className="text-xs text-[#CBD5E1] leading-relaxed">
                Cash invested during the late-F2 Transition Window funds next year’s Formula 1 chassis, powertrain commitment, and aero campus upgrades <strong>without touching Season 2’s $135.0M Cost Cap</strong>.
              </p>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="border border-[#232B3A] bg-[#0B0E14] p-3">
                  <div className="text-[#8E9BAE]">F1 Prep Committed</div>
                  <div className="font-mono-tabular text-lg font-bold text-[#00E5FF]">
                    ${((career.f1PrepBonus?.f1BudgetCommittedUsd ?? 0) / 1_000_000).toFixed(2)}M
                  </div>
                </div>
                <div className="border border-[#232B3A] bg-[#0B0E14] p-3">
                  <div className="text-[#8E9BAE]">F1 Research Completed</div>
                  <div className="font-mono-tabular text-lg font-bold text-[#00D26A]">
                    {career.f1PrepBonus?.researchProjectsCompleted ?? 0} Projects
                  </div>
                </div>
              </div>
            </section>
          ) : (
            <section className="border border-[#232B3A] bg-[#141923] p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-[#232B3A] pb-3">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-[#00E5FF]" aria-hidden="true" />
                  <h2 className="font-display text-xl font-semibold">Cost Cap Compliance Ledger</h2>
                </div>
                <span
                  className={`font-mono-tabular text-xs font-bold ${
                    capReport.status === 'COMPLIANT'
                      ? 'text-[#00D26A]'
                      : capReport.status === 'WARNING'
                        ? 'text-[#FFB800]'
                        : 'text-[#FF2E4C]'
                  }`}
                >
                  {capReport.status.replace('_', ' ')} ({capUsedPct}%)
                </span>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-[#8E9BAE]">Included Spend to Date</span>
                  <span className="font-mono-tabular font-bold text-[#F4F6F9]">
                    ${(team.costCap.spentToDateUsd / 1_000_000).toFixed(2)}M / ${(team.costCap.limitUsd / 1_000_000).toFixed(1)}M
                  </span>
                </div>
                <div className="h-2.5 w-full bg-[#0B0E14] overflow-hidden">
                  <div
                    className={`h-full ${
                      capReport.status === 'COMPLIANT'
                        ? 'bg-[#00D26A]'
                        : capReport.status === 'WARNING'
                          ? 'bg-[#FFB800]'
                          : 'bg-[#FF2E4C]'
                    }`}
                    style={{ width: `${capUsedPct}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs pt-1">
                <div className="border border-[#232B3A] bg-[#0B0E14] p-3 space-y-1.5">
                  <div className="font-semibold text-[#F4F6F9]">Included in Cost Cap</div>
                  <div className="flex justify-between text-[#8E9BAE]">
                    <span>Design &amp; Research</span>
                    <span className="font-mono-tabular text-[#CBD5E1]">
                      ${(team.costCap.breakdown.designAndResearch / 1_000_000).toFixed(2)}M
                    </span>
                  </div>
                  <div className="flex justify-between text-[#8E9BAE]">
                    <span>Fitted Parts &amp; Repairs</span>
                    <span className="font-mono-tabular text-[#CBD5E1]">
                      ${(team.costCap.breakdown.fittedPartsAndRepairs / 1_000_000).toFixed(2)}M
                    </span>
                  </div>
                  <div className="flex justify-between text-[#8E9BAE]">
                    <span>Engineers &amp; Sub-Teams</span>
                    <span className="font-mono-tabular text-[#CBD5E1]">
                      ${(team.costCap.breakdown.staffAndSubTeams / 1_000_000).toFixed(2)}M
                    </span>
                  </div>
                </div>

                <div className="border border-[#232B3A] bg-[#0B0E14] p-3 space-y-1.5">
                  <div className="font-semibold text-[#00D26A]">Excluded from Cost Cap</div>
                  <div className="flex justify-between text-[#8E9BAE]">
                    <span>Warehouse Spares</span>
                    <span className="font-mono-tabular text-[#CBD5E1]">
                      ${(team.costCap.excludedWarehouseSparesUsd / 1_000_000).toFixed(2)}M
                    </span>
                  </div>
                  <div className="flex justify-between text-[#8E9BAE]">
                    <span>Main Drivers &amp; Execs</span>
                    <span className="font-mono-tabular text-[#CBD5E1]">
                      ${(team.costCap.excludedDriverAndExecSalariesUsd / 1_000_000).toFixed(2)}M
                    </span>
                  </div>
                  <div className="flex justify-between text-[#8E9BAE]">
                    <span>Powertrain Lease</span>
                    <span className="font-mono-tabular text-[#CBD5E1]">
                      ${(team.costCap.excludedPowertrainLeaseUsd / 1_000_000).toFixed(2)}M
                    </span>
                  </div>
                </div>
              </div>

              {capReport.overspendUsd > 0 && (
                <div className="border border-[#FF2E4C] bg-[#FF2E4C]/10 p-3 text-xs text-[#FF2E4C] space-y-1">
                  <div className="font-bold">Projected Sanction ({capReport.status.replace('_', ' ')}):</div>
                  <div>
                    Fine: ${(capReport.fineUsd / 1_000_000).toFixed(2)}M · ATR Cut: {Math.round(capReport.atrCutPct * 100)}%
                    {capReport.wccPointsDeduction > 0 ? ` · -${capReport.wccPointsDeduction} WCC Pts · 60d Aero Freeze` : ''}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Ledger 2: Operating Cashflow & Monthly Burn */}
          <section className="border border-[#232B3A] bg-[#141923] p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#232B3A] pb-3">
              <div className="flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-[#00D26A]" aria-hidden="true" />
                <h2 className="font-display text-xl font-semibold">Operating Cashflow Ledger</h2>
              </div>
              <span className="font-mono-tabular text-lg font-bold text-[#F4F6F9]">
                ${(team.cashUsd / 1_000_000).toFixed(2)}M
              </span>
            </div>

            <div className="divide-y divide-[#232B3A] text-xs">
              <div className="py-2.5 flex justify-between">
                <span className="text-[#8E9BAE]">Monthly Board Budget Stipend</span>
                <span className="font-mono-tabular font-semibold text-[#00D26A]">
                  +${(team.monthlyBoardBudgetUsd / 1_000_000).toFixed(2)}M / mo
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-[#8E9BAE]">Per-Weekend Sponsor Retainers</span>
                <span className="font-mono-tabular font-semibold text-[#00D26A]">
                  +${(team.sponsors.reduce((s, sp) => s + sp.weekendRetainerUsd, 0) / 1_000_000).toFixed(2)}M / race
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-[#8E9BAE]">Monthly HQ Facility Upkeep (15 Buildings)</span>
                <span className="font-mono-tabular font-semibold text-[#FFB800]">
                  -${(team.facilities.reduce((s, f) => s + f.upkeepMonthlyUsd, 0) / 1_000_000).toFixed(2)}M / mo
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-[#8E9BAE]">Hospitality &amp; Tour Passive Revenue</span>
                <span className="font-mono-tabular font-semibold text-[#00D26A]">
                  +${(((team.facilities.find((f) => f.id === 'fac_tour')?.level ?? 1) * 250_000) / 1_000_000).toFixed(2)}M / mo
                </span>
              </div>
            </div>
          </section>
        </div>

        {/* Sponsors Portfolio */}
        <section className="border border-[#232B3A] bg-[#141923] p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#232B3A] pb-3">
            <h2 className="font-display text-xl font-semibold">Commercial Sponsors &amp; Engagement Plans</h2>
            <span className="text-xs text-[#8E9BAE]">{team.sponsors.length}/6 Active Slots</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {team.sponsors.map((sp) => (
              <div key={sp.id} className="border border-[#232B3A] bg-[#0B0E14] p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm text-[#F4F6F9]">{sp.name}</span>
                  <span className="text-[#00E5FF] font-mono-tabular">{sp.tier}</span>
                </div>
                <div className="text-[#8E9BAE]">
                  {sp.industry} · Retainer ${(sp.weekendRetainerUsd / 1_000).toFixed(0)}k/race
                </div>
                <div className="text-[#CBD5E1]">
                  Target: {sp.raceTargetLabel} (+${(sp.raceBonusUsd / 1_000).toFixed(0)}k Bonus)
                </div>
                <button
                  type="button"
                  onClick={() => onToggleSponsorEngagement(sp.id)}
                  className={`w-full min-h-[36px] border px-3 py-1.5 font-semibold transition-colors ${
                    sp.engagementActive
                      ? 'border-[#00D26A] bg-[#00D26A]/10 text-[#00D26A]'
                      : 'border-[#232B3A] bg-[#141923] text-[#8E9BAE] hover:text-[#F4F6F9]'
                  }`}
                >
                  {sp.engagementActive ? 'Engagement Plan Active' : 'Activate Engagement Plan'}
                </button>
              </div>
            ))}

            {!unlocks.canAccessSponsorsExtra ? (
              <div className="border border-dashed border-[#232B3A] bg-[#0B0E14]/50 p-4 space-y-2 text-xs flex flex-col justify-center">
                <div className="flex items-center gap-1.5 font-semibold text-[#FFB800]">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Secondary Sponsor Slots (R3)</span>
                </div>
                <p className="text-[#8E9BAE]">
                  Additional commercial partner negotiations unlock at Round 3 alongside HQ Operations.
                </p>
              </div>
            ) : (
              team.sponsors.length < 6 &&
              availableSponsors.slice(0, 2).map((avail) => (
                <div key={avail.id} className="border border-dashed border-[#232B3A] bg-[#0B0E14]/50 p-4 space-y-2.5 text-xs">
                  <div className="font-semibold text-sm text-[#CBD5E1]">{avail.name} (Available)</div>
                  <div className="text-[#8E9BAE]">
                    Upfront +${(avail.upfrontLumpSumUsd / 1_000_000).toFixed(1)}M · ${(avail.weekendRetainerUsd / 1_000).toFixed(0)}k/race
                  </div>
                  <div className="text-[#8E9BAE]">Target: {avail.raceTargetLabel}</div>
                  <button
                    type="button"
                    onClick={() => onSignSponsor(avail.id)}
                    className="w-full min-h-[36px] bg-[#00E5FF] text-[#0B0E14] font-bold px-3 py-1.5"
                  >
                    Sign Secondary Sponsor
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    );
  }

  // HQ FACILITIES (15 Buildings across 3 Categories)
  const categories: { id: FacilityCategory; title: string; unlocked: boolean; unlockHint: string }[] = [
    {
      id: 'STAFF_DRIVERS',
      title: 'Staff & Drivers Facilities (3)',
      unlocked: unlocks.canAccessFacilitiesOps,
      unlockHint: 'Unlocks at Round 3',
    },
    {
      id: 'OPS_REVENUE',
      title: 'Operations & Revenue Facilities (6)',
      unlocked: unlocks.canAccessFacilitiesOps,
      unlockHint: 'Unlocks at Round 3',
    },
    {
      id: 'CAR_DEV',
      title: 'Car Development & F1 Aero Campus (6)',
      unlocked: unlocks.canAccessFacilitiesAero,
      unlockHint: 'Unlocks at Round 6 (F1 Transition)',
    },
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
                      <span className="font-mono-tabular text-xs font-bold text-[#00E5FF]">
                        LVL {fac.level}/{fac.maxLevel}
                      </span>
                    </div>
                    <p className="text-xs text-[#8E9BAE] leading-relaxed">{fac.effectSummary}</p>
                  </div>

                  <div className="space-y-2.5 pt-2 border-t border-[#232B3A]">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#8E9BAE]">Condition</span>
                      <span
                        className={`font-mono-tabular font-semibold ${
                          fac.conditionPct < 70 ? 'text-[#FFB800]' : 'text-[#00D26A]'
                        }`}
                      >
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
