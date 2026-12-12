import React, { useState } from 'react';
import { getProgressionUnlocks } from '../engine/economy';
import { CareerState, Driver } from '../types';
import { ContractModal } from './personnel/ContractModal';
import { FeederTab, MarketTab, StaffTab } from './personnel/MarketFeederTabs';
import { RosterTab } from './personnel/RosterTab';

interface PersonnelViewProps {
  career: CareerState;
  onPromoteAffiliate: (driverId: string, seat: 1 | 2) => void;
  onSignFreeAgentDriver: (driverId: string, seat: 1 | 2, offerSalary: number, years: number) => string | null;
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

  const playerMainDrivers = career.drivers.filter((d) => d.teamId === career.playerTeamId && d.contractType === 'MAIN');
  const playerAffiliates = career.drivers.filter((d) => d.teamId === career.playerTeamId && d.contractType === 'AFFILIATE');
  const playerStaff = career.staff.filter((s) => s.teamId === career.playerTeamId);
  const freeAgents = career.drivers.filter((d) => d.contractType === 'FREE_AGENT');
  const gp2Grid = career.drivers.filter((d) => d.feederTier === 'GP2').sort((a, b) => (b.feederPoints ?? 0) - (a.feederPoints ?? 0));
  const gp3Grid = career.drivers.filter((d) => d.feederTier === 'GP3').sort((a, b) => (b.feederPoints ?? 0) - (a.feederPoints ?? 0));

  const openNegotiation = (drv: Driver) => {
    setNegotiatingDriver(drv);
    setOfferSalary(Math.round(drv.salaryAnnual * 1.05));
    setOfferYears(2);
    setNegFeedback(null);
  };

  const submitNegotiation = () => {
    if (!negotiatingDriver) return;
    const err = onSignFreeAgentDriver(negotiatingDriver.id, targetSeat, offerSalary, offerYears);
    if (err) setNegFeedback(err);
    else setNegotiatingDriver(null);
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
        <RosterTab
          playerMainDrivers={playerMainDrivers}
          playerAffiliates={playerAffiliates}
          isF2={unlocks.isF2}
          canAccessDriverMarket={unlocks.canAccessDriverMarket}
          onPromoteAffiliate={onPromoteAffiliate}
        />
      )}
      {tab === 'STAFF' && <StaffTab playerStaff={playerStaff} isF2={unlocks.isF2} />}
      {tab === 'MARKET' && (
        <MarketTab unlocked={unlocks.canAccessDriverMarket} freeAgents={freeAgents} onOpenNegotiation={openNegotiation} />
      )}
      {tab === 'FEEDER' && (
        <FeederTab gp2Grid={gp2Grid} gp3Grid={gp3Grid} playerTeamId={career.playerTeamId} isF2={unlocks.isF2} />
      )}

      {negotiatingDriver && (
        <ContractModal
          driver={negotiatingDriver}
          targetSeat={targetSeat}
          offerSalary={offerSalary}
          offerYears={offerYears}
          negFeedback={negFeedback}
          onChangeSeat={setTargetSeat}
          onChangeSalary={setOfferSalary}
          onChangeYears={setOfferYears}
          onCancel={() => setNegotiatingDriver(null)}
          onSubmit={submitNegotiation}
        />
      )}
    </div>
  );
};
