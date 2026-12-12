import { DEFAULT_DIFFICULTY, TUNING_DEFAULTS } from '../data/tuning';
import {
  buildBaseCarStats,
  buildFacilities,
  buildInitialDrivers,
  buildInitialF2Teams,
  buildInitialParts,
  buildInitialStaff,
  buildInitialTeams,
  INITIAL_CIRCUITS,
  INITIAL_RULE_PROPOSALS,
  POWERTRAIN_SUPPLIERS,
  SPONSOR_CATALOG,
} from '../data/worldData';
import {
  AeroPartType,
  CareerModeType,
  CareerState,
  CarPartUnit,
  ConceptPhilosophy,
  CostCapLedger,
  DesignProject,
  DifficultySettings,
  Driver,
  F1TransitionPrep,
  GameScreen,
  InboxMessage,
  MentalityBreakdown,
  MentalityState,
  PartWearWarning,
  PowertrainComponentType,
  ProgressionStage,
  RaceWeekendState,
  StaffMember,
  Team,
  TuningConfig,
} from '../types/game';
import { createSeededRng, generateWeekendTyreAllocation } from './physics';

export const SAVE_STORAGE_KEY = 'apex_principal_career_save_v1';
export const CURRENT_SAVE_VERSION = 2;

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
      stage,
      isF2,
      canAccessFacilitiesOps: false,
      canAccessFacilitiesAero: false,
      canAccessDriverMarket: false,
      canAccessSponsorsExtra: false,
      canAccessCostCap: false,
      canAccessCostCapEnforced: false,
      canAccessF1RnD: false,
      canAccessPowertrainPool: false,
      canAccessRuleVotes: false,
      stageNumber: 1,
      stageLabel: 'Stage 1 · F2 Spec Basics',
      guideTitle: 'Stage 1 Tutorial: F2 Spec Garage, Drivers & Race Weekend',
      guideSummary:
        'Start simple in Formula 2: manage two drivers, check your spec Dallara garage, and master Friday setup + Sunday tyre strategy. Operations & HQ Facilities unlock automatically at Round 3.',
      nextUnlockHint: `Unlocks at Round 3 (currently R${roundNum}): HQ Operations, Sponsors & Driver Market`,
      recommendedScreen: state.activeWeekend ? 'RACE_WEEKEND' : 'CARS',
      recommendedActionLabel: state.activeWeekend ? 'Open Race Weekend' : 'Inspect Spec F2 Cars',
    };
  }

  if (stage === 'F2_OPERATIONS') {
    return {
      stage,
      isF2,
      canAccessFacilitiesOps: true,
      canAccessFacilitiesAero: false,
      canAccessDriverMarket: true,
      canAccessSponsorsExtra: true,
      canAccessCostCap: false,
      canAccessCostCapEnforced: false,
      canAccessF1RnD: false,
      canAccessPowertrainPool: false,
      canAccessRuleVotes: false,
      stageNumber: 2,
      stageLabel: 'Stage 2 · Team Operations',
      guideTitle: 'Stage 2 Unlocked: HQ Facilities, Sponsors & Driver Market',
      guideSummary:
        'You now control team finances, secondary sponsor deals, HQ driver/ops buildings, and contract negotiations. Keep pushing into the Top 3 ahead of Round 6 to open early Formula 1 development!',
      nextUnlockHint: `Unlocks at Round 6 (currently R${roundNum}): F1 Promotion Transition & Next-Season Aero R&D`,
      recommendedScreen: 'FACILITIES',
      recommendedActionLabel: 'Inspect HQ Facilities',
    };
  }

  if (stage === 'F2_F1_TRANSITION') {
    return {
      stage,
      isF2,
      canAccessFacilitiesOps: true,
      canAccessFacilitiesAero: true,
      canAccessDriverMarket: true,
      canAccessSponsorsExtra: true,
      canAccessCostCap: true,
      canAccessCostCapEnforced: false,
      canAccessF1RnD: true,
      canAccessPowertrainPool: false,
      canAccessRuleVotes: false,
      stageNumber: 3,
      stageLabel: 'Stage 3 · F1 Transition Prep',
      guideTitle: 'Stage 3 Unlocked: Invest F2 Budget into Next-Year F1 Engineering!',
      guideSummary:
        'The late-season F1 Transition Window is open. Pick your F1 Powertrain supplier, upgrade Aero Facilities, and run 6-slider F1 Research projects using F2 cash + starter ATR so your rookie F1 car starts fast!',
      nextUnlockHint: 'Promotion Target: Finish Top 2 (or Top 3 with Transition open) after Round 8 to enter F1',
      recommendedScreen: 'CARS',
      recommendedActionLabel: 'Open F1 Transition R&D',
    };
  }

  return {
    stage: 'F1_FULL',
    isF2: false,
    canAccessFacilitiesOps: true,
    canAccessFacilitiesAero: true,
    canAccessDriverMarket: true,
    canAccessSponsorsExtra: true,
    canAccessCostCap: true,
    canAccessCostCapEnforced: true,
    canAccessF1RnD: true,
    canAccessPowertrainPool: true,
    canAccessRuleVotes: true,
    stageNumber: 4,
    stageLabel: 'Stage 4 · Full Formula 1',
    guideTitle: 'Formula 1 Command: Full R&D, $135M Cost Cap & WMC Rules',
    guideSummary:
      'All premier-class systems are active: balance Current-Season aero designs with Next-Season Research, stay under the $135M Cost Cap (spares stay exempt until fitted), manage your Powertrain Pool, and vote on WMC rules.',
    nextUnlockHint: 'Full Championship Rules Active',
    recommendedScreen: 'CARS',
    recommendedActionLabel: 'Open F1 Aero Workbench',
  };
}

export interface CreateTeamConfig {
  name: string;
  code: string;
  hqCountry: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  origin: 'UNDERDOG' | 'INNOVATOR' | 'MIDFIELD' | 'COMMERCIAL' | 'WORKS';
  powertrainId: string;
  conceptPhilosophy: ConceptPhilosophy;
}

const ORIGIN_PRESETS: Record<
  CreateTeamConfig['origin'],
  { label: string; cash: number; facilityLevel: number; baseRating: number; obj: string; maxRank: number }
> = {
  UNDERDOG: { label: 'Hungry Newcomer', cash: 15_000_000, facilityLevel: 1, baseRating: 66, obj: 'Score Points & Finish Top 10', maxRank: 10 },
  INNOVATOR: { label: 'Technical Breakthrough', cash: 25_000_000, facilityLevel: 3, baseRating: 73, obj: 'Outdevelop Lower Midfield (Top 8)', maxRank: 8 },
  MIDFIELD: { label: 'Midfield Contender', cash: 40_000_000, facilityLevel: 3, baseRating: 77, obj: 'Challenge Top 6 Constructors', maxRank: 6 },
  COMMERCIAL: { label: 'Commercial Giant', cash: 65_000_000, facilityLevel: 4, baseRating: 74, obj: 'Top 5 & High Sponsor Returns', maxRank: 5 },
  WORKS: { label: 'Works Manufacturer', cash: 80_000_000, facilityLevel: 5, baseRating: 85, obj: 'Podiums & Top 3 Constructors', maxRank: 3 },
};

