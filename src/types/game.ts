export type GameScreen =
  | 'TITLE'
  | 'HOME'
  | 'CARS'
  | 'PERSONNEL'
  | 'RACE_WEEKEND'
  | 'FINANCES'
  | 'FACILITIES'
  | 'RULES_RECORDS';

export type CareerModeType = 'EXISTING' | 'CREATE_TEAM' | 'FEEDER_LADDER' | 'SCENARIO';
export type ChampionshipTier = 'GP1' | 'GP2' | 'GP3';

export type TyreCompound = 'SOFT' | 'MEDIUM' | 'HARD' | 'INTER' | 'WET';
export type PaceMode = 'CONSERVE' | 'LIGHT' | 'STANDARD' | 'AGGRESSIVE' | 'ATTACK';
export type FuelMode = 'CONSERVE' | 'BALANCED' | 'PUSH';
export type ErsMode = 'HARVEST' | 'NEUTRAL' | 'DEPLOY' | 'TOP_UP';

export type AeroPartType =
  | 'CHASSIS'
  | 'FRONT_WING'
  | 'REAR_WING'
  | 'SIDEPODS'
  | 'UNDERFLOOR'
  | 'SUSPENSION';

export type PowertrainComponentType = 'ICE' | 'ERS' | 'GEARBOX';
export type ConceptPhilosophy = 'OUTWASH_HIGH_RAKE' | 'DOWNWASH_COANDA' | 'LOW_DRAG_ZERO_POD';

export type MentalityState = 'DESPONDENT' | 'FRUSTRATED' | 'NEUTRAL' | 'CONFIDENT' | 'ENTHUSIASTIC';

export interface TuningConfig {
  tyre_wear_multiplier: number;
  tyre_thermal_sensitivity: number;
  fuel_mass_penalty_sec_per_kg: number;
  ers_deploy_kw: number;
  overtake_probability_scale: number;
  incident_chaos_multiplier: number;
  ai_aggression_scale: number;
  expertise_growth_rate: number;
  slider_diminishing_return_pct: number;
  atr_reset_months: number;
  regulation_nerf_magnitude: number;
  cost_cap_limit_usd: number;
  mentality_stat_cap: number;
  contract_salary_curve_scale: number;
}

export type RaceAIDifficulty = 'EASY' | 'STANDARD' | 'HARD' | 'VETERAN' | 'LEGEND';
export type FinancialStrictness = 'FORGIVING' | 'STANDARD' | 'UNFORGIVING';

export interface DifficultySettings {
  raceAI: RaceAIDifficulty;
  rdAIAggressiveness: 'STANDARD' | 'HYPER_COMPETITIVE';
  financialStrictness: FinancialStrictness;
  mentalityMultiplier: number; // 0.0 to 1.0
  chaosMultiplier: number; // 0.5 (Low), 1.0 (Realistic), 1.8 (High)
  autoRefurbishFacilities: boolean;
  colourBlindPreset: 'DEFAULT' | 'HIGH_CONTRAST';
  reducedMotion: boolean;
  textScale: '100' | '115' | '130';
}

export interface DriverAttributes {
  cornering: number;
  braking: number;
  reactions: number;
  control: number;
  smoothness: number;
  adaptability: number;
  overtaking: number;
  defending: number;
  accuracy: number;
  stamina: number;
}

export interface MentalityBreakdown {
  state: MentalityState;
  score: number; // -100 to +100
  statModifier: number; // strictly clamped to [-2.5, +2.5]
  cause: string;
  suggestedFix: string;
}

export interface Driver {
  id: string;
  name: string;
  code: string;
  nationality: string;
  age: number;
  number: number;
  contractType: 'MAIN' | 'AFFILIATE' | 'FREE_AGENT';
  seatIndex: 1 | 2 | null;
  teamId: string | null;
  feederTier?: 'GP2' | 'GP3';
  feederPoints?: number;
  salaryAnnual: number;
  contractYearsLeft: number;
  buyoutFee: number;
  attributes: DriverAttributes;
  aggression: 'LOW' | 'MEDIUM' | 'HIGH';
  marketability: number;
  developmentPotential: number;
  mentality: MentalityBreakdown;
  seasonPoints?: number;
  careerStats: {
    starts: number;
    wins: number;
    podiums: number;
    poles: number;
    fastestLaps: number;
    titles: number;
  };
  bio: string;
  portraitHue: number;
}

