import React, { useState } from 'react';
import { Award, Briefcase, HeartPulse, Lock, UserPlus } from 'lucide-react';
import { getProgressionUnlocks } from '../engine/economy';
import { CareerState, Driver } from '../types/game';

interface PersonnelViewProps {
  career: CareerState;
  onPromoteAffiliate: (driverId: string, seat: 1 | 2) => void;
  onSignFreeAgentDriver: (driverId: string, seat: 1 | 2, offerSalary: number, years: number) => string | null;
}

function renderFiveStarBand(score100: number): string {
  const stars = Math.max(1, Math.min(5, Math.round((score100 / 100) * 5)));
  return `${'★'.repeat(stars)}${'☆'.repeat(5 - stars)}`;
}

export const PersonnelView: React.FC<PersonnelViewProps> = ({
  career,
  onPromoteAffiliate,
  onSignFreeAgentDriver,
}) => {
  const unlocks = getProgressionUnlocks(career);
  const [tab, setTab] = useState<'ROSTER' | 'STAFF' | 'MARKET' | 'FEEDER'>('ROSTER');
  const [negotiatingDriver, setNegotiatingDriver] = useState<Driver | null>(null);
  const [targetSeat, setTargetSeat] = useState<1 | 2>(2);
  const [offerSalary, setOfferSalary] = useState<number>(2_000_000);
  const [offerYears, setOfferYears] = useState<number>(2);
  const [negFeedback, setNegFeedback] = useState<string | null>(null);

  const playerMainDrivers = career.drivers.filter(
    (d) => d.teamId === career.playerTeamId && d.contractType === 'MAIN'
  );
  const playerAffiliates = career.drivers.filter(
    (d) => d.teamId === career.playerTeamId && d.contractType === 'AFFILIATE'
  );
  const playerStaff = career.staff.filter((s) => s.teamId === career.playerTeamId);
  const freeAgents = career.drivers.filter((d) => d.contractType === 'FREE_AGENT');
  const gp2Grid = career.drivers
    .filter((d) => d.feederTier === 'GP2')
    .sort((a, b) => (b.feederPoints ?? 0) - (a.feederPoints ?? 0));
  const gp3Grid = career.drivers
    .filter((d) => d.feederTier === 'GP3')
    .sort((a, b) => (b.feederPoints ?? 0) - (a.feederPoints ?? 0));

  const openNegotiation = (drv: Driver) => {
    setNegotiatingDriver(drv);
    setOfferSalary(Math.round(drv.salaryAnnual * 1.05));
    setOfferYears(2);
    setNegFeedback(null);
  };

  const submitNegotiation = () => {
    if (!negotiatingDriver) return;
    const err = onSignFreeAgentDriver(negotiatingDriver.id, targetSeat, offerSalary, offerYears);
    if (err) {
      setNegFeedback(err);
    } else {
      setNegotiatingDriver(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#232B3A] pb-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Drivers, Academy &amp; Leadership</h1>
          <p className="text-xs text-[#8E9BAE] mt-1">
            Mentality modifiers capped at ±{career.tuning.mentality_stat_cap} · All mood changes include explicit Cause &amp; Fix
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-[#141923] p-1 border border-[#232B3A]">
          {(
            [
              { id: 'ROSTER', label: 'Race Seats & Academy' },
              { id: 'STAFF', label: 'Engineers & Chiefs' },
              { id: 'MARKET', label: unlocks.canAccessDriverMarket ? 'Driver Market' : 'Driver Market (R3)' },
              { id: 'FEEDER', label: 'GP2 / GP3 Feeder' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === t.id ? 'bg-[#00E5FF] text-[#0B0E14]' : 'text-[#8E9BAE] hover:text-[#F4F6F9]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'ROSTER' && (
        <div className="space-y-6">
          {/* Main Race Drivers */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {playerMainDrivers.map((drv) => {
              const ovr = Math.round(
                (drv.attributes.cornering + drv.attributes.braking + drv.attributes.smoothness + drv.attributes.accuracy) / 4
              );
              return (
                <section key={drv.id} className="border border-[#232B3A] bg-[#141923] p-5 space-y-4">
                  <div className="flex items-start justify-between gap-4 border-b border-[#232B3A] pb-3">
                    <div className="flex items-center gap-3.5">
                      <div
                        className="h-12 w-12 shrink-0 flex items-center justify-center font-display text-xl font-bold text-[#0B0E14]"
                        style={{ backgroundColor: `hsl(${drv.portraitHue}, 68%, 58%)` }}
                      >
                        {drv.code}
                      </div>
                      <div>
                        <div className="text-xs text-[#8E9BAE]">
                          Car {drv.seatIndex} · #{drv.number} · {drv.nationality} · Age {drv.age}
                        </div>
                        <h2 className="font-display text-2xl font-bold text-[#F4F6F9]">{drv.name}</h2>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-[#FFB800] tracking-wider">{renderFiveStarBand(ovr)}</div>
                      <div className="font-mono-tabular text-sm font-bold text-[#F4F6F9]">OVR {ovr}/100</div>
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-[#CBD5E1]">{drv.bio}</p>

                  {/* Self-Explaining Mentality Breakdown */}
                  <div className="border border-[#232B3A] bg-[#0B0E14] p-3.5 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 font-semibold text-[#F4F6F9]">
                        <HeartPulse className="h-3.5 w-3.5 text-[#00D26A]" aria-hidden="true" />
                        <span>Mentality: {drv.mentality.state}</span>
                      </span>
                      <span className="font-mono-tabular font-semibold text-[#00E5FF]">
                        {drv.mentality.statModifier >= 0 ? '+' : ''}
                        {drv.mentality.statModifier} attr (Cap ±2.5)
                      </span>
                    </div>
                    <div className="text-[#CBD5E1]">Cause: {drv.mentality.cause}</div>
                    <div className="text-[#8E9BAE]">Suggested Fix: {drv.mentality.suggestedFix}</div>
                  </div>

                  {/* Underlying Precision Attributes */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                    {(
                      [
                        ['Cornering', drv.attributes.cornering],
                        ['Braking', drv.attributes.braking],
                        ['Smoothness', drv.attributes.smoothness],
                        ['Overtaking', drv.attributes.overtaking],
                        ['Defending', drv.attributes.defending],
                      ] as const
                    ).map(([label, val]) => (
                      <div key={label} className="border border-[#232B3A] bg-[#0B0E14] p-2">
                        <div className="text-[11px] text-[#8E9BAE]">{label}</div>
                        <div className="font-mono-tabular font-bold text-[#F4F6F9]">{val}</div>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between text-xs text-[#8E9BAE] pt-1">
                    <span>
                      Salary: ${(drv.salaryAnnual / 1_000_000).toFixed(2)}M/yr{' '}
                      {unlocks.isF2 ? '(F2 Contract)' : '(Cap Exempt)'}
                    </span>
                    <span>{drv.contractYearsLeft} yr remaining · {drv.careerStats.wins} Wins</span>
                  </div>
                </section>
              );
            })}
          </div>

          {/* Affiliate Academy with One-Click Promotion */}
          <section className="border border-[#232B3A] bg-[#141923] p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-[#232B3A] pb-3">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-[#00E5FF]" aria-hidden="true" />
                <h2 className="font-display text-xl font-semibold">Affiliate Academy (One-Click Promotion)</h2>
              </div>
              <span className="text-xs text-[#8E9BAE]">{playerAffiliates.length} Contracted Prospects</span>
            </div>

            {playerAffiliates.length === 0 ? (
              <p className="text-xs text-[#8E9BAE]">
                No affiliates currently contracted.{' '}
                {unlocks.canAccessDriverMarket
                  ? 'Sign rising talent from the Driver Market or GP2/GP3 Feeder pools.'
                  : 'Driver Market scouting opens at Round 3.'}
              </p>
            ) : (
              <div className="divide-y divide-[#232B3A]">
                {playerAffiliates.map((aff) => (
                  <div key={aff.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="text-sm font-semibold text-[#F4F6F9]">
                        {aff.name} ({aff.code}) · Age {aff.age} · {aff.feederTier ?? 'Reserve'}
                      </div>
                      <div className="text-[#8E9BAE] mt-0.5">
                        {aff.bio} · Potential {aff.developmentPotential}/100
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onPromoteAffiliate(aff.id, 1)}
                        className="min-h-[36px] border border-[#232B3A] bg-[#0B0E14] px-3 py-1.5 font-semibold hover:border-[#00E5FF]"
                      >
                        Promote to Car 1
                      </button>
                      <button
                        type="button"
                        onClick={() => onPromoteAffiliate(aff.id, 2)}
                        className="min-h-[36px] bg-[#00D26A] text-[#0B0E14] px-3 py-1.5 font-bold hover:bg-[#00E575]"
                      >
                        Promote to Car 2
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {tab === 'STAFF' && (
        <section className="border border-[#232B3A] bg-[#141923]">
          <div className="flex items-center gap-2 border-b border-[#232B3A] px-5 py-3.5">
            <Briefcase className="h-4 w-4 text-[#00E5FF]" aria-hidden="true" />
            <h2 className="font-display text-xl font-semibold">Technical Leadership &amp; Race Engineers</h2>
          </div>
          <div className="divide-y divide-[#232B3A]">
            {playerStaff.map((s) => (
              <div key={s.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs text-[#8E9BAE]">
                    {s.role.replace(/_/g, ' ')}{' '}
                    {s.assignedCar ? `· Car ${s.assignedCar}` : unlocks.isF2 ? '· F2 Leadership' : '· Executive (Cap Exempt)'}
                  </div>
                  <div className="text-base font-semibold text-[#F4F6F9]">{s.name}</div>
                  <div className="text-xs text-[#CBD5E1]">
                    Specialty: {s.specialty} · Mentality: {s.mentality.state} ({s.mentality.cause})
                  </div>
                </div>
                <div className="flex items-center gap-6 text-right font-mono-tabular text-xs shrink-0">
                  {s.role === 'RACE_ENGINEER' && (
                    <div>
                      <div className="text-[#8E9BAE]">Driver Affinity</div>
                      <div className="text-base font-bold text-[#00E5FF]">{s.driverAffinity}%</div>
                    </div>
                  )}
                  <div>
                    <div className="text-[#8E9BAE]">Rating</div>
                    <div className="text-base font-bold text-[#F4F6F9]">{s.rating}/100</div>
                  </div>
                  <div>
                    <div className="text-[#8E9BAE]">Salary</div>
                    <div className="text-sm font-semibold">${(s.salaryAnnual / 1_000_000).toFixed(2)}M</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === 'MARKET' && !unlocks.canAccessDriverMarket && (
        <section className="border border-[#FFB800]/50 bg-[#141923] p-6 space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#FFB800]">
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span>Driver Market &amp; Contract Scouting Unlocks at Round 3</span>
          </div>
          <p className="text-xs text-[#CBD5E1] leading-relaxed">
            In Stage 1 (Rounds 1–2), stick with your current Formula 2 lineup while learning setup calibration and weekend pit calls. Contract negotiations and free-agent scouting open automatically at Round 3 alongside HQ Operations.
          </p>
        </section>
      )}

      {tab === 'MARKET' && unlocks.canAccessDriverMarket && (
        <section className="border border-[#232B3A] bg-[#141923]">
          <div className="flex items-center justify-between border-b border-[#232B3A] px-5 py-3.5">
            <div className="flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-[#00D26A]" aria-hidden="true" />
              <h2 className="font-display text-xl font-semibold">Free Agents &amp; Scouted Drivers</h2>
            </div>
            <span className="text-xs text-[#8E9BAE]">Quick + Advanced Contract Paths</span>
          </div>
          <div className="divide-y divide-[#232B3A]">
            {freeAgents.map((drv) => {
              const ovr = Math.round((drv.attributes.cornering + drv.attributes.braking + drv.attributes.smoothness) / 3);
              return (
                <div key={drv.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="text-base font-semibold text-[#F4F6F9]">
                      {drv.name} ({drv.code}) · Age {drv.age} · {drv.nationality}
                    </div>
                    <div className="text-xs text-[#8E9BAE] mt-0.5">
                      OVR {ovr}/100 · Potential {drv.developmentPotential}/100 · Expected ~${(drv.salaryAnnual / 1_000_000).toFixed(2)}M/yr
                    </div>
                    <p className="text-xs text-[#CBD5E1] mt-1">{drv.bio}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openNegotiation(drv)}
                    className="min-h-[40px] border border-[#00E5FF] bg-[#0B0E14] px-4 py-2 text-xs font-semibold text-[#00E5FF] hover:bg-[#00E5FF] hover:text-[#0B0E14] whitespace-nowrap shrink-0"
                  >
                    Negotiate Contract
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {tab === 'FEEDER' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[
            {
              title: 'GP2 Challenge Standings',
              rows: gp2Grid,
              rule: unlocks.isF2
                ? 'Top-2 F2 Constructors earn F1 promotion (or Top 3 with Transition open).'
                : 'Champion graduates out of GP2 automatically at season end.',
            },
            {
              title: 'GP3 Academy Standings',
              rows: gp3Grid,
              rule: 'Champion promotes directly into GP2 for next season.',
            },
          ].map((series) => (
            <section key={series.title} className="border border-[#232B3A] bg-[#141923]">
              <div className="border-b border-[#232B3A] px-5 py-3.5">
                <h2 className="font-display text-xl font-semibold">{series.title}</h2>
                <p className="text-xs text-[#00D26A] mt-0.5">{series.rule}</p>
              </div>
              <div className="divide-y divide-[#232B3A]">
                {series.rows.map((d, idx) => (
                  <div
                    key={d.id}
                    className={`px-5 py-3 flex items-center justify-between text-xs ${
                      d.teamId === career.playerTeamId ? 'bg-[#00E5FF]/10' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono-tabular font-bold w-5 text-[#8E9BAE]">P{idx + 1}</span>
                      <div>
                        <div className="font-semibold text-[#F4F6F9]">
                          {d.name}{' '}
                          {d.teamId === career.playerTeamId && (
                            <span className="text-[#00E5FF] font-semibold">· YOU</span>
                          )}
                        </div>
                        <div className="text-[#8E9BAE]">Age {d.age} · {d.nationality}</div>
                      </div>
                    </div>
                    <span className="font-mono-tabular font-bold text-[#F4F6F9]">{d.feederPoints ?? 0} pts</span>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Contract Negotiation Modal */}
      {negotiatingDriver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md border border-[#232B3A] bg-[#141923] p-5 space-y-4">
            <div className="border-b border-[#232B3A] pb-3">
              <h3 className="font-display text-2xl font-bold">Contract Offer: {negotiatingDriver.name}</h3>
              <p className="text-xs text-[#8E9BAE]">
                Acceptable Salary Band: ${((negotiatingDriver.salaryAnnual * 0.9) / 1_000_000).toFixed(2)}M – $
                {((negotiatingDriver.salaryAnnual * 1.4) / 1_000_000).toFixed(2)}M/yr
              </p>
            </div>

            {negFeedback && (
              <div className="border border-[#FF2E4C] bg-[#FF2E4C]/10 p-3 text-xs text-[#FF2E4C]">{negFeedback}</div>
            )}

            <div className="space-y-3 text-xs">
              <label className="block">
                <span className="text-[#8E9BAE]">Assigned Race Seat</span>
                <select
                  value={targetSeat}
                  onChange={(e) => setTargetSeat(Number(e.target.value) as 1 | 2)}
                  className="mt-1 w-full border border-[#232B3A] bg-[#0B0E14] px-3 py-2 text-sm text-[#F4F6F9]"
                >
                  <option value={1}>Car 1 (Lead Seat)</option>
                  <option value={2}>Car 2 (Second Seat)</option>
                </select>
              </label>

              <label className="block">
                <span className="flex justify-between text-[#8E9BAE]">
                  <span>Annual Salary Offer</span>
                  <span className="font-mono-tabular text-[#F4F6F9]">${(offerSalary / 1_000_000).toFixed(2)}M</span>
                </span>
                <input
                  type="range"
                  min={500_000}
                  max={20_000_000}
                  step={100_000}
                  value={offerSalary}
                  onChange={(e) => setOfferSalary(Number(e.target.value))}
                  className="mt-2 w-full accent-[#00D26A]"
                />
              </label>

              <label className="block">
                <span className="text-[#8E9BAE]">Contract Term</span>
                <select
                  value={offerYears}
                  onChange={(e) => setOfferYears(Number(e.target.value))}
                  className="mt-1 w-full border border-[#232B3A] bg-[#0B0E14] px-3 py-2 text-sm text-[#F4F6F9]"
                >
                  <option value={1}>1 Season</option>
                  <option value={2}>2 Seasons</option>
                  <option value={3}>3 Seasons</option>
                </select>
              </label>
            </div>

            <div className="flex justify-end gap-3 pt-2 border-t border-[#232B3A]">
              <button
                type="button"
                onClick={() => setNegotiatingDriver(null)}
                className="min-h-[40px] border border-[#232B3A] bg-[#0B0E14] px-4 py-2 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={submitNegotiation}
                className="min-h-[40px] bg-[#00D26A] px-4 py-2 text-xs font-bold text-[#0B0E14]"
              >
                Submit Offer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
