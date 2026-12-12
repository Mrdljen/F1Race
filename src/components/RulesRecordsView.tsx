import React, { useState } from 'react';
import { getProgressionUnlocks } from '../engine/economy';
import { CareerState, DifficultySettings, TuningConfig } from '../types';
import { ModdingTuningTab } from './rules/ModdingTuningTab';
import { RecordsTab, StandingsTab, VotesTab } from './rules/StandingsTab';

interface RulesRecordsViewProps {
  career: CareerState;
  onVoteRule: (proposalId: string, vote: 'FOR' | 'AGAINST') => void;
  onUpdateDifficulty: (diff: DifficultySettings) => void;
  onUpdateTuning: (tuning: TuningConfig) => void;
}

export const RulesRecordsView: React.FC<RulesRecordsViewProps> = ({
  career,
  onVoteRule,
  onUpdateDifficulty,
  onUpdateTuning,
}) => {
  const unlocks = getProgressionUnlocks(career);
  const [tab, setTab] = useState<'STANDINGS' | 'VOTES' | 'RECORDS' | 'MODDING'>('STANDINGS');

  const sortedTeams = [...career.teams].sort((a, b) => b.points - a.points);
  const activeTeamIds = new Set(career.teams.map((t) => t.id));
  const mainDrivers = [...career.drivers]
    .filter((d) => d.contractType === 'MAIN' && d.teamId && activeTeamIds.has(d.teamId))
    .sort((a, b) => (b.seasonPoints ?? 0) - (a.seasonPoints ?? 0) || b.careerStats.wins - a.careerStats.wins);

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#232B3A] pb-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Standings, WMC Rules &amp; Record Book</h1>
          <p className="text-xs text-[#8E9BAE] mt-1">
            {unlocks.isF2 ? 'Formula 2' : 'Formula 1'} · Season {career.season} · Round {career.currentRoundIndex}/{career.calendar.length} · Exposed [TUNE] Rules &amp; Data Packs
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-[#141923] p-1 border border-[#232B3A]">
          {(
            [
              { id: 'STANDINGS', label: 'Championships' },
              { id: 'VOTES', label: unlocks.canAccessRuleVotes ? 'WMC Rule Votes' : 'F1 Rules (Preview)' },
              { id: 'RECORDS', label: 'Career Record Book' },
              { id: 'MODDING', label: 'Tuning & Data Packs' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                tab === t.id ? 'bg-[#00E5FF] text-[#0B0E14]' : 'text-[#8E9BAE] hover:text-[#F4F6F9]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'STANDINGS' && (
        <StandingsTab career={career} sortedTeams={sortedTeams} mainDrivers={mainDrivers} isF2={unlocks.isF2} />
      )}
      {tab === 'VOTES' && (
        <VotesTab career={career} canAccessRuleVotes={unlocks.canAccessRuleVotes} onVoteRule={onVoteRule} />
      )}
      {tab === 'RECORDS' && <RecordsTab career={career} />}
      {tab === 'MODDING' && (
        <ModdingTuningTab career={career} onUpdateDifficulty={onUpdateDifficulty} onUpdateTuning={onUpdateTuning} />
      )}
    </div>
  );
};
