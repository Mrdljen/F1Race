import React from 'react';
import { ShieldCheck, Trophy, Wrench } from 'lucide-react';
import { buildInitialF2Teams, buildInitialTeams, POWERTRAIN_SUPPLIERS } from '../../data/worldData';
import { CreateTeamConfig } from '../../engine/economy';
import { CareerModeType } from '../../types';
import { CustomConstructorForm } from './CustomConstructorForm';

const TEAMS_PREVIEW = buildInitialTeams('team_solis');
const F2_TEAMS_PREVIEW = buildInitialF2Teams('f2_prema');
const F1_POWERTRAINS = POWERTRAIN_SUPPLIERS.filter((pt) => pt.id !== 'pt_mecachrome');

interface ConstructorConfigPanelProps {
  selectedMode: CareerModeType;
  selectedTeamId: string;
  onSelectTeamId: (id: string) => void;
  selectedF2TeamId: string;
  onSelectF2TeamId: (id: string) => void;
  scenarioId: 'WET_CROSSOVER' | 'COST_CAP_CRUNCH';
  onSelectScenarioId: (id: 'WET_CROSSOVER' | 'COST_CAP_CRUNCH') => void;
  customConfig: CreateTeamConfig;
  onUpdateCustomConfig: (cfg: CreateTeamConfig) => void;
}

export const ConstructorConfigPanel: React.FC<ConstructorConfigPanelProps> = ({
  selectedMode,
  selectedTeamId,
  onSelectTeamId,
  selectedF2TeamId,
  onSelectF2TeamId,
  scenarioId,
  onSelectScenarioId,
  customConfig,
  onUpdateCustomConfig,
}) => {
  const activeTeamPreview = TEAMS_PREVIEW.find((t) => t.id === selectedTeamId) ?? TEAMS_PREVIEW[2];
  const activeF2Preview = F2_TEAMS_PREVIEW.find((t) => t.id === selectedF2TeamId) ?? F2_TEAMS_PREVIEW[0];

  return (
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
                  onClick={() => onSelectTeamId(team.id)}
                  className={`min-h-[48px] flex items-center justify-between border px-3.5 py-2.5 text-left transition-colors ${
                    isSel ? 'border-[#00E5FF] bg-[#0B0E14] text-[#F4F6F9]' : 'border-[#232B3A] bg-[#0B0E14]/60 text-[#CBD5E1] hover:border-[#3A465E]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="h-6 w-2 shrink-0" style={{ backgroundColor: team.primaryColor }} aria-hidden="true" />
                    <div className="truncate">
                      <div className="text-sm font-semibold truncate">{team.name}</div>
                      <div className="text-xs text-[#8E9BAE]">{team.hqCountry} · {team.code}</div>
                    </div>
                  </div>
                  <span className="font-mono-tabular text-xs font-semibold text-[#CBD5E1] shrink-0 ml-2">
                    ${(team.cashUsd / 1_000_000).toFixed(0)}M
                  </span>
                </button>
              );
            })}
          </div>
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
              <div className="text-xs font-medium text-[#F4F6F9] mt-0.5">{activeTeamPreview.boardObjective}</div>
            </div>
          </div>
        </div>
      )}

      {selectedMode === 'CREATE_TEAM' && (
        <CustomConstructorForm
          customConfig={customConfig}
          f1Powertrains={F1_POWERTRAINS}
          onUpdateCustomConfig={onUpdateCustomConfig}
        />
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
                  onClick={() => onSelectF2TeamId(team.id)}
                  className={`min-h-[44px] flex items-center justify-between border px-3 py-2 text-left transition-colors ${
                    isSel ? 'border-[#00E5FF] bg-[#0B0E14] text-[#F4F6F9]' : 'border-[#232B3A] bg-[#0B0E14]/60 text-[#CBD5E1] hover:border-[#3A465E]'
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
            <div><div className="text-[#8E9BAE]">Stage 1 (R1–2)</div><div className="font-semibold text-[#F4F6F9]">Spec Garage &amp; Strategy</div></div>
            <div><div className="text-[#8E9BAE]">Stage 2 (R3–5)</div><div className="font-semibold text-[#00E5FF]">HQ Ops &amp; Driver Market</div></div>
            <div><div className="text-[#8E9BAE]">Stage 3 (R6–8)</div><div className="font-semibold text-[#FFB800]">Spend on F1 R&amp;D Prep</div></div>
            <div><div className="text-[#8E9BAE]">Season 2+</div><div className="font-semibold text-[#00D26A]">Full F1 ({activeF2Preview.code})</div></div>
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
              onClick={() => onSelectScenarioId('WET_CROSSOVER')}
              className={`w-full border p-4 text-left transition-colors ${
                scenarioId === 'WET_CROSSOVER' ? 'border-[#00E5FF] bg-[#0B0E14]' : 'border-[#232B3A] bg-[#0B0E14]/50 hover:border-[#3A465E]'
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
              onClick={() => onSelectScenarioId('COST_CAP_CRUNCH')}
              className={`w-full border p-4 text-left transition-colors ${
                scenarioId === 'COST_CAP_CRUNCH' ? 'border-[#00E5FF] bg-[#0B0E14]' : 'border-[#232B3A] bg-[#0B0E14]/50 hover:border-[#3A465E]'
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

      <div className="mt-6 pt-4 border-t border-[#232B3A] flex flex-wrap items-center justify-between gap-2 text-xs text-[#8E9BAE]">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#00D26A]" aria-hidden="true" />
          <span>Equal Physics AI · Open Part Expertise · Pre-Action Penalty Warnings</span>
        </div>
        <span className="font-mono-tabular">20 Hz Deterministic Core</span>
      </div>
    </div>
  );
};