export type StaffRole =
  | 'TECHNICAL_CHIEF'
  | 'HEAD_OF_AERO'
  | 'SPORTING_DIRECTOR'
  | 'RACE_ENGINEER';

export interface StaffMember {
  id: string;
  name: string;
  nationality: string;
  age: number;
  role: StaffRole;
  teamId: string | null;
  assignedCar?: 1 | 2 | null;
  rating: number; // 1-100
  driverAffinity: number; // 0-100 for race engineers
  salaryAnnual: number;
  contractYearsLeft: number;
  mentality: MentalityBreakdown;
  specialty: string;
}

export interface CarTrackStats {
  topSpeed: number;
  acceleration: number;
  drsEffectiveness: number;
  lowSpeedCornering: number;
  mediumSpeedCornering: number;
  highSpeedCornering: number;
  dirtyAirTolerance: number;
  tyrePreservation: number;
  engineCooling: number;
  brakeCooling: number;
}

export interface CarPartUnit {
  id: string;
  partType: AeroPartType;
  specName: string;
  iteration: number;
  conditionPct: number; // 0 - 100
  weightDeltaKg: number; // -1.5 to 0
  minLifespanRaces: number;
  racesUsed: number;
  fittedToCar: 1 | 2 | null; // null = Warehouse Spare (excluded from Cost Cap!)
  projectedRating: number;
  actualRating: number;
  correlationRevealed: boolean;
  statsContribution: Partial<CarTrackStats>;
  manufactureCostUsd: number;
}

export interface DesignProject {
  id: string;
  partType: AeroPartType;
  specName: string;
  mode: 'DESIGN' | 'RESEARCH' | 'MANUFACTURE';
  pace: 'NORMAL' | 'INTENSE' | 'RUSHED';
  engineersAssigned: number;
  windTunnelHours: number;
  cfdUnits: number;
  weightReductionKg: number;
  focusProfile: {
    lowSpeed: number;
    mediumSpeed: number;
    highSpeed: number;
    topSpeed: number;
    cooling: number;
    tyrePreservation: number;
  };
  diminishingReturnPenalty: number; // 0 or 0.25
  daysTotal: number;
  daysRemaining: number;
  costUsd: number;
  costCapImpactUsd: number;
  projectedGain: number;
  unitsToProduce: number;
  linkedPartId?: string;
  targetSeries?: 'GP2' | 'GP1';
}

export interface PowertrainSupplier {
  id: string;
  name: string;
  origin: string;
  annualFeeUsd: number;
  power: number;
  fuelEfficiency: number;
  coolingDemand: number;
  durability: number;
}

export interface PowertrainPoolItem {
  id: string;
  type: PowertrainComponentType;
  unitNumber: number;
  conditionPct: number;
  assignedCar: 1 | 2 | null;
}

export type FacilityCategory = 'CAR_DEV' | 'STAFF_DRIVERS' | 'OPS_REVENUE';

export interface Facility {
  id: string;
  name: string;
  category: FacilityCategory;
  level: number; // 1 to 5
  maxLevel: number;
  conditionPct: number; // 0 to 100
  upkeepMonthlyUsd: number;
  upgradeCostUsd: number;
  upgradeDaysRemaining: number;
  effectSummary: string;
}

export interface SponsorSlot {
  id: string;
  name: string;
  tier: 'MAIN' | 'SECONDARY';
  industry: string;
  upfrontLumpSumUsd: number;
  weekendRetainerUsd: number;
  raceTargetLabel: string;
  raceTargetMaxPos: number;
  raceBonusUsd: number;
  engagementActive: boolean;
  cyclesRemaining: number;
}

export interface CostCapLedger {
  limitUsd: number;
  spentToDateUsd: number;
  committedForecastUsd: number;
  breakdown: {
    designAndResearch: number;
    fittedPartsAndRepairs: number;
    staffAndSubTeams: number;
    windTunnelAndCfdFees: number;
  };
  excludedWarehouseSparesUsd: number;
  excludedDriverAndExecSalariesUsd: number;
  excludedPowertrainLeaseUsd: number;
  excludedHospitalityUsd: number;
  breachStatus: 'COMPLIANT' | 'WARNING' | 'MINOR_BREACH' | 'MATERIAL_BREACH';
}

