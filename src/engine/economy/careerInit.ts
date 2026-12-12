import { DEFAULT_DIFFICULTY, SAVE_STORAGE_KEY, CURRENT_SAVE_VERSION, TUNING_DEFAULTS } from '../../config';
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
} from '../../data/worldData';
import {
  CareerModeType,
  CareerState,
  ConceptPhilosophy,
  DifficultySettings,
  F1TransitionPrep,
  ProgressionStage,
  Team,
  TuningConfig,
} from '../../types';
import { buildInitialInboxMessages } from './inboxSeed';
import { createRaceWeekendState } from './personnelAndCalendar';

export { SAVE_STORAGE_KEY, CURRENT_SAVE_VERSION };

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
      atrPool: { windTunnelHoursRemaining: 368, windTunnelHoursMax: 368, cfdUnitsRemaining: 1840, cfdUnitsMax: 1840, nextResetDateLabel: 'July 1' },
      partExpertise: {
        CHASSIS: preset.baseRating - 20, FRONT_WING: preset.baseRating - 21, REAR_WING: preset.baseRating - 20,
        SIDEPODS: preset.baseRating - 22, UNDERFLOOR: preset.baseRating - 19, SUSPENSION: preset.baseRating - 21,
      },
      nextYearResearchExpertise: {},
      lastDesignProfileByPart: {},
      carStats: buildBaseCarStats(preset.baseRating, cfg.powertrainId),
      partsInventory: buildInitialParts(playerTeamId, preset.baseRating),
      activeProjects: [],
      testPoints: 0,
      engineeringPoints: 0,
      privateTestsCompletedThisSeason: 0,
      privateTestHistory: [],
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
      sponsors: [{ ...SPONSOR_CATALOG[2], engagementActive: true, cyclesRemaining: 6 }, { ...SPONSOR_CATALOG[5], engagementActive: true, cyclesRemaining: 6 }],
      costCap: {
        limitUsd: tuning.cost_cap_limit_usd, spentToDateUsd: 18_500_000, committedForecastUsd: 18_500_000,
        breakdown: { designAndResearch: 4_500_000, fittedPartsAndRepairs: 6_200_000, staffAndSubTeams: 6_300_000, windTunnelAndCfdFees: 1_500_000 },
        excludedWarehouseSparesUsd: 3_380_000, excludedDriverAndExecSalariesUsd: 12_000_000, excludedPowertrainLeaseUsd: 15_000_000, excludedHospitalityUsd: 800_000,
        breachStatus: 'COMPLIANT',
      },
      points: 0, wins: 0, podiums: 0, pitCrewFatiguePct: 8, pitCrewRating: 78, aeroFreezeDaysRemaining: 0,
    };

    const fa1 = drivers.find((d) => d.id === 'drv_fa_okafor')!;
    const fa2 = drivers.find((d) => d.id === 'drv_fa_chen')!;
    fa1.teamId = playerTeamId; fa1.contractType = 'MAIN'; fa1.seatIndex = 1; fa1.contractYearsLeft = 2;
    fa2.teamId = playerTeamId; fa2.contractType = 'MAIN'; fa2.seatIndex = 2; fa2.contractYearsLeft = 1;
    ['fa_tc_1', 'fa_aero_1', 'fa_sd_1', 'fa_re_1', 'fa_re_2'].forEach((sid, i) => {
      const s = staff.find((st) => st.id === sid);
      if (s) { s.teamId = playerTeamId; s.contractYearsLeft = 2; if (s.role === 'RACE_ENGINEER') s.assignedCar = i === 3 ? 1 : 2; }
    });
    teams = [...teams, customTeam];
  } else if (options.mode === 'FEEDER_LADDER') {
    activeSeries = 'GP2'; progressionStage = 'F2_BASICS'; f1TransitionUnlocked = false; f1GridTeams = teams;
    playerTeamId = options.selectedTeamId && options.selectedTeamId.startsWith('f2_') ? options.selectedTeamId : 'f2_prema';
    teams = buildInitialF2Teams(playerTeamId);
    f1PrepBonus = {
      selectedPowertrainId: 'pt_kronos', selectedConcept: 'DOWNWASH_COANDA', researchProjectsCompleted: 0,
      expertiseBoost: { CHASSIS: 0, FRONT_WING: 0, REAR_WING: 0, SIDEPODS: 0, UNDERFLOOR: 0, SUSPENSION: 0 }, f1BudgetCommittedUsd: 0,
    };
  }

  const calendar = activeSeries === 'GP2' ? INITIAL_CIRCUITS.slice(0, 8).map((c) => c.id) : INITIAL_CIRCUITS.map((c) => c.id);
  const raceDayIndices = calendar.map((_, idx) => 14 + idx * 14);
  const playerTeam = teams.find((t) => t.id === playerTeamId)!;

  if (options.mode === 'SCENARIO' && options.scenarioId === 'COST_CAP_CRUNCH') {
    playerTeam.costCap.spentToDateUsd = 131_800_000;
    playerTeam.costCap.committedForecastUsd = 131_800_000;
    playerTeam.costCap.breachStatus = 'WARNING';
  }

  const state: CareerState = {
    saveVersion: CURRENT_SAVE_VERSION, seed, careerName: `${playerTeam.name} Career`, mode: options.mode,
    activeSeries, progressionStage, f1TransitionUnlocked, f1GridTeams, f1PrepBonus,
    season: 2026, dayOfYear: 1, currentRoundIndex: 0, calendar, raceDayIndices, playerTeamId, teams, drivers, staff,
    circuits: INITIAL_CIRCUITS.map((c) => ({ ...c })), powertrains: POWERTRAIN_SUPPLIERS,
    inbox: buildInitialInboxMessages(activeSeries, playerTeam),
    paddockNews: [
      {
        id: 'news_1', day: 1, category: 'TECH',
        headline: activeSeries === 'GP2'
          ? `${playerTeam.name} launches 2026 Formula 2 campaign targeting Top-2 graduation to the Formula 1 grid.`
          : `${playerTeam.name} unveils 2026 challenger with ${playerTeam.conceptPhilosophy.replace(/_/g, ' ')} aero concept.`,
      },
      {
        id: 'news_2', day: 1, category: 'GOVERNANCE',
        headline: 'World Motorsport Council confirms 6-month ATR resets on Jan 1 & July 1 with mandatory F2/F3 champion graduation.',
      },
    ],
    ruleProposals: INITIAL_RULE_PROPOSALS.map((r) => ({ ...r })),
    careerRecords: [], difficulty, tuning, activeWeekend: null, onboardingStep: options.mode === 'SCENARIO' ? -1 : 0, isGameOver: false,
  };

  if (options.mode === 'SCENARIO') {
    state.activeWeekend = createRaceWeekendState(state, options.scenarioId === 'WET_CROSSOVER' ? 'DAMP' : undefined);
  }
  return state;
}
