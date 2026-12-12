import React from 'react';
import { Briefcase, Lock, UserPlus } from 'lucide-react';
import { Driver, StaffMember } from '../../types';

interface StaffTabProps {
  playerStaff: StaffMember[];
  isF2: boolean;
}

export const StaffTab: React.FC<StaffTabProps> = ({ playerStaff, isF2 }) => (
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
              {s.assignedCar ? `· Car ${s.assignedCar}` : isF2 ? '· F2 Leadership' : '· Executive (Cap Exempt)'}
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
);

interface MarketTabProps {
  unlocked: boolean;
  freeAgents: Driver[];
  onOpenNegotiation: (drv: Driver) => void;
}

export const MarketTab: React.FC<MarketTabProps> = ({ unlocked, freeAgents, onOpenNegotiation }) => {
  if (!unlocked) {
    return (
      <section className="border border-[#FFB800]/50 bg-[#141923] p-6 space-y-2">
        <div className="flex items-center gap-2 text-sm font-bold text-[#FFB800]">
          <Lock className="h-4 w-4" aria-hidden="true" />
          <span>Driver Market &amp; Contract Scouting Unlocks at Round 3</span>
        </div>
        <p className="text-xs text-[#CBD5E1] leading-relaxed">
          In Stage 1 (Rounds 1–2), stick with your current Formula 2 lineup while learning setup calibration and weekend pit calls. Contract negotiations and free-agent scouting open automatically at Round 3 alongside HQ Operations.
        </p>
      </section>
    );
  }

  return (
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
                onClick={() => onOpenNegotiation(drv)}
                className="min-h-[40px] border border-[#00E5FF] bg-[#0B0E14] px-4 py-2 text-xs font-semibold text-[#00E5FF] hover:bg-[#00E5FF] hover:text-[#0B0E14] whitespace-nowrap shrink-0"
              >
                Negotiate Contract
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
};

interface FeederTabProps {
  gp2Grid: Driver[];
  gp3Grid: Driver[];
  playerTeamId: string;
  isF2: boolean;
}

export const FeederTab: React.FC<FeederTabProps> = ({ gp2Grid, gp3Grid, playerTeamId, isF2 }) => (
  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
    {[
      {
        title: 'GP2 Challenge Standings',
        rows: gp2Grid,
        rule: isF2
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
                d.teamId === playerTeamId ? 'bg-[#00E5FF]/10' : ''
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="font-mono-tabular font-bold w-5 text-[#8E9BAE]">P{idx + 1}</span>
                <div>
                  <div className="font-semibold text-[#F4F6F9]">
                    {d.name}{' '}
                    {d.teamId === playerTeamId && <span className="text-[#00E5FF] font-semibold">· YOU</span>}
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
);
