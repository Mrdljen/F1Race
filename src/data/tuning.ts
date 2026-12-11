import { TuningConfig, DifficultySettings } from '../types/game';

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
