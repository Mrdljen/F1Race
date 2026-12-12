import React from 'react';
import { Sparkles } from 'lucide-react';
import { getPartWearWarnings, getProgressionUnlocks } from '../engine/economy';
import { AeroPartType, CareerState, GameScreen, InboxChoice } from '../types';
import { GarageSummaryColumn } from './home/GarageSummaryColumn';
import { InboxSection } from './home/InboxSection';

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
                    <div className="font-semibold">{step.num}. {step.title}</div>
                    <div className="text-[11px] mt-0.5">{step.desc}</div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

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
          <div className="mt-1 text-xs text-[#8E9BAE]">Board Confidence: {playerTeam.boardConfidence}%</div>
        </div>

        <div className="border border-[#232B3A] bg-[#141923] p-3.5 sm:p-4">
          <div className="text-xs text-[#8E9BAE]">Next Race Weekend</div>
          <div className="mt-1 font-display text-lg sm:text-xl font-bold text-[#F4F6F9] truncate">{nextCircuit.name}</div>
          <div className="mt-1 text-xs text-[#00E5FF] font-mono-tabular whitespace-nowrap">
            Round {career.currentRoundIndex + 1}/{career.calendar.length} · {daysToRace === 0 ? 'Ready Now' : `${daysToRace}d`}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <InboxSection
          messages={recentMessages}
          unresolvedCount={unresolvedMessages.length}
          canAccessF1RnD={unlocks.canAccessF1RnD}
          canAccessFacilitiesOps={unlocks.canAccessFacilitiesOps}
          onResolveInboxChoice={onResolveInboxChoice}
          onNavigate={onNavigate}
        />
        <GarageSummaryColumn
          career={career}
          playerTeam={playerTeam}
          teamDrivers={teamDrivers}
          wearWarnings={wearWarnings}
          canAccessF1RnD={unlocks.canAccessF1RnD}
          onNavigate={onNavigate}
          onOrderAdvanceSpares={onOrderAdvanceSpares}
        />
      </div>
    </div>
  );
};
