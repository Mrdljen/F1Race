import React from 'react';
import {
  Building2,
  Calendar,
  Car,
  DollarSign,
  Flag,
  Home,
  Play,
  Scale,
  Users,
} from 'lucide-react';
import {
  getActionableUnreadCriticalCount,
  getNextEventSummary,
  getProgressionUnlocks,
} from '../engine/economy';
import { CareerState, GameScreen } from '../types/game';

interface AppShellProps {
  career: CareerState;
  activeScreen: GameScreen;
  onSelectScreen: (screen: GameScreen) => void;
  onContinueDay: (days: number) => void;
  onContinueToNextEvent: () => void;
  onEnterRaceWeekend: () => void;
  onExitToTitle: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: GameScreen; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'HOME', label: 'Principal Hub', shortLabel: 'Home', icon: Home },
  { id: 'CARS', label: 'Cars & R&D', shortLabel: 'Cars', icon: Car },
  { id: 'PERSONNEL', label: 'Drivers & Staff', shortLabel: 'People', icon: Users },
  { id: 'RACE_WEEKEND', label: 'Race Weekend', shortLabel: 'Race', icon: Flag },
  { id: 'FINANCES', label: 'Finances & Sponsors', shortLabel: 'Finance', icon: DollarSign },
  { id: 'FACILITIES', label: 'HQ Facilities', shortLabel: 'HQ', icon: Building2 },
  { id: 'RULES_RECORDS', label: 'Rules & Records', shortLabel: 'Rules', icon: Scale },
];

