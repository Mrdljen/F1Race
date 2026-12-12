import React, { useState } from 'react';
import { CheckCircle2, FileJson, Sliders } from 'lucide-react';
import { validateDataPack } from '../../engine/economy';
import { CareerState, DifficultySettings, TuningConfig } from '../../types';

interface ModdingTuningTabProps {
  career: CareerState;
  onUpdateDifficulty: (diff: DifficultySettings) => void;
  onUpdateTuning: (tuning: TuningConfig) => void;
}

export const ModdingTuningTab: React.FC<ModdingTuningTabProps> = ({
  career,
  onUpdateDifficulty,
  onUpdateTuning,
}) => {
  const [packText, setPackText] = useState(JSON.stringify({ tuning: career.tuning }, null, 2));
  const [validationResult, setValidationResult] = useState<{ valid: boolean; msg: string } | null>(null);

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
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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
  );
};
