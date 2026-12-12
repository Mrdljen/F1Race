import React, { useState } from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, Mail, Newspaper, Sparkles, Wrench } from 'lucide-react';
import { getPartWearWarnings, getProgressionUnlocks } from '../engine/economy';
import { AeroPartType, CareerState, GameScreen, InboxChoice, InboxMessage } from '../types/game';

interface HomeDashboardProps {
  career: CareerState;
  onResolveInboxChoice: (messageId: string, choice: InboxChoice) => void;
  onNavigate: (screen: GameScreen) => void;
  onOrderAdvanceSpares?: (partType: AeroPartType, units?: number) => string | null;
  onDismissOnboarding: () => void;
}

const ROADMAP_STEPS = [
  { num: 1, title: 'F2 Spec Basics', desc: 'R1–2 · Drivers, Setup & Race' },
  { num: 2, title: 'Team Operations', desc: 'R3–5 · HQ, Sponsors & Market' },
  { num: 3, title: 'F1 Transition Prep', desc: 'R6–8 · F1 PU & 6-Slider R&D' },
  { num: 4, title: 'Formula 1 Grid', desc: 'Full Cost Cap & WMC Votes' },
];

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  career,
  onResolveInboxChoice,
  onNavigate,
  onOrderAdvanceSpares,
  onDismissOnboarding,
}) => {
  const [spareNotice, setSpareNotice] = useState<string | null>(null);
  const playerTeam = career.teams.find((t) => t.id === career.playerTeamId)!;
  const unlocks = getProgressionUnlocks(career);
  const teamDrivers = career.drivers.filter((d) => d.teamId === playerTeam.id && d.contractType === 'MAIN');
  const wearWarnings = getPartWearWarnings(playerTeam);
  const nextRaceDay = career.raceDayIndices[career.currentRoundIndex] ?? career.dayOfYear;
  const daysToRace = Math.max(0, nextRaceDay - career.dayOfYear);
  const nextCircuit = career.circuits.find((c) => c.id === career.calendar[career.currentRoundIndex]) ?? career.circuits[0];

  const sortedTeams = [...career.teams].sort((a, b) => b.points - a.points);
  const teamRank = sortedTeams.findIndex((t) => t.id === playerTeam.id) + 1;
  const capPct = Math.min(100, Math.round((playerTeam.costCap.spentToDateUsd / playerTeam.costCap.limitUsd) * 100));

  const unresolvedMessages = career.inbox.filter((m) => !m.resolved);
  const recentMessages = career.inbox.slice(0, 6);

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6 space-y-6">
      {/* Contextual Stage Onboarding Guide & 4-Step Roadmap */}
      {career.onboardingStep >= 0 && (
        <section className="border border-[#00E5FF]/40 bg-[#141923] p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#00E5FF]">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>{unlocks.guideTitle}</span>
              </div>
              <p className="text-sm text-[#CBD5E1]">{unlocks.guideSummary}</p>
              <p className="text-xs text-[#8E9BAE]">{unlocks.nextUnlockHint}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate(unlocks.recommendedScreen)}
                className="min-h-[38px] bg-[#00E5FF] px-3.5 py-1.5 text-xs font-bold text-[#0B0E14] hover:bg-[#33ECFF] whitespace-nowrap"
              >
                {unlocks.recommendedActionLabel}
              </button>
              <button
                type="button"
                onClick={onDismissOnboarding}
                className="min-h-[38px] border border-[#232B3A] bg-[#0B0E14] px-3.5 py-1.5 text-xs font-medium text-[#CBD5E1] hover:text-[#F4F6F9] whitespace-nowrap"
              >
                Hide Guide
              </button>
            </div>
          </div>

          {unlocks.isF2 && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 pt-2 border-t border-[#232B3A]">
              {ROADMAP_STEPS.map((step) => {
                const isDone = unlocks.stageNumber > step.num;
                const isActive = unlocks.stageNumber === step.num;
                return (
                  <div
                    key={step.num}
                    className={`border px-3 py-2 text-xs ${
                      isActive
                        ? 'border-[#00E5FF] bg-[#0B0E14] text-[#F4F6F9]'
                        : isDone
                          ? 'border-[#00D26A]/50 bg-[#00D26A]/5 text-[#CBD5E1]'
                          : 'border-[#232B3A] bg-[#0B0E14]/50 text-[#64748B]'
                    }`}
                  >
                    <div className="font-semibold">
                      {step.num}. {step.title}
                    </div>
                    <div className="text-[11px] mt-0.5">{step.desc}</div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Top 4 KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="border border-[#232B3A] bg-[#141923] p-3.5 sm:p-4">
          <div className="text-xs text-[#8E9BAE]">Operating Cash</div>
          <div className="mt-1 font-mono-tabular text-lg sm:text-2xl font-bold text-[#F4F6F9] whitespace-nowrap">
            ${(playerTeam.cashUsd / 1_000_000).toFixed(2)}M
          </div>
          <div className="mt-1 text-xs text-[#8E9BAE]">
            Monthly Budget +${(playerTeam.monthlyBoardBudgetUsd / 1_000_000).toFixed(2)}M
          </div>
        </div>

        {unlocks.canAccessCostCapEnforced ? (
          <div className="border border-[#232B3A] bg-[#141923] p-3.5 sm:p-4">
            <div className="text-xs text-[#8E9BAE]">Cost Cap Ledger</div>
            <div className="mt-1 font-mono-tabular text-lg sm:text-2xl font-bold text-[#00D26A] whitespace-nowrap">
              ${(playerTeam.costCap.spentToDateUsd / 1_000_000).toFixed(1)}M
            </div>
            <div className="mt-1 text-xs text-[#8E9BAE]">
              {capPct}% of ${(playerTeam.costCap.limitUsd / 1_000_000).toFixed(0)}M · {playerTeam.costCap.breachStatus.replace('_', ' ')}
            </div>
          </div>
        ) : unlocks.stage === 'F2_F1_TRANSITION' ? (
          <div className="border border-[#232B3A] bg-[#141923] p-3.5 sm:p-4">
            <div className="text-xs text-[#FFB800]">F1 Transition Prep</div>
            <div className="mt-1 font-mono-tabular text-lg sm:text-2xl font-bold text-[#00E5FF] whitespace-nowrap">
              {career.f1PrepBonus?.researchProjectsCompleted ?? 0} Projects
            </div>
            <div className="mt-1 text-xs text-[#8E9BAE]">
              ${((career.f1PrepBonus?.f1BudgetCommittedUsd ?? 0) / 1_000_000).toFixed(2)}M F1 Prep Committed
            </div>
          </div>
        ) : (
          <div className="border border-[#232B3A] bg-[#141923] p-3.5 sm:p-4">
            <div className="text-xs text-[#8E9BAE]">F1 Promotion Gate</div>
            <div className="mt-1 font-mono-tabular text-lg sm:text-2xl font-bold text-[#00D26A] whitespace-nowrap">
              Top 2 Target
            </div>
            <div className="mt-1 text-xs text-[#8E9BAE]">
              {unlocks.stageNumber === 1 ? 'HQ Ops unlock Round 3' : 'F1 R&D unlocks Round 6'}
            </div>
          </div>
        )}

        <div className="border border-[#232B3A] bg-[#141923] p-3.5 sm:p-4">
          <div className="text-xs text-[#8E9BAE]">{unlocks.isF2 ? 'F2 Standings' : 'Constructors Standing'}</div>
          <div className="mt-1 font-mono-tabular text-lg sm:text-2xl font-bold text-[#F4F6F9] whitespace-nowrap">
            P{teamRank} · {playerTeam.points} pts
          </div>
          <div className="mt-1 text-xs text-[#8E9BAE]">
            Board Confidence: {playerTeam.boardConfidence}%
          </div>
        </div>

        <div className="border border-[#232B3A] bg-[#141923] p-3.5 sm:p-4">
          <div className="text-xs text-[#8E9BAE]">Next Race Weekend</div>
          <div className="mt-1 font-display text-lg sm:text-xl font-bold text-[#F4F6F9] truncate">
            {nextCircuit.name}
          </div>
          <div className="mt-1 text-xs text-[#00E5FF] font-mono-tabular whitespace-nowrap">
            Round {career.currentRoundIndex + 1}/{career.calendar.length} · {daysToRace === 0 ? 'Ready Now' : `${daysToRace}d`}
          </div>
        </div>
      </section>

      {/* Main Split: Inbox Dilemmas (Left 7) & Active Projects + Paddock Wire (Right 5) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Principal Inbox */}
        <section className="lg:col-span-7 border border-[#232B3A] bg-[#141923]">
          <div className="flex items-center justify-between border-b border-[#232B3A] px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 text-[#00E5FF]" aria-hidden="true" />
              <h2 className="font-display text-xl font-semibold">Principal Inbox</h2>
            </div>
            <span className="text-xs text-[#8E9BAE] font-mono-tabular">
              {unresolvedMessages.length} Actionable
            </span>
          </div>

          <div className="divide-y divide-[#232B3A]">
            {recentMessages.map((msg: InboxMessage) => (
              <div key={msg.id} className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-[#8E9BAE]">
                      {msg.sender} · {msg.role} · Day {msg.day} ·{' '}
                      <span className={msg.urgency === 'CRITICAL' ? 'text-[#FFB800] font-semibold' : 'text-[#8E9BAE]'}>
                        {msg.urgency}
                      </span>
                    </div>
                    <h3 className="mt-1 text-base font-semibold text-[#F4F6F9]">{msg.subject}</h3>
                  </div>
                  {msg.targetScreen &&
                    !(msg.targetScreen === 'CARS' && !unlocks.canAccessF1RnD && msg.category !== 'ENGINEERING') &&
                    !(msg.targetScreen === 'FACILITIES' && !unlocks.canAccessFacilitiesOps) && (
                    <button
                      type="button"
                      onClick={() => onNavigate(msg.targetScreen!)}
                      className="text-xs text-[#00E5FF] hover:underline flex items-center gap-1 shrink-0 whitespace-nowrap"
                    >
                      <span>Open Screen</span>
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <p className="text-sm leading-relaxed text-[#CBD5E1]">{msg.body}</p>

                {msg.choices && !msg.resolved && (
                  <div className="space-y-2 pt-1">
                    {msg.choices.map((ch) => (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => onResolveInboxChoice(msg.id, ch)}
                        className="w-full min-h-[44px] border border-[#232B3A] bg-[#0B0E14] px-4 py-2.5 text-left hover:border-[#00E5FF] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                      >
                        <span className="text-sm font-medium text-[#F4F6F9]">{ch.label}</span>
                        <span className="text-xs font-mono-tabular text-[#8E9BAE]">{ch.consequenceSummary}</span>
                      </button>
                    ))}
                  </div>
                )}

                {msg.resolved && (
                  <div className="flex items-center gap-2 text-xs text-[#00D26A]">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>Resolved{msg.chosenOptionLabel ? `: ${msg.chosenOptionLabel}` : ''}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Right Column: Drivers & Car Status + Active R&D + Paddock Wire */}
        <div className="lg:col-span-5 space-y-6">
          {/* Drivers & Car Readiness */}
          <section className="border border-[#232B3A] bg-[#141923]">
            <div className="flex items-center justify-between border-b border-[#232B3A] px-5 py-3.5">
              <h2 className="font-display text-xl font-semibold">Garage &amp; Drivers</h2>
              <button
                type="button"
                onClick={() => onNavigate('PERSONNEL')}
                className="text-xs text-[#00E5FF] hover:underline"
              >
                Manage Roster
              </button>
            </div>
            <div className="divide-y divide-[#232B3A]">
              {teamDrivers.map((drv) => (
                <div key={drv.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-[#F4F6F9]">
                      #{drv.number} {drv.name} <span className="text-xs text-[#8E9BAE]">({drv.code})</span>
                    </div>
                    <div className="text-xs text-[#8E9BAE]">
                      Mentality: {drv.mentality.state} ({drv.mentality.statModifier >= 0 ? '+' : ''}
                      {drv.mentality.statModifier} attr)
                    </div>
                  </div>
                  <div className="text-right font-mono-tabular">
                    <div className="text-sm font-bold text-[#F4F6F9]">
                      OVR {Math.round((drv.attributes.cornering + drv.attributes.braking + drv.attributes.smoothness) / 3)}
                    </div>
                    <div className="text-xs text-[#8E9BAE]">Car {drv.seatIndex}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Car Readiness & Spare Parts Alerts */}
          <section className="border border-[#232B3A] bg-[#141923]">
            <div className="flex items-center justify-between border-b border-[#232B3A] px-5 py-3.5">
              <div className="flex items-center gap-2">
                {wearWarnings.length > 0 ? (
                  <AlertTriangle className="h-4 w-4 text-[#FFB800]" aria-hidden="true" />
                ) : (
                  <Wrench className="h-4 w-4 text-[#00D26A]" aria-hidden="true" />
                )}
                <h2 className="font-display text-xl font-semibold">Part Wear &amp; Spares</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('CARS')}
                className="text-xs text-[#00E5FF] hover:underline"
              >
                Open Garage
              </button>
            </div>
            <div className="p-4 space-y-2.5 text-xs">
              {spareNotice && (
                <div className="border border-[#00D26A] bg-[#00D26A]/10 px-3 py-2 text-[#00D26A]">
                  {spareNotice}
                </div>
              )}
              {wearWarnings.length === 0 ? (
                <div className="border border-[#232B3A] bg-[#0B0E14] p-3 text-[#8E9BAE]">
                  All fitted components on Car 1 and Car 2 are above 45% condition with sufficient spares.
                </div>
              ) : (
                wearWarnings.slice(0, 4).map((w) => (
                  <div
                    key={w.partId}
                    className={`border p-3 flex items-center justify-between gap-2 ${
                      w.severity === 'CRITICAL'
                        ? 'border-[#FF2E4C]/60 bg-[#FF2E4C]/10'
                        : 'border-[#FFB800]/50 bg-[#FFB800]/10'
                    }`}
                  >
                    <div>
                      <div className="font-semibold text-[#F4F6F9]">
                        Car {w.carSlot} · {w.specName}
                      </div>
                      <div className="text-[#CBD5E1]">
                        {w.conditionPct}% cond · {w.racesLeft} races left · {w.sparesInStock} spare(s) in stock
                      </div>
                    </div>
                    {onOrderAdvanceSpares && (
                      <button
                        type="button"
                        onClick={() => {
                          const err = onOrderAdvanceSpares(w.partType, 2);
                          setSpareNotice(err ?? `Queued 2 Advance ${w.partType.replace('_', ' ')} spares.`);
                        }}
                        className="min-h-[32px] shrink-0 border border-[#00E5FF] bg-[#0B0E14] px-2.5 py-1 text-[11px] font-semibold text-[#00E5FF] hover:bg-[#00E5FF] hover:text-[#0B0E14]"
                      >
                        Order 2 Spares
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Active R&D & ATR Snapshot (progressive!) */}
          <section className="border border-[#232B3A] bg-[#141923]">
            <div className="flex items-center justify-between border-b border-[#232B3A] px-5 py-3.5">
              <h2 className="font-display text-xl font-semibold">
                {unlocks.canAccessF1RnD ? 'Active Engineering Queue' : 'Spec F2 Chassis Status'}
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('CARS')}
                className="text-xs text-[#00E5FF] hover:underline"
              >
                {unlocks.canAccessF1RnD ? 'Open R&D' : 'Open Garage'}
              </button>
            </div>
            <div className="p-5 space-y-3">
              {!unlocks.canAccessF1RnD ? (
                <div className="border border-[#232B3A] bg-[#0B0E14] p-3.5 text-xs text-[#CBD5E1] space-y-1.5">
                  <div className="font-semibold text-[#F4F6F9]">Spec Dallara F2 · Nevers V6 Turbo</div>
                  <div className="text-[#8E9BAE]">
                    In early Formula 2, all cars run equal spec aerodynamics so you can focus on setups, driver confidence, and finances. Full 6-slider F1 Aero R&amp;D unlocks in the Round 6 F1 Transition Window.
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between text-xs text-[#8E9BAE]">
                    <span>ATR Wind Tunnel: <strong className="font-mono-tabular text-[#F4F6F9]">{playerTeam.atrPool.windTunnelHoursRemaining} hrs</strong></span>
                    <span>CFD: <strong className="font-mono-tabular text-[#F4F6F9]">{playerTeam.atrPool.cfdUnitsRemaining} MAUh</strong></span>
                  </div>
                  {playerTeam.activeProjects.length === 0 ? (
                    <div className="border border-[#232B3A] bg-[#0B0E14] p-3.5 text-xs text-[#8E9BAE] flex items-center justify-between">
                      <span>No active design or research projects.</span>
                      <button
                        type="button"
                        onClick={() => onNavigate('CARS')}
                        className="text-[#00E5FF] font-semibold hover:underline"
                      >
                        Start Project
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {playerTeam.activeProjects.map((proj) => (
                        <div key={proj.id} className="border border-[#232B3A] bg-[#0B0E14] p-3 text-xs flex items-center justify-between">
                          <div>
                            <div className="font-semibold text-[#F4F6F9]">{proj.specName}</div>
                            <div className="text-[#8E9BAE]">{proj.mode} · {proj.pace}</div>
                          </div>
                          <span className="font-mono-tabular text-[#00E5FF]">{proj.daysRemaining}d left</span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </section>

          {/* Paddock Wire Media Feed */}
          <section className="border border-[#232B3A] bg-[#141923]">
            <div className="flex items-center gap-2.5 border-b border-[#232B3A] px-5 py-3.5">
              <Newspaper className="h-4 w-4 text-[#8E9BAE]" aria-hidden="true" />
              <h2 className="font-display text-xl font-semibold">Paddock Wire</h2>
            </div>
            <div className="divide-y divide-[#232B3A]">
              {career.paddockNews.slice(0, 5).map((item) => (
                <div key={item.id} className="px-5 py-3 text-xs leading-relaxed text-[#CBD5E1]">
                  <span className="text-[#8E9BAE] font-mono-tabular mr-2">D{item.day}</span>
                  <span>{item.headline}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

