import {
  DifficultySettings,
  FuelMode,
  PaceMode,
  PirelliCompoundCode,
  PrivateTestIntensity,
  TuningConfig,
  TyreCompound,
} from './types';

export const SAVE_STORAGE_KEY = 'apex_principal_career_v1';
export const CURRENT_SAVE_VERSION = 2;

export const TUNING_DEFAULTS: TuningConfig = {
  tyre_wear_multiplier: 1.0,
  tyre_thermal_sensitivity: 1.0,
  fuel_mass_penalty_sec_per_kg: 0.035,
  ers_deploy_kw: 100,
  overtake_probability_scale: 1.0,
  incident_chaos_multiplier: 1.0,
  ai_aggression_scale: 1.0,
  expertise_growth_rate: 1.0,
  slider_diminishing_return_pct: 0.25,
  atr_reset_months: 6,
  regulation_nerf_magnitude: 0.14,
  cost_cap_limit_usd: 135_000_000,
  mentality_stat_cap: 2.5,
  contract_salary_curve_scale: 1.0,
};

export const DEFAULT_DIFFICULTY: DifficultySettings = {
  raceAI: 'STANDARD',
  rdAIAggressiveness: 'STANDARD',
  financialStrictness: 'STANDARD',
  mentalityMultiplier: 1.0,
  chaosMultiplier: 1.0,
  autoRefurbishFacilities: false,
  colourBlindPreset: 'DEFAULT',
  reducedMotion: false,
  textScale: '100',
};

export const TYRE_SPECS: Record<
  TyreCompound,
  {
    label: string;
    short: string;
    color: string;
    gripBonusSec: number;
    baseWearPerLap: number;
    optimalMinC: number;
    optimalMaxC: number;
    overheatThresholdC: number;
  }
> = {
  SOFT: {
    label: 'Soft',
    short: 'S',
    color: '#FF2E4C',
    gripBonusSec: -0.66,
    baseWearPerLap: 5.35,
    optimalMinC: 88,
    optimalMaxC: 108,
    overheatThresholdC: 110,
  },
  MEDIUM: {
    label: 'Medium',
    short: 'M',
    color: '#FFB800',
    gripBonusSec: 0,
    baseWearPerLap: 3.30,
    optimalMinC: 92,
    optimalMaxC: 112,
    overheatThresholdC: 115,
  },
  HARD: {
    label: 'Hard',
    short: 'H',
    color: '#F4F6F9',
    gripBonusSec: 0.44,
    baseWearPerLap: 2.25,
    optimalMinC: 96,
    optimalMaxC: 116,
    overheatThresholdC: 120,
  },
  INTER: {
    label: 'Intermediate',
    short: 'I',
    color: '#00D26A',
    gripBonusSec: 1.85,
    baseWearPerLap: 3.2,
    optimalMinC: 65,
    optimalMaxC: 92,
    overheatThresholdC: 98,
  },
  WET: {
    label: 'Full Wet',
    short: 'W',
    color: '#00A8FF',
    gripBonusSec: 3.4,
    baseWearPerLap: 2.7,
    optimalMinC: 55,
    optimalMaxC: 82,
    overheatThresholdC: 88,
  },
};

export const PIRELLI_C_SPECS: Record<
  PirelliCompoundCode,
  {
    gripOffsetSec: number;
    wearMultiplier: number;
    warmupRateMult: number;
    tempOffsetC: number;
  }
> = {
  C1: { gripOffsetSec: 0.14, wearMultiplier: 0.90, warmupRateMult: 0.86, tempOffsetC: 4 },
  C2: { gripOffsetSec: 0.06, wearMultiplier: 0.96, warmupRateMult: 0.94, tempOffsetC: 2 },
  C3: { gripOffsetSec: 0.0, wearMultiplier: 1.0, warmupRateMult: 1.0, tempOffsetC: 0 },
  C4: { gripOffsetSec: -0.08, wearMultiplier: 1.05, warmupRateMult: 1.08, tempOffsetC: -2 },
  C5: { gripOffsetSec: -0.15, wearMultiplier: 1.12, warmupRateMult: 1.15, tempOffsetC: -4 },
};

