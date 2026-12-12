import { SPONSOR_CATALOG } from '../data/worldData';
import { promoteAffiliateToSeat } from '../engine/economy';
import { CareerState } from '../types';

export type CommitCareerFn = (next: CareerState | ((prev: CareerState) => CareerState)) => void;

export function createOpsAndMarketActions(
  career: CareerState | null,
  commitCareer: CommitCareerFn
) {
  const cloneState = (prev: CareerState): CareerState => structuredClone(prev);

  const handlePromoteAffiliate = (driverId: string, seat: 1 | 2) => {
    commitCareer((prev) => {
      const next = cloneState(prev);
      promoteAffiliateToSeat(next, driverId, seat);
      return next;
    });
  };

  const handleSignFreeAgentDriver = (
    driverId: string,
    seat: 1 | 2,
    offerSalary: number,
    years: number
  ): string | null => {
    if (!career) return 'No active career.';
    const next = cloneState(career);
    const drv = next.drivers.find((d) => d.id === driverId);
    if (!drv) return 'Driver not found.';
    const minAcceptable = drv.salaryAnnual * 0.9 * next.tuning.contract_salary_curve_scale;
    if (offerSalary < minAcceptable) {
      return `${drv.name} rejected offer: minimum acceptable salary is $${(minAcceptable / 1_000_000).toFixed(2)}M/yr.`;
    }
    const outgoing = next.drivers.find(
      (d) => d.teamId === next.playerTeamId && d.contractType === 'MAIN' && d.seatIndex === seat
    );
    if (outgoing) {
      outgoing.teamId = null;
      outgoing.contractType = 'FREE_AGENT';
      outgoing.seatIndex = null;
    }
    drv.teamId = next.playerTeamId;
    drv.contractType = 'MAIN';
    drv.seatIndex = seat;
    drv.salaryAnnual = offerSalary;
    drv.contractYearsLeft = years;
    commitCareer(next);
    return null;
  };

  const handleToggleSponsorEngagement = (sponsorId: string) => {
    commitCareer((prev) => {
      const next = cloneState(prev);
      const team = next.teams.find((t) => t.id === next.playerTeamId)!;
      const sp = team.sponsors.find((s) => s.id === sponsorId);
      if (sp) sp.engagementActive = !sp.engagementActive;
      return next;
    });
  };

  const handleSignSponsor = (sponsorId: string) => {
    commitCareer((prev) => {
      const next = cloneState(prev);
      const team = next.teams.find((t) => t.id === next.playerTeamId)!;
      const tpl = SPONSOR_CATALOG.find((s) => s.id === sponsorId);
      if (tpl && team.sponsors.length < 6) {
        team.sponsors.push({ ...tpl, engagementActive: true, cyclesRemaining: 6 });
        team.cashUsd += tpl.upfrontLumpSumUsd;
      }
      return next;
    });
  };

  const handleUpgradeFacility = (facilityId: string) => {
    commitCareer((prev) => {
      const next = cloneState(prev);
      const team = next.teams.find((t) => t.id === next.playerTeamId)!;
      const fac = team.facilities.find((f) => f.id === facilityId);
      if (fac && fac.level < fac.maxLevel && fac.upgradeDaysRemaining === 0 && team.cashUsd >= fac.upgradeCostUsd) {
        team.cashUsd -= fac.upgradeCostUsd;
        fac.upgradeDaysRemaining = 14 + fac.level * 6;
      }
      return next;
    });
  };

  const handleRefurbishFacility = (facilityId: string) => {
    commitCareer((prev) => {
      const next = cloneState(prev);
      const team = next.teams.find((t) => t.id === next.playerTeamId)!;
      const fac = team.facilities.find((f) => f.id === facilityId);
      if (fac && team.cashUsd >= 350_000) {
        team.cashUsd -= 350_000;
        fac.conditionPct = 100;
      }
      return next;
    });
  };

  const handleVoteRule = (proposalId: string, vote: 'FOR' | 'AGAINST') => {
    commitCareer((prev) => {
      const next = cloneState(prev);
      const prop = next.ruleProposals.find((r) => r.id === proposalId);
      if (!prop || prop.resolved) return next;
      prop.playerVote = vote;
      const aiFor = Math.floor(next.teams.length * 0.55);
      prop.votesFor = aiFor + (vote === 'FOR' ? 1 : 0);
      prop.votesAgainst = next.teams.length - 1 - aiFor + (vote === 'AGAINST' ? 1 : 0);
      prop.resolved = true;
      prop.passed = prop.votesFor > prop.votesAgainst;
      if (prop.passed && prop.id === 'rule_2027_cap') {
        next.tuning.cost_cap_limit_usd = 140_000_000;
        next.teams.forEach((t) => (t.costCap.limitUsd = 140_000_000));
      }
      return next;
    });
  };

  return {
    handlePromoteAffiliate,
    handleSignFreeAgentDriver,
    handleToggleSponsorEngagement,
    handleSignSponsor,
    handleUpgradeFacility,
    handleRefurbishFacility,
    handleVoteRule,
  };
}