export function createInitialCareerState(options: {
  mode: CareerModeType;
  selectedTeamId?: string;
  createTeam?: CreateTeamConfig;
  difficulty?: DifficultySettings;
  seed?: number;
  scenarioId?: 'WET_CROSSOVER' | 'COST_CAP_CRUNCH';
}): CareerState {
  const seed = options.seed ?? 20261211;
  const difficulty = options.difficulty ?? { ...DEFAULT_DIFFICULTY };
  const tuning: TuningConfig = { ...TUNING_DEFAULTS };
  let playerTeamId = options.selectedTeamId || 'team_solis';
  let teams = buildInitialTeams(playerTeamId);
  const drivers = buildInitialDrivers();
  const staff = buildInitialStaff();

  let activeSeries: 'GP2' | 'GP1' = 'GP1';
  let progressionStage: ProgressionStage = 'F1_FULL';
  let f1TransitionUnlocked = true;
  let f1GridTeams: Team[] | undefined = undefined;
  let f1PrepBonus: F1TransitionPrep | undefined = undefined;

  if (options.mode === 'CREATE_TEAM' && options.createTeam) {
    const cfg = options.createTeam;
    const preset = ORIGIN_PRESETS[cfg.origin];
    playerTeamId = 'team_custom_player';
    teams.forEach((t) => (t.isPlayer = false));
    const customTeam: Team = {
      id: playerTeamId,
      name: cfg.name.trim() || 'Apex Vanguard GP',
      code: (cfg.code.trim().toUpperCase() || 'AVG').slice(0, 3),
      hqCountry: cfg.hqCountry || 'United Kingdom',
      primaryColor: cfg.primaryColor || '#00E5FF',
      secondaryColor: cfg.secondaryColor || '#141923',
      accentColor: cfg.accentColor || '#F4F6F9',
      isPlayer: true,
      tier: 'GP1',
      originLabel: preset.label,
      powertrainId: cfg.powertrainId || 'pt_titan',
      conceptPhilosophy: cfg.conceptPhilosophy || 'DOWNWASH_COANDA',
      cashUsd: preset.cash,
      monthlyBoardBudgetUsd: Math.round(preset.cash * 0.14),
      boardConfidence: 78,
      boardObjective: preset.obj,
      boardObjectiveMaxRank: preset.maxRank,
      atrPool: {
        windTunnelHoursRemaining: 368,
        windTunnelHoursMax: 368,
        cfdUnitsRemaining: 1840,
        cfdUnitsMax: 1840,
        nextResetDateLabel: 'July 1',
      },
      partExpertise: {
        CHASSIS: preset.baseRating - 20,
        FRONT_WING: preset.baseRating - 21,
        REAR_WING: preset.baseRating - 20,
        SIDEPODS: preset.baseRating - 22,
        UNDERFLOOR: preset.baseRating - 19,
        SUSPENSION: preset.baseRating - 21,
      },
      lastDesignProfileByPart: {},
      carStats: buildBaseCarStats(preset.baseRating, cfg.powertrainId),
      partsInventory: buildInitialParts(playerTeamId, preset.baseRating),
      activeProjects: [],
      powertrainPool: {
        car1: {
          ice: [1, 2, 3, 4].map((n) => ({ id: `${playerTeamId}_c1_ice_${n}`, type: 'ICE', unitNumber: n, conditionPct: 100, assignedCar: n === 1 ? 1 : null })),
          ers: [1, 2].map((n) => ({ id: `${playerTeamId}_c1_ers_${n}`, type: 'ERS', unitNumber: n, conditionPct: 100, assignedCar: n === 1 ? 1 : null })),
          gearbox: [1, 2, 3, 4].map((n) => ({ id: `${playerTeamId}_c1_gbx_${n}`, type: 'GEARBOX', unitNumber: n, conditionPct: 100, assignedCar: n === 1 ? 1 : null })),
        },
        car2: {
          ice: [1, 2, 3, 4].map((n) => ({ id: `${playerTeamId}_c2_ice_${n}`, type: 'ICE', unitNumber: n, conditionPct: 100, assignedCar: n === 1 ? 2 : null })),
          ers: [1, 2].map((n) => ({ id: `${playerTeamId}_c2_ers_${n}`, type: 'ERS', unitNumber: n, conditionPct: 100, assignedCar: n === 1 ? 2 : null })),
          gearbox: [1, 2, 3, 4].map((n) => ({ id: `${playerTeamId}_c2_gbx_${n}`, type: 'GEARBOX', unitNumber: n, conditionPct: 100, assignedCar: n === 1 ? 2 : null })),
        },
      },
      fittedPowertrain: {
        car1: { iceId: `${playerTeamId}_c1_ice_1`, ersId: `${playerTeamId}_c1_ers_1`, gearboxId: `${playerTeamId}_c1_gbx_1` },
        car2: { iceId: `${playerTeamId}_c2_ice_1`, ersId: `${playerTeamId}_c2_ers_1`, gearboxId: `${playerTeamId}_c2_gbx_1` },
      },
      facilities: buildFacilities(preset.facilityLevel),
      sponsors: [
        { ...SPONSOR_CATALOG[2], engagementActive: true, cyclesRemaining: 6 },
        { ...SPONSOR_CATALOG[5], engagementActive: true, cyclesRemaining: 6 },
      ],
      costCap: {
        limitUsd: tuning.cost_cap_limit_usd,
        spentToDateUsd: 18_500_000,
        committedForecastUsd: 18_500_000,
        breakdown: {
          designAndResearch: 4_500_000,
          fittedPartsAndRepairs: 6_200_000,
          staffAndSubTeams: 6_300_000,
          windTunnelAndCfdFees: 1_500_000,
        },
        excludedWarehouseSparesUsd: 3_380_000,
        excludedDriverAndExecSalariesUsd: 12_000_000,
        excludedPowertrainLeaseUsd: 15_000_000,
        excludedHospitalityUsd: 800_000,
        breachStatus: 'COMPLIANT',
      },
      points: 0,
      wins: 0,
      podiums: 0,
      pitCrewFatiguePct: 8,
      pitCrewRating: 78,
      aeroFreezeDaysRemaining: 0,
    };

    // Assign free agents to custom 11th team
    const fa1 = drivers.find((d) => d.id === 'drv_fa_okafor')!;
    const fa2 = drivers.find((d) => d.id === 'drv_fa_chen')!;
    fa1.teamId = playerTeamId;
    fa1.contractType = 'MAIN';
    fa1.seatIndex = 1;
    fa1.contractYearsLeft = 2;
    fa2.teamId = playerTeamId;
    fa2.contractType = 'MAIN';
    fa2.seatIndex = 2;
    fa2.contractYearsLeft = 1;

    const faStaffIds = ['fa_tc_1', 'fa_aero_1', 'fa_sd_1', 'fa_re_1', 'fa_re_2'];
    faStaffIds.forEach((sid, i) => {
      const s = staff.find((st) => st.id === sid);
      if (s) {
        s.teamId = playerTeamId;
        s.contractYearsLeft = 2;
        if (s.role === 'RACE_ENGINEER') s.assignedCar = i === 3 ? 1 : 2;
      }
    });

    teams = [...teams, customTeam];
  } else if (options.mode === 'FEEDER_LADDER') {
    activeSeries = 'GP2';
    progressionStage = 'F2_BASICS';
    f1TransitionUnlocked = false;
    f1GridTeams = teams;
    const requestedF2Id = options.selectedTeamId && options.selectedTeamId.startsWith('f2_') ? options.selectedTeamId : 'f2_prema';
    playerTeamId = requestedF2Id;
    teams = buildInitialF2Teams(playerTeamId);
    f1PrepBonus = {
      selectedPowertrainId: 'pt_kronos',
      selectedConcept: 'DOWNWASH_COANDA',
      researchProjectsCompleted: 0,
      expertiseBoost: { CHASSIS: 0, FRONT_WING: 0, REAR_WING: 0, SIDEPODS: 0, UNDERFLOOR: 0, SUSPENSION: 0 },
      f1BudgetCommittedUsd: 0,
    };
  }

  const calendar =
    activeSeries === 'GP2'
      ? INITIAL_CIRCUITS.slice(0, 8).map((c) => c.id)
      : INITIAL_CIRCUITS.map((c) => c.id);
  const raceDayIndices = calendar.map((_, idx) => 14 + idx * 14);
  const playerTeam = teams.find((t) => t.id === playerTeamId)!;

  if (options.mode === 'SCENARIO' && options.scenarioId === 'COST_CAP_CRUNCH') {
    playerTeam.costCap.spentToDateUsd = 131_800_000;
    playerTeam.costCap.committedForecastUsd = 131_800_000;
    playerTeam.costCap.breachStatus = 'WARNING';
  }

  const initialInbox: InboxMessage[] =
    activeSeries === 'GP2'
      ? [
          {
            id: 'msg_welcome_f2_stage1',
            day: 1,
            sender: 'Board of Directors',
            role: 'Team Owner',
            subject: `F2 Road to Formula 1: ${playerTeam.name}`,
            body: `Welcome to the Formula 2 paddock! You are starting with a streamlined spec Dallara operation so you can focus on drivers, Friday setup confidence, and race-day strategy first. HQ Operations open at Round 3, and late-season F1 Transition R&D unlocks at Round 6!`,
            category: 'GOVERNANCE',
            urgency: 'NORMAL',
            resolved: false,
            targetScreen: 'RACE_WEEKEND',
            choices: [
              {
                id: 'ch_f2_sim_prep',
                label: 'Fund Simulator Calibration for Opening Round (-$320k Cash)',
                consequenceSummary: '-$320k Cash · +4 Board Confidence · +8 Driver Mentality',
                cashDeltaUsd: -320_000,
                costCapDeltaUsd: 0,
                boardConfidenceDelta: 4,
                mentalityDelta: 8,
              },
              {
                id: 'ch_f2_save_cash',
                label: 'Bank Reserve Cash for Late-Season F1 Transition',
                consequenceSummary: '$0 Spend · Preserves full cash toward F1 Prep Window',
                cashDeltaUsd: 0,
                costCapDeltaUsd: 0,
                boardConfidenceDelta: 1,
                mentalityDelta: 0,
              },
            ],
          },
          {
            id: 'msg_f2_sponsor_brief',
            day: 3,
            sender: 'Commercial Office',
            role: 'Sponsorship Lead',
            subject: 'F2 Paddock Partner Showcase',
            body: `${playerTeam.sponsors[0]?.name || 'Title Partner'} offered a paddock hospitality tour for your two F2 prospects ahead of Sakhir.`,
            category: 'FINANCE',
            urgency: 'NORMAL',
            resolved: false,
            targetScreen: 'FINANCES',
            choices: [
              {
                id: 'ch_host_f2_vip',
                label: 'Host Partner Garage Briefing (+$240k Net Cash)',
                consequenceSummary: '+$240k Cash · +2 Board Confidence',
                cashDeltaUsd: 240_000,
                costCapDeltaUsd: 0,
                boardConfidenceDelta: 2,
                mentalityDelta: 3,
              },
              {
                id: 'ch_f2_track_focus',
                label: 'Keep Drivers Focused on Track Walk',
                consequenceSummary: '$0 Cash · +5 Driver Mentality',
                cashDeltaUsd: 0,
                costCapDeltaUsd: 0,
                boardConfidenceDelta: 0,
                mentalityDelta: 5,
              },
            ],
          },
        ]
      : [
          {
            id: 'msg_welcome_brief',
            day: 1,
            sender: 'Board of Directors',
            role: 'Executive Chair',
            subject: `Season Mandate: ${playerTeam.name}`,
            body: `Welcome to the pit wall. Our season objective is "${playerTeam.boardObjective}". Every engineering project, contract, and race call now feeds both our Operating Cashflow and our $135.0M Cost Cap ledger. Unused spare parts in the Warehouse remain excluded until fitted to a car.`,
            category: 'URGENT',
            urgency: 'CRITICAL',
            resolved: false,
            targetScreen: 'CARS',
            choices: [
              {
                id: 'ch_aero_push',
                label: 'Approve Early Front-Wing Aero Sprint (+$1.2M Cost Cap)',
                consequenceSummary: '-$1.2M Cash · +$1.2M Cost Cap · +4 Board Confidence',
                cashDeltaUsd: -1_200_000,
                costCapDeltaUsd: 1_200_000,
                boardConfidenceDelta: 4,
                mentalityDelta: 6,
              },
              {
                id: 'ch_conservative',
                label: 'Hold Cost Cap Reserve for Mid-Season Upgrades',
                consequenceSummary: '$0 Spend · Preserves 100% ATR & Cap flexibility',
                cashDeltaUsd: 0,
                costCapDeltaUsd: 0,
                boardConfidenceDelta: 1,
                mentalityDelta: 0,
              },
            ],
          },
          {
            id: 'msg_sponsor_activation',
            day: 3,
            sender: 'Commercial Office',
            role: 'Sponsorship Lead',
            subject: 'Title Sponsor Pre-Season Telemetry Showcase',
            body: `${playerTeam.sponsors[0]?.name || 'Title Sponsor'} requested a pre-season garage telemetry briefing with both race drivers.`,
            category: 'FINANCE',
            urgency: 'NORMAL',
            resolved: false,
            targetScreen: 'FINANCES',
            choices: [
              {
                id: 'ch_host_vip',
                label: 'Host Full Garage Walkthrough (-$180k Cash, +$650k Bonus)',
                consequenceSummary: '+$470k Net Cash (Excluded from Cost Cap) · +3 Board Confidence',
                cashDeltaUsd: 470_000,
                costCapDeltaUsd: 0,
                boardConfidenceDelta: 3,
                mentalityDelta: 3,
              },
              {
                id: 'ch_decline_vip',
                label: 'Keep Drivers in Simulator Prep',
                consequenceSummary: '$0 Cash · +4 Driver Preparation Focus',
                cashDeltaUsd: 0,
                costCapDeltaUsd: 0,
                boardConfidenceDelta: -1,
                mentalityDelta: 4,
              },
            ],
          },
        ];

  const state: CareerState = {
    saveVersion: CURRENT_SAVE_VERSION,
    seed,
    careerName: `${playerTeam.name} Career`,
    mode: options.mode,
    activeSeries,
    progressionStage,
    f1TransitionUnlocked,
    f1GridTeams,
    f1PrepBonus,
    season: 2026,
    dayOfYear: 1,
    currentRoundIndex: 0,
    calendar,
    raceDayIndices,
    playerTeamId,
    teams,
    drivers,
    staff,
    circuits: INITIAL_CIRCUITS.map((c) => ({ ...c })),
    powertrains: POWERTRAIN_SUPPLIERS,
    inbox: initialInbox,
    paddockNews: [
      {
        id: 'news_1',
        day: 1,
        headline:
          activeSeries === 'GP2'
            ? `${playerTeam.name} launches 2026 Formula 2 campaign targeting Top-2 graduation to the Formula 1 grid.`
            : `${playerTeam.name} unveils 2026 challenger with ${playerTeam.conceptPhilosophy.replace(/_/g, ' ')} aero concept.`,
        category: 'TECH',
      },
      {
        id: 'news_2',
        day: 1,
        headline: 'World Motorsport Council confirms 6-month ATR resets on Jan 1 & July 1 with mandatory F2/F3 champion graduation.',
        category: 'GOVERNANCE',
      },
    ],
    ruleProposals: INITIAL_RULE_PROPOSALS.map((r) => ({ ...r })),
    careerRecords: [],
    difficulty,
    tuning,
    activeWeekend: null,
    onboardingStep: options.mode === 'SCENARIO' ? -1 : 0,
    isGameOver: false,
  };

  if (options.mode === 'SCENARIO') {
    state.activeWeekend = createRaceWeekendState(state, options.scenarioId === 'WET_CROSSOVER' ? 'DAMP' : undefined);
  }

  return state;
}

