import React, { useState } from 'react';
import { AlertTriangle, Newspaper, Wrench } from 'lucide-react';
import { AeroPartType, CareerState, Driver, GameScreen, PartWearWarning, Team } from '../../types';

interface GarageSummaryColumnProps {
  career: CareerState;
  playerTeam: Team;
  teamDrivers: Driver[];
  wearWarnings: PartWearWarning[];
  canAccessF1RnD: boolean;
  onNavigate: (screen: GameScreen) => void;
  onOrderAdvanceSpares?: (partType: AeroPartType, units?: number) => string | null;
}

export const GarageSummaryColumn: React.FC<GarageSummaryColumnProps> = ({
  career,
  playerTeam,
  teamDrivers,
  wearWarnings,
  canAccessF1RnD,
  onNavigate,
  onOrderAdvanceSpares,
}) => {
  const [spareNotice, setSpareNotice] = useState<string | null>(null);

  return (
    <div className="lg:col-span-5 space-y-6">
      <section className="border border-[#232B3A] bg-[#141923]">
        <div className="flex items-center justify-between border-b border-[#232B3A] px-5 py-3.5">
          <h2 className="font-display text-xl font-semibold">Garage &amp; Drivers</h2>
          <button type="button" onClick={() => onNavigate('PERSONNEL')} className="text-xs text-[#00E5FF] hover:underline">
            Manage Roster
          </button>
        </div>
        <div className="divide-y divide-[#232B3A]">
          {teamDrivers.map((drv) => (
            <div key={drv.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-[#F4F6F9]">
                  #{drv.number} {drv.name} <span className="text-xs text-[#8E9BAE]">({drv.code})</span>
                </div>
                <div className="text-xs text-[#8E9BAE]">
                  Mentality: {drv.mentality.state} ({drv.mentality.statModifier >= 0 ? '+' : ''}
                  {drv.mentality.statModifier} attr)
                </div>
              </div>
              <div className="text-right font-mono-tabular">
                <div className="text-sm font-bold text-[#F4F6F9]">
                  OVR {Math.round((drv.attributes.cornering + drv.attributes.braking + drv.attributes.smoothness) / 3)}
                </div>
                <div className="text-xs text-[#8E9BAE]">Car {drv.seatIndex}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="border border-[#232B3A] bg-[#141923]">
        <div className="flex items-center justify-between border-b border-[#232B3A] px-5 py-3.5">
          <div className="flex items-center gap-2">
            {wearWarnings.length > 0 ? (
              <AlertTriangle className="h-4 w-4 text-[#FFB800]" aria-hidden="true" />
            ) : (
              <Wrench className="h-4 w-4 text-[#00D26A]" aria-hidden="true" />
            )}
            <h2 className="font-display text-xl font-semibold">Part Wear &amp; Spares</h2>
          </div>
          <button type="button" onClick={() => onNavigate('CARS')} className="text-xs text-[#00E5FF] hover:underline">
            Open Garage
          </button>
        </div>
        <div className="p-4 space-y-2.5 text-xs">
          {spareNotice && (
            <div className="border border-[#00D26A] bg-[#00D26A]/10 px-3 py-2 text-[#00D26A]">{spareNotice}</div>
          )}
          {wearWarnings.length === 0 ? (
            <div className="border border-[#232B3A] bg-[#0B0E14] p-3 text-[#8E9BAE]">
              All fitted components on Car 1 and Car 2 are above 45% condition with sufficient spares.
            </div>
          ) : (
            wearWarnings.slice(0, 4).map((w) => (
              <div
                key={w.partId}
                className={`border p-3 flex items-center justify-between gap-2 ${
                  w.severity === 'CRITICAL' ? 'border-[#FF2E4C]/60 bg-[#FF2E4C]/10' : 'border-[#FFB800]/50 bg-[#FFB800]/10'
                }`}
              >
                <div>
                  <div className="font-semibold text-[#F4F6F9]">Car {w.carSlot} · {w.specName}</div>
                  <div className="text-[#CBD5E1]">{w.conditionPct}% cond · {w.racesLeft} races left · {w.sparesInStock} spare(s) in stock</div>
                </div>
                {onOrderAdvanceSpares && (
                  <button
                    type="button"
                    onClick={() => {
                      const err = onOrderAdvanceSpares(w.partType, 2);
                      setSpareNotice(err ?? `Queued 2 Advance ${w.partType.replace('_', ' ')} spares.`);
                    }}
                    className="min-h-[32px] shrink-0 border border-[#00E5FF] bg-[#0B0E14] px-2.5 py-1 text-[11px] font-semibold text-[#00E5FF] hover:bg-[#00E5FF] hover:text-[#0B0E14]"
                  >
                    Order 2 Spares
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      <section className="border border-[#232B3A] bg-[#141923]">
        <div className="flex items-center justify-between border-b border-[#232B3A] px-5 py-3.5">
          <h2 className="font-display text-xl font-semibold">
            {canAccessF1RnD ? 'Active Engineering Queue' : 'Spec F2 Chassis Status'}
          </h2>
          <button type="button" onClick={() => onNavigate('CARS')} className="text-xs text-[#00E5FF] hover:underline">
            {canAccessF1RnD ? 'Open R&D' : 'Open Garage'}
          </button>
        </div>
        <div className="p-5 space-y-3">
          {!canAccessF1RnD ? (
            <div className="border border-[#232B3A] bg-[#0B0E14] p-3.5 text-xs text-[#CBD5E1] space-y-1.5">
              <div className="font-semibold text-[#F4F6F9]">Spec Dallara F2 · Nevers V6 Turbo</div>
              <div className="text-[#8E9BAE]">
                In early Formula 2, all cars run equal spec aerodynamics so you can focus on setups, driver confidence, and finances. Full 6-slider F1 Aero R&amp;D unlocks in the Round 6 F1 Transition Window.
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between text-xs text-[#8E9BAE]">
                <span>ATR Wind Tunnel: <strong className="font-mono-tabular text-[#F4F6F9]">{playerTeam.atrPool.windTunnelHoursRemaining} hrs</strong></span>
                <span>CFD: <strong className="font-mono-tabular text-[#F4F6F9]">{playerTeam.atrPool.cfdUnitsRemaining} MAUh</strong></span>
              </div>
              {playerTeam.activeProjects.length === 0 ? (
                <div className="border border-[#232B3A] bg-[#0B0E14] p-3.5 text-xs text-[#8E9BAE] flex items-center justify-between">
                  <span>No active design or research projects.</span>
                  <button type="button" onClick={() => onNavigate('CARS')} className="text-[#00E5FF] font-semibold hover:underline">
                    Start Project
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {playerTeam.activeProjects.map((proj) => (
                    <div key={proj.id} className="border border-[#232B3A] bg-[#0B0E14] p-3 text-xs flex items-center justify-between">
                      <div>
                        <div className="font-semibold text-[#F4F6F9]">{proj.specName}</div>
                        <div className="text-[#8E9BAE]">{proj.mode} · {proj.pace}</div>
                      </div>
                      <span className="font-mono-tabular text-[#00E5FF]">{proj.daysRemaining}d left</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>

      <section className="border border-[#232B3A] bg-[#141923]">
        <div className="flex items-center gap-2.5 border-b border-[#232B3A] px-5 py-3.5">
          <Newspaper className="h-4 w-4 text-[#8E9BAE]" aria-hidden="true" />
          <h2 className="font-display text-xl font-semibold">Paddock Wire</h2>
        </div>
        <div className="divide-y divide-[#232B3A]">
          {career.paddockNews.slice(0, 5).map((item) => (
            <div key={item.id} className="px-5 py-3 text-xs leading-relaxed text-[#CBD5E1]">
              <span className="text-[#8E9BAE] font-mono-tabular mr-2">D{item.day}</span>
              <span>{item.headline}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
