import React from 'react';
import { ChevronRight, RotateCcw } from 'lucide-react';
import { CareerModeType } from '../../types';

interface ModeSelectorProps {
  selectedMode: CareerModeType;
  onSelectMode: (mode: CareerModeType) => void;
  hasSavedCareer: boolean;
  savedCareerSummary?: string;
  onLaunch: () => void;
  onLoadSavedCareer: () => void;
}

const MODES: readonly { id: CareerModeType; label: string }[] = [
  { id: 'FEEDER_LADDER', label: 'F2 Road to F1 (Guided)' },
  { id: 'EXISTING', label: 'Direct F1 Constructor' },
  { id: 'CREATE_TEAM', label: 'Create 11th F1 Team' },
  { id: 'SCENARIO', label: 'Tactical Scenario' },
];

export const ModeSelector: React.FC<ModeSelectorProps> = ({
  selectedMode,
  onSelectMode,
  hasSavedCareer,
  savedCareerSummary,
  onLaunch,
  onLoadSavedCareer,
}) => (
  <div className="lg:col-span-5 flex flex-col justify-between space-y-8">
    <div className="space-y-5">
      <div className="flex items-center gap-4">
        <svg viewBox="0 0 56 56" className="h-14 w-14 shrink-0" aria-hidden="true">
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

      <div className="space-y-2">
        <span className="block text-xs font-medium text-[#8E9BAE]">Career Entry Mode</span>
        <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="Career Mode">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={selectedMode === m.id}
              onClick={() => onSelectMode(m.id)}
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

    <div className="space-y-3 pt-2">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          data-start="true"
          onClick={onLaunch}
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
);