/** Recalculate Cost Cap compliance & apply Minor/Material sanctions */
export function evaluateCostCapStatus(team: Team, tuning: TuningConfig): {
  status: CostCapLedger['breachStatus'];
  overspendUsd: number;
  fineUsd: number;
  atrCutPct: number;
  wccPointsDeduction: number;
  wdcPointsDeduction: number;
  aeroFreezeDays: number;
} {
  const spent = team.costCap.spentToDateUsd;
  const limit = team.costCap.limitUsd || tuning.cost_cap_limit_usd;
  const overspendUsd = Math.max(0, spent - limit);
  const overspendPct = overspendUsd / limit;

  if (overspendUsd === 0) {
    const status: CostCapLedger['breachStatus'] = spent > limit * 0.92 ? 'WARNING' : 'COMPLIANT';
    team.costCap.breachStatus = status;
    return { status, overspendUsd: 0, fineUsd: 0, atrCutPct: 0, wccPointsDeduction: 0, wdcPointsDeduction: 0, aeroFreezeDays: 0 };
  }

  if (overspendPct < 0.05) {
    // Minor Breach (<5%): 1.5x financial fine (paid outside cap) + 12.5% ATR Wind Tunnel/CFD cut
    team.costCap.breachStatus = 'MINOR_BREACH';
    return {
      status: 'MINOR_BREACH',
      overspendUsd,
      fineUsd: Math.round(overspendUsd * 1.5),
      atrCutPct: 0.125,
      wccPointsDeduction: 0,
      wdcPointsDeduction: 0,
      aeroFreezeDays: 0,
    };
  }

  // Material Breach (>=5%): WCC (-25 to -75) + WDC (-10 to -25) + 25% ATR ban + 60-day aero freeze
  team.costCap.breachStatus = 'MATERIAL_BREACH';
  const severity = Math.min(1, (overspendPct - 0.05) / 0.1);
  return {
    status: 'MATERIAL_BREACH',
    overspendUsd,
    fineUsd: Math.round(overspendUsd * 2.0),
    atrCutPct: 0.25,
    wccPointsDeduction: Math.round(25 + severity * 50),
    wdcPointsDeduction: Math.round(10 + severity * 15),
    aeroFreezeDays: 60,
  };
}

/** Check Powertrain Pool penalty before fitting a replacement component */
export function previewPowertrainChangePenalty(
  team: Team,
  carSlot: 1 | 2,
  componentType: PowertrainComponentType,
  targetUnitId: string
): { triggersPenalty: boolean; gridDropPlaces: number; reason: string } {
  const pool = carSlot === 1 ? team.powertrainPool.car1 : team.powertrainPool.car2;
  const list = componentType === 'ICE' ? pool.ice : componentType === 'ERS' ? pool.ers : pool.gearbox;
  const unit = list.find((u) => u.id === targetUnitId);
  const seasonPoolLimit = componentType === 'ERS' ? 2 : 4;

  // If unit was already used in the pool within limit, free swap; if exceeding pool limit -> grid penalty!
  if (!unit) {
    const newUnitNumber = list.length + 1;
    const isFirstOverLimit = newUnitNumber === seasonPoolLimit + 1;
    const places = isFirstOverLimit ? 10 : 5;
    return {
      triggersPenalty: true,
      gridDropPlaces: places,
      reason: `Exceeding annual ${componentType} pool limit (${seasonPoolLimit}/yr). Fitting unit #${newUnitNumber} triggers a ${places}-place grid penalty and $950k Cost Cap deduction.`,
    };
  }

  return {
    triggersPenalty: false,
    gridDropPlaces: 0,
    reason: `Swapping to pool-allocated ${componentType} #${unit.unitNumber} (${unit.conditionPct}% condition) within annual ${seasonPoolLimit}/yr limit — 0 grid drop.`,
  };
}

export function getFocusProfileKey(focusProfile: DesignProject['focusProfile']): string {
  return [
    focusProfile.lowSpeed,
    focusProfile.mediumSpeed,
    focusProfile.highSpeed,
    focusProfile.topSpeed,
    focusProfile.cooling,
    focusProfile.tyrePreservation,
  ].join('_');
}

/** Start a new Design / Research / Manufacture project with anti-meta diminishing returns & CFD correlation */
export function startCarPartProject(
  team: Team,
  staff: StaffMember[],
  params: {
    partType: AeroPartType;
    mode: 'DESIGN' | 'RESEARCH' | 'MANUFACTURE';
    pace: 'NORMAL' | 'INTENSE' | 'RUSHED';
    engineersAssigned: number;
    windTunnelHours: number;
    cfdUnits: number;
    weightReductionKg: number;
    focusProfile: DesignProject['focusProfile'];
    unitsToProduce: number;
    linkedPartId?: string;
    targetSeries?: 'GP2' | 'GP1';
    skipCostCap?: boolean;
  },
  tuning: TuningConfig
): { ok: boolean; error?: string; project?: DesignProject } {
  if (team.aeroFreezeDaysRemaining > 0 && params.mode !== 'MANUFACTURE') {
    return { ok: false, error: `Aerodynamic Design Freeze active (${team.aeroFreezeDaysRemaining} days remaining from Cost Cap sanction).` };
  }

  if (params.windTunnelHours > team.atrPool.windTunnelHoursRemaining || params.cfdUnits > team.atrPool.cfdUnitsRemaining) {
    return { ok: false, error: 'Requested ATR Wind Tunnel hours or CFD units exceed remaining 6-month allocation.' };
  }

  const paceCostMult = params.pace === 'INTENSE' ? 1.5 : params.pace === 'RUSHED' ? 2.0 : 1.0;
  const paceSpeedMult = params.pace === 'INTENSE' ? 0.75 : params.pace === 'RUSHED' ? 0.5 : 1.0;
  const baseDays = params.mode === 'MANUFACTURE' ? 14 : params.targetSeries === 'GP1' && team.tier === 'GP2' ? 16 : 24;
  const designCentre = team.facilities.find((f) => f.id === 'fac_design');
  const speedBoost = 1 + ((designCentre?.level ?? 1) - 1) * 0.08 + (params.engineersAssigned - 1) * 0.1;
  const daysTotal = Math.max(2, Math.round((baseDays * paceSpeedMult) / speedBoost));

  const baseScale = team.tier === 'GP2' ? 0.45 : 1.0;
  const baseCost = params.mode === 'MANUFACTURE' ? 480_000 * params.unitsToProduce : Math.round(1_150_000 * baseScale);
  const costUsd = Math.round(baseCost * paceCostMult + params.windTunnelHours * (team.tier === 'GP2' ? 8_000 : 18_000) + params.cfdUnits * (team.tier === 'GP2' ? 1_600 : 3_500));

  if (team.cashUsd < costUsd) {
    return { ok: false, error: 'Insufficient operating cash for this engineering order.' };
  }

  team.lastDesignProfileByPart ??= {};
  // Diminishing returns (-25%) if identical 6-slider focus profile signature used twice in a row!
  const profileKey = getFocusProfileKey(params.focusProfile);
  const isRepeatedProfile = params.mode === 'DESIGN' && team.lastDesignProfileByPart[params.partType] === profileKey;
  const diminishingReturnPenalty = isRepeatedProfile ? tuning.slider_diminishing_return_pct : 0;

  const headAero = staff.find((s) => s.teamId === team.id && s.role === 'HEAD_OF_AERO');
  const wtFac = team.facilities.find((f) => f.id === 'fac_wind_tunnel');
  const atrBoost = (params.windTunnelHours * 0.06 + params.cfdUnits * 0.012) * (1 + ((wtFac?.level ?? 1) - 1) * 0.1);
  const staffBoost = ((headAero?.rating ?? 75) - 70) * 0.08;
  const rawGain =
    (1.4 + atrBoost + staffBoost + params.weightReductionKg * 0.75) *
    (1 - diminishingReturnPenalty) *
    tuning.expertise_growth_rate;

  // Note: Manufacturing warehouse spares & F2-era Transition Prep do NOT hit F1 Cost Cap!
  const costCapImpactUsd = params.mode === 'MANUFACTURE' || params.skipCostCap ? 0 : costUsd;

  team.cashUsd -= costUsd;
  team.atrPool.windTunnelHoursRemaining -= params.windTunnelHours;
  team.atrPool.cfdUnitsRemaining -= params.cfdUnits;
  if (params.mode === 'DESIGN') {
    team.lastDesignProfileByPart[params.partType] = profileKey;
  }

  if (costCapImpactUsd > 0) {
    team.costCap.spentToDateUsd += costCapImpactUsd;
    team.costCap.committedForecastUsd += costCapImpactUsd;
    team.costCap.breakdown.designAndResearch += costUsd;
  } else if (params.mode === 'MANUFACTURE') {
    team.costCap.excludedWarehouseSparesUsd += costUsd;
  }

  const nextIter =
    team.partsInventory.filter((p) => p.partType === params.partType).reduce((m, p) => Math.max(m, p.iteration), 1) + 1;

  const project: DesignProject = {
    id: `proj_${Date.now()}_${Math.floor(Math.random() * 999)}`,
    partType: params.partType,
    specName:
      params.targetSeries === 'GP1' && team.tier === 'GP2'
        ? `F1 Next-Gen ${params.partType.replace('_', ' ')}`
        : `${params.partType.replace('_', ' ')} Spec ${nextIter}`,
    mode: params.mode,
    pace: params.pace,
    engineersAssigned: params.engineersAssigned,
    windTunnelHours: params.windTunnelHours,
    cfdUnits: params.cfdUnits,
    weightReductionKg: params.weightReductionKg,
    focusProfile: params.focusProfile,
    diminishingReturnPenalty,
    daysTotal,
    daysRemaining: daysTotal,
    costUsd,
    costCapImpactUsd,
    projectedGain: Number(rawGain.toFixed(2)),
    unitsToProduce: params.unitsToProduce,
    linkedPartId: params.linkedPartId,
    targetSeries: params.targetSeries ?? (team.tier === 'GP2' ? 'GP2' : 'GP1'),
  };

  team.activeProjects.push(project);
  if (!params.skipCostCap) {
    evaluateCostCapStatus(team, tuning);
  }
  return { ok: true, project };
}

