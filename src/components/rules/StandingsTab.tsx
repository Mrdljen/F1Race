import React from 'react';
import { BookOpen, Lock, Scale, Trophy } from 'lucide-react';
import { CareerState, Driver, Team } from '../../types';

interface StandingsTabProps {
  career: CareerState;
  sortedTeams: Team[];
  mainDrivers: Driver[];
  isF2: boolean;
}

export const StandingsTab: React.FC<StandingsTabProps> = ({ career, sortedTeams, mainDrivers, isF2 }) => (
  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
    <section className="border border-[#232B3A] bg-[#141923]">
      <div className="flex items-center gap-2 border-b border-[#232B3A] px-5 py-3.5">
        <Trophy className="h-4 w-4 text-[#FFB800]" aria-hidden="true" />
        <h2 className="font-display text-xl font-semibold">
          {isF2 ? 'Formula 2 Constructors Championship' : 'Formula 1 Constructors Championship'}
        </h2>
      </div>
      <div className="divide-y divide-[#232B3A]">
        {sortedTeams.map((team, idx) => (
          <div key={team.id} className={`px-5 py-3 flex items-center justify-between text-xs ${team.isPlayer ? 'bg-[#00E5FF]/5' : ''}`}>
            <div className="flex items-center gap-3">
              <span className="font-mono-tabular font-bold w-6 text-[#8E9BAE]">P{idx + 1}</span>
              <span className="h-4 w-1.5" style={{ backgroundColor: team.primaryColor }} aria-hidden="true" />
              <span className="font-semibold text-[#F4F6F9]">{team.name}</span>
              {team.isPlayer && <span className="text-[#00E5FF] font-semibold">· YOU</span>}
            </div>
            <div className="font-mono-tabular flex items-center gap-4">
              <span className="text-[#8E9BAE]">{team.wins}W · {team.podiums}P</span>
              <span className="font-bold text-[#F4F6F9] w-12 text-right">{team.points} pts</span>
            </div>
          </div>
        ))}
      </div>
    </section>

    <section className="border border-[#232B3A] bg-[#141923]">
      <div className="border-b border-[#232B3A] px-5 py-3.5">
        <h2 className="font-display text-xl font-semibold">
          {isF2 ? 'Formula 2 Drivers Championship' : 'Formula 1 Drivers Championship (WDC)'}
        </h2>
      </div>
      <div className="divide-y divide-[#232B3A] max-h-[460px] overflow-y-auto">
        {mainDrivers.map((d, idx) => {
          const tm = career.teams.find((t) => t.id === d.teamId);
          return (
            <div key={d.id} className="px-5 py-2.5 flex items-center justify-between text-xs">
              <div className="flex items-center gap-3">
                <span className="font-mono-tabular w-6 text-[#8E9BAE]">P{idx + 1}</span>
                <span className="h-3.5 w-1.5" style={{ backgroundColor: tm?.primaryColor ?? '#8E9BAE' }} />
                <div>
                  <div className="font-semibold text-[#F4F6F9]">{d.name}</div>
                  <div className="text-[#8E9BAE]">{tm?.name} · #{d.number}</div>
                </div>
              </div>
              <div className="font-mono-tabular flex items-center gap-3">
                <span className="text-[#8E9BAE]">{d.careerStats.wins}W</span>
                <span className="font-bold text-[#F4F6F9] w-12 text-right">{d.seasonPoints ?? 0} pts</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  </div>
);

interface VotesTabProps {
  career: CareerState;
  canAccessRuleVotes: boolean;
  onVoteRule: (proposalId: string, vote: 'FOR' | 'AGAINST') => void;
}

export const VotesTab: React.FC<VotesTabProps> = ({ career, canAccessRuleVotes, onVoteRule }) => (
  <section className="space-y-4">
    {!canAccessRuleVotes && (
      <div className="border border-[#FFB800]/50 bg-[#141923] p-4 text-xs text-[#CBD5E1] flex items-center gap-2">
        <Lock className="h-4 w-4 text-[#FFB800] shrink-0" aria-hidden="true" />
        <span>
          <strong>Formula 1 WMC Rule Votes (Read-Only Preview):</strong> Your seat on the World Motorsport Council unlocks automatically upon Formula 1 promotion.
        </span>
      </div>
    )}
    {career.ruleProposals.map((prop) => (
      <div key={prop.id} className="border border-[#232B3A] bg-[#141923] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex items-center gap-2 text-xs text-[#00E5FF]">
            <Scale className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{prop.category} PROPOSAL</span>
          </div>
          <h2 className="font-display text-xl font-semibold text-[#F4F6F9]">{prop.title}</h2>
          <p className="text-xs text-[#CBD5E1] leading-relaxed">{prop.description}</p>
          <div className="text-xs text-[#8E9BAE]">Impact: {prop.impactSummary}</div>
        </div>
        <div className="shrink-0">
          {!canAccessRuleVotes ? (
            <div className="border border-[#232B3A] bg-[#0B0E14] px-3.5 py-2 text-xs text-[#8E9BAE]">Unlocks in Formula 1</div>
          ) : prop.resolved ? (
            <div className="border border-[#232B3A] bg-[#0B0E14] px-4 py-2.5 text-xs space-y-1">
              <div className={`font-bold ${prop.passed ? 'text-[#00D26A]' : 'text-[#FFB800]'}`}>
                {prop.passed ? 'PASSED' : 'REJECTED'} ({prop.votesFor}–{prop.votesAgainst})
              </div>
              <div className="text-[#8E9BAE]">Your Vote: {prop.playerVote}</div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => onVoteRule(prop.id, 'FOR')} className="min-h-[40px] bg-[#00D26A] px-4 py-2 text-xs font-bold text-[#0B0E14]">
                Vote For
              </button>
              <button type="button" onClick={() => onVoteRule(prop.id, 'AGAINST')} className="min-h-[40px] border border-[#232B3A] bg-[#0B0E14] px-4 py-2 text-xs font-semibold text-[#CBD5E1]">
                Vote Against
              </button>
            </div>
          )}
        </div>
      </div>
    ))}
  </section>
);

export const RecordsTab: React.FC<{ career: CareerState }> = ({ career }) => (
  <section className="border border-[#232B3A] bg-[#141923] p-5 space-y-4">
    <div className="flex items-center gap-2 border-b border-[#232B3A] pb-3">
      <BookOpen className="h-4 w-4 text-[#00E5FF]" aria-hidden="true" />
      <h2 className="font-display text-xl font-semibold">Permanent Career Record Book</h2>
    </div>
    {career.careerRecords.length === 0 ? (
      <div className="border border-[#232B3A] bg-[#0B0E14] p-6 text-center text-sm text-[#8E9BAE]">
        Completed seasons, Champions, GP2/GP3 Feeder Graduates, and Cost Cap rulings are permanently archived here after Round {career.calendar.length}.
      </div>
    ) : (
      <div className="divide-y divide-[#232B3A]">
        {career.careerRecords.map((rec) => (
          <div key={rec.season} className="py-4 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
            <div><div className="font-display text-xl font-bold text-[#00E5FF]">Season {rec.season}</div><div className="text-[#8E9BAE]">{rec.notableHighlight}</div></div>
            <div><div className="text-[#8E9BAE]">Constructors Champion</div><div className="font-semibold text-[#F4F6F9]">{rec.championConstructorName}</div></div>
            <div><div className="text-[#8E9BAE]">GP2 Graduate</div><div className="font-semibold text-[#00D26A]">{rec.gp2ChampionName}</div></div>
            <div><div className="text-[#8E9BAE]">GP3 Promoted</div><div className="font-semibold text-[#F4F6F9]">{rec.gp3ChampionName}</div></div>
          </div>
        ))}
      </div>
    )}
  </section>
);