export interface Team {
  id: string;
  name: string;
  code: string;
  hqCountry: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  isPlayer: boolean;
  tier: ChampionshipTier;
  originLabel: string;
  powertrainId: string;
  conceptPhilosophy: ConceptPhilosophy;
  cashUsd: number;
  monthlyBoardBudgetUsd: number;
  boardConfidence: number; // 0-100
  boardObjective: string;
  boardObjectiveMaxRank: number;
  atrPool: {
    windTunnelHoursRemaining: number;
    windTunnelHoursMax: number;
    cfdUnitsRemaining: number;
    cfdUnitsMax: number;
    nextResetDateLabel: string;
  };
  partExpertise: Record<AeroPartType, number>; // 0-100 visible!
  lastDesignProfileByPart: Partial<Record<AeroPartType, string>>;
  carStats: CarTrackStats;
  partsInventory: CarPartUnit[];
  activeProjects: DesignProject[];
  powertrainPool: {
    car1: { ice: PowertrainPoolItem[]; ers: PowertrainPoolItem[]; gearbox: PowertrainPoolItem[] };
    car2: { ice: PowertrainPoolItem[]; ers: PowertrainPoolItem[]; gearbox: PowertrainPoolItem[] };
  };
  fittedPowertrain: {
    car1: { iceId: string; ersId: string; gearboxId: string };
    car2: { iceId: string; ersId: string; gearboxId: string };
  };
  facilities: Facility[];
  sponsors: SponsorSlot[];
  costCap: CostCapLedger;
  points: number;
  wins: number;
  podiums: number;
  pitCrewFatiguePct: number;
  pitCrewRating: number;
  aeroFreezeDaysRemaining: number;
}

export interface Circuit {
  id: string;
  name: string;
  location: string;
  countryCode: string;
  laps: number;
  lapLengthKm: number;
  baseLapTimeSec: number;
  pitLaneLossSec: number;
  tyreStress: 'LOW' | 'MEDIUM' | 'HIGH';
  downforceDemand: 'LOW' | 'MEDIUM' | 'HIGH';
  overtakeDifficulty: 'EASY' | 'MODERATE' | 'HARD';
  rainProbability: number; // 0-1
  isSprintWeekend: boolean;
  drsZoneCount: number;
  drsZones: [number, number][]; // normalized [startSpline, endSpline]
  sectorSplits: [number, number]; // e.g. [0.33, 0.67]
  splinePoints: [number, number][]; // closed loop [0..1000, 0..600]
  telemetryKnowledgePct: number; // GPRO-style accumulated knowledge 0-100
  idealSetupTarget: {
    frontWing: number; // 0-100
    rearWing: number; // 0-100
    antiRoll: number; // 0-100
    camber: number; // 0-100
    toeOut: number; // 0-100
  };
}

export interface TyreSet {
  id: string;
  compound: TyreCompound;
  conditionPct: number;
  lapsUsed: number;
  usedInSession: string | null;
}

export interface SetupValues {
  frontWing: number;
  rearWing: number;
  antiRoll: number;
  camber: number;
  toeOut: number;
}

export interface SetupFeedback {
  attempt: number;
  overallConfidencePct: number;
  notes: {
    parameter: keyof SetupValues;
    label: string;
    verdict: 'OPTIMAL' | 'GREAT' | 'GOOD' | 'POOR' | 'BAD' | 'CLOSE' | 'ADJUST_LOW' | 'ADJUST_HIGH';
    hintDirection?: 'IN_WINDOW' | 'HIGHER' | 'LOWER';
    message: string;
    targetRange: [number, number];
  }[];
  balanceSummary?: {
    oversteerPct: number;
    brakingStabilityPct: number;
    tractionPct: number;
    straightSpeedPct: number;
  };
  costUsd: number;
}

export interface PitStopDetail {
  lap: number;
  fromCompound: TyreCompound;
  toCompound: TyreCompound;
  pitLossSec: number;
  stationarySec: number;
  reason: 'PLANNED' | 'MANUAL' | 'WEAR' | 'WEATHER' | 'AI';
}

