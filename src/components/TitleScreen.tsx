import React, { useEffect, useState } from 'react';
import { ChevronRight, RotateCcw, ShieldCheck, Trophy, Wrench } from 'lucide-react';
import { buildInitialF2Teams, buildInitialTeams, POWERTRAIN_SUPPLIERS } from '../data/worldData';
import { CreateTeamConfig } from '../engine/economy';
import { CareerModeType, ConceptPhilosophy } from '../types/game';

interface TitleScreenProps {
  hasSavedCareer: boolean;
  savedCareerSummary?: string;
  onStartCareer: (opts: {
    mode: CareerModeType;
    selectedTeamId?: string;
    createTeam?: CreateTeamConfig;
    scenarioId?: 'WET_CROSSOVER' | 'COST_CAP_CRUNCH';
  }) => void;
  onLoadSavedCareer: () => void;
}

const TEAMS_PREVIEW = buildInitialTeams('team_solis');
const F2_TEAMS_PREVIEW = buildInitialF2Teams('f2_prema');
const F1_POWERTRAINS = POWERTRAIN_SUPPLIERS.filter((pt) => pt.id !== 'pt_mecachrome');

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSavedCareer,
  savedCareerSummary,
  onStartCareer,
  onLoadSavedCareer,
}) => {
  const [selectedMode, setSelectedMode] = useState<CareerModeType>('FEEDER_LADDER');
  const [selectedTeamId, setSelectedTeamId] = useState<string>('team_solis');
  const [selectedF2TeamId, setSelectedF2TeamId] = useState<string>('f2_prema');
  const [scenarioId, setScenarioId] = useState<'WET_CROSSOVER' | 'COST_CAP_CRUNCH'>('WET_CROSSOVER');
  const [customConfig, setCustomConfig] = useState<CreateTeamConfig>({
    name: 'Andretti Cadillac GP',
    code: 'AND',
    hqCountry: 'United States',
    primaryColor: '#00E5FF',
    secondaryColor: '#141923',
    accentColor: '#F4F6F9',
    origin: 'MIDFIELD',
    powertrainId: 'pt_titan',
    conceptPhilosophy: 'DOWNWASH_COANDA',
  });

  const handleLaunch = () => {
    onStartCareer({
      mode: selectedMode,
      selectedTeamId: selectedMode === 'FEEDER_LADDER' ? selectedF2TeamId : selectedTeamId,
      createTeam: selectedMode === 'CREATE_TEAM' ? customConfig : undefined,
      scenarioId: selectedMode === 'SCENARIO' ? scenarioId : undefined,
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleLaunch();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const activeTeamPreview = TEAMS_PREVIEW.find((t) => t.id === selectedTeamId) ?? TEAMS_PREVIEW[2];
  const activeF2Preview = F2_TEAMS_PREVIEW.find((t) => t.id === selectedF2TeamId) ?? F2_TEAMS_PREVIEW[0];

  return (
    <div className="min-h-screen w-full bg-[#0B0E14] text-[#F4F6F9] flex flex-col justify-between">
      {/* Subtle geometric circuit grid backdrop */}
      <div className="mx-auto w-full max-w-6xl px-6 py-10 lg:py-14 flex-1 flex flex-col justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          {/* Left Hero Lockup & Mode Selector (Negative-Space Focus) */}
          <div className="lg:col-span-5 flex flex-col justify-between space-y-8">
            <div className="space-y-5">
              {/* Custom Inline SVG Title Emblem */}
              <div className="flex items-center gap-4">
                <svg
                  viewBox="0 0 56 56"
                  className="h-14 w-14 shrink-0"
                  aria-hidden="true"
                >
                  <rect x="2" y="2" width="52" height="52" fill="#141923" stroke="#232B3A" strokeWidth="2" />
                  <path d="M12 40 L26 14 L34 14 L20 40 Z" fill="#00E5FF" />
                  <path d="M26 40 L38 18 L45 18 L33 40 Z" fill="#F4F6F9" />
                  <rect x="12" y="43" width="32" height="3" fill="#00D26A" />
                </svg>
                <div>
                  <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#F4F6F9] leading-none">
                    APEX PRINCIPAL
                  </h1>
                  <p className="mt-1.5 text-sm text-[#8E9BAE]">
                    World Open-Wheel Championship · Team Operations &amp; Pit Wall Simulation
                  </p>
                </div>
              </div>

              <p className="text-sm sm:text-base leading-relaxed text-[#CBD5E1] max-w-xl">
                Lead a two-car constructor across multi-season rulesets, open part-expertise R&amp;D, strict Cost Cap accounting, and live pit-wall strategy. Every decision has a visible reason, cost, and consequence.
              </p>

              {/* Mode Selector Tabs */}
              <div className="space-y-2">
                <span className="block text-xs font-medium text-[#8E9BAE]">Career Entry Mode</span>
                <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="Career Mode">
                  {(
                    [
                      { id: 'FEEDER_LADDER', label: 'F2 Road to F1 (Guided)' },
                      { id: 'EXISTING', label: 'Direct F1 Constructor' },
                      { id: 'CREATE_TEAM', label: 'Create 11th F1 Team' },
                      { id: 'SCENARIO', label: 'Tactical Scenario' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      role="tab"
                      aria-selected={selectedMode === m.id}
                      onClick={() => setSelectedMode(m.id)}
                      className={`min-h-[44px] px-3 py-2 text-left text-sm font-medium border transition-colors ${
                        selectedMode === m.id
                          ? 'border-[#00E5FF] bg-[#141923] text-[#F4F6F9]'
                          : 'border-[#232B3A] bg-[#0B0E14] text-[#8E9BAE] hover:border-[#3A465E] hover:text-[#F4F6F9]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Primary CTA Cluster */}
            <div className="space-y-3 pt-2">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  data-start="true"
                  onClick={handleLaunch}
                  className="min-h-[48px] flex-1 bg-[#00D26A] px-6 py-3 text-sm font-bold text-[#0B0E14] hover:bg-[#00E575] transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <span>Start Career</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>

                {hasSavedCareer && (
                  <button
                    type="button"
                    onClick={onLoadSavedCareer}
                    className="min-h-[48px] border border-[#232B3A] bg-[#141923] px-5 py-3 text-sm font-semibold text-[#F4F6F9] hover:border-[#00E5FF] transition-colors flex items-center gap-2 whitespace-nowrap"
                  >
                    <RotateCcw className="h-4 w-4 text-[#00E5FF]" aria-hidden="true" />
                    <span>Resume Save</span>
                  </button>
                )}
              </div>
              {hasSavedCareer && savedCareerSummary && (
                <p className="text-xs text-[#8E9BAE]">Saved Career: {savedCareerSummary}</p>
              )}
              <p className="text-xs text-[#8E9BAE]">
                Press Enter or Space to start · Offline single-player · All rosters &amp; rules editable
              </p>
            </div>
          </div>

          {/* Right Configuration Panel */}
          <div className="lg:col-span-7 border border-[#232B3A] bg-[#141923] p-6 flex flex-col justify-between">
            {selectedMode === 'EXISTING' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between border-b border-[#232B3A] pb-3">
                  <h2 className="font-display text-2xl font-semibold">Select Constructor</h2>
                  <span className="text-xs text-[#8E9BAE] font-mono-tabular">2026 Season · 10 Constructors</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {TEAMS_PREVIEW.map((team) => {
                    const isSel = team.id === selectedTeamId;
                    return (
                      <button
                        key={team.id}
                        type="button"
                        onClick={() => setSelectedTeamId(team.id)}
                        className={`min-h-[48px] flex items-center justify-between border px-3.5 py-2.5 text-left transition-colors ${
                          isSel
                            ? 'border-[#00E5FF] bg-[#0B0E14] text-[#F4F6F9]'
                            : 'border-[#232B3A] bg-[#0B0E14]/60 text-[#CBD5E1] hover:border-[#3A465E]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="h-6 w-2 shrink-0"
                            style={{ backgroundColor: team.primaryColor }}
                            aria-hidden="true"
                          />
                          <div className="truncate">
                            <div className="text-sm font-semibold truncate">{team.name}</div>
                            <div className="text-xs text-[#8E9BAE]">
                              {team.hqCountry} · {team.code}
                            </div>
                          </div>
                        </div>
                        <span className="font-mono-tabular text-xs font-semibold text-[#CBD5E1] shrink-0 ml-2">
                          ${(team.cashUsd / 1_000_000).toFixed(0)}M
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Team Brief */}
                <div className="border-t border-[#232B3A] pt-4 grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                  <div>
                    <div className="text-xs text-[#8E9BAE]">Starting Cash</div>
                    <div className="font-mono-tabular text-base font-semibold text-[#00D26A]">
                      ${(activeTeamPreview.cashUsd / 1_000_000).toFixed(1)}M
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#8E9BAE]">Car Pace Index</div>
                    <div className="font-mono-tabular text-base font-semibold">
                      {activeTeamPreview.carStats.lowSpeedCornering} / 100
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#8E9BAE]">ATR Allocation</div>
                    <div className="font-mono-tabular text-base font-semibold">
                      {activeTeamPreview.atrPool.windTunnelHoursMax} hrs
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#8E9BAE]">Board Mandate</div>
                    <div className="text-xs font-medium text-[#F4F6F9] mt-0.5">
                      {activeTeamPreview.boardObjective}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {selectedMode === 'CREATE_TEAM' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-[#232B3A] pb-3">
                  <h2 className="font-display text-2xl font-semibold">Create 11th Constructor</h2>
                  <span className="text-xs text-[#8E9BAE]">Custom Origin &amp; Livery</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="block sm:col-span-2">
                    <span className="text-xs text-[#8E9BAE]">Team Name</span>
                    <input
                      type="text"
                      value={customConfig.name}
                      onChange={(e) => setCustomConfig({ ...customConfig, name: e.target.value })}
                      className="mt-1 w-full border border-[#232B3A] bg-[#0B0E14] px-3 py-2 text-sm text-[#F4F6F9] focus:border-[#00E5FF] focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-[#8E9BAE]">3-Letter Code</span>
                    <input
                      type="text"
                      maxLength={3}
                      value={customConfig.code}
                      onChange={(e) => setCustomConfig({ ...customConfig, code: e.target.value.toUpperCase() })}
                      className="mt-1 w-full border border-[#232B3A] bg-[#0B0E14] px-3 py-2 font-mono-tabular text-sm uppercase text-[#F4F6F9] focus:border-[#00E5FF] focus:outline-none"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-xs text-[#8E9BAE]">Starting Origin Archetype</span>
                    <select
                      value={customConfig.origin}
                      onChange={(e) =>
                        setCustomConfig({ ...customConfig, origin: e.target.value as CreateTeamConfig['origin'] })
                      }
                      className="mt-1 w-full border border-[#232B3A] bg-[#0B0E14] px-3 py-2 text-sm text-[#F4F6F9] focus:border-[#00E5FF] focus:outline-none"
                    >
                      <option value="UNDERDOG">Hungry Newcomer ($15M · Lvl 1 Fac · P10 Target)</option>
                      <option value="INNOVATOR">Technical Breakthrough ($25M · Lvl 3 Aero)</option>
                      <option value="MIDFIELD">Midfield Contender ($40M · Balanced Lvl 3)</option>
                      <option value="COMMERCIAL">Commercial Giant ($65M · High Sponsors)</option>
                      <option value="WORKS">Works Manufacturer ($80M · Podium Demand)</option>
                    </select>
                  </label>

                  <label className="block">
                    <span className="text-xs text-[#8E9BAE]">Powertrain Supplier</span>
                    <select
                      value={customConfig.powertrainId}
                      onChange={(e) => setCustomConfig({ ...customConfig, powertrainId: e.target.value })}
                      className="mt-1 w-full border border-[#232B3A] bg-[#0B0E14] px-3 py-2 text-sm text-[#F4F6F9] focus:border-[#00E5FF] focus:outline-none"
                    >
                      {F1_POWERTRAINS.map((pt) => (
                        <option key={pt.id} value={pt.id}>
                          {pt.name} (PWR {pt.power} · EFF {pt.fuelEfficiency} · ${(pt.annualFeeUsd / 1_000_000).toFixed(1)}M)
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-xs text-[#8E9BAE]">Aero Concept Philosophy</span>
                    <select
                      value={customConfig.conceptPhilosophy}
                      onChange={(e) =>
                        setCustomConfig({ ...customConfig, conceptPhilosophy: e.target.value as ConceptPhilosophy })
                      }
                      className="mt-1 w-full border border-[#232B3A] bg-[#0B0E14] px-3 py-2 text-sm text-[#F4F6F9] focus:border-[#00E5FF] focus:outline-none"
                    >
                      <option value="DOWNWASH_COANDA">Downwash Coanda (Balanced Cornering)</option>
                      <option value="OUTWASH_HIGH_RAKE">Outwash High-Rake (Peak Low-Speed)</option>
                      <option value="LOW_DRAG_ZERO_POD">Zero-Pod Low-Drag (Top Speed Bias)</option>
                    </select>
                  </label>

                  <div className="flex items-end gap-3">
                    <label className="flex-1 block">
                      <span className="text-xs text-[#8E9BAE]">Primary Livery</span>
                      <input
                        type="color"
                        value={customConfig.primaryColor}
                        onChange={(e) => setCustomConfig({ ...customConfig, primaryColor: e.target.value })}
                        className="mt-1 h-9 w-full cursor-pointer border border-[#232B3A] bg-[#0B0E14] p-0.5"
                      />
                    </label>
                    <label className="flex-1 block">
                      <span className="text-xs text-[#8E9BAE]">Accent Stripe</span>
                      <input
                        type="color"
                        value={customConfig.accentColor}
                        onChange={(e) => setCustomConfig({ ...customConfig, accentColor: e.target.value })}
                        className="mt-1 h-9 w-full cursor-pointer border border-[#232B3A] bg-[#0B0E14] p-0.5"
                      />
                    </label>
                  </div>
                </div>

                {/* Live Livery Swatch Preview */}
                <div className="border border-[#232B3A] bg-[#0B0E14] p-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-16 flex overflow-hidden border border-[#232B3A]">
                      <div className="flex-1" style={{ backgroundColor: customConfig.primaryColor }} />
                      <div className="w-3" style={{ backgroundColor: customConfig.accentColor }} />
                      <div className="w-4" style={{ backgroundColor: customConfig.secondaryColor }} />
                    </div>
                    <div>
                      <div className="text-sm font-semibold">{customConfig.name || 'Custom Team'}</div>
                      <div className="text-xs text-[#8E9BAE]">22-Car Grid · Guaranteed Prize Money Equity</div>
                    </div>
                  </div>
                  <span className="font-mono-tabular text-sm font-bold">{customConfig.code || 'AVG'}</span>
                </div>
              </div>
            )}

            {selectedMode === 'FEEDER_LADDER' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-[#232B3A] pb-3">
                  <div>
                    <h2 className="font-display text-2xl font-semibold">Select Formula 2 Team</h2>
                    <p className="text-xs text-[#8E9BAE]">Start streamlined in F2 · Unlock F1 mechanics progressively</p>
                  </div>
                  <Trophy className="h-5 w-5 text-[#FFB800]" aria-hidden="true" />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {F2_TEAMS_PREVIEW.map((team) => {
                    const isSel = team.id === selectedF2TeamId;
                    return (
                      <button
                        key={team.id}
                        type="button"
                        onClick={() => setSelectedF2TeamId(team.id)}
                        className={`min-h-[44px] flex items-center justify-between border px-3 py-2 text-left transition-colors ${
                          isSel
                            ? 'border-[#00E5FF] bg-[#0B0E14] text-[#F4F6F9]'
                            : 'border-[#232B3A] bg-[#0B0E14]/60 text-[#CBD5E1] hover:border-[#3A465E]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="h-5 w-2 shrink-0" style={{ backgroundColor: team.primaryColor }} aria-hidden="true" />
                          <div className="truncate">
                            <div className="text-sm font-semibold truncate">{team.name}</div>
                            <div className="text-[11px] text-[#8E9BAE]">{team.hqCountry} · {team.code}</div>
                          </div>
                        </div>
                        <span className="font-mono-tabular text-xs font-semibold text-[#00D26A] shrink-0 ml-2">
                          ${(team.cashUsd / 1_000_000).toFixed(1)}M
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="border-t border-[#232B3A] pt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <div className="text-[#8E9BAE]">Stage 1 (R1–2)</div>
                    <div className="font-semibold text-[#F4F6F9]">Spec Garage &amp; Strategy</div>
                  </div>
                  <div>
                    <div className="text-[#8E9BAE]">Stage 2 (R3–5)</div>
                    <div className="font-semibold text-[#00E5FF]">HQ Ops &amp; Driver Market</div>
                  </div>
                  <div>
                    <div className="text-[#8E9BAE]">Stage 3 (R6–8)</div>
                    <div className="font-semibold text-[#FFB800]">Spend on F1 R&amp;D Prep</div>
                  </div>
                  <div>
                    <div className="text-[#8E9BAE]">Season 2+</div>
                    <div className="font-semibold text-[#00D26A]">Full F1 ({activeF2Preview.code})</div>
                  </div>
                </div>
              </div>
            )}

            {selectedMode === 'SCENARIO' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-[#232B3A] pb-3">
                  <h2 className="font-display text-2xl font-semibold">Tactical Pit-Wall Scenarios</h2>
                  <Wrench className="h-5 w-5 text-[#00E5FF]" aria-hidden="true" />
                </div>
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => setScenarioId('WET_CROSSOVER')}
                    className={`w-full border p-4 text-left transition-colors ${
                      scenarioId === 'WET_CROSSOVER'
                        ? 'border-[#00E5FF] bg-[#0B0E14]'
                        : 'border-[#232B3A] bg-[#0B0E14]/50 hover:border-[#3A465E]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#F4F6F9]">Damp Crossover Crisis — Al-Sakhir</span>
                      <span className="text-xs font-mono-tabular text-[#00E5FF]">0.85 mm Water · Drying Line</span>
                    </div>
                    <p className="mt-1 text-xs text-[#8E9BAE]">
                      Manage Intermediates vs. early slick crossover while defending against high-downforce rivals.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setScenarioId('COST_CAP_CRUNCH')}
                    className={`w-full border p-4 text-left transition-colors ${
                      scenarioId === 'COST_CAP_CRUNCH'
                        ? 'border-[#00E5FF] bg-[#0B0E14]'
                        : 'border-[#232B3A] bg-[#0B0E14]/50 hover:border-[#3A465E]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#F4F6F9]">Cost Cap Audit Crunch ($131.8M / $135M)</span>
                      <span className="text-xs font-mono-tabular text-[#FFB800]">$3.2M Remaining</span>
                    </div>
                    <p className="mt-1 text-xs text-[#8E9BAE]">
                      Nurse worn components and rely on Warehouse spares without triggering a Minor or Material Cost Cap breach.
                    </p>
                  </button>
                </div>
              </div>
            )}

            {/* Shared Ground Rules Strip */}
            <div className="mt-6 pt-4 border-t border-[#232B3A] flex flex-wrap items-center justify-between gap-2 text-xs text-[#8E9BAE]">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#00D26A]" aria-hidden="true" />
                <span>Equal Physics AI · Open Part Expertise · Pre-Action Penalty Warnings</span>
              </div>
              <span className="font-mono-tabular">20 Hz Deterministic Core</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
