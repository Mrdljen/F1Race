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
export type PirelliCompoundCode = 'C1' | 'C2' | 'C3' | 'C4' | 'C5';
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

export type PrivateTestFocusArea =
  | 'AERO_CORRELATION'
  | 'TYRE_THERMALS'
  | 'SUSPENSION_MECHANICAL'
  | 'POWER_COOLING'
  | 'CIRCUIT_TELEMETRY';

export type PrivateTestIntensity = 'SHAKEDOWN' | 'HALF_DAY' | 'FULL_DAY';

export interface PrivateTestSessionResult {
  id: string;
  day: number;
  circuitId: string;
  circuitName: string;
  driverId: string;
  driverName: string;
  focusArea: PrivateTestFocusArea;
  intensity: PrivateTestIntensity;
  costUsd: number;
  lapsCompleted: number;
  testPointsEarned: number;
  engineeringPointsEarned: number;
  telemetryGainPct: number;
  expertiseGain: number;
  targetPartType: AeroPartType;
  summary: string;
}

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
  mentalityMultiplier: number;
  chaosMultiplier: number;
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
  score: number;
  statModifier: number;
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

export type StaffRole = 'TECHNICAL_CHIEF' | 'HEAD_OF_AERO' | 'SPORTING_DIRECTOR' | 'RACE_ENGINEER';

export interface StaffMember {
  id: string;
  name: string;
  nationality: string;
  age: number;
  role: StaffRole;
  teamId: string | null;
  assignedCar?: 1 | 2 | null;
  rating: number;
  driverAffinity: number;
  salaryAnnual: number;
  contractYearsLeft: number;
  mentality: MentalityBreakdown;
  specialty: string;
}