export interface OvertakeEventDetail {
  lap: number;
  opponentCode: string;
  newPosition: number;
}

export interface PendingPitPrompt {
  lap: number;
  reason: string;
  recommendedCompound: TyreCompound;
  estimatedLossSec: number;
  tyreWearPct: number;
}

export interface LiveCarState {
  carId: string;
  driverId: string;
  driverName: string;
  driverCode: string;
  driverNumber: number;
  teamId: string;
  teamCode: string;
  teamColor: string;
  isPlayer: boolean;
  carSlot: 1 | 2;
  position: number;
  gridPosition: number;
  lap: number;
  splineProgress: number; // 0..1
  totalDistance: number; // lap + splineProgress
  speedKph: number;
  lastLapTimeSec: number | null;
  bestLapTimeSec: number | null;
  currentSectorTimes: [number | null, number | null, number | null];
  gapToLeaderSec: number;
  intervalSec: number;
  tyreCompound: TyreCompound;
  tyreWearPct: number; // 100 = brand new, 0 = blown
  tyreSurfaceTempC: number;
  tyreCarcassTempC: number;
  fuelRemainingKg: number;
  fuelTargetDeltaLaps: number;
  ersChargePct: number; // 0..100 (represents 4.0 MJ)
  ersDeployedThisLapMj: number;
  ersHarvestedThisLapMj: number;
  drsActive: boolean;
  inDrsRange: boolean;
  dirtyAirLossPct: number;
  confidenceLabel: 'LOW' | 'NEUTRAL' | 'HIGH' | 'PEAK';
  paceMode: PaceMode;
  fuelMode: FuelMode;
  ersMode: ErsMode;
  battleAssist: boolean;
  orders: {
    holdPosition: boolean;
    dontFightTeammate: boolean;
    cleanAir: boolean;
    defendAlways: boolean;
  };
  pitWallAiEnabled: boolean;
  pitStops: number;
  pitPlannedLap: number | null;
  pitBoxApprovedLap?: number | null;
  pitPromptCooldownUntilLap?: number;
  pendingPitPrompt?: PendingPitPrompt | null;
  pitRequestedCompound: TyreCompound;
  plannedStints?: PlannedStint[];
  currentStintIndex?: number;
  tyreSetId?: string;
  pitRequestedSetId?: string;
  inPitLane: boolean;
  pitTimerSec: number;
  pitCurrentTotalSec?: number;
  pitReasonPending?: PitStopDetail['reason'];
  duelCooldownSec?: number;
  lastLapMarkSimSec?: number;
  penaltySeconds: number;
  status: 'RACING' | 'PITTING' | 'FINISHED' | 'DNF';
  finishTimeSec?: number;
  raceTotalTimeSec?: number;
  dnfReason?: string;
  stintHistory: { compound: TyreCompound; startLap: number; endLap: number }[];
  lapTimesHistory: number[];
  pitStopDetails?: PitStopDetail[];
  overtakesMade?: OvertakeEventDetail[];
  blockedEventsCount?: number;
  blockedByMap?: Record<string, number>;
  timeLostDirtyAirSec?: number;
  timeLostPitTotalSec?: number;
}

export interface RadioMessage {
  id: string;
  lap: number;
  driverCode: string;
  driverName: string;
  teamColor: string;
  speaker: 'DRIVER' | 'ENGINEER';
  templateKey: string;
  text: string;
}

export interface RaceEventLogEntry {
  id: string;
  lap: number;
  timeSec: number;
  type: 'OVERTAKE' | 'PIT' | 'INCIDENT' | 'FLAG' | 'PENALTY' | 'WEATHER' | 'PIT_WALL_AI' | 'FINISH';
  text: string;
  carId?: string;
}

export type TrackFlagState = 'GREEN' | 'YELLOW' | 'VSC' | 'SAFETY_CAR' | 'RED_FLAG';

export type WeekendPhase = 'PREP' | 'PRACTICE' | 'QUALIFYING' | 'RACE' | 'POST_RACE';