export function startCareerProject(
  state: CareerState,
  params: {
    partType: AeroPartType;
    mode: 'DESIGN' | 'RESEARCH' | 'MANUFACTURE';
    pace: 'NORMAL' | 'INTENSE' | 'RUSHED';
    engineersAssigned: number;
    windTunnelHours: number;
    cfdUnits: number;
    weightReductionKg: number;
    focusProfile: DesignProject['focusProfile'];
    unitsToProduce: number;
    linkedPartId?: string;
  }
): { ok: boolean; error?: string; project?: DesignProject } {
  const team = state.teams.find((t) => t.id === state.playerTeamId)!;
  const isF2 = state.activeSeries === 'GP2';
  const res = startCarPartProject(
    team,
    state.staff,
    {
      ...params,
      targetSeries: isF2 && params.mode === 'RESEARCH' ? 'GP1' : isF2 ? 'GP2' : 'GP1',
      skipCostCap: isF2,
    },
    state.tuning
  );
  if (res.ok && res.project && isF2 && params.mode === 'RESEARCH' && state.f1PrepBonus) {
    state.f1PrepBonus.f1BudgetCommittedUsd += res.project.costUsd;
  }
  return res;
}

export function unlockF1TransitionManually(state: CareerState): { ok: boolean; error?: string } {
  const team = state.teams.find((t) => t.id === state.playerTeamId)!;
  if (state.activeSeries !== 'GP2') {
    return { ok: false, error: 'Already competing in Formula 1.' };
  }
  if (state.f1TransitionUnlocked) {
    return { ok: true };
  }
  const entryFee = 1_500_000;
  if (team.cashUsd < entryFee) {
    return { ok: false, error: 'Insufficient cash ($1.50M required for FIA F1 Entry Application).' };
  }
  team.cashUsd -= entryFee;
  state.f1TransitionUnlocked = true;
  state.progressionStage = 'F2_F1_TRANSITION';
  if (state.f1PrepBonus) {
    state.f1PrepBonus.f1BudgetCommittedUsd += entryFee;
  }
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

export function setF1TransitionChoice(
  state: CareerState,
  powertrainId: string,
  concept: ConceptPhilosophy
): void {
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

/** Complete a design/research/manufacture project with CFD-to-Track correlation variance (75%-98%) */
export function completeProject(
  team: Team,
  project: DesignProject,
  staff: StaffMember[],
  rng: () => number,
  f1PrepBonus?: F1TransitionPrep
): CarPartUnit | null {
  if (project.mode === 'RESEARCH') {
    team.partExpertise[project.partType] = Math.min(100, Number((team.partExpertise[project.partType] + project.projectedGain * 1.4).toFixed(1)));
    if (project.targetSeries === 'GP1' && f1PrepBonus) {
      f1PrepBonus.researchProjectsCompleted += 1;
      f1PrepBonus.expertiseBoost[project.partType] = Number(
        Math.min(25, f1PrepBonus.expertiseBoost[project.partType] + project.projectedGain * 1.6).toFixed(1)
      );
    }
    return null;
  }

  if (project.mode === 'MANUFACTURE') {
    const latestSpec = [...team.partsInventory]
      .filter((p) => p.partType === project.partType)
      .sort((a, b) => b.iteration - a.iteration)[0];
    const templateRating = latestSpec?.actualRating ?? team.carStats.lowSpeedCornering;
    const newPart: CarPartUnit = {
      id: `part_${project.partType}_mfg_${Date.now()}_${Math.floor(rng() * 999)}`,
      partType: project.partType,
      specName: latestSpec?.specName ?? project.specName,
      iteration: latestSpec?.iteration ?? 1,
      conditionPct: 100,
      weightDeltaKg: latestSpec?.weightDeltaKg ?? 0,
      minLifespanRaces: latestSpec?.minLifespanRaces ?? 6,
      racesUsed: 0,
      fittedToCar: null,
      projectedRating: latestSpec?.projectedRating ?? templateRating,
      actualRating: templateRating,
      correlationRevealed: latestSpec?.correlationRevealed ?? true,
      statsContribution: latestSpec?.statsContribution ?? {},
      manufactureCostUsd: 460_000,
    };
    const count = Math.max(1, project.unitsToProduce);
    for (let i = 0; i < count; i++) {
      team.partsInventory.push({ ...newPart, id: `${newPart.id}_${i}` });
    }
    return newPart;
  }

  const wtFac = team.facilities.find((f) => f.id === 'fac_wind_tunnel');
  const cfdFac = team.facilities.find((f) => f.id === 'fac_cfd');
  const headAero = staff.find((s) => s.teamId === team.id && s.role === 'HEAD_OF_AERO');

  // Correlation scales from 75% (worn L1) to 98% (100% L5 + elite Head of Aero)
  const facScore = (((wtFac?.level ?? 1) * (wtFac?.conditionPct ?? 80)) + ((cfdFac?.level ?? 1) * (cfdFac?.conditionPct ?? 80))) / 1000;
  const correlationAccuracy = Math.min(0.98, Math.max(0.75, 0.75 + facScore * 0.16 + ((headAero?.rating ?? 75) / 100) * 0.07));
  const varianceSpan = (1 - correlationAccuracy) * 2.4;
  const correlationFactor = 1 + (rng() * 2 - 1) * varianceSpan;

  const currentBase = team.carStats.lowSpeedCornering;
  const projectedRating = Number(Math.min(99, currentBase + project.projectedGain).toFixed(1));
  const actualRating = Number(Math.min(99, currentBase + project.projectedGain * correlationFactor).toFixed(1));

  const expertiseBonus = project.pace === 'INTENSE' ? project.projectedGain * 1.5 : project.pace === 'RUSHED' ? project.projectedGain * 0.7 : project.projectedGain;
  team.partExpertise[project.partType] = Math.min(100, Number((team.partExpertise[project.partType] + expertiseBonus).toFixed(1)));

  const fp = project.focusProfile;
  const statsContribution: CarPartUnit['statsContribution'] = {
    lowSpeedCornering: Number((((fp.lowSpeed - 50) / 15) * 1.2).toFixed(2)),
    mediumSpeedCornering: Number((((fp.mediumSpeed - 50) / 15) * 1.2).toFixed(2)),
    highSpeedCornering: Number((((fp.highSpeed - 50) / 15) * 1.2).toFixed(2)),
    topSpeed: Number((((fp.topSpeed - 50) / 15) * 1.4).toFixed(2)),
    drsEffectiveness: Number((((fp.topSpeed - 50) / 20) * 1.1).toFixed(2)),
    engineCooling: Number((((fp.cooling - 50) / 15) * 1.5).toFixed(2)),
    brakeCooling: Number((((fp.cooling - 50) / 15) * 1.3).toFixed(2)),
    tyrePreservation: Number((((fp.tyrePreservation - 50) / 15) * 1.4).toFixed(2)),
  };

  const newPart: CarPartUnit = {
    id: `part_${project.partType}_${Date.now()}_${Math.floor(rng() * 999)}`,
    partType: project.partType,
    specName: project.specName,
    iteration: team.partsInventory.filter((p) => p.partType === project.partType).reduce((m, p) => Math.max(m, p.iteration), 1) + 1,
    conditionPct: 100,
    weightDeltaKg: -project.weightReductionKg,
    minLifespanRaces: Math.max(3, Number((6.5 - project.weightReductionKg * 1.8).toFixed(1))),
    racesUsed: 0,
    fittedToCar: null, // Starts in Warehouse (excluded from Cost Cap until fitted!)
    projectedRating,
    actualRating,
    correlationRevealed: false,
    statsContribution,
    manufactureCostUsd: 460_000,
  };

  const count = Math.max(1, project.unitsToProduce);
  for (let i = 0; i < count; i++) {
    team.partsInventory.push({ ...newPart, id: `${newPart.id}_${i}` });
  }
  return newPart;
}

/** Fit a warehouse part to Car 1 or Car 2 (moves cost from Excluded Warehouse -> Fitted Cost Cap!) */
export function fitPartToCar(team: Team, partId: string, carSlot: 1 | 2, tuning: TuningConfig): void {
  const target = team.partsInventory.find((p) => p.id === partId);
  if (!target) return;

  // Unfit currently fitted part of same type
  const existing = team.partsInventory.find((p) => p.partType === target.partType && p.fittedToCar === carSlot);
  if (existing) existing.fittedToCar = null;

  if (target.fittedToCar === null) {
    // Moving out of Warehouse into active race allocation adds manufacture cost to Cost Cap!
    team.costCap.excludedWarehouseSparesUsd = Math.max(0, team.costCap.excludedWarehouseSparesUsd - target.manufactureCostUsd);
    team.costCap.spentToDateUsd += target.manufactureCostUsd;
    team.costCap.committedForecastUsd += target.manufactureCostUsd;
    team.costCap.breakdown.fittedPartsAndRepairs += target.manufactureCostUsd;
    evaluateCostCapStatus(team, tuning);
  }

  target.fittedToCar = carSlot;
  recalculateTeamCarStats(team);
}

/** Inspect fitted car parts on Car 1 & Car 2 and flag low condition or zero spares alerts */
export function getPartWearWarnings(team: Team): PartWearWarning[] {
  const warnings: PartWearWarning[] = [];
  const fitted = team.partsInventory.filter((p) => p.fittedToCar !== null);

  fitted.forEach((p) => {
    const wearPerRace = 100 / Math.max(3, p.minLifespanRaces);
    const racesLeft = Math.max(0, Math.floor((p.conditionPct - 15) / Math.max(8, wearPerRace)));
    const sparesInStock = team.partsInventory.filter(
      (s) => s.fittedToCar === null && s.partType === p.partType && s.conditionPct >= 50
    ).length;

    if (p.conditionPct <= 45 || (p.conditionPct <= 60 && sparesInStock === 0)) {
      const severity: 'CRITICAL' | 'WARNING' =
        p.conditionPct <= 32 || (sparesInStock === 0 && racesLeft <= 1) ? 'CRITICAL' : 'WARNING';
      warnings.push({
        partId: p.id,
        carSlot: p.fittedToCar as 1 | 2,
        partType: p.partType,
        specName: p.specName,
        conditionPct: p.conditionPct,
        racesLeft,
        sparesInStock,
        severity,
      });
    }
  });

  return warnings.sort((a, b) => {
    if (a.severity !== b.severity) return a.severity === 'CRITICAL' ? -1 : 1;
    return a.conditionPct - b.conditionPct;
  });
}

/** Order standard-cost Advance Spare Batch (7-10 days lead time, pauses Continue when ready) */
export function orderAdvanceSpareBatch(
  state: CareerState,
  partType: AeroPartType,
  units = 2
): { ok: boolean; error?: string; project?: DesignProject } {
  const team = state.teams.find((t) => t.id === state.playerTeamId)!;
  const isF2 = state.activeSeries === 'GP2';
  const unitCost = isF2 ? 210_000 : 480_000;
  const totalCost = unitCost * Math.max(1, units);

  if (team.cashUsd < totalCost) {
    return {
      ok: false,
      error: `Insufficient cash ($${(totalCost / 1_000_000).toFixed(2)}M needed for ${units} advance ${partType.replace('_', ' ')} spares).`,
    };
  }

  const latestSpec = [...team.partsInventory]
    .filter((p) => p.partType === partType)
    .sort((a, b) => b.iteration - a.iteration)[0];
  const daysTotal = isF2 ? 8 : 10;

  team.cashUsd -= totalCost;
  if (!isF2) {
    team.costCap.excludedWarehouseSparesUsd += totalCost;
  }

  const project: DesignProject = {
    id: `proj_spare_${partType}_${Date.now()}_${Math.floor(Math.random() * 999)}`,
    partType,
    specName: latestSpec?.specName ?? `${partType.replace('_', ' ')} Spare`,
    mode: 'MANUFACTURE',
    pace: 'NORMAL',
    engineersAssigned: 2,
    windTunnelHours: 0,
    cfdUnits: 0,
    weightReductionKg: latestSpec ? Math.max(0, -latestSpec.weightDeltaKg) : 0,
    focusProfile: { lowSpeed: 50, mediumSpeed: 50, highSpeed: 50, topSpeed: 50, cooling: 50, tyrePreservation: 50 },
    diminishingReturnPenalty: 0,
    daysTotal,
    daysRemaining: daysTotal,
    costUsd: totalCost,
    costCapImpactUsd: 0,
    projectedGain: 0,
    unitsToProduce: Math.max(1, units),
    targetSeries: isF2 ? 'GP2' : 'GP1',
  };

  team.activeProjects.push(project);
  return { ok: true, project };
}

/** Order instant 0-day Emergency Trackside Rush Delivery (2.2x cost, optional immediate car fitment) */
export function orderEmergencySparePart(
  state: CareerState,
  partType: AeroPartType,
  carSlot?: 1 | 2
): { ok: boolean; error?: string; part?: CarPartUnit } {
  const team = state.teams.find((t) => t.id === state.playerTeamId)!;
  const isF2 = state.activeSeries === 'GP2';
  const unitCost = isF2 ? 460_000 : 1_050_000; // ~2.2x advance spare rate

  if (team.cashUsd < unitCost) {
    return {
      ok: false,
      error: `Insufficient cash ($${(unitCost / 1_000_000).toFixed(2)}M needed for Emergency Trackside ${partType.replace('_', ' ')}).`,
    };
  }

  const latestSpec = [...team.partsInventory]
    .filter((p) => p.partType === partType)
    .sort((a, b) => b.iteration - a.iteration)[0];
  const templateRating = latestSpec?.actualRating ?? team.carStats.lowSpeedCornering;

  team.cashUsd -= unitCost;
  const newPart: CarPartUnit = {
    id: `part_emg_${partType}_${Date.now()}_${Math.floor(Math.random() * 999)}`,
    partType,
    specName: `${latestSpec?.specName ?? partType.replace('_', ' ')} (Rush)`,
    iteration: latestSpec?.iteration ?? 1,
    conditionPct: 100,
    weightDeltaKg: latestSpec?.weightDeltaKg ?? 0,
    minLifespanRaces: latestSpec?.minLifespanRaces ?? 6,
    racesUsed: 0,
    fittedToCar: null,
    projectedRating: latestSpec?.projectedRating ?? templateRating,
    actualRating: templateRating,
    correlationRevealed: true,
    statsContribution: latestSpec?.statsContribution ?? {},
    manufactureCostUsd: unitCost,
  };

  team.partsInventory.push(newPart);
  if (!isF2) {
    team.costCap.excludedWarehouseSparesUsd += unitCost;
  }

  if (carSlot) {
    if (isF2) {
      const existing = team.partsInventory.find((p) => p.partType === partType && p.fittedToCar === carSlot);
      if (existing) existing.fittedToCar = null;
      newPart.fittedToCar = carSlot;
      recalculateTeamCarStats(team);
    } else {
      fitPartToCar(team, newPart.id, carSlot, state.tuning);
    }
  }

  return { ok: true, part: newPart };
}

/** Recompute 10 Track Stats from fitted 6 parts + Open Part Expertise */
export function recalculateTeamCarStats(team: Team): void {
  const fitted = team.partsInventory.filter((p) => p.fittedToCar !== null);
  if (fitted.length === 0) return;
  const avgActual = fitted.reduce((sum, p) => sum + p.actualRating, 0) / fitted.length;
  const avgExp =
    (team.partExpertise.CHASSIS +
      team.partExpertise.FRONT_WING +
      team.partExpertise.REAR_WING +
      team.partExpertise.SIDEPODS +
      team.partExpertise.UNDERFLOOR +
      team.partExpertise.SUSPENSION) /
    6;
  const blended = avgActual * 0.8 + (avgExp + 18) * 0.2;
  const pt = POWERTRAIN_SUPPLIERS.find((p) => p.id === team.powertrainId) || POWERTRAIN_SUPPLIERS[0];

  const avgContrib = (key: keyof NonNullable<CarPartUnit['statsContribution']>) =>
    fitted.reduce((sum, p) => sum + (p.statsContribution?.[key] ?? 0), 0) / Math.max(1, fitted.length / 2);

  const clampStat = (v: number) => Math.max(40, Math.min(99, Math.round(v)));

  team.carStats = {
    topSpeed: clampStat(blended * 0.65 + pt.power * 0.35 + avgContrib('topSpeed')),
    acceleration: clampStat(blended * 0.68 + pt.power * 0.32),
    drsEffectiveness: clampStat(blended + 1 + avgContrib('drsEffectiveness')),
    lowSpeedCornering: clampStat(blended + avgContrib('lowSpeedCornering')),
    mediumSpeedCornering: clampStat(blended + 0.5 + avgContrib('mediumSpeedCornering')),
    highSpeedCornering: clampStat(blended - 0.5 + avgContrib('highSpeedCornering')),
    dirtyAirTolerance: clampStat(blended - 1.5),
    tyrePreservation: clampStat(blended + avgContrib('tyrePreservation')),
    engineCooling: clampStat(blended * 0.72 + (100 - pt.coolingDemand) * 0.28 + 8 + avgContrib('engineCooling')),
    brakeCooling: clampStat(blended + avgContrib('brakeCooling')),
  };
}

/** Apply Mentality change strictly capped at ±2.5 stat modifier with Cause + Suggested Fix */
export function applyMentalityShift(
  mentality: MentalityBreakdown,
  scoreDelta: number,
  cause: string,
  suggestedFix: string,
  tuning: TuningConfig
): void {
  mentality.score = Math.max(-100, Math.min(100, Math.round(mentality.score + scoreDelta)));
  const cap = tuning.mentality_stat_cap; // default 2.5
  mentality.statModifier = Number(((mentality.score / 100) * cap).toFixed(2));
  mentality.cause = cause;
  mentality.suggestedFix = suggestedFix;

  const s = mentality.score;
  let state: MentalityState = 'NEUTRAL';
  if (s >= 55) state = 'ENTHUSIASTIC';
  else if (s >= 18) state = 'CONFIDENT';
  else if (s <= -55) state = 'DESPONDENT';
  else if (s <= -18) state = 'FRUSTRATED';
  mentality.state = state;
}

/** One-Click Affiliate-to-Race-Seat Promotion */
export function promoteAffiliateToSeat(
  state: CareerState,
  affiliateDriverId: string,
  targetSeat: 1 | 2
): { ok: boolean; error?: string } {
  const aff = state.drivers.find((d) => d.id === affiliateDriverId);
  if (!aff || aff.teamId !== state.playerTeamId || aff.contractType !== 'AFFILIATE') {
    return { ok: false, error: 'Driver is not an active affiliate on your roster.' };
  }
  const outgoing = state.drivers.find(
    (d) => d.teamId === state.playerTeamId && d.contractType === 'MAIN' && d.seatIndex === targetSeat
  );
  if (outgoing) {
    outgoing.contractType = 'FREE_AGENT';
    outgoing.teamId = null;
    outgoing.seatIndex = null;
  }
  aff.contractType = 'MAIN';
  aff.seatIndex = targetSeat;
  aff.salaryAnnual = Math.max(1_200_000, aff.salaryAnnual * 2);
  applyMentalityShift(
    aff.mentality,
    28,
    `Promoted directly to Car ${targetSeat} Main Race Seat!`,
    'Support adaptation with simulator runs and clear FP1 setup feedback.',
    state.tuning
  );
  state.paddockNews.unshift({
    id: `news_promo_${Date.now()}`,
    day: state.dayOfYear,
    headline: `${state.teams.find((t) => t.id === state.playerTeamId)?.name} promotes academy talent ${aff.name} into Car ${targetSeat}!`,
    category: 'TRANSFER',
  });
  return { ok: true };
}

/** Enforce Mandatory Feeder Series Champion Graduation (F2 -> GP1/External, F3 -> F2) */
export function graduateFeederSeriesChampions(state: CareerState): { gp2Champ: string; gp3Champ: string } {
  const gp2Drivers = state.drivers.filter((d) => d.feederTier === 'GP2').sort((a, b) => (b.feederPoints ?? 0) - (a.feederPoints ?? 0));
  const gp3Drivers = state.drivers.filter((d) => d.feederTier === 'GP3').sort((a, b) => (b.feederPoints ?? 0) - (a.feederPoints ?? 0));

  let gp2ChampName = 'None';
  if (gp2Drivers.length > 0) {
    const champ = gp2Drivers[0];
    gp2ChampName = champ.name;
    // Hard rule: GP2 Champion CANNOT re-enter GP2!
    champ.feederTier = undefined;
    champ.feederPoints = 0;
    champ.attributes.cornering = Math.min(95, champ.attributes.cornering + 3);
    champ.attributes.reactions = Math.min(95, champ.attributes.reactions + 3);
    if (champ.teamId !== state.playerTeamId) {
      champ.contractType = 'FREE_AGENT';
      champ.teamId = null;
      champ.seatIndex = null;
    }
  }

  let gp3ChampName = 'None';
  if (gp3Drivers.length > 0) {
    const champ3 = gp3Drivers[0];
    gp3ChampName = champ3.name;
    // Hard rule: GP3 Champion promotes out of GP3 into GP2!
    champ3.feederTier = 'GP2';
    champ3.feederPoints = 0;
    champ3.attributes.cornering = Math.min(92, champ3.attributes.cornering + 3);
  }

  return { gp2Champ: gp2ChampName, gp3Champ: gp3ChampName };
}

/** Create RaceWeekendState for current round */
export function createRaceWeekendState(state: CareerState, forcedWeather?: 'DRY' | 'DAMP' | 'WET'): RaceWeekendState {
  const circuitId = state.calendar[state.currentRoundIndex] ?? state.calendar[0];
  const circuit = state.circuits.find((c) => c.id === circuitId) ?? state.circuits[0];
  const rng = createSeededRng(state.seed + state.currentRoundIndex * 71);
  const rainRoll = rng();
  const weatherCondition: 'DRY' | 'DAMP' | 'WET' =
    forcedWeather ?? (rainRoll < circuit.rainProbability * 0.45 ? 'WET' : rainRoll < circuit.rainProbability ? 'DAMP' : 'DRY');

  const trackWaterDepthMm = weatherCondition === 'WET' ? 2.2 : weatherCondition === 'DAMP' ? 0.85 : 0.0;
  const trackTempC = weatherCondition === 'WET' ? 21 : weatherCondition === 'DAMP' ? 26 : 36;

  return {
    roundIndex: state.currentRoundIndex,
    circuitId: circuit.id,
    phase: 'PREP',
    parcFermeLocked: false,
    weatherCondition,
    trackWaterDepthMm,
    trackTempC,
    airTempC: trackTempC - 8,
    trackGripLevel: 0.93,
    rainForecastMinutes: [
      { minOffset: 0, intensityMm: trackWaterDepthMm },
      { minOffset: 20, intensityMm: Number((trackWaterDepthMm * (0.9 + rng() * 0.3)).toFixed(1)) },
      { minOffset: 40, intensityMm: Number((trackWaterDepthMm * (0.7 + rng() * 0.5)).toFixed(1)) },
      { minOffset: 60, intensityMm: Number((trackWaterDepthMm * (0.5 + rng() * 0.6)).toFixed(1)) },
    ],
    car1Tyres: generateWeekendTyreAllocation(),
    car2Tyres: generateWeekendTyreAllocation(),
    car1Setup: { frontWing: 50, rearWing: 50, antiRoll: 50, camber: 50, toeOut: 50 },
    car2Setup: { frontWing: 50, rearWing: 50, antiRoll: 50, camber: 50, toeOut: 50 },
    car1SetupFeedback: [],
    car2SetupFeedback: [],
    car1SetupConfidencePct: 62,
    car2SetupConfidencePct: 62,
    car1AcclimatisationPct: Math.round(circuit.telemetryKnowledgePct * 0.7),
    car2AcclimatisationPct: Math.round(circuit.telemetryKnowledgePct * 0.7),
    car1GridPenalty: 0,
    car2GridPenalty: 0,
    qualifyingResults: [],
    liveRace: null,
  };
}

export function isInboxMessageActionable(state: CareerState, msg: InboxMessage): boolean {
  if (msg.resolved) return false;
  const unlocks = getProgressionUnlocks(state);
  if (msg.targetScreen === 'CARS' && !unlocks.canAccessF1RnD && msg.category !== 'ENGINEERING') return false;
  if (msg.targetScreen === 'FACILITIES' && !unlocks.canAccessFacilitiesOps) return false;
  if (msg.targetScreen === 'RULES_RECORDS' && !unlocks.canAccessRuleVotes) return false;
  return true;
}

export function getActionableUnreadCriticalCount(state: CareerState): number {
  return state.inbox.filter((m) => m.urgency === 'CRITICAL' && isInboxMessageActionable(state, m)).length;
}

export function getNextEventSummary(state: CareerState): { days: number; label: string } {
  const nextRaceDay = state.raceDayIndices[state.currentRoundIndex] ?? state.dayOfYear;
  const daysToRace = Math.max(0, nextRaceDay - state.dayOfYear);
  if (daysToRace === 0 || state.activeWeekend) {
    return { days: 0, label: 'Race Weekend' };
  }
  const playerTeam = state.teams.find((t) => t.id === state.playerTeamId)!;
  let minDays = daysToRace;
  let label = 'Race Day';

  playerTeam.activeProjects.forEach((p) => {
    if (p.daysRemaining > 0 && p.daysRemaining < minDays) {
      minDays = p.daysRemaining;
      label = p.specName;
    }
  });
  playerTeam.facilities.forEach((f) => {
    if (f.upgradeDaysRemaining > 0 && f.upgradeDaysRemaining < minDays) {
      minDays = f.upgradeDaysRemaining;
      label = `${f.name} Upgrade`;
    }
  });

  return { days: minDays, label };
}

/** Advance career days (`+1 Day` or multi-day skip) */
export function advanceCareerDays(state: CareerState, daysToAdvance = 1): { pausedReason: string | null } {
  const rng = createSeededRng(state.seed + state.dayOfYear * 17);

  for (let i = 0; i < daysToAdvance; i++) {
    const prevCriticalCount = getActionableUnreadCriticalCount(state);
    let playerActionCompletedToday = false;
    let completedLabel = '';

    state.dayOfYear += 1;

    // Tick active R&D / Manufacture projects for all teams
    state.teams.forEach((team) => {
      if (team.aeroFreezeDaysRemaining > 0) team.aeroFreezeDaysRemaining -= 1;
      const finished: DesignProject[] = [];
      team.activeProjects.forEach((p) => {
        p.daysRemaining -= 1;
        if (p.daysRemaining <= 0) finished.push(p);
      });
      team.activeProjects = team.activeProjects.filter((p) => p.daysRemaining > 0);
      finished.forEach((p) => {
        const part = completeProject(team, p, state.staff, rng, team.isPlayer ? state.f1PrepBonus : undefined);
        if (team.isPlayer && (part || p.mode === 'RESEARCH')) {
          playerActionCompletedToday = true;
          completedLabel = `Project Complete: ${p.specName}`;
          state.inbox.unshift({
            id: `msg_proj_${p.id}`,
            day: state.dayOfYear,
            sender: 'Design Office',
            role: 'Head of Aerodynamics',
            subject: `Completed: ${p.specName}`,
            body:
              p.mode === 'RESEARCH'
                ? `${p.specName} research concluded (+${(p.projectedGain * 1.4).toFixed(1)} part expertise${p.targetSeries === 'GP1' && state.activeSeries === 'GP2' ? ' applied directly to next year’s Formula 1 chassis!' : ''}).`
                : `${p.specName} has arrived in your Warehouse (${p.unitsToProduce} unit). Fit it to Car 1 or Car 2 in the Cars screen. Remember: fitting a part moves its manufacturing value from Excluded Spares into the active Cost Cap.`,
            category: 'ENGINEERING',
            urgency: 'NORMAL',
            resolved: true,
            targetScreen: 'CARS',
          });
        }
      });

      // Tick Facility upgrades
      team.facilities.forEach((f) => {
        if (f.upgradeDaysRemaining > 0) {
          f.upgradeDaysRemaining -= 1;
          if (f.upgradeDaysRemaining === 0 && f.level < f.maxLevel) {
            f.level += 1;
            f.conditionPct = 100;
            if (team.isPlayer) {
              playerActionCompletedToday = true;
              completedLabel = `Facility Ready: ${f.name} Level ${f.level}`;
            }
          }
        }
      });
    });

    // 6-Month ATR Reset (Day 182 = July 1)
    if (state.dayOfYear === 182) {
      const sortedTeams = [...state.teams].sort((a, b) => b.points - a.points);
      sortedTeams.forEach((team, idx) => {
        const pct = 0.7 + idx * 0.05;
        team.atrPool.windTunnelHoursMax = Math.round(320 * pct);
        team.atrPool.windTunnelHoursRemaining = team.atrPool.windTunnelHoursMax;
        team.atrPool.cfdUnitsMax = Math.round(1600 * pct);
        team.atrPool.cfdUnitsRemaining = team.atrPool.cfdUnitsMax;
        team.atrPool.nextResetDateLabel = 'January 1';
      });
      state.paddockNews.unshift({
        id: `news_atr_${state.season}`,
        day: state.dayOfYear,
        headline: 'July 1 ATR Reset complete: Wind Tunnel & CFD pools reallocated by reverse Constructors order.',
        category: 'GOVERNANCE',
      });
    }

    // Monthly Accounting (every 30 days)
    if (state.dayOfYear % 30 === 0) {
      state.teams.forEach((team) => {
        const facUpkeep = team.facilities.reduce((s, f) => s + f.upkeepMonthlyUsd, 0);
        const tourFac = team.facilities.find((f) => f.id === 'fac_tour');
        const passiveRev = (tourFac?.level ?? 1) * 250_000;
        const teamDrivers = state.drivers.filter((d) => d.teamId === team.id);
        const driverWages = teamDrivers.reduce((s, d) => s + Math.round(d.salaryAnnual / 12), 0);
        const teamStaff = state.staff.filter((st) => st.teamId === team.id);
        const staffWages = teamStaff.reduce((s, st) => s + Math.round(st.salaryAnnual / 12), 0);

        team.cashUsd += team.monthlyBoardBudgetUsd + passiveRev - facUpkeep - driverWages - staffWages;
        const capStaffWages = teamStaff
          .filter((st) => st.role === 'RACE_ENGINEER')
          .reduce((s, st) => s + Math.round(st.salaryAnnual / 12), 0);
        team.costCap.spentToDateUsd += capStaffWages;
        team.costCap.committedForecastUsd += capStaffWages;
        team.costCap.breakdown.staffAndSubTeams += capStaffWages;
        evaluateCostCapStatus(team, state.tuning);

        if (state.difficulty.autoRefurbishFacilities && team.isPlayer) {
          team.facilities.forEach((f) => {
            if (f.conditionPct < 75 && team.cashUsd > 500_000) {
              f.conditionPct = 100;
              team.cashUsd -= 350_000;
            }
          });
        }
      });
    }

    // Auto-pause if Race Weekend day reached!
    const nextRaceDay = state.raceDayIndices[state.currentRoundIndex];
    if (nextRaceDay !== undefined && state.dayOfYear >= nextRaceDay) {
      state.activeWeekend = createRaceWeekendState(state);
      return { pausedReason: `Race Weekend Ready: Round ${state.currentRoundIndex + 1}` };
    }

    // Auto-pause if a player project/facility finished today
    if (playerActionCompletedToday) {
      return { pausedReason: completedLabel };
    }

    // Auto-pause ONLY if a brand-new actionable CRITICAL message spawned today
    const nextCriticalCount = getActionableUnreadCriticalCount(state);
    if (nextCriticalCount > prevCriticalCount) {
      return { pausedReason: 'Urgent Principal Decision Required' };
    }
  }
  return { pausedReason: null };
}

/** Advance directly until the next actionable event (Race Day, project completion, facility completion, or new urgent inbox item) */
export function advanceToNextEvent(state: CareerState): { daysAdvanced: number; pausedReason: string } {
  const nextRaceDay = state.raceDayIndices[state.currentRoundIndex] ?? state.dayOfYear;
  const maxDays = Math.max(1, nextRaceDay - state.dayOfYear);
  const startDay = state.dayOfYear;
  const res = advanceCareerDays(state, maxDays);
  return {
    daysAdvanced: state.dayOfYear - startDay,
    pausedReason: res.pausedReason ?? 'Ready for Next Action',
  };
}

const POINTS_TOP_10 = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];

/** Finalize race weekend -> award championship points, prize/sponsor payouts, facility wear, mentality updates */
export function finalizeRaceWeekend(state: CareerState): void {
  const weekend = state.activeWeekend;
  if (!weekend || !weekend.liveRace) return;

  const circuit = state.circuits.find((c) => c.id === weekend.circuitId)!;
  const cars = [...weekend.liveRace.cars].sort((a, b) => a.position - b.position);

  // Accumulate circuit telemetry knowledge
  circuit.telemetryKnowledgePct = Math.min(100, circuit.telemetryKnowledgePct + 12);

  // Award points & update career stats
  let fastestLapCarId: string | null = null;
  let bestLap = 9999;
  cars.forEach((c) => {
    if (c.bestLapTimeSec !== null && c.bestLapTimeSec < bestLap && c.position <= 10) {
      bestLap = c.bestLapTimeSec;
      fastestLapCarId = c.carId;
    }
  });

  cars.forEach((c) => {
    const drv = state.drivers.find((d) => d.id === c.driverId);
    const team = state.teams.find((t) => t.id === c.teamId);
    if (!drv || !team) return;

    drv.careerStats.starts += 1;
    if (c.position === 1) {
      drv.careerStats.wins += 1;
      team.wins += 1;
    }
    if (c.position <= 3) {
      drv.careerStats.podiums += 1;
      team.podiums += 1;
    }
    if (c.carId === fastestLapCarId) {
      drv.careerStats.fastestLaps += 1;
    }

    if (c.status !== 'DNF' && c.position <= 10) {
      const pts = POINTS_TOP_10[c.position - 1] + (c.carId === fastestLapCarId ? 1 : 0);
      team.points += pts;
      drv.seasonPoints = (drv.seasonPoints ?? 0) + pts;
    }

    // Update Mentality with plain-language Cause & Fix relative to car rank
    const teamRank = [...state.teams].sort((a, b) => b.carStats.lowSpeedCornering - a.carStats.lowSpeedCornering).findIndex((t) => t.id === team.id) + 1;
    const expectedPos = teamRank * 2;
    if (c.status === 'DNF') {
      applyMentalityShift(drv.mentality, -18, `Retired at ${circuit.name} (${c.dnfReason}).`, 'Inspect powertrain cooling and part condition before next round.', state.tuning);
    } else if (c.position <= expectedPos - 2) {
      applyMentalityShift(drv.mentality, 14, `Outperformed car expectations with P${c.position} at ${circuit.name}.`, 'Maintain momentum with fresh upgrades.', state.tuning);
    } else if (c.position > expectedPos + 4) {
      applyMentalityShift(drv.mentality, -10, `Finished P${c.position}, below expected P${expectedPos} pace.`, 'Improve practice setup confidence and aero balance.', state.tuning);
    }
  });

  // Player Sponsor Payouts & Part Wear
  const playerTeam = state.teams.find((t) => t.id === state.playerTeamId)!;
  const playerCars = cars.filter((c) => c.isPlayer);
  const bestPlayerPos = Math.min(...playerCars.map((c) => c.position), 20);
  let sponsorTotal = 0;
  playerTeam.sponsors.forEach((sp) => {
    sponsorTotal += sp.weekendRetainerUsd;
    if (bestPlayerPos <= sp.raceTargetMaxPos) {
      sponsorTotal += sp.raceBonusUsd;
    }
  });
  playerTeam.cashUsd += sponsorTotal;

  // Wear fitted parts (minimum floor 5% so heavy wear becomes dangerous below 25%) & facilities
  playerTeam.partsInventory.forEach((p) => {
    if (p.fittedToCar !== null) {
      p.racesUsed += 1;
      p.conditionPct = Math.max(5, Math.round(p.conditionPct - 100 / Math.max(3, p.minLifespanRaces)));
      p.correlationRevealed = true;
    }
  });
  playerTeam.facilities.forEach((f) => {
    f.conditionPct = Math.max(35, f.conditionPct - 3);
  });

  // Emit urgent Chief Mechanic part wear & empty spare alerts
  const wearWarnings = getPartWearWarnings(playerTeam);
  const criticalWear = wearWarnings.filter((w) => w.severity === 'CRITICAL' || w.sparesInStock === 0);
  if (criticalWear.length > 0) {
    const top = criticalWear[0];
    state.inbox.unshift({
      id: `msg_wear_${weekend.roundIndex}_${top.partId}`,
      day: state.dayOfYear,
      sender: 'Chief Mechanic',
      role: 'Garage Crew Lead',
      subject: `Wear Alert: Car ${top.carSlot} ${top.specName} at ${top.conditionPct}% (${top.racesLeft} races left)`,
      body: `${criticalWear.length} fitted component(s) are running low (${top.partType.replace('_', ' ')} at ${top.conditionPct}%, ${top.sparesInStock} warehouse spares). Order Advance Spares now in Cars & Garage to avoid paying 2.2x Emergency Trackside fees or risking a <25% structural DNF.`,
      category: 'ENGINEERING',
      urgency: top.conditionPct <= 32 ? 'CRITICAL' : 'NORMAL',
      resolved: false,
      targetScreen: 'CARS',
    });
  }

  // Feeder series simulation points increment
  state.drivers.forEach((d) => {
    if (d.feederTier === 'GP2' && state.activeSeries === 'GP2') {
      d.feederPoints = d.seasonPoints ?? 0;
    } else if (d.feederTier === 'GP2' || d.feederTier === 'GP3') {
      d.feederPoints = (d.feederPoints ?? 0) + Math.round((d.attributes.cornering - 50) * 0.4 + Math.random() * 14);
    }
  });

  state.paddockNews.unshift({
    id: `news_race_${weekend.roundIndex}`,
    day: state.dayOfYear,
    headline: `${cars[0]?.driverName} (${cars[0]?.teamCode}) claims victory at ${circuit.name}! ${playerTeam.code} finished P${playerCars[0]?.position ?? '-'} & P${playerCars[1]?.position ?? '-'}.`,
    category: 'RACE',
  });

  state.currentRoundIndex += 1;
  state.activeWeekend = null;

  syncProgressionStage(state);

  // End of Season transition if all calendar rounds completed
  if (state.currentRoundIndex >= state.calendar.length) {
    advanceToNextSeason(state);
  }
}

/** Multi-Season Winter Regulation Reset & Career Record Book Update */
export function advanceToNextSeason(state: CareerState): void {
  const sortedTeams = [...state.teams].sort((a, b) => b.points - a.points);
  const playerRank = sortedTeams.findIndex((t) => t.id === state.playerTeamId) + 1;
  const playerTeam = state.teams.find((t) => t.id === state.playerTeamId)!;
  const champTeam = sortedTeams[0];
  const activeTeamIds = new Set(state.teams.map((t) => t.id));
  const topDriver = [...state.drivers]
    .filter((d) => d.contractType === 'MAIN' && d.teamId && activeTeamIds.has(d.teamId))
    .sort((a, b) => (b.seasonPoints ?? 0) - (a.seasonPoints ?? 0))[0];

  const grads = graduateFeederSeriesChampions(state);

  const promotedToF1 =
    state.activeSeries === 'GP2' && (playerRank <= 2 || (state.f1TransitionUnlocked && playerRank <= 3));

  state.careerRecords.unshift({
    season: state.season,
    championDriverName: topDriver?.name ?? 'Unknown',
    championDriverTeam: state.teams.find((t) => t.id === topDriver?.teamId)?.name ?? champTeam.name,
    championConstructorName: champTeam.name,
    playerTeamFinishRank: playerRank,
    playerTeamPoints: playerTeam.points,
    gp2ChampionName: grads.gp2Champ,
    gp3ChampionName: grads.gp3Champ,
    notableHighlight: promotedToF1
      ? `${playerTeam.name} placed P${playerRank} in Formula 2 (${playerTeam.points} pts) and earned PROMOTION to Formula 1!`
      : `${playerTeam.name} placed P${playerRank} (${state.activeSeries === 'GP2' ? 'F2' : 'F1'}) with ${playerTeam.points} pts.`,
  });

  if (state.activeSeries === 'GP2') {
    if (promotedToF1) {
      // Promote player squad onto the Formula 1 World Championship Grid with carryover F1 Research Prep!
      const prep = state.f1PrepBonus;
      const boost = prep?.expertiseBoost ?? { CHASSIS: 0, FRONT_WING: 0, REAR_WING: 0, SIDEPODS: 0, UNDERFLOOR: 0, SUSPENSION: 0 };
      const avgBoost = (boost.CHASSIS + boost.FRONT_WING + boost.REAR_WING + boost.SIDEPODS + boost.UNDERFLOOR + boost.SUSPENSION) / 6;
      const rookieBaseRating = Math.min(82, Math.round(71 + avgBoost * 0.55));

      playerTeam.tier = 'GP1';
      playerTeam.originLabel = 'Promoted F2 Works Entry';
      playerTeam.powertrainId = prep?.selectedPowertrainId || 'pt_kronos';
      playerTeam.conceptPhilosophy = prep?.selectedConcept || playerTeam.conceptPhilosophy;
      playerTeam.boardObjective = 'Score Points & Fight Lower Midfield (Top 9)';
      playerTeam.boardObjectiveMaxRank = 9;
      playerTeam.boardConfidence = 82;
      playerTeam.cashUsd += 26_000_000;
      playerTeam.monthlyBoardBudgetUsd = 4_800_000;
      playerTeam.points = 0;
      playerTeam.wins = 0;
      playerTeam.podiums = 0;
      playerTeam.activeProjects = [];
      playerTeam.lastDesignProfileByPart = {};

      playerTeam.partExpertise = {
        CHASSIS: Math.min(85, Math.round(51 + boost.CHASSIS)),
        FRONT_WING: Math.min(85, Math.round(50 + boost.FRONT_WING)),
        REAR_WING: Math.min(85, Math.round(50 + boost.REAR_WING)),
        SIDEPODS: Math.min(85, Math.round(50 + boost.SIDEPODS)),
        UNDERFLOOR: Math.min(85, Math.round(51 + boost.UNDERFLOOR)),
        SUSPENSION: Math.min(85, Math.round(49 + boost.SUSPENSION)),
      };
      playerTeam.partsInventory = buildInitialParts(playerTeam.id, rookieBaseRating);
      recalculateTeamCarStats(playerTeam);

      playerTeam.atrPool = {
        windTunnelHoursRemaining: 368,
        windTunnelHoursMax: 368,
        cfdUnitsRemaining: 1840,
        cfdUnitsMax: 1840,
        nextResetDateLabel: 'July 1',
      };
      playerTeam.costCap = {
        limitUsd: state.tuning.cost_cap_limit_usd,
        spentToDateUsd: 18_500_000,
        committedForecastUsd: 18_500_000,
        breakdown: {
          designAndResearch: 4_500_000,
          fittedPartsAndRepairs: 6_200_000,
          staffAndSubTeams: 6_300_000,
          windTunnelAndCfdFees: 1_500_000,
        },
        excludedWarehouseSparesUsd: 3_380_000,
        excludedDriverAndExecSalariesUsd: 6_500_000,
        excludedPowertrainLeaseUsd: POWERTRAIN_SUPPLIERS.find((p) => p.id === playerTeam.powertrainId)?.annualFeeUsd ?? 15_000_000,
        excludedHospitalityUsd: 800_000,
        breachStatus: 'COMPLIANT',
      };
      playerTeam.powertrainPool = {
        car1: {
          ice: [1, 2, 3, 4].map((n) => ({ id: `${playerTeam.id}_f1_c1_ice_${n}`, type: 'ICE', unitNumber: n, conditionPct: 100, assignedCar: n === 1 ? 1 : null })),
          ers: [1, 2].map((n) => ({ id: `${playerTeam.id}_f1_c1_ers_${n}`, type: 'ERS', unitNumber: n, conditionPct: 100, assignedCar: n === 1 ? 1 : null })),
          gearbox: [1, 2, 3, 4].map((n) => ({ id: `${playerTeam.id}_f1_c1_gbx_${n}`, type: 'GEARBOX', unitNumber: n, conditionPct: 100, assignedCar: n === 1 ? 1 : null })),
        },
        car2: {
          ice: [1, 2, 3, 4].map((n) => ({ id: `${playerTeam.id}_f1_c2_ice_${n}`, type: 'ICE', unitNumber: n, conditionPct: 100, assignedCar: n === 1 ? 2 : null })),
          ers: [1, 2].map((n) => ({ id: `${playerTeam.id}_f1_c2_ers_${n}`, type: 'ERS', unitNumber: n, conditionPct: 100, assignedCar: n === 1 ? 2 : null })),
          gearbox: [1, 2, 3, 4].map((n) => ({ id: `${playerTeam.id}_f1_c2_gbx_${n}`, type: 'GEARBOX', unitNumber: n, conditionPct: 100, assignedCar: n === 1 ? 2 : null })),
        },
      };
      playerTeam.fittedPowertrain = {
        car1: { iceId: `${playerTeam.id}_f1_c1_ice_1`, ersId: `${playerTeam.id}_f1_c1_ers_1`, gearboxId: `${playerTeam.id}_f1_c1_gbx_1` },
        car2: { iceId: `${playerTeam.id}_f1_c2_ice_1`, ersId: `${playerTeam.id}_f1_c2_ers_1`, gearboxId: `${playerTeam.id}_f1_c2_gbx_1` },
      };

      // Upgrade drivers & staff to F1 entry level
      state.drivers.forEach((d) => {
        d.seasonPoints = 0;
        d.age += 1;
        if (d.teamId === playerTeam.id) {
          d.feederTier = undefined;
          d.contractType = 'MAIN';
          d.salaryAnnual = Math.max(1_400_000, d.salaryAnnual * 3);
          d.attributes.cornering = Math.min(90, d.attributes.cornering + 5);
          d.attributes.braking = Math.min(90, d.attributes.braking + 5);
          d.attributes.smoothness = Math.min(90, d.attributes.smoothness + 4);
        }
      });
      state.staff.forEach((st) => {
        if (st.teamId === playerTeam.id) {
          st.rating = Math.min(84, st.rating + 6);
          st.salaryAnnual = Math.max(950_000, st.salaryAnnual * 4);
        }
      });

      const f1Rivals = (state.f1GridTeams ?? buildInitialTeams('team_solis')).map((t) => ({ ...t, isPlayer: false, points: 0, wins: 0, podiums: 0 }));
      state.teams = [...f1Rivals, playerTeam];
      state.f1GridTeams = undefined;
      state.activeSeries = 'GP1';
      state.progressionStage = 'F1_FULL';
      state.f1TransitionUnlocked = true;
      state.calendar = INITIAL_CIRCUITS.map((c) => c.id);
      state.raceDayIndices = state.calendar.map((_, idx) => 14 + idx * 14);

      state.paddockNews.unshift({
        id: `news_f1_promo_${state.season}`,
        day: 1,
        headline: `OFFICIAL: ${playerTeam.name} promoted to the ${state.season + 1} Formula 1 World Championship as the 11th constructor!`,
        category: 'GOVERNANCE',
      });
      state.inbox.unshift({
        id: `msg_f1_welcome_${state.season}`,
        day: 1,
        sender: 'Formula 1 Board',
        role: 'Championship CEO',
        subject: `Welcome to Formula 1 — ${state.season + 1} Grid Confirmed!`,
        body: `Congratulations on P${playerRank} in F2! Your rookie F1 challenger enters the grid at Rating ${rookieBaseRating} (boosted by ${prep?.researchProjectsCompleted ?? 0} late-F2 F1 Research projects), paired with ${POWERTRAIN_SUPPLIERS.find((p) => p.id === playerTeam.powertrainId)?.name} power and +$26.0M launch funding. Full $135M Cost Cap & WMC Votes are now live!`,
        category: 'URGENT',
        urgency: 'CRITICAL',
        resolved: false,
        targetScreen: 'CARS',
      });
    } else {
      // Another F2 Season (retain cash, facilities, and any completed F1 prep!)
      sortedTeams.forEach((team, idx) => {
        const f2Prize = Math.max(1_800_000, 4_500_000 - idx * 300_000);
        team.cashUsd += f2Prize;
        team.points = 0;
        team.wins = 0;
        team.podiums = 0;
        team.activeProjects = [];
      });
      state.drivers.forEach((d) => {
        d.seasonPoints = 0;
        d.age += 1;
        if (d.feederTier === 'GP2' && d.teamId === playerTeam.id) {
          d.attributes.cornering = Math.min(86, d.attributes.cornering + 2);
        }
      });
      state.progressionStage = 'F2_OPERATIONS';
      state.f1TransitionUnlocked = false;
      state.calendar = INITIAL_CIRCUITS.slice(0, 8).map((c) => c.id);
      state.raceDayIndices = state.calendar.map((_, idx) => 14 + idx * 14);
      state.paddockNews.unshift({
        id: `news_f2_stay_${state.season}`,
        day: 1,
        headline: `${playerTeam.name} prepares for ${state.season + 1} Formula 2 campaign after finishing P${playerRank}.`,
        category: 'GOVERNANCE',
      });
    }

    state.season += 1;
    state.dayOfYear = 1;
    state.currentRoundIndex = 0;
    return;
  }

  // F1 Season Transition: Constructors Prize Money Payout ($140M P1 -> $60M P10/P11)
  sortedTeams.forEach((team, idx) => {
    const prize = Math.max(60_000_000, 140_000_000 - idx * 8_000_000);
    team.cashUsd += Math.round(prize * 0.25); // initial off-season tranche
    team.points = 0;
    team.wins = 0;
    team.podiums = 0;
    // Winter Regulation Nerf on Underfloor & Rear Wing
    const nerf = state.tuning.regulation_nerf_magnitude;
    team.partExpertise.UNDERFLOOR = Math.max(20, Number((team.partExpertise.UNDERFLOOR * (1 - nerf)).toFixed(1)));
    team.partExpertise.REAR_WING = Math.max(20, Number((team.partExpertise.REAR_WING * (1 - nerf * 0.6)).toFixed(1)));
    recalculateTeamCarStats(team);
    // Reset annual Cost Cap, ATR & Powertrain pool
    team.costCap.spentToDateUsd = 18_000_000;
    team.costCap.committedForecastUsd = 18_000_000;
    team.costCap.breachStatus = 'COMPLIANT';
    team.atrPool.windTunnelHoursRemaining = team.atrPool.windTunnelHoursMax;
    team.atrPool.cfdUnitsRemaining = team.atrPool.cfdUnitsMax;
    team.powertrainPool = {
      car1: {
        ice: [1, 2, 3, 4].map((n) => ({ id: `${team.id}_s${state.season + 1}_c1_ice_${n}`, type: 'ICE', unitNumber: n, conditionPct: 100, assignedCar: n === 1 ? 1 : null })),
        ers: [1, 2].map((n) => ({ id: `${team.id}_s${state.season + 1}_c1_ers_${n}`, type: 'ERS', unitNumber: n, conditionPct: 100, assignedCar: n === 1 ? 1 : null })),
        gearbox: [1, 2, 3, 4].map((n) => ({ id: `${team.id}_s${state.season + 1}_c1_gbx_${n}`, type: 'GEARBOX', unitNumber: n, conditionPct: 100, assignedCar: n === 1 ? 1 : null })),
      },
      car2: {
        ice: [1, 2, 3, 4].map((n) => ({ id: `${team.id}_s${state.season + 1}_c2_ice_${n}`, type: 'ICE', unitNumber: n, conditionPct: 100, assignedCar: n === 1 ? 2 : null })),
        ers: [1, 2].map((n) => ({ id: `${team.id}_s${state.season + 1}_c2_ers_${n}`, type: 'ERS', unitNumber: n, conditionPct: 100, assignedCar: n === 1 ? 2 : null })),
        gearbox: [1, 2, 3, 4].map((n) => ({ id: `${team.id}_s${state.season + 1}_c2_gbx_${n}`, type: 'GEARBOX', unitNumber: n, conditionPct: 100, assignedCar: n === 1 ? 2 : null })),
      },
    };
    team.fittedPowertrain = {
      car1: { iceId: `${team.id}_s${state.season + 1}_c1_ice_1`, ersId: `${team.id}_s${state.season + 1}_c1_ers_1`, gearboxId: `${team.id}_s${state.season + 1}_c1_gbx_1` },
      car2: { iceId: `${team.id}_s${state.season + 1}_c2_ice_1`, ersId: `${team.id}_s${state.season + 1}_c2_ers_1`, gearboxId: `${team.id}_s${state.season + 1}_c2_gbx_1` },
    };
  });

  // Driver aging (+1 year, gradual regression >=34) & reset seasonPoints
  state.drivers.forEach((d) => {
    d.seasonPoints = 0;
    d.age += 1;
    if (d.age >= 34) {
      d.attributes.reactions = Math.max(55, d.attributes.reactions - 2);
      d.attributes.stamina = Math.max(55, d.attributes.stamina - 2);
    } else if (d.age <= 24) {
      d.attributes.cornering = Math.min(98, d.attributes.cornering + 2);
      d.attributes.smoothness = Math.min(98, d.attributes.smoothness + 2);
    }
  });

  state.season += 1;
  state.dayOfYear = 1;
  state.currentRoundIndex = 0;
}

/** Validate an imported JSON Data Pack before applying */
export function validateDataPack(rawJson: string): { valid: boolean; errors: string[]; parsed?: Partial<CareerState> } {
  try {
    const data = JSON.parse(rawJson);
    const errors: string[] = [];
    if (typeof data !== 'object' || data === null) {
      return { valid: false, errors: ['Root JSON payload must be an object.'] };
    }
    if (data.tuning) {
      if (typeof data.tuning.cost_cap_limit_usd !== 'number' || data.tuning.cost_cap_limit_usd < 10_000_000) {
        errors.push('tuning.cost_cap_limit_usd must be a number >= 10,000,000.');
      }
      if (typeof data.tuning.mentality_stat_cap !== 'number' || data.tuning.mentality_stat_cap > 5) {
        errors.push('tuning.mentality_stat_cap must be <= 5.0.');
      }
    }
    if (data.teams && !Array.isArray(data.teams)) {
      errors.push('teams must be an array of Team objects.');
    }
    if (data.drivers && !Array.isArray(data.drivers)) {
      errors.push('drivers must be an array of Driver objects.');
    }
    return { valid: errors.length === 0, errors, parsed: errors.length === 0 ? data : undefined };
  } catch (err) {
    return { valid: false, errors: [`Invalid JSON syntax: ${(err as Error).message}`] };
  }
}

export function saveCareerToStorage(state: CareerState): void {
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues gracefully
  }
}

export function loadCareerFromStorage(): CareerState | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CareerState;
    if (!parsed || parsed.saveVersion !== CURRENT_SAVE_VERSION || !Array.isArray(parsed.teams)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
