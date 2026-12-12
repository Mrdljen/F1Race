import React, { useState } from 'react';
import { FlaskConical, Sparkles } from 'lucide-react';
import { PRIVATE_TEST_INTENSITY_CONFIG } from '../config';
import { formatMillions } from '../ui';
import {
  AeroPartType,
  CareerState,
  PrivateTestFocusArea,
  PrivateTestIntensity,
} from '../types';

interface CarsPrivateTestPanelProps {
  career: CareerState;
  onRunPrivateTest?: (params: {
    driverId: string;
    focusArea: PrivateTestFocusArea;
    intensity: PrivateTestIntensity;
    circuitId?: string;
  }) => string | null;
  onConvertEngineeringPoints?: (params: { projectId?: string; partType?: AeroPartType }) => string | null;
}

const FOCUS_OPTIONS: { id: PrivateTestFocusArea; label: string }[] = [
  { id: 'AERO_CORRELATION', label: 'Aero Correlation (Underfloor)' },
  { id: 'TYRE_THERMALS', label: 'Tyre Thermals (Chassis)' },
  { id: 'SUSPENSION_MECHANICAL', label: 'Mechanical Grip (Suspension)' },
  { id: 'POWER_COOLING', label: 'Power & Cooling (Sidepods)' },
  { id: 'CIRCUIT_TELEMETRY', label: 'Circuit Telemetry (Rear Wing)' },
];

const PART_TYPES: { id: AeroPartType; label: string }[] = [
  { id: 'UNDERFLOOR', label: 'Underfloor' },
  { id: 'FRONT_WING', label: 'Front Wing' },
  { id: 'REAR_WING', label: 'Rear Wing' },
  { id: 'SIDEPODS', label: 'Sidepods' },
  { id: 'CHASSIS', label: 'Chassis' },
  { id: 'SUSPENSION', label: 'Suspension' },
];