export const PACE_MODE_MODIFIERS: Record<
  PaceMode,
  { lapDeltaSec: number; wearMult: number; tempOffsetC: number; label: string }
> = {
  CONSERVE: { lapDeltaSec: 0.58, wearMult: 0.70, tempOffsetC: -6, label: 'Conserve' },
  LIGHT: { lapDeltaSec: 0.28, wearMult: 0.85, tempOffsetC: -3, label: 'Light' },
  STANDARD: { lapDeltaSec: 0.0, wearMult: 1.0, tempOffsetC: 0, label: 'Standard' },
  AGGRESSIVE: { lapDeltaSec: -0.35, wearMult: 1.26, tempOffsetC: 4, label: 'Aggressive' },
  ATTACK: { lapDeltaSec: -0.68, wearMult: 1.58, tempOffsetC: 9, label: 'Attack' },
};

export const FUEL_MODE_MODIFIERS: Record<
  FuelMode,
  { lapDeltaSec: number; kgPerLapDelta: number; label: string }
> = {
  CONSERVE: { lapDeltaSec: 0.32, kgPerLapDelta: -0.18, label: 'Conserve' },
  BALANCED: { lapDeltaSec: 0.0, kgPerLapDelta: 0.0, label: 'Balanced' },
  PUSH: { lapDeltaSec: -0.28, kgPerLapDelta: 0.20, label: 'Push' },
};

export const PRIVATE_TEST_INTENSITY_CONFIG: Record<
  PrivateTestIntensity,
  {
    label: string;
    costF1Usd: number;
    costF2Usd: number;
    laps: number;
    baseTestPoints: number;
    baseEngPoints: number;
    baseExpertiseGain: number;
    telemetryGain: number;
  }
> = {
  SHAKEDOWN: {
    label: 'Shakedown',
    costF1Usd: 380_000,
    costF2Usd: 140_000,
    laps: 24,
    baseTestPoints: 18,
    baseEngPoints: 14,
    baseExpertiseGain: 0.65,
    telemetryGain: 5,
  },
  HALF_DAY: {
    label: 'Half-Day Session',
    costF1Usd: 820_000,
    costF2Usd: 290_000,
    laps: 58,
    baseTestPoints: 40,
    baseEngPoints: 32,
    baseExpertiseGain: 1.35,
    telemetryGain: 11,
  },
  FULL_DAY: {
    label: 'Full-Day Test',
    costF1Usd: 1_450_000,
    costF2Usd: 520_000,
    laps: 112,
    baseTestPoints: 76,
    baseEngPoints: 62,
    baseExpertiseGain: 2.35,
    telemetryGain: 18,
  },
};

export const RACE_PHYSICS_CONSTANTS = {
  BASE_FUEL_BURN_KG_PER_LAP: 1.62,
  TYRE_CLIFF_PCT: 20,
  BRAKE_FADE_THRESHOLD_C: 780,
  PU_DERATE_THRESHOLD_C: 118,
  DOUBLE_STACK_HOLD_SEC: 2.8,
  TWO_COMPOUND_PENALTY_SEC: 30,
  JULY_1_DAY_OF_YEAR: 182,
} as const;

export const CONFIG = {
  SAVE_STORAGE_KEY,
  CURRENT_SAVE_VERSION,
  TUNING_DEFAULTS,
  DEFAULT_DIFFICULTY,
  TYRE_SPECS,
  PIRELLI_C_SPECS,
  PACE_MODE_MODIFIERS,
  FUEL_MODE_MODIFIERS,
  PRIVATE_TEST_INTENSITY_CONFIG,
  ...RACE_PHYSICS_CONSTANTS,
} as const;
