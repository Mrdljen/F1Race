import { CareerState, ConceptPhilosophy, GameScreen, ProgressionStage } from '../../types';

export interface ProgressionUnlocks {
  stage: ProgressionStage;
  isF2: boolean;
  canAccessFacilitiesOps: boolean;
  canAccessFacilitiesAero: boolean;
  canAccessDriverMarket: boolean;
  canAccessSponsorsExtra: boolean;
  canAccessCostCap: boolean;
  canAccessCostCapEnforced: boolean;
  canAccessF1RnD: boolean;
  canAccessPowertrainPool: boolean;
  canAccessRuleVotes: boolean;
  stageNumber: 1 | 2 | 3 | 4;
  stageLabel: string;
  guideTitle: string;
  guideSummary: string;
  nextUnlockHint: string;
  recommendedScreen: GameScreen;
  recommendedActionLabel: string;
}

export function getProgressionUnlocks(state: CareerState): ProgressionUnlocks {
  const stage: ProgressionStage = state.progressionStage ?? (state.activeSeries === 'GP2' ? 'F2_BASICS' : 'F1_FULL');
  const isF2 = state.activeSeries === 'GP2';
  const roundNum = state.currentRoundIndex + 1;

  if (stage === 'F2_BASICS') {
    return {
      stage, isF2,
      canAccessFacilitiesOps: false, canAccessFacilitiesAero: false, canAccessDriverMarket: false,
      canAccessSponsorsExtra: false, canAccessCostCap: false, canAccessCostCapEnforced: false,
      canAccessF1RnD: false, canAccessPowertrainPool: false, canAccessRuleVotes: false,
      stageNumber: 1,
      stageLabel: 'Stage 1 · F2 Spec Basics',
      guideTitle: 'Stage 1 Tutorial: F2 Spec Garage, Drivers & Race Weekend',
      guideSummary: 'Start simple in Formula 2: manage two drivers, check your spec Dallara garage, and master Friday setup + Sunday tyre strategy. Operations & HQ Facilities unlock automatically at Round 3.',
      nextUnlockHint: `Unlocks at Round 3 (currently R${roundNum}): HQ Operations, Sponsors & Driver Market`,
      recommendedScreen: state.activeWeekend ? 'RACE_WEEKEND' : 'CARS',
      recommendedActionLabel: state.activeWeekend ? 'Open Race Weekend' : 'Inspect Spec F2 Cars',
    };
  }

  if (stage === 'F2_OPERATIONS') {
    return {
      stage, isF2,
      canAccessFacilitiesOps: true, canAccessFacilitiesAero: false, canAccessDriverMarket: true,
      canAccessSponsorsExtra: true, canAccessCostCap: false, canAccessCostCapEnforced: false,
      canAccessF1RnD: false, canAccessPowertrainPool: false, canAccessRuleVotes: false,
      stageNumber: 2,
      stageLabel: 'Stage 2 · Team Operations',
      guideTitle: 'Stage 2 Unlocked: HQ Facilities, Sponsors & Driver Market',
      guideSummary: 'You now control team finances, secondary sponsor deals, HQ driver/ops buildings, and contract negotiations. Keep pushing into the Top 3 ahead of Round 6 to open early Formula 1 development!',
      nextUnlockHint: `Unlocks at Round 6 (currently R${roundNum}): F1 Promotion Transition & Next-Season Aero R&D`,
      recommendedScreen: 'FACILITIES',
      recommendedActionLabel: 'Inspect HQ Facilities',
    };
  }

  if (stage === 'F2_F1_TRANSITION') {
    return {
      stage, isF2,
      canAccessFacilitiesOps: true, canAccessFacilitiesAero: true, canAccessDriverMarket: true,
      canAccessSponsorsExtra: true, canAccessCostCap: true, canAccessCostCapEnforced: false,
      canAccessF1RnD: true, canAccessPowertrainPool: false, canAccessRuleVotes: false,
      stageNumber: 3,
      stageLabel: 'Stage 3 · F1 Transition Prep',
      guideTitle: 'Stage 3 Unlocked: Invest F2 Budget into Next-Year F1 Engineering!',
      guideSummary: 'The late-season F1 Transition Window is open. Pick your F1 Powertrain supplier, upgrade Aero Facilities, and run 6-slider F1 Research projects using F2 cash + starter ATR so your rookie F1 car starts fast!',
      nextUnlockHint: 'Promotion Target: Finish Top 2 (or Top 3 with Transition open) after Round 8 to enter F1',
      recommendedScreen: 'CARS',
      recommendedActionLabel: 'Open F1 Transition R&D',
    };
  }

  return {
    stage: 'F1_FULL', isF2: false,
    canAccessFacilitiesOps: true, canAccessFacilitiesAero: true, canAccessDriverMarket: true,
    canAccessSponsorsExtra: true, canAccessCostCap: true, canAccessCostCapEnforced: true,
    canAccessF1RnD: true, canAccessPowertrainPool: true, canAccessRuleVotes: true,
    stageNumber: 4,
    stageLabel: 'Stage 4 · Full Formula 1',
    guideTitle: 'Formula 1 Command: Full R&D, $135M Cost Cap & WMC Rules',
    guideSummary: 'All premier-class systems are active: balance Current-Season aero designs with Next-Season Research, stay under the $135M Cost Cap (spares stay exempt until fitted), manage your Powertrain Pool, and vote on WMC rules.',
    nextUnlockHint: 'Full Championship Rules Active',
    recommendedScreen: 'CARS',
    recommendedActionLabel: 'Open F1 Aero Workbench',
  };
}