export const CarsPrivateTestPanel: React.FC<CarsPrivateTestPanelProps> = ({
  career,
  onRunPrivateTest,
  onConvertEngineeringPoints,
}) => {
  const team = career.teams.find((t) => t.id === career.playerTeamId)!;
  const teamDrivers = career.drivers.filter(
    (d) => d.teamId === team.id && (d.contractType === 'MAIN' || d.contractType === 'AFFILIATE')
  );
  const [driverId, setDriverId] = useState<string>(teamDrivers[0]?.id ?? '');
  const [focusArea, setFocusArea] = useState<PrivateTestFocusArea>('AERO_CORRELATION');
  const [intensity, setIntensity] = useState<PrivateTestIntensity>('HALF_DAY');
  const [epTarget, setEpTarget] = useState<string>(team.activeProjects[0]?.id ?? 'PART:UNDERFLOOR');
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const isF2 = career.activeSeries === 'GP2';
  const cfg = PRIVATE_TEST_INTENSITY_CONFIG[intensity];
  const sessionCost = isF2 ? cfg.costF2Usd : cfg.costF1Usd;
  const testPoints = team.testPoints ?? 0;
  const engPoints = team.engineeringPoints ?? 0;
  const history = team.privateTestHistory ?? [];

  const handleRunTest = () => {
    if (!onRunPrivateTest) return;
    const err = onRunPrivateTest({ driverId, focusArea, intensity });
    setFeedback(
      err
        ? { ok: false, msg: err }
        : { ok: true, msg: `Private test complete (${cfg.laps} laps): Test & Engineering Points banked.` }
    );
  };

  const handleSpendEp = () => {
    if (!onConvertEngineeringPoints) return;
    const params = epTarget.startsWith('PROJ:')
      ? { projectId: epTarget.slice(5) }
      : { partType: epTarget.replace('PART:', '') as AeroPartType };
    const err = onConvertEngineeringPoints(params);
    setFeedback(
      err
        ? { ok: false, msg: err }
        : { ok: true, msg: 'Converted 25 Engineering Points into R&D progress!' }
    );
  };

  return (
    <section
      data-testid="private-testing-panel"
      className="border border-[#232B3A] bg-[#141923] p-5 space-y-4 text-xs"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#232B3A] pb-3">
        <div className="flex items-center gap-2">
          <FlaskConical className="h-4 w-4 text-[#00E5FF]" aria-hidden="true" />
          <h2 className="font-display text-xl font-semibold text-[#F4F6F9]">
            GPRO Private Track Testing &amp; Engineering Points
          </h2>
        </div>
        <div className="flex items-center gap-3 font-mono-tabular">
          <span className="border border-[#232B3A] bg-[#0B0E14] px-2.5 py-1 text-[#00E5FF]">
            TP: <strong>{testPoints}</strong>
          </span>
          <span className="border border-[#232B3A] bg-[#0B0E14] px-2.5 py-1 text-[#00D26A]">
            EP: <strong>{engPoints}</strong>
          </span>
        </div>
      </div>

      {feedback && (
        <div
          className={`border p-2.5 ${
            feedback.ok ? 'border-[#00D26A] bg-[#00D26A]/10 text-[#00D26A]' : 'border-[#FF2E4C] bg-[#FF2E4C]/10 text-[#FF2E4C]'
          }`}
        >
          {feedback.msg}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <label className="block">
          <span className="text-[#8E9BAE]">Test Driver</span>
          <select
            value={driverId}
            onChange={(e) => setDriverId(e.target.value)}
            aria-label="Private Test Driver"
            className="mt-1 w-full border border-[#232B3A] bg-[#0B0E14] px-2.5 py-2 text-xs text-[#F4F6F9]"
          >
            {teamDrivers.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.code}) · Adapt {d.attributes.adaptability}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-[#8E9BAE]">Program Focus</span>
          <select
            value={focusArea}
            onChange={(e) => setFocusArea(e.target.value as PrivateTestFocusArea)}
            aria-label="Private Test Focus"
            className="mt-1 w-full border border-[#232B3A] bg-[#0B0E14] px-2.5 py-2 text-xs text-[#F4F6F9]"
          >
            {FOCUS_OPTIONS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
        </label>

        <div>
          <span className="text-[#8E9BAE] block mb-1">Session Intensity</span>
          <div className="grid grid-cols-3 gap-1">
            {(['SHAKEDOWN', 'HALF_DAY', 'FULL_DAY'] as PrivateTestIntensity[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setIntensity(key)}
                className={`min-h-[34px] border px-1.5 font-semibold ${
                  intensity === key
                    ? 'border-[#00E5FF] bg-[#00E5FF] text-[#0B0E14]'
                    : 'border-[#232B3A] bg-[#0B0E14] text-[#CBD5E1]'
                }`}
              >
                {key === 'SHAKEDOWN' ? 'Shake' : key === 'HALF_DAY' ? 'Half' : 'Full'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-[#232B3A] pt-3">
        <div className="text-[#8E9BAE] font-mono-tabular">
          {cfg.laps} Laps · Cost <strong className="text-[#F4F6F9]">{formatMillions(sessionCost)}</strong> · Est.{' '}
          <strong className="text-[#00E5FF]">+{cfg.baseTestPoints} TP</strong> /{' '}
          <strong className="text-[#00D26A]">+{cfg.baseEngPoints} EP</strong> · Reveals Part Correlations
        </div>
        <button
          type="button"
          onClick={handleRunTest}
          disabled={!driverId || team.cashUsd < sessionCost}
          className="min-h-[38px] bg-[#00E5FF] px-4 py-1.5 font-bold text-[#0B0E14] hover:bg-[#33ECFF] disabled:opacity-40 whitespace-nowrap"
        >
          Run Private Test ({formatMillions(sessionCost)})
        </button>
      </div>

      {/* Convert 25 EP */}
      <div className="border-t border-[#232B3A] pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-1">
          <Sparkles className="h-3.5 w-3.5 text-[#00D26A] shrink-0" aria-hidden="true" />
          <select
            value={epTarget}
            onChange={(e) => setEpTarget(e.target.value)}
            aria-label="Engineering Points Target"
            className="w-full max-w-xs border border-[#232B3A] bg-[#0B0E14] px-2.5 py-1.5 text-xs text-[#F4F6F9]"
          >
            {team.activeProjects.map((p) => (
              <option key={p.id} value={`PROJ:${p.id}`}>
                Accelerate: {p.specName} ({p.daysRemaining}d left)
              </option>
            ))}
            {PART_TYPES.map((pt) => (
              <option key={pt.id} value={`PART:${pt.id}`}>
                Boost Expertise: {pt.label} (+1.4 pts)
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={handleSpendEp}
          disabled={engPoints < 25}
          className="min-h-[34px] border border-[#00D26A] bg-[#0B0E14] px-3 py-1 font-semibold text-[#00D26A] hover:bg-[#00D26A] hover:text-[#0B0E14] disabled:opacity-40 whitespace-nowrap"
        >
          Spend 25 EP
        </button>
      </div>

      {history.length > 0 && (
        <div className="border-t border-[#232B3A] pt-2.5 space-y-1.5 max-h-36 overflow-y-auto">
          {history.slice(0, 4).map((item) => (
            <div key={item.id} className="border border-[#232B3A] bg-[#0B0E14] px-2.5 py-1.5 text-[11px] text-[#CBD5E1]">
              <span className="font-mono-tabular text-[#8E9BAE] mr-2">D{item.day}</span>
              <span>{item.summary}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