export interface QualifyingResultRow {
  driverId: string;
  driverCode: string;
  driverName: string;
  teamId: string;
  teamCode: string;
  teamColor: string;
  isPlayer: boolean;
  q1Time: number | null;
  q2Time: number | null;
  q3Time: number | null;
  bestQualiTime?: number | null;
  gridPosition: number;
  gridPenaltyPlaces: number;
  eliminatedIn: 'Q1' | 'Q2' | null;
}

export interface PlannedStint {
  compound: TyreCompound;
  startLap: number;
  endLap: number;
  tyreSetId?: string;
}

export interface QualifyingLapRecord {
  id: string;
  stage: 'Q1' | 'Q2' | 'Q3';
  driverId: string;
  driverCode: string;
  carSlot: 1 | 2;
  lapTimeSec: number;
  compound: TyreCompound;
  tyreSetId: string;
  startWearPct: number;
  endWearPct: number;
  risk: 'SAFE' | 'BALANCED' | 'MAXIMUM';
  cleanAir: boolean;
  trafficLossSec: number;
}

export type QualifyingStage = 'NOT_STARTED' | 'Q1' | 'Q2' | 'Q3' | 'FINISHED';
export type QualifyingCarPhase = 'GARAGE' | 'OUT_LAP' | 'FLYING_LAP' | 'IN_LAP' | 'ELIMINATED';

export interface QualifyingCarState {
  driverId: string;
  driverCode: string;
  driverName: string;
  teamId: string;
  teamCode: string;
  teamColor: string;
  isPlayer: boolean;
  carSlot: 1 | 2 | null;
  phase: QualifyingCarPhase;
  splineProgress: number; // 0..1 around circuit
  tyreCompound: TyreCompound;
  tyreSetId?: string;
  risk: 'SAFE' | 'BALANCED' | 'MAXIMUM';
  warmupTempPct: number; // 0..100 optimal window 80..96
  dirtyAirTrafficSec: number; // accumulated wake interference on flying lap
  lastSectorCheckSec: number;
  aiTargetWaveAtSec?: number[];
  stageRunsCount: number;
}

export interface QualifyingSessionState {
  stage: QualifyingStage;
  clockRemainingSec: number;
  stageTotalSec: number;
  isRunning: boolean;
  speedMultiplier: 1 | 2 | 4 | 8 | 16;
  trackEvolutionSec: number;
  riskCar1: 'SAFE' | 'BALANCED' | 'MAXIMUM';
  riskCar2: 'SAFE' | 'BALANCED' | 'MAXIMUM';
  compoundCar1: TyreCompound;
  compoundCar2: TyreCompound;
  tyreSetIdCar1?: string;
  tyreSetIdCar2?: string;
  car1RunsInStage: number;
  car2RunsInStage: number;
  aiSimulatedStages: ('Q1' | 'Q2' | 'Q3')[];
  cars: QualifyingCarState[];
  lapHistory: QualifyingLapRecord[];
  log: string[];
}

export interface RaceWeekendState {
  roundIndex: number;
  circuitId: string;
  phase: WeekendPhase;
  parcFermeLocked: boolean;
  weatherCondition: 'DRY' | 'DAMP' | 'WET';
  trackWaterDepthMm: number;
  trackTempC: number;
  airTempC: number;
  trackGripLevel: number; // 0.92..1.00
  rainForecastMinutes: { minOffset: number; intensityMm: number }[];
  car1Tyres: TyreSet[];
  car2Tyres: TyreSet[];
  car1Setup: SetupValues;
  car2Setup: SetupValues;
  car1SetupFeedback: SetupFeedback[];
  car2SetupFeedback: SetupFeedback[];
  car1SetupConfidencePct: number;
  car2SetupConfidencePct: number;
  car1AcclimatisationPct: number;
  car2AcclimatisationPct: number;
  car1GridPenalty: number;
  car2GridPenalty: number;
  qualifyingSession?: QualifyingSessionState;
  qualifyingResults: QualifyingResultRow[];
  plannedStintsCar1?: PlannedStint[];
  plannedStintsCar2?: PlannedStint[];
  liveRace: {
    isRunning: boolean;
    isFormationLap: boolean;
    formationTimerSec: number;
    speedMultiplier: 1 | 2 | 4 | 8 | 16;
    simTimeSec: number;
    currentLap: number;
    totalLaps: number;
    flagState: TrackFlagState;
    flagTimerSec: number;
    autoApprovePitPrompts?: boolean;
    cars: LiveCarState[];
    events: RaceEventLogEntry[];
    radioMessages: RadioMessage[];
    radioCooldownByTemplate: Record<string, number>;
    pitWallAiLogs: string[];
    focusCarId: string | null;
    tvDirectorCarId: string;
    renderMode: '3D_BROADCAST' | '2D_TACTICAL';
    timingMode: 'LEADER' | 'INTERVAL' | 'RELATIVE';
    timingExpanded: boolean;
    startingFuelKgCar1: number;
    startingFuelKgCar2: number;
    startingCompoundCar1: TyreCompound;
    startingCompoundCar2: TyreCompound;
  } | null;
}

