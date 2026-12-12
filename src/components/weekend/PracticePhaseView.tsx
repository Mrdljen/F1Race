import React, { useState } from 'react';
import { Sliders, Wrench } from 'lucide-react';
import { computeSetupBalanceSummary } from '../../physics';
import { Circuit, Driver, RaceWeekendState, SetupValues } from '../../types';
import { ConfirmModal } from '../ConfirmModal';

interface PracticePhaseViewProps {
  weekend: RaceWeekendState;
  circuit: Circuit;
  car1Driver?: Driver;
  car2Driver?: Driver;
  onRunPracticeStint: (carSlot: 1 | 2) => void;
  onAutoSetup: (carSlot: 1 | 2) => void;
  onUpdateSetup: (carSlot: 1 | 2, setup: SetupValues) => void;
  onEnterQualifying: () => void;
}

const SETUP_FIELDS = [
  { key: 'frontWing', label: 'Front Wing Angle', hint: 'Higher = Oversteer / Turn-in bite · Lower = Understeer / +Top Speed' },
  { key: 'rearWing', label: 'Rear Wing Balance', hint: 'Higher = Traction & Braking Stability · Lower = Straight Speed' },
  { key: 'antiRoll', label: 'Anti-Roll Distribution', hint: 'Higher = Responsive Apex · Lower = Kerb Compliance' },
  { key: 'camber', label: 'Tyre Camber', hint: 'Higher = Mid-corner Grip, +Inner Wear · Lower = Braking Bite' },
  { key: 'toeOut', label: 'Toe-Out Geometry', hint: 'Higher = Sharp Entry · Lower = Straight Stability' },
] as const;

