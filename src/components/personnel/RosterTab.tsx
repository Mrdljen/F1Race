import React from 'react';
import { Award, HeartPulse } from 'lucide-react';
import { Driver } from '../../types';

interface RosterTabProps {
  playerMainDrivers: Driver[];
  playerAffiliates: Driver[];
  isF2: boolean;
  canAccessDriverMarket: boolean;
  onPromoteAffiliate: (driverId: string, seat: 1 | 2) => void;
}

function renderFiveStarBand(score100: number): string {
  const stars = Math.max(1, Math.min(5, Math.round((score100 / 100) * 5)));
  return `${'★'.repeat(stars)}${'☆'.repeat(5 - stars)}`;
}

export const RosterTab: React.FC<RosterTabProps> = ({
  playerMainDrivers,
  playerAffiliates,
  isF2,
  canAccessDriverMarket,
  onPromoteAffiliate,
}) => (
  <div className="space-y-6">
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
                Salary: ${(drv.salaryAnnual / 1_000_000).toFixed(2)}M/yr {isF2 ? '(F2 Contract)' : '(Cap Exempt)'}
              </span>
              <span>{drv.contractYearsLeft} yr remaining · {drv.careerStats.wins} Wins</span>
            </div>
          </section>
        );
      })}
    </div>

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
          {canAccessDriverMarket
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
);