export function unlockF1TransitionManually(state: CareerState): { ok: boolean; error?: string } {
  const team = state.teams.find((t) => t.id === state.playerTeamId)!;
  if (state.activeSeries !== 'GP2') return { ok: false, error: 'Already competing in Formula 1.' };
  if (state.f1TransitionUnlocked) return { ok: true };
  const entryFee = 1_500_000;
  if (team.cashUsd < entryFee) return { ok: false, error: 'Insufficient cash ($1.50M required for FIA F1 Entry Application).' };
  team.cashUsd -= entryFee;
  state.f1TransitionUnlocked = true;
  state.progressionStage = 'F2_F1_TRANSITION';
  if (state.f1PrepBonus) state.f1PrepBonus.f1BudgetCommittedUsd += entryFee;
  team.atrPool.windTunnelHoursRemaining = Math.max(team.atrPool.windTunnelHoursRemaining, 160);
  team.atrPool.windTunnelHoursMax = Math.max(team.atrPool.windTunnelHoursMax, 160);
  team.atrPool.cfdUnitsRemaining = Math.max(team.atrPool.cfdUnitsRemaining, 800);
  team.atrPool.cfdUnitsMax = Math.max(team.atrPool.cfdUnitsMax, 800);
  state.paddockNews.unshift({
    id: `news_f1bid_${state.dayOfYear}`,
    day: state.dayOfYear,
    headline: `${team.name} files $1.5M FIA Formula 1 Entry Bond and opens early Next-Gen F1 R&D!`,
    category: 'GOVERNANCE',
  });
  return { ok: true };
}

export function setF1TransitionChoice(state: CareerState, powertrainId: string, concept: ConceptPhilosophy): void {
  if (!state.f1PrepBonus) {
    state.f1PrepBonus = {
      selectedPowertrainId: powertrainId,
      selectedConcept: concept,
      researchProjectsCompleted: 0,
      expertiseBoost: { CHASSIS: 0, FRONT_WING: 0, REAR_WING: 0, SIDEPODS: 0, UNDERFLOOR: 0, SUSPENSION: 0 },
      f1BudgetCommittedUsd: 0,
    };
  } else {
    state.f1PrepBonus.selectedPowertrainId = powertrainId;
    state.f1PrepBonus.selectedConcept = concept;
  }
}