export const PracticePhaseView: React.FC<PracticePhaseViewProps> = ({
  weekend,
  circuit,
  car1Driver,
  car2Driver,
  onRunPracticeStint,
  onAutoSetup,
  onUpdateSetup,
  onEnterQualifying,
}) => {
  const [practiceCar, setPracticeCar] = useState<1 | 2>(1);
  const [parcFermeConfirmOpen, setParcFermeConfirmOpen] = useState(false);

  const activeSetup = practiceCar === 1 ? weekend.car1Setup : weekend.car2Setup;
  const activeFeedbackList = practiceCar === 1 ? weekend.car1SetupFeedback : weekend.car2SetupFeedback;
  const latestFeedback = activeFeedbackList[0] ?? null;
  const activeConf = practiceCar === 1 ? weekend.car1SetupConfidencePct : weekend.car2SetupConfidencePct;
  const activeAcclim = practiceCar === 1 ? weekend.car1AcclimatisationPct : weekend.car2AcclimatisationPct;
  const activeDriver = practiceCar === 1 ? car1Driver : car2Driver;
  const balance = computeSetupBalanceSummary(activeSetup);

  const traitBiasHint = activeDriver
    ? activeDriver.aggression === 'HIGH'
      ? `${activeDriver.code} attacks kerbs & late braking — prefers sharper front-wing bite & toe-out.`
      : activeDriver.aggression === 'LOW'
        ? `${activeDriver.code} prioritizes smooth exits — prefers higher rear-wing traction stability.`
        : `${activeDriver.code} favors balanced neutral rotation matched to smoothness (${activeDriver.attributes.smoothness}).`
    : '';

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#232B3A] pb-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Free Practice &amp; Setup Calibration</h1>
          <p className="text-xs text-[#8E9BAE] mt-1">
            {circuit.name} · Car 1 and Car 2 have distinct sweet spots based on each driver&apos;s braking, smoothness, and aggression traits.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex border border-[#232B3A] bg-[#141923] p-1">
            <button
              type="button"
              onClick={() => setPracticeCar(1)}
              className={`min-h-[36px] px-3 py-1 text-xs font-semibold ${practiceCar === 1 ? 'bg-[#00E5FF] text-[#0B0E14]' : 'text-[#8E9BAE]'}`}
            >
              Car 1 · {car1Driver?.code} ({weekend.car1SetupConfidencePct}%)
            </button>
            <button
              type="button"
              onClick={() => setPracticeCar(2)}
              className={`min-h-[36px] px-3 py-1 text-xs font-semibold ${practiceCar === 2 ? 'bg-[#00E5FF] text-[#0B0E14]' : 'text-[#8E9BAE]'}`}
            >
              Car 2 · {car2Driver?.code} ({weekend.car2SetupConfidencePct}%)
            </button>
          </div>

          <button
            type="button"
            onClick={() => setParcFermeConfirmOpen(true)}
            className="min-h-[42px] bg-[#00D26A] px-5 py-2 text-sm font-bold text-[#0B0E14] hover:bg-[#00E575] whitespace-nowrap"
          >
            Proceed to Qualifying
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 border border-[#232B3A] bg-[#141923] p-5 space-y-5">
          <div className="flex items-center justify-between border-b border-[#232B3A] pb-3">
            <div className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-[#00E5FF]" aria-hidden="true" />
              <h2 className="font-display text-xl font-semibold">Car {practiceCar} Setup ({activeDriver?.name})</h2>
            </div>
            <div className="text-xs font-mono-tabular">
              Confidence: <strong className="text-[#00D26A]">{activeConf}%</strong> · Acclim: <strong>{activeAcclim}%</strong>
            </div>
          </div>

          {traitBiasHint && (
            <div className="border border-[#232B3A] bg-[#0B0E14] px-3 py-2 text-xs text-[#CBD5E1]">
              <strong className="text-[#00E5FF]">Driver Bias:</strong> {traitBiasHint}
            </div>
          )}

          <div className="space-y-4">
            {SETUP_FIELDS.map((item) => {
              const note = latestFeedback?.notes.find((n) => n.parameter === item.key);
              return (
                <div key={item.key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#F4F6F9]">{item.label}</span>
                    <div className="flex items-center gap-3">
                      {note && (
                        <span className="font-mono-tabular text-[#00E5FF]">
                          Target Band: {note.targetRange[0]}–{note.targetRange[1]}
                        </span>
                      )}
                      <span className="font-mono-tabular font-bold text-[#F4F6F9] w-8 text-right">{activeSetup[item.key]}</span>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={activeSetup[item.key]}
                    onChange={(e) => onUpdateSetup(practiceCar, { ...activeSetup, [item.key]: Number(e.target.value) })}
                    aria-label={item.label}
                    className="w-full accent-[#00E5FF]"
                  />
                  <div className="flex justify-between text-[11px] text-[#8E9BAE]">
                    <span>{item.hint}</span>
                    {note && (
                      <span className={note.verdict === 'OPTIMAL' || note.verdict === 'GREAT' ? 'text-[#00D26A] font-semibold' : 'text-[#FFB800] font-semibold'}>
                        {note.verdict} {note.hintDirection === 'HIGHER' ? '▲ Higher' : note.hintDirection === 'LOWER' ? '▼ Lower' : '✓ Locked'}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#232B3A] pt-4">
            <button
              type="button"
              onClick={() => onAutoSetup(practiceCar)}
              className="min-h-[40px] border border-[#232B3A] bg-[#0B0E14] px-4 py-2 text-xs font-semibold text-[#CBD5E1] hover:border-[#00E5FF]"
            >
              Auto-Setup for {activeDriver?.code} (~74–83% Baseline)
            </button>
            <button
              type="button"
              onClick={() => onRunPracticeStint(practiceCar)}
              className="min-h-[40px] bg-[#00E5FF] px-5 py-2 text-xs font-bold text-[#0B0E14] hover:bg-[#33ECFF]"
            >
              Run Calibration Stint ($65k · Stint #{activeFeedbackList.length + 1})
            </button>
          </div>
        </section>

        <section className="lg:col-span-5 border border-[#232B3A] bg-[#141923] p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-[#232B3A] pb-3">
            <Wrench className="h-4 w-4 text-[#00D26A]" aria-hidden="true" />
            <h2 className="font-display text-xl font-semibold">Car Balance &amp; Driver Feedback</h2>
          </div>

          <div className="border border-[#232B3A] bg-[#0B0E14] p-3.5 space-y-2.5 text-xs">
            <div className="text-[11px] font-semibold text-[#8E9BAE] uppercase tracking-wider">Live Car Handling Characteristics</div>
            {(
              [
                ['Oversteer Balance', balance.oversteerPct, '#00E5FF'],
                ['Braking Stability', balance.brakingStabilityPct, '#00D26A'],
                ['Corner Exit Traction', balance.tractionPct, '#FFB800'],
                ['Straight-Line Speed', balance.straightSpeedPct, '#A78BFA'],
              ] as const
            ).map(([label, val, color]) => (
              <div key={label} className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#CBD5E1]">{label}</span>
                  <span className="font-mono-tabular font-semibold" style={{ color }}>{val}%</span>
                </div>
                <div className="h-1.5 bg-[#141923] overflow-hidden">
                  <div className="h-full transition-all" style={{ width: `${val}%`, backgroundColor: color }} />
                </div>
              </div>
            ))}
          </div>

          {!latestFeedback ? (
            <div className="border border-[#232B3A] bg-[#0B0E14] p-5 text-xs text-[#8E9BAE] space-y-1.5">
              <div className="font-semibold text-[#F4F6F9]">Multi-Stint Setup Window Calibration</div>
              <p>
                Run Stint 1 ($65k) to get wide asymmetric target bands and directional feedback, then run Stints 2–3 to narrow the bands down toward 96–100% Race Confidence.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="border border-[#00E5FF]/40 bg-[#00E5FF]/5 p-2.5 text-[11px] text-[#CBD5E1]">
                {latestFeedback.attempt === 1
                  ? 'Stint 1 Bracket Skew Active: True sweet spot sits off-center inside the band. Follow driver arrows and run Stint 2 to narrow it down.'
                  : latestFeedback.attempt === 2
                    ? 'Stint 2 Narrowed Window: Getting closer — dial sliders toward Great/Optimal and run Stint 3 for peak Race Setup pace!'
                    : 'Stint 3 Precision Calibration: Target brackets locked around exact apex sweet spots.'}
              </div>
              <div className="flex items-center justify-between text-xs text-[#8E9BAE]">
                <span>Calibration Stint #{latestFeedback.attempt}</span>
                <span className="font-mono-tabular font-bold text-[#00D26A]">Confidence: {latestFeedback.overallConfidencePct}%</span>
              </div>
              <div className="space-y-2">
                {latestFeedback.notes.map((n) => (
                  <div key={n.parameter} className="border border-[#232B3A] bg-[#0B0E14] p-3 text-xs space-y-1">
                    <div className="flex justify-between font-semibold">
                      <span className="text-[#F4F6F9]">{n.label}</span>
                      <span className={n.verdict === 'OPTIMAL' || n.verdict === 'GREAT' ? 'text-[#00D26A]' : 'text-[#FFB800]'}>
                        {n.verdict} {n.hintDirection === 'HIGHER' ? '▲' : n.hintDirection === 'LOWER' ? '▼' : '✓'}
                      </span>
                    </div>
                    <p className="text-[#CBD5E1]">{n.message}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      <ConfirmModal
        open={parcFermeConfirmOpen}
        title="Lock Parc Fermé & Enter Qualifying?"
        severity="WARNING"
        summary="Entering Qualifying locks chassis, wing, suspension, and geometry setups under Parc Fermé rules. You will run Q1, Q2, and Q3 live from the pit wall."
        consequences={[
          { label: `Car 1 (${car1Driver?.code}) Setup Confidence`, value: `${weekend.car1SetupConfidencePct}%` },
          { label: `Car 2 (${car2Driver?.code}) Setup Confidence`, value: `${weekend.car2SetupConfidencePct}%` },
        ]}
        confirmLabel="Lock Setup & Enter Qualifying"
        onConfirm={() => {
          setParcFermeConfirmOpen(false);
          onEnterQualifying();
        }}
        onCancel={() => setParcFermeConfirmOpen(false)}
      />
    </div>
  );
};
