import React from 'react';
import { getProgressionUnlocks } from '../engine/economy';
import { CareerState } from '../types';
import { FacilitiesCampusView } from './finances/FacilitiesCampusView';
import { FinancesLedgerView } from './finances/FinancesLedgerView';

interface FinancesFacilitiesViewProps {
  career: CareerState;
  mode: 'FINANCES' | 'FACILITIES';
  onToggleSponsorEngagement: (sponsorId: string) => void;
  onSignSponsor: (sponsorId: string) => void;
  onUpgradeFacility: (facilityId: string) => void;
  onRefurbishFacility: (facilityId: string) => void;
}

export const FinancesFacilitiesView: React.FC<FinancesFacilitiesViewProps> = ({
  career,
  mode,
  onToggleSponsorEngagement,
  onSignSponsor,
  onUpgradeFacility,
  onRefurbishFacility,
}) => {
  const team = career.teams.find((t) => t.id === career.playerTeamId)!;
  const unlocks = getProgressionUnlocks(career);

  if (mode === 'FINANCES') {
    return (
      <FinancesLedgerView
        career={career}
        team={team}
        unlocks={unlocks}
        onToggleSponsorEngagement={onToggleSponsorEngagement}
        onSignSponsor={onSignSponsor}
      />
    );
  }

  return (
    <FacilitiesCampusView
      team={team}
      unlocks={unlocks}
      onUpgradeFacility={onUpgradeFacility}
      onRefurbishFacility={onRefurbishFacility}
    />
  );
};
