import React, { useState } from 'react';
import { BookOpen, CheckCircle2, FileJson, Lock, Scale, Sliders, Trophy } from 'lucide-react';
import { getProgressionUnlocks, validateDataPack } from '../engine/economy';
import { CareerState, DifficultySettings, TuningConfig } from '../types/game';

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
  const [packText, setPackText] = useState(
    JSON.stringify({ tuning: career.tuning }, null, 2)
  );
  const [validationResult, setValidationResult] = useState<{ valid: boolean; msg: string } | null>(null);

  const sortedTeams = [...career.teams].sort((a, b) => b.points - a.points);
  const activeTeamIds = new Set(career.teams.map((t) => t.id));
  const mainDrivers = [...career.drivers]
    .filter((d) => d.contractType === 'MAIN' && d.teamId && activeTeamIds.has(d.teamId))
    .sort((a, b) => (b.seasonPoints ?? 0) - (a.seasonPoints ?? 0) || b.careerStats.wins - a.careerStats.wins);

  const handleValidateAndApply = () => {
    const res = validateDataPack(packText);
    if (!res.valid) {
      setValidationResult({ valid: false, msg: res.errors.join(' ') });
      return;
    }
    if (res.parsed?.tuning) {
      onUpdateTuning({ ...career.tuning, ...res.parsed.tuning });
    }
    setValidationResult({ valid: true, msg: 'Data pack validated and applied cleanly to active career tuning.' });
  };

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
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="border border-[#232B3A] bg-[#141923]">
            <div className="flex items-center gap-2 border-b border-[#232B3A] px-5 py-3.5">
              <Trophy className="h-4 w-4 text-[#FFB800]" aria-hidden="true" />
              <h2 className="font-display text-xl font-semibold">
                {unlocks.isF2 ? 'Formula 2 Constructors Championship' : 'Formula 1 Constructors Championship'}
              </h2>
            </div>
            <div className="divide-y divide-[#232B3A]">
              {sortedTeams.map((team, idx) => (
                <div
                  key={team.id}
                  className={`px-5 py-3 flex items-center justify-between text-xs ${
                    team.isPlayer ? 'bg-[#00E5FF]/5' : ''
                  }`}
                >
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
                {unlocks.isF2 ? 'Formula 2 Drivers Championship' : 'Formula 1 Drivers Championship (WDC)'}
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
      )}

      {tab === 'VOTES' && (
        <section className="space-y-4">
          {!unlocks.canAccessRuleVotes && (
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
                {!unlocks.canAccessRuleVotes ? (
                  <div className="border border-[#232B3A] bg-[#0B0E14] px-3.5 py-2 text-xs text-[#8E9BAE]">
                    Unlocks in Formula 1
                  </div>
                ) : prop.resolved ? (
                  <div className="border border-[#232B3A] bg-[#0B0E14] px-4 py-2.5 text-xs space-y-1">
                    <div className={`font-bold ${prop.passed ? 'text-[#00D26A]' : 'text-[#FFB800]'}`}>
                      {prop.passed ? 'PASSED' : 'REJECTED'} ({prop.votesFor}–{prop.votesAgainst})
                    </div>
                    <div className="text-[#8E9BAE]">Your Vote: {prop.playerVote}</div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onVoteRule(prop.id, 'FOR')}
                      className="min-h-[40px] bg-[#00D26A] px-4 py-2 text-xs font-bold text-[#0B0E14]"
                    >
                      Vote For
                    </button>
                    <button
                      type="button"
                      onClick={() => onVoteRule(prop.id, 'AGAINST')}
                      className="min-h-[40px] border border-[#232B3A] bg-[#0B0E14] px-4 py-2 text-xs font-semibold text-[#CBD5E1]"
                    >
                      Vote Against
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </section>
      )}

      {tab === 'RECORDS' && (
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
                  <div>
                    <div className="font-display text-xl font-bold text-[#00E5FF]">Season {rec.season}</div>
                    <div className="text-[#8E9BAE]">{rec.notableHighlight}</div>
                  </div>
                  <div>
                    <div className="text-[#8E9BAE]">Constructors Champion</div>
                    <div className="font-semibold text-[#F4F6F9]">{rec.championConstructorName}</div>
                  </div>
                  <div>
                    <div className="text-[#8E9BAE]">GP2 Graduate</div>
                    <div className="font-semibold text-[#00D26A]">{rec.gp2ChampionName}</div>
                  </div>
                  <div>
                    <div className="text-[#8E9BAE]">GP3 Promoted</div>
                    <div className="font-semibold text-[#F4F6F9]">{rec.gp3ChampionName}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === 'MODDING' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Difficulty & Accessibility Controls */}
          <section className="border border-[#232B3A] bg-[#141923] p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-[#232B3A] pb-3">
              <Sliders className="h-4 w-4 text-[#00E5FF]" aria-hidden="true" />
              <h2 className="font-display text-xl font-semibold">Difficulty, Variance &amp; Accessibility</h2>
            </div>

            <div className="space-y-3 text-xs">
              <label className="block">
                <span className="text-[#8E9BAE]">Race AI Difficulty</span>
                <select
                  value={career.difficulty.raceAI}
                  onChange={(e) => onUpdateDifficulty({ ...career.difficulty, raceAI: e.target.value as DifficultySettings['raceAI'] })}
                  className="mt-1 w-full border border-[#232B3A] bg-[#0B0E14] px-3 py-2 text-sm text-[#F4F6F9]"
                >
                  <option value="EASY">Easy</option>
                  <option value="STANDARD">Standard</option>
                  <option value="HARD">Hard</option>
                  <option value="VETERAN">Veteran</option>
                  <option value="LEGEND">Legend</option>
                </select>
              </label>

              <label className="block">
                <span className="flex justify-between text-[#8E9BAE]">
                  <span>Mentality Sensitivity</span>
                  <span className="font-mono-tabular text-[#F4F6F9]">{Math.round(career.difficulty.mentalityMultiplier * 100)}%</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.25}
                  value={career.difficulty.mentalityMultiplier}
                  onChange={(e) => onUpdateDifficulty({ ...career.difficulty, mentalityMultiplier: Number(e.target.value) })}
                  className="mt-1 w-full accent-[#00E5FF]"
                />
              </label>

              <label className="block">
                <span className="flex justify-between text-[#8E9BAE]">
                  <span>Mechanical &amp; Incident Chaos Multiplier</span>
                  <span className="font-mono-tabular text-[#F4F6F9]">{career.difficulty.chaosMultiplier}x</span>
                </span>
                <input
                  type="range"
                  min={0.5}
                  max={1.8}
                  step={0.1}
                  value={career.difficulty.chaosMultiplier}
                  onChange={(e) => onUpdateDifficulty({ ...career.difficulty, chaosMultiplier: Number(e.target.value) })}
                  className="mt-1 w-full accent-[#FFB800]"
                />
              </label>

              <label className="flex items-center justify-between pt-2">
                <span className="text-[#CBD5E1]">Auto-Refurbish HQ Facilities below 75% Condition</span>
                <input
                  type="checkbox"
                  checked={career.difficulty.autoRefurbishFacilities}
                  onChange={(e) => onUpdateDifficulty({ ...career.difficulty, autoRefurbishFacilities: e.target.checked })}
                  className="h-4 w-4 accent-[#00D26A]"
                />
              </label>
            </div>
          </section>

          {/* JSON Data Pack Editor & Validator */}
          <section className="border border-[#232B3A] bg-[#141923] p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-[#232B3A] pb-3">
              <FileJson className="h-4 w-4 text-[#00D26A]" aria-hidden="true" />
              <h2 className="font-display text-xl font-semibold">JSON Data-Pack &amp; [TUNE] Editor</h2>
            </div>

            <textarea
              value={packText}
              onChange={(e) => setPackText(e.target.value)}
              rows={10}
              aria-label="Tuning JSON Data Pack"
              className="w-full border border-[#232B3A] bg-[#0B0E14] p-3 font-mono-tabular text-xs text-[#CBD5E1] focus:border-[#00E5FF] focus:outline-none"
            />

            {validationResult && (
              <div
                className={`border p-3 text-xs flex items-center gap-2 ${
                  validationResult.valid
                    ? 'border-[#00D26A] bg-[#00D26A]/10 text-[#00D26A]'
                    : 'border-[#FF2E4C] bg-[#FF2E4C]/10 text-[#FF2E4C]'
                }`}
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{validationResult.msg}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleValidateAndApply}
              className="min-h-[40px] bg-[#00D26A] px-4 py-2 text-xs font-bold text-[#0B0E14] hover:bg-[#00E575]"
            >
              Validate &amp; Apply Data Pack
            </button>
          </section>
        </div>
      )}
    </div>
  );
};