export function syncProgressionStage(state: CareerState): void {
  if (state.activeSeries !== 'GP2') {
    state.progressionStage = 'F1_FULL';
    state.f1TransitionUnlocked = true;
    return;
  }

  const sorted = [...state.teams].sort((a, b) => b.points - a.points);
  const rank = sorted.findIndex((t) => t.id === state.playerTeamId) + 1;
  const playerTeam = state.teams.find((t) => t.id === state.playerTeamId)!;

  if (state.currentRoundIndex >= 2 && state.progressionStage === 'F2_BASICS') {
    state.progressionStage = 'F2_OPERATIONS';
    state.inbox.unshift({
      id: `msg_unlock_stage2_${state.season}`,
      day: state.dayOfYear,
      sender: 'Team Operations',
      role: 'Sporting Director',
      subject: 'Stage 2 Unlocked: HQ Operations, Sponsors & Driver Market',
      body: 'Round 3 milestone reached! You can now sign secondary F2 sponsors, expand HQ operations & simulator buildings, and negotiate with Free Agent or GP3 prospects.',
      category: 'GOVERNANCE',
      urgency: 'INFO',
      resolved: true,
      targetScreen: 'FACILITIES',
    });
  }

  if (state.currentRoundIndex >= 5) {
    if ((rank <= 3 || state.f1TransitionUnlocked) && state.progressionStage !== 'F2_F1_TRANSITION') {
      state.f1TransitionUnlocked = true;
      state.progressionStage = 'F2_F1_TRANSITION';
      playerTeam.atrPool.windTunnelHoursRemaining = Math.max(playerTeam.atrPool.windTunnelHoursRemaining, 160);
      playerTeam.atrPool.windTunnelHoursMax = Math.max(playerTeam.atrPool.windTunnelHoursMax, 160);
      playerTeam.atrPool.cfdUnitsRemaining = Math.max(playerTeam.atrPool.cfdUnitsRemaining, 800);
      playerTeam.atrPool.cfdUnitsMax = Math.max(playerTeam.atrPool.cfdUnitsMax, 800);
      state.inbox.unshift({
        id: `msg_unlock_stage3_${state.season}`,
        day: state.dayOfYear,
        sender: 'FIA Promotion Desk',
        role: 'Technical Delegate',
        subject: 'F1 Transition Window Open! Start Next-Season F1 R&D Now',
        body: `Running P${rank} in Formula 2 qualifies ${playerTeam.name} for early F1 preparation! Head to Cars & R&D to select your F1 Powertrain supplier, upgrade Aero HQ buildings, and spend F2 cash + starter ATR (160h WT / 800 CFD) on Next-Season F1 Research.`,
        category: 'URGENT',
        urgency: 'CRITICAL',
        resolved: false,
        targetScreen: 'CARS',
        choices: [
          {
            id: 'ch_f1_prep_sprint',
            label: 'Allocate $1.2M to F1 Wind Tunnel Correlation Prep',
            consequenceSummary: '-$1.2M Cash · +4 Board Confidence · Ready for F1 Transition',
            cashDeltaUsd: -1_200_000,
            costCapDeltaUsd: 0,
            boardConfidenceDelta: 4,
            mentalityDelta: 6,
          },
          {
            id: 'ch_f1_prep_manual',
            label: 'Manage F1 Research Spend Manually in Cars & R&D',
            consequenceSummary: '$0 Immediate Spend · Open Cars & R&D to customize',
            cashDeltaUsd: 0,
            costCapDeltaUsd: 0,
            boardConfidenceDelta: 2,
            mentalityDelta: 2,
          },
        ],
      });
    } else if (rank > 3 && !state.inbox.some((m) => m.id === `msg_f1_bid_hint_${state.season}`)) {
      state.inbox.unshift({
        id: `msg_f1_bid_hint_${state.season}`,
        day: state.dayOfYear,
        sender: 'FIA Promotion Desk',
        role: 'Sporting Liaison',
        subject: 'Late-Season F1 Transition Eligibility',
        body: `Your squad is currently P${rank} in F2. Climb into the Top 3 before season end—or submit an optional $1.50M F1 Entry Application in Cars & R&D—to unlock early F1 Powertrain & Next-Gen Aero Research.`,
        category: 'GOVERNANCE',
        urgency: 'INFO',
        resolved: true,
        targetScreen: 'CARS',
      });
    }
  }
}