export interface InboxChoice {
  id: string;
  label: string;
  consequenceSummary: string;
  cashDeltaUsd?: number;
  costCapDeltaUsd?: number;
  boardConfidenceDelta?: number;
  mentalityDelta?: number;
}

export interface InboxMessage {
  id: string;
  day: number;
  sender: string;
  role: string;
  subject: string;
  body: string;
  category: 'URGENT' | 'ENGINEERING' | 'FINANCE' | 'PERSONNEL' | 'GOVERNANCE';
  urgency: 'CRITICAL' | 'NORMAL' | 'INFO';
  resolved: boolean;
  chosenOptionLabel?: string;
  choices?: InboxChoice[];
  targetScreen?: GameScreen;
}

export interface RuleProposal {
  id: string;
  title: string;
  description: string;
  category: 'TECHNICAL' | 'SPORTING' | 'FINANCIAL';
  impactSummary: string;
  votesFor: number;
  votesAgainst: number;
  playerVote: 'FOR' | 'AGAINST' | null;
  resolved: boolean;
  passed: boolean | null;
}

export interface CareerRecordEntry {
  season: number;
  championDriverName: string;
  championDriverTeam: string;
  championConstructorName: string;
  playerTeamFinishRank: number;
  playerTeamPoints: number;
  gp2ChampionName: string;
  gp3ChampionName: string;
  notableHighlight: string;
}

export interface PaddockNewsItem {
  id: string;
  day: number;
  headline: string;
  category: 'TRANSFER' | 'TECH' | 'RACE' | 'GOVERNANCE';
}

export type ProgressionStage = 'F2_BASICS' | 'F2_OPERATIONS' | 'F2_F1_TRANSITION' | 'F1_FULL';

export interface F1TransitionPrep {
  selectedPowertrainId: string;
  selectedConcept: ConceptPhilosophy;
  researchProjectsCompleted: number;
  expertiseBoost: Record<AeroPartType, number>;
  f1BudgetCommittedUsd: number;
}

export interface PartWearWarning {
  partId: string;
  carSlot: 1 | 2;
  partType: AeroPartType;
  specName: string;
  conditionPct: number;
  racesLeft: number;
  sparesInStock: number;
  severity: 'CRITICAL' | 'WARNING';
}

export interface CareerState {
  saveVersion: number;
  seed: number;
  careerName: string;
  mode: CareerModeType;
  activeSeries: 'GP2' | 'GP1';
  progressionStage: ProgressionStage;
  f1TransitionUnlocked: boolean;
  f1GridTeams?: Team[];
  f1PrepBonus?: F1TransitionPrep;
  season: number;
  dayOfYear: number; // 1..365
  currentRoundIndex: number; // 0..calendar.length-1
  calendar: string[]; // circuit ids
  raceDayIndices: number[]; // dayOfYear for each round
  playerTeamId: string;
  teams: Team[];
  drivers: Driver[];
  staff: StaffMember[];
  circuits: Circuit[];
  powertrains: PowertrainSupplier[];
  inbox: InboxMessage[];
  paddockNews: PaddockNewsItem[];
  ruleProposals: RuleProposal[];
  careerRecords: CareerRecordEntry[];
  difficulty: DifficultySettings;
  tuning: TuningConfig;
  activeWeekend: RaceWeekendState | null;
  onboardingStep: number; // 0..4 or -1 if dismissed
  isGameOver: boolean;
  gameOverReason?: string;
}