export const AppShell: React.FC<AppShellProps> = ({
  career,
  activeScreen,
  onSelectScreen,
  onContinueDay,
  onContinueToNextEvent,
  onEnterRaceWeekend,
  onExitToTitle,
  children,
}) => {
  const playerTeam = career.teams.find((t) => t.id === career.playerTeamId)!;
  const unlocks = getProgressionUnlocks(career);
  const nextRaceDay = career.raceDayIndices[career.currentRoundIndex] ?? career.dayOfYear;
  const daysToRace = Math.max(0, nextRaceDay - career.dayOfYear);
  const nextEvent = getNextEventSummary(career);
  const nextCircuitId = career.calendar[career.currentRoundIndex] ?? career.calendar[0];
  const nextCircuit = career.circuits.find((c) => c.id === nextCircuitId);

  const capPct = Math.min(100, Math.round((playerTeam.costCap.spentToDateUsd / playerTeam.costCap.limitUsd) * 100));
  const capColor =
    playerTeam.costCap.breachStatus === 'MATERIAL_BREACH' || playerTeam.costCap.breachStatus === 'MINOR_BREACH'
      ? 'text-[#FF2E4C]'
      : playerTeam.costCap.breachStatus === 'WARNING'
        ? 'text-[#FFB800]'
        : 'text-[#00D26A]';

  const unreadCritical = getActionableUnreadCriticalCount(career);

  return (
    <div
      className="min-h-screen bg-[#0B0E14] text-[#F4F6F9] flex flex-col"
      style={{ '--team-accent': playerTeam.primaryColor } as React.CSSProperties}
    >
      {/* Clean 3-zone Top Command Bar */}
      <header className="sticky top-0 z-30 border-b border-[#232B3A] bg-[#0B0E14] px-4 lg:px-6 py-2.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <span
            className="h-5 w-1.5 shrink-0"
            style={{ backgroundColor: playerTeam.primaryColor }}
            aria-hidden="true"
          />
          <button
            type="button"
            onClick={onExitToTitle}
            className="font-display text-xl font-bold tracking-wide text-[#F4F6F9] hover:text-[#00E5FF] whitespace-nowrap shrink-0"
            title="Return to Career Setup"
          >
            {playerTeam.name}
          </button>
          <span className="hidden md:inline text-xs text-[#8E9BAE] whitespace-nowrap">
            {unlocks.isF2 ? 'Formula 2' : 'Formula 1'} · Season {career.season} · Day {career.dayOfYear}
          </span>
        </div>

        {/* Financial & Calendar Telemetry Strip (Desktop/Tablet) */}
        <div className="hidden xl:flex items-center gap-6 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-[#8E9BAE]">Cash</span>
            <span className="font-mono-tabular font-semibold text-[#F4F6F9]">
              ${(playerTeam.cashUsd / 1_000_000).toFixed(2)}M
            </span>
          </div>
          <span className="text-[#232B3A]" aria-hidden="true">|</span>
          {unlocks.canAccessCostCapEnforced ? (
            <div className="flex items-center gap-2">
              <span className="text-[#8E9BAE]">Cost Cap</span>
              <span className={`font-mono-tabular font-semibold ${capColor}`}>
                ${(playerTeam.costCap.spentToDateUsd / 1_000_000).toFixed(1)}M / ${(playerTeam.costCap.limitUsd / 1_000_000).toFixed(0)}M ({capPct}%)
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-[#8E9BAE]">Progression</span>
              <span className="font-semibold text-[#00E5FF] whitespace-nowrap">
                {unlocks.stageLabel}
              </span>
            </div>
          )}
          <span className="text-[#232B3A]" aria-hidden="true">|</span>
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 text-[#8E9BAE]" aria-hidden="true" />
            <span className="text-[#CBD5E1] whitespace-nowrap">
              R{career.currentRoundIndex + 1}/{career.calendar.length}: {nextCircuit?.name} ({daysToRace === 0 ? 'Race Day' : `${daysToRace}d`})
            </span>
          </div>
        </div>

        {/* Primary Action CTA */}
        <div className="flex items-center gap-2 shrink-0">
          {career.activeWeekend || daysToRace === 0 ? (
            <button
              type="button"
              onClick={onEnterRaceWeekend}
              className="min-h-[40px] bg-[#00D26A] px-4 py-2 text-xs sm:text-sm font-bold text-[#0B0E14] hover:bg-[#00E575] transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Flag className="h-4 w-4" aria-hidden="true" />
              <span>Go to Race Weekend</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onContinueDay(1)}
                className="min-h-[40px] border border-[#232B3A] bg-[#141923] px-3 py-2 text-xs sm:text-sm font-medium text-[#F4F6F9] hover:border-[#00E5FF] transition-colors whitespace-nowrap shrink-0"
              >
                +1 Day
              </button>
              <button
                type="button"
                onClick={onContinueToNextEvent}
                className="min-h-[40px] bg-[#00E5FF] px-4 py-2 text-xs sm:text-sm font-bold text-[#0B0E14] hover:bg-[#33ECFF] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                title={`Jump to ${nextEvent.label} (${nextEvent.days} days)`}
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Continue ({nextEvent.days}d → {nextEvent.label === 'Race Day' ? 'Race' : 'Action'})</span>
              </button>
            </div>
          )}
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Desktop Sidebar Navigation */}
        <aside className="hidden lg:flex w-60 shrink-0 flex-col gap-6 border-r border-[#232B3A] bg-[#0E121A] p-4">
          <nav aria-label="Headquarters Navigation" className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeScreen === item.id;
              const isStageLocked = item.id === 'FACILITIES' && !unlocks.canAccessFacilitiesOps;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectScreen(item.id)}
                  className={`w-full min-h-[44px] flex items-center justify-between px-3.5 py-2.5 text-sm font-medium transition-colors border ${
                    isActive
                      ? 'border-[#232B3A] bg-[#141923] text-[#F4F6F9]'
                      : isStageLocked
                        ? 'border-transparent text-[#64748B] hover:bg-[#141923]/40 hover:text-[#CBD5E1]'
                        : 'border-transparent text-[#8E9BAE] hover:bg-[#141923]/60 hover:text-[#F4F6F9]'
                  }`}
                >
                  <span className="flex items-center gap-3 whitespace-nowrap">
                    <Icon className={`h-4 w-4 ${isActive ? 'text-[#00E5FF]' : ''}`} aria-hidden="true" />
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'HOME' && unreadCritical > 0 && (
                    <span className="font-mono-tabular text-xs font-bold text-[#FFB800]">
                      {unreadCritical}
                    </span>
                  )}
                  {isStageLocked && (
                    <span className="font-mono-tabular text-[11px] text-[#64748B]">R3</span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Compact Side Summary */}
          <div className="border-t border-[#232B3A] pt-4 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[#8E9BAE]">Board Confidence</span>
              <span className="font-mono-tabular font-semibold text-[#F4F6F9]">{playerTeam.boardConfidence}%</span>
            </div>
            <div className="h-1.5 w-full bg-[#141923] overflow-hidden">
              <div
                className="h-full bg-[#00D26A]"
                style={{ width: `${playerTeam.boardConfidence}%` }}
              />
            </div>
            <div className="text-[#8E9BAE] leading-snug">
              Target: <span className="text-[#CBD5E1]">{playerTeam.boardObjective}</span>
            </div>
          </div>
        </aside>

        {/* Main Viewport */}
        <main className="flex-1 min-w-0 pb-20 lg:pb-8">{children}</main>
      </div>

      {/* Mobile / Tablet Compact Bottom Nav (<= 15% viewport height) */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#232B3A] bg-[#0B0E14] grid grid-cols-7"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeScreen === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectScreen(item.id)}
              className={`min-h-[52px] flex flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium ${
                isActive ? 'text-[#00E5FF] bg-[#141923]' : 'text-[#8E9BAE]'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span className="truncate max-w-full">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
