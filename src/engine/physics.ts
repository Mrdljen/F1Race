import { POWERTRAIN_SUPPLIERS } from '../data/worldData';
import {
  Circuit,
  Driver,
  ErsMode,
  FuelMode,
  LiveCarState,
  PaceMode,
  PitStopDetail,
  PlannedStint,
  QualifyingCarState,
  QualifyingLapRecord,
  QualifyingResultRow,
  QualifyingSessionState,
  QualifyingStage,
  RaceWeekendState,
  SetupFeedback,
  SetupValues,
  StaffMember,
  Team,
  TuningConfig,
  TyreCompound,
  TyreSet,
} from '../types/game';

/** Deterministic seeded PRNG (Mulberry32) */
export function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth closed-loop Catmull-Rom spline interpolation for circuit rendering & car tracking */
export function sampleCircuitSpline(points: [number, number][], progress: number): { x: number; y: number; angle: number } {
  const n = points.length;
  if (n < 3) return { x: 500, y: 300, angle: 0 };
  const tNorm = ((progress % 1) + 1) % 1;
  const scaled = tNorm * n;
  const idx = Math.floor(scaled);
  const t = scaled - idx;

  const p0 = points[(idx - 1 + n) % n];
  const p1 = points[idx % n];
  const p2 = points[(idx + 1) % n];
  const p3 = points[(idx + 2) % n];

  const t2 = t * t;
  const t3 = t2 * t;

  const x =
    0.5 *
    (2 * p1[0] +
      (-p0[0] + p2[0]) * t +
      (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
      (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
  const y =
    0.5 *
    (2 * p1[1] +
      (-p0[1] + p2[1]) * t +
      (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
      (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);

  const dx =
    0.5 *
    ((-p0[0] + p2[0]) +
      2 * (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t +
      3 * (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t2);
  const dy =
    0.5 *
    ((-p0[1] + p2[1]) +
      2 * (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t +
      3 * (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t2);

  return { x, y, angle: Math.atan2(dy, dx) };
}

export const TYRE_SPECS: Record<
  TyreCompound,
  {
    label: string;
    short: string;
    color: string;
    gripBonusSec: number; // relative to MEDIUM baseline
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

export const BASE_FUEL_BURN_KG_PER_LAP = 1.62;

export function calculateRaceFuelForecast(
  fuelRemainingKg: number,
  fuelMode: FuelMode,
  lapsRemaining: number,
  cleanAir = false
): {
  burnPerLapKg: number;
  fuelLapsRange: number;
  projectedFinishKg: number;
  projectedDeltaLaps: number;
} {
  const fuelCfg = FUEL_MODE_MODIFIERS[fuelMode];
  const burnPerLapKg = Math.max(1.18, Number((BASE_FUEL_BURN_KG_PER_LAP + fuelCfg.kgPerLapDelta - (cleanAir ? 0.08 : 0)).toFixed(2)));
  const fuelLapsRange = Number((Math.max(0, fuelRemainingKg) / burnPerLapKg).toFixed(1));
  const projectedFinishKg = Number((fuelRemainingKg - Math.max(0, lapsRemaining) * burnPerLapKg).toFixed(2));
  const projectedDeltaLaps = Number((projectedFinishKg / burnPerLapKg).toFixed(1));
  return { burnPerLapKg, fuelLapsRange, projectedFinishKg, projectedDeltaLaps };
}

export function estimateTyreLife(
  compound: TyreCompound,
  wearPct: number,
  paceMode: PaceMode,
  circuit: Circuit,
  team?: Team,
  driver?: Driver,
  carcassTempC?: number,
  wearMultiplier = 1.0,
  activeSeries: 'GP2' | 'GP1' = 'GP1'
): {
  wearPerLapPct: number;
  lapsToZero: number;
  lapsToCliff: number;
  paceDeltaSec: number;
  wearSavePctVsStandard: number;
} {
  const spec = TYRE_SPECS[compound];
  const paceCfg = PACE_MODE_MODIFIERS[paceMode];
  const stressMult = circuit.tyreStress === 'HIGH' ? 1.18 : circuit.tyreStress === 'LOW' ? 0.84 : 1.0;
  const seriesScale = activeSeries === 'GP2' ? 1.55 : 1.0;
  const tp = team?.carStats.tyrePreservation ?? 76;
  const smooth = driver?.attributes.smoothness ?? 76;
  const preservationFactor = 1.15 - (tp / 100) * 0.32 - (smooth / 100) * 0.15;
  const thermalOverheatMult = carcassTempC !== undefined && carcassTempC > spec.overheatThresholdC ? 1.55 : 1.0;
  const wearPerLapPct = Math.max(
    0.4,
    Number(
      (
        spec.baseWearPerLap *
        paceCfg.wearMult *
        stressMult *
        preservationFactor *
        thermalOverheatMult *
        wearMultiplier *
        seriesScale
      ).toFixed(2)
    )
  );
  const lapsToZero = Number((Math.max(0, wearPct) / wearPerLapPct).toFixed(1));
  const lapsToCliff = Number((Math.max(0, wearPct - 20) / wearPerLapPct).toFixed(1));
  const wearSavePctVsStandard = Math.round((1 - paceCfg.wearMult) * 100);
  return {
    wearPerLapPct,
    lapsToZero,
    lapsToCliff,
    paceDeltaSec: paceCfg.lapDeltaSec,
    wearSavePctVsStandard,
  };
}

/** Non-linear tyre wear cliff (<20% sharp drop-off) & water crossover penalty */
export function computeTyrePaceDeltaSec(
  compound: TyreCompound,
  wearPct: number,
  carcassTempC: number,
  waterDepthMm: number
): number {
  const spec = TYRE_SPECS[compound];
  let delta = spec.gripBonusSec;

  // Steady degradation 100->25%, gentle warning 25->20%, steep cliff <20%
  if (wearPct >= 25) {
    delta += ((100 - wearPct) / 75) * 1.15;
  } else if (wearPct >= 20) {
    const below25 = 25 - wearPct;
    delta += 1.15 + below25 * 0.13;
  } else {
    const below20 = 20 - Math.max(0, wearPct);
    delta += 1.80 + Math.pow(below20 / 3.8, 1.85) * 1.15;
  }

  // Thermal window penalty
  if (carcassTempC < spec.optimalMinC) {
    delta += (spec.optimalMinC - carcassTempC) * 0.025;
  } else if (carcassTempC > spec.overheatThresholdC) {
    delta += (carcassTempC - spec.overheatThresholdC) * 0.045;
  }

  // Track water crossover physics
  if (compound === 'SOFT' || compound === 'MEDIUM' || compound === 'HARD') {
    if (waterDepthMm > 0.6) {
      delta += Math.pow(waterDepthMm - 0.6, 1.6) * 4.2;
    }
  } else if (compound === 'INTER') {
    if (waterDepthMm < 0.45) {
      delta += (0.45 - waterDepthMm) * 4.5;
    } else if (waterDepthMm > 2.6) {
      delta += (waterDepthMm - 2.6) * 3.1;
    }
  } else if (compound === 'WET') {
    if (waterDepthMm < 1.5) {
      delta += (1.5 - waterDepthMm) * 3.8;
    }
  }

  return delta;
}

/** Fuel mass penalty: strictly 0.035 sec per kg */
export function computeFuelMassPenaltySec(fuelRemainingKg: number, tuning: TuningConfig): number {
  return Math.max(0, fuelRemainingKg) * tuning.fuel_mass_penalty_sec_per_kg;
}

/** Semi-quadratic dirty air downforce loss (<1.5s gap) */
export function computeDirtyAirLossPct(gapAheadSec: number, followerDirtyAirTolerance: number): number {
  if (gapAheadSec >= 1.5 || gapAheadSec <= 0) return 0;
  const norm = Math.max(0, 1.5 - gapAheadSec) / 1.3;
  const rawLoss = 0.28 * Math.pow(norm, 1.45) * 100;
  const tolFactor = 1.15 - (followerDirtyAirTolerance / 100) * 0.35;
  return Math.max(0, Math.min(32, Number((rawLoss * tolFactor).toFixed(1))));
}

/** Effective driver rating including strictly capped ±2.5 mentality modifier */
export function getEffectiveDriverSkill(driver: Driver, tuning: TuningConfig, mentalityMult: number): number {
  const attrs = driver.attributes;
  const avg =
    (attrs.cornering * 1.2 +
      attrs.braking * 1.15 +
      attrs.reactions * 0.9 +
      attrs.control * 1.0 +
      attrs.smoothness * 1.05 +
      attrs.adaptability * 0.85 +
      attrs.accuracy * 1.05 +
      attrs.overtaking * 0.9 +
      attrs.defending * 0.9) /
    9.0;
  const cap = tuning.mentality_stat_cap;
  const clampedMod = Math.max(-cap, Math.min(cap, driver.mentality.statModifier * mentalityMult));
  return avg + clampedMod;
}

/** Driver-specific ideal setup offset around circuit baseline (F1 Manager 2024 style) */
export function getDriverIdealSetupTarget(circuit: Circuit, driver?: Driver): SetupValues {
  const base = circuit.idealSetupTarget;
  if (!driver) return { ...base };

  const clamp = (v: number) => Math.max(5, Math.min(95, Math.round(v)));
  const aggBias = driver.aggression === 'HIGH' ? 5 : driver.aggression === 'LOW' ? -5 : 0;
  const frontEndPref = Math.round((driver.attributes.overtaking - 75) * 0.24 + aggBias);
  const rearStabPref = Math.round((driver.attributes.control - 75) * 0.22 - aggBias * 0.6);
  const brakingStiff = Math.round((driver.attributes.braking - 75) * 0.24);
  const smoothCamber = Math.round((driver.attributes.smoothness - 75) * 0.25);
  const seatOffset = driver.seatIndex === 2 ? -3 : driver.seatIndex === 1 ? 3 : 0;

  return {
    frontWing: clamp(base.frontWing + frontEndPref + seatOffset),
    rearWing: clamp(base.rearWing + rearStabPref - Math.round(seatOffset * 0.5)),
    antiRoll: clamp(base.antiRoll + brakingStiff + seatOffset),
    camber: clamp(base.camber + smoothCamber - seatOffset),
    toeOut: clamp(base.toeOut + Math.round(frontEndPref * 0.8) - seatOffset),
  };
}

/** Qualitative F1 Manager 2024 handling balance summary for given setup */
export function computeSetupBalanceSummary(setup: SetupValues): {
  oversteerPct: number;
  brakingStabilityPct: number;
  tractionPct: number;
  straightSpeedPct: number;
} {
  const clamp = (v: number) => Math.max(5, Math.min(98, Math.round(v)));
  const oversteerPct = clamp(50 + (setup.frontWing - setup.rearWing) * 0.85 + (setup.toeOut - 50) * 0.4);
  const brakingStabilityPct = clamp(50 + (setup.rearWing - 50) * 0.6 + (setup.antiRoll - 50) * 0.45);
  const tractionPct = clamp(50 + (setup.rearWing - 50) * 0.7 - (setup.antiRoll - 50) * 0.25 + (setup.camber - 50) * 0.2);
  const straightSpeedPct = clamp(100 - (setup.frontWing * 0.45 + setup.rearWing * 0.55) * 0.75);
  return { oversteerPct, brakingStabilityPct, tractionPct, straightSpeedPct };
}

/** Deterministic string hash for asymmetric Stint 1 bracket skew */
function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Multi-stint F1M24 Setup Calibration: skewed Stint 1 brackets that narrow across Stint 2 & Stint 3 */
export function evaluateSetupFeedback(
  attempt: number,
  setup: SetupValues,
  circuit: Circuit,
  engineer: StaffMember | undefined,
  driver: Driver
): SetupFeedback {
  const ideal = getDriverIdealSetupTarget(circuit, driver);
  const affinity = engineer ? engineer.driverAffinity : 72;
  const skill = engineer ? engineer.rating : 72;
  const clarity = Math.max(0.35, Math.min(0.95, (affinity * 0.55 + skill * 0.45) / 100));

  // Progressively narrow window over 3 practice runs (wide & skewed on Attempt 1, precision on Attempt 3)
  const stageScale = attempt <= 1 ? 1.35 : attempt === 2 ? 0.68 : 0.34;
  const baseHalf = Math.round((16 - clarity * 6) * stageScale);
  const halfWidth = Math.max(attempt >= 3 ? 2 : 5, baseHalf);

  const items: { key: keyof SetupValues; label: string }[] = [
    { key: 'frontWing', label: 'Front Wing Angle' },
    { key: 'rearWing', label: 'Rear Wing Balance' },
    { key: 'antiRoll', label: 'Anti-Roll Distribution' },
    { key: 'camber', label: 'Tyre Camber' },
    { key: 'toeOut', label: 'Toe-Out Geometry' },
  ];

  let totalScore = 0;
  const notes = items.map((item, idx) => {
    const val = setup[item.key];
    const target = ideal[item.key];
    const diff = val - target;
    const absDiff = Math.abs(diff);
    totalScore += Math.max(0, 100 - absDiff * 1.85);

    // Deterministic asymmetric skew so target is NOT the arithmetic midpoint on Stint 1!
    const h = hashString(`${circuit.id}_${driver.id}_${item.key}_${idx}`);
    const sign = h % 2 === 0 ? 1 : -1;
    const rawMag = Math.max(3, Math.round(halfWidth * (0.42 + ((h >> 3) % 30) / 100)));
    const skew = attempt <= 1 ? sign * rawMag : attempt === 2 ? sign * Math.max(1, Math.round(rawMag * 0.35)) : 0;

    // Also pull window slightly toward driver's tested value if far away on Attempt 1
    const windowLow = Math.max(0, Math.min(target - 2, target - halfWidth + skew));
    const windowHigh = Math.min(100, Math.max(target + 2, target + halfWidth + skew));

    let verdict: SetupFeedback['notes'][number]['verdict'] = 'OPTIMAL';
    let hintDirection: 'IN_WINDOW' | 'HIGHER' | 'LOWER' = 'IN_WINDOW';
    let message = `${driver.code}: "Spot on — ${item.label.toLowerCase()} feels planted on entry and apex."`;

    if (absDiff <= 3) {
      verdict = 'OPTIMAL';
      hintDirection = 'IN_WINDOW';
    } else if (absDiff <= 8) {
      verdict = 'GREAT';
      hintDirection = diff < 0 ? 'HIGHER' : 'LOWER';
      message =
        diff < 0
          ? `${driver.code}: "Great baseline — subtle rotation gain if we push ${item.label.toLowerCase()} higher."`
          : `${driver.code}: "Great baseline — slight stability improvement if we trim ${item.label.toLowerCase()} down."`;
    } else if (absDiff <= 14) {
      verdict = 'GOOD';
      hintDirection = diff < 0 ? 'HIGHER' : 'LOWER';
      message =
        diff < 0
          ? `${driver.code}: "Driveable, though still searching for bite — try a higher setting."`
          : `${driver.code}: "Safe balance, though slightly dull — ease back toward lower resistance."`;
    } else if (absDiff <= 23) {
      verdict = 'POOR';
      hintDirection = diff < 0 ? 'HIGHER' : 'LOWER';
      message =
        diff < 0
          ? `${driver.code}: "Noticeable imbalance through mid-corner — needs more ${item.label.toLowerCase()}."`
          : `${driver.code}: "Car is fighting itself on kerbs — reduce ${item.label.toLowerCase()}."`;
    } else {
      verdict = 'BAD';
      hintDirection = diff < 0 ? 'HIGHER' : 'LOWER';
      message =
        diff < 0
          ? `${driver.code}: "Way off the window — losing major lap time, raise ${item.label.toLowerCase()}."`
          : `${driver.code}: "Unsettled and snappy — substantially dial back ${item.label.toLowerCase()}."`;
    }

    return {
      parameter: item.key,
      label: item.label,
      verdict,
      hintDirection,
      message,
      targetRange: [windowLow, windowHigh] as [number, number],
    };
  });

  return {
    attempt,
    overallConfidencePct: Math.round(totalScore / items.length),
    notes,
    balanceSummary: computeSetupBalanceSummary(setup),
    costUsd: 65_000,
  };
}

/** Engineer baseline Auto-Setup (~74-83% confidence so 2 practice stints still unlock ~15-20% more confidence) */
export function computeAutoSetup(
  circuit: Circuit,
  engineer: StaffMember | undefined,
  driver?: Driver
): { setup: SetupValues; expectedConfidencePct: number } {
  const skill = engineer ? engineer.rating * 0.6 + engineer.driverAffinity * 0.4 : 72;
  const maxError = Math.max(5, Math.min(11, Math.round((100 - skill) * 0.36 + 2)));
  const ideal = getDriverIdealSetupTarget(circuit, driver);
  const clamp = (v: number) => Math.max(0, Math.min(100, Math.round(v)));
  const setup: SetupValues = {
    frontWing: clamp(ideal.frontWing + (maxError % 2 === 0 ? maxError : -maxError)),
    rearWing: clamp(ideal.rearWing - Math.round(maxError * 0.85)),
    antiRoll: clamp(ideal.antiRoll + Math.round(maxError * 0.75)),
    camber: clamp(ideal.camber - Math.round(maxError * 0.7)),
    toeOut: clamp(ideal.toeOut + Math.round(maxError * 0.8)),
  };
  const expectedConfidencePct = Math.min(84, Math.max(72, Math.round(92 - maxError * 1.45)));
  return { setup, expectedConfidencePct };
}

/** Generate standard 13-set weekend tyre allocation */
export function generateWeekendTyreAllocation(): TyreSet[] {
  const sets: TyreSet[] = [];
  for (let i = 1; i <= 7; i++) {
    sets.push({ id: `S_${i}`, compound: 'SOFT', conditionPct: 100, lapsUsed: 0, usedInSession: null });
  }
  for (let i = 1; i <= 3; i++) {
    sets.push({ id: `M_${i}`, compound: 'MEDIUM', conditionPct: 100, lapsUsed: 0, usedInSession: null });
  }
  for (let i = 1; i <= 2; i++) {
    sets.push({ id: `H_${i}`, compound: 'HARD', conditionPct: 100, lapsUsed: 0, usedInSession: null });
  }
  sets.push({ id: 'I_1', compound: 'INTER', conditionPct: 100, lapsUsed: 0, usedInSession: null });
  sets.push({ id: 'W_1', compound: 'WET', conditionPct: 100, lapsUsed: 0, usedInSession: null });
  return sets;
}

export function getSeriesRaceLaps(circuit: Circuit, activeSeries: 'GP2' | 'GP1' = 'GP1'): number {
  if (activeSeries === 'GP2') {
    return Math.max(18, Math.round(circuit.laps * 0.55));
  }
  return circuit.laps;
}

export function getSeriesBaseFuelKg(circuit: Circuit, activeSeries: 'GP2' | 'GP1' = 'GP1'): number {
  const laps = getSeriesRaceLaps(circuit, activeSeries);
  return Math.min(110, Math.ceil(laps * BASE_FUEL_BURN_KG_PER_LAP + 2.4));
}

export interface StrategyPreset {
  id: string;
  name: string;
  tag: string;
  stints: PlannedStint[];
  predictedRaceTimeSec: number;
  stopsCount: number;
  cliffWarning: boolean;
}

/** Dynamic Strategy Predictor: sums lap-by-lap wear (including starting wear on used Q sets), fuel weight, and full pit stop time loss */
export function evaluateStrategyPlan(
  stints: PlannedStint[],
  raceLaps: number,
  circuit: Circuit,
  team?: Team,
  driver?: Driver,
  wearMultiplier = 1.0,
  startingFuelKg?: number,
  fuelPenaltyPerKg = 0.035,
  startWearByStint?: number[],
  activeSeries?: 'GP2' | 'GP1'
): {
  predictedRaceTimeSec: number;
  stopsCount: number;
  totalPitLossSec: number;
  stintEvaluations: { stint: PlannedStint; laps: number; startWearPct: number; endWearPct: number; hitsCliff: boolean }[];
  cliffWarning: boolean;
  twoCompoundsValid: boolean;
} {
  let totalTime = 0;
  let cliffWarning = false;
  const resolvedSeries = activeSeries ?? (raceLaps < 40 ? 'GP2' : 'GP1');
  const fuelKg = startingFuelKg ?? getSeriesBaseFuelKg(circuit, resolvedSeries);
  const fullPitStopSec = Number((circuit.pitLaneLossSec + 2.85 + 0.65).toFixed(1));
  let totalPitLossSec = 0;

  const stintEvaluations = stints.map((stint, idx) => {
    const laps = Math.max(1, stint.endLap - stint.startLap + 1);
    const startWearPct = Math.max(10, Math.min(100, startWearByStint?.[idx] ?? 100));
    const life = estimateTyreLife(stint.compound, startWearPct, 'STANDARD', circuit, team, driver, undefined, wearMultiplier, resolvedSeries);
    let wear = startWearPct;
    for (let l = 0; l < laps; l++) {
      const midWear = Math.max(0, wear - life.wearPerLapPct * 0.5);
      const lapTyreDelta = computeTyrePaceDeltaSec(stint.compound, midWear, TYRE_SPECS[stint.compound].optimalMinC + 8, 0);
      const globalLap = stint.startLap + l;
      const estRemFuel = Math.max(1, fuelKg - (globalLap - 1) * BASE_FUEL_BURN_KG_PER_LAP);
      const lapFuelPenalty = estRemFuel * fuelPenaltyPerKg;
      totalTime += circuit.baseLapTimeSec + lapTyreDelta + lapFuelPenalty;
      wear = Math.max(0, wear - life.wearPerLapPct);
    }
    const endWearPct = Math.max(0, Math.round(wear));
    const hitsCliff = endWearPct < 20;
    if (hitsCliff) cliffWarning = true;
    if (idx > 0) {
      totalTime += fullPitStopSec;
      totalPitLossSec += fullPitStopSec;
    }
    return { stint, laps, startWearPct: Math.round(startWearPct), endWearPct, hitsCliff };
  });

  const dryCompounds = new Set(stints.map((s) => s.compound).filter((c) => c === 'SOFT' || c === 'MEDIUM' || c === 'HARD'));
  const hasWetOrInter = stints.some((s) => s.compound === 'INTER' || s.compound === 'WET');
  const twoCompoundsValid = (dryCompounds.size >= 2 && stints.length >= 2) || hasWetOrInter;

  return {
    predictedRaceTimeSec: Number(totalTime.toFixed(1)),
    stopsCount: Math.max(0, stints.length - 1),
    totalPitLossSec: Number(totalPitLossSec.toFixed(1)),
    stintEvaluations,
    cliffWarning,
    twoCompoundsValid,
  };
}

export function buildStrategyPresets(
  raceLaps: number,
  weatherCondition: 'DRY' | 'DAMP' | 'WET',
  circuit: Circuit,
  team?: Team,
  driver?: Driver,
  wearMultiplier = 1.0,
  startingFuelKg?: number,
  tyreSets?: TyreSet[],
  activeSeries?: 'GP2' | 'GP1'
): StrategyPreset[] {
  const resolvedSeries = activeSeries ?? (raceLaps < 40 ? 'GP2' : 'GP1');
  const candidates: { id: string; name: string; tag: string; stints: PlannedStint[] }[] = [];

  if (weatherCondition === 'WET') {
    const mid = Math.round(raceLaps * 0.5);
    candidates.push(
      {
        id: 'wet_1stop',
        name: 'A · Full Wet 1-Stop',
        tag: 'Heavy Rain Safe',
        stints: [
          { compound: 'WET', startLap: 1, endLap: mid },
          { compound: 'WET', startLap: mid + 1, endLap: raceLaps },
        ],
      },
      {
        id: 'wet_inter',
        name: 'B · Wet → Inter Crossover',
        tag: 'Drying Track',
        stints: [
          { compound: 'WET', startLap: 1, endLap: Math.round(raceLaps * 0.42) },
          { compound: 'INTER', startLap: Math.round(raceLaps * 0.42) + 1, endLap: raceLaps },
        ],
      }
    );
  } else if (weatherCondition === 'DAMP') {
    const mid = Math.round(raceLaps * 0.52);
    candidates.push(
      {
        id: 'damp_inter_1stop',
        name: 'A · Inter 1-Stop',
        tag: 'Damp Optimal',
        stints: [
          { compound: 'INTER', startLap: 1, endLap: mid },
          { compound: 'INTER', startLap: mid + 1, endLap: raceLaps },
        ],
      },
      {
        id: 'damp_inter_med',
        name: 'B · Inter → Medium',
        tag: 'Dry Line Gamble',
        stints: [
          { compound: 'INTER', startLap: 1, endLap: Math.round(raceLaps * 0.45) },
          { compound: 'MEDIUM', startLap: Math.round(raceLaps * 0.45) + 1, endLap: raceLaps },
        ],
      }
    );
  } else if (resolvedSeries === 'GP2') {
    // F2 Feature Race (~28-36 laps): 3 genuinely viable strategies (1-stop M->H, 1-stop S->H, 2-stop S->M->S)
    const p1Med = Math.max(8, Math.round(raceLaps * 0.45));
    const p1SoftHard = Math.max(6, Math.round(raceLaps * 0.34));
    const p2S1 = Math.max(6, Math.round(raceLaps * 0.32));
    const p2S2 = Math.max(p2S1 + 5, Math.round(raceLaps * 0.66));
    candidates.push(
      {
        id: 'opt_a_med_hard',
        name: 'A · Medium → Hard (1-Stop)',
        tag: 'Balanced Optimal',
        stints: [
          { compound: 'MEDIUM', startLap: 1, endLap: p1Med },
          { compound: 'HARD', startLap: p1Med + 1, endLap: raceLaps },
        ],
      },
      {
        id: 'opt_b_soft_hard',
        name: 'B · Soft → Hard (Undercut)',
        tag: 'Strong Launch',
        stints: [
          { compound: 'SOFT', startLap: 1, endLap: p1SoftHard },
          { compound: 'HARD', startLap: p1SoftHard + 1, endLap: raceLaps },
        ],
      },
      {
        id: 'opt_c_2stop',
        name: 'C · Soft → Medium → Soft (2-Stop)',
        tag: 'High Degradation Push',
        stints: [
          { compound: 'SOFT', startLap: 1, endLap: p2S1 },
          { compound: 'MEDIUM', startLap: p2S1 + 1, endLap: p2S2 },
          { compound: 'SOFT', startLap: p2S2 + 1, endLap: raceLaps },
        ],
      }
    );
  } else {
    // F1 Grand Prix (~50-70 laps): 1-stop M->H, 1-stop S->H, 2-stop S->M->S all competitive within ~0-5s!
    const p1Med = Math.max(10, Math.round(raceLaps * 0.47));
    const p1Soft = Math.max(8, Math.round(raceLaps * 0.31));
    const p2S1 = Math.max(8, Math.round(raceLaps * 0.31));
    const p2S2 = Math.max(p2S1 + 8, Math.round(raceLaps * 0.67));
    candidates.push(
      {
        id: 'opt_a_med_hard',
        name: 'A · Medium → Hard (1-Stop)',
        tag: 'Balanced Optimal',
        stints: [
          { compound: 'MEDIUM', startLap: 1, endLap: p1Med },
          { compound: 'HARD', startLap: p1Med + 1, endLap: raceLaps },
        ],
      },
      {
        id: 'opt_b_soft_hard',
        name: 'B · Soft → Hard (Undercut)',
        tag: 'Strong Launch',
        stints: [
          { compound: 'SOFT', startLap: 1, endLap: p1Soft },
          { compound: 'HARD', startLap: p1Soft + 1, endLap: raceLaps },
        ],
      },
      {
        id: 'opt_c_2stop',
        name: 'C · Soft → Medium → Soft (2-Stop)',
        tag: 'High Degradation Push',
        stints: [
          { compound: 'SOFT', startLap: 1, endLap: p2S1 },
          { compound: 'MEDIUM', startLap: p2S1 + 1, endLap: p2S2 },
          { compound: 'SOFT', startLap: p2S2 + 1, endLap: raceLaps },
        ],
      }
    );
  }

  return candidates.map((c) => {
    const usedIds = new Set<string>();
    const boundStints = c.stints.map((s) => {
      if (!tyreSets || tyreSets.length === 0) return s;
      const available = tyreSets
        .filter((ts) => ts.compound === s.compound && !usedIds.has(ts.id))
        .sort((a, b) => b.conditionPct - a.conditionPct);
      const picked = available[0];
      if (picked) usedIds.add(picked.id);
      return picked ? { ...s, tyreSetId: picked.id } : s;
    });
    const startWears = boundStints.map((s) => {
      if (!s.tyreSetId || !tyreSets) return 100;
      return tyreSets.find((ts) => ts.id === s.tyreSetId)?.conditionPct ?? 100;
    });
    const evalRes = evaluateStrategyPlan(
      boundStints,
      raceLaps,
      circuit,
      team,
      driver,
      wearMultiplier,
      startingFuelKg,
      0.035,
      startWears,
      resolvedSeries
    );
    return {
      ...c,
      stints: boundStints,
      predictedRaceTimeSec: evalRes.predictedRaceTimeSec,
      stopsCount: evalRes.stopsCount,
      cliffWarning: evalRes.cliffWarning,
    };
  });
}

function calcQualifyingSingleLap(
  drv: Driver,
  teams: Team[],
  circuit: Circuit,
  weekend: RaceWeekendState,
  tuning: TuningConfig,
  mentalityMult: number,
  riskDial: 'SAFE' | 'BALANCED' | 'MAXIMUM',
  compound: TyreCompound,
  trackEvoBonus: number,
  trafficPenaltySec: number,
  warmupTempPct: number,
  rng: () => number,
  tyreWearPct = 100
): number {
  const team = teams.find((t) => t.id === drv.teamId)!;
  const carPace =
    (team.carStats.topSpeed * (circuit.downforceDemand === 'LOW' ? 1.3 : 0.9) +
      team.carStats.lowSpeedCornering +
      team.carStats.mediumSpeedCornering +
      team.carStats.highSpeedCornering * (circuit.downforceDemand === 'HIGH' ? 1.3 : 1.0) +
      team.carStats.acceleration) /
    5.2;
  const drvSkill = getEffectiveDriverSkill(drv, tuning, mentalityMult);
  const setupConf = team.isPlayer
    ? drv.seatIndex === 1
      ? weekend.car1SetupConfidencePct
      : weekend.car2SetupConfidencePct
    : 85 + rng() * 10;

  const riskOffset = riskDial === 'MAXIMUM' ? -0.26 : riskDial === 'SAFE' ? 0.16 : 0;
  const mistake = riskDial === 'MAXIMUM' && rng() < 0.14 ? 0.85 : 0;
  const compSpec = TYRE_SPECS[compound];
  const compoundOffset =
    weekend.weatherCondition === 'DRY' ? compSpec.gripBonusSec - TYRE_SPECS.SOFT.gripBonusSec : 0;
  const wearPenaltySec =
    computeTyrePaceDeltaSec(compound, tyreWearPct, 95, 0) - compSpec.gripBonusSec;
  const wetPenalty =
    weekend.weatherCondition === 'WET'
      ? (compound === 'WET' ? 9.2 : compound === 'INTER' ? 11.4 : 16.5) - (drv.attributes.adaptability / 100) * 1.4
      : weekend.weatherCondition === 'DAMP'
        ? (compound === 'INTER' ? 3.5 : compound === 'WET' ? 5.2 : 6.9) - (drv.attributes.adaptability / 100) * 0.7
        : compound === 'INTER' || compound === 'WET'
          ? 3.8
          : 0;

  // Tyre preparation window penalty if cold or overheated during out-lap
  const tempWindowPenalty =
    warmupTempPct < 78 ? (78 - warmupTempPct) * 0.015 : warmupTempPct > 98 ? (warmupTempPct - 98) * 0.025 : 0;

  const perfGain = (carPace - 78) * 0.12 + (drvSkill - 80) * 0.065 + (setupConf - 75) * 0.02;
  const noise = (rng() - 0.5) * 0.26;
  return Number(
    (
      circuit.baseLapTimeSec -
      perfGain -
      trackEvoBonus +
      compoundOffset +
      wearPenaltySec +
      wetPenalty +
      riskOffset +
      mistake +
      trafficPenaltySec +
      tempWindowPenalty +
      noise
    ).toFixed(3)
  );
}

function recomputeQualifyingGridPreview(rows: QualifyingResultRow[]): void {
  const q3Group = rows.filter((r) => r.q3Time !== null).sort((a, b) => a.q3Time! - b.q3Time!);
  const q2Group = rows
    .filter((r) => r.q3Time === null && (r.q2Time !== null || r.eliminatedIn === 'Q2'))
    .sort((a, b) => (a.q2Time ?? 9999) - (b.q2Time ?? 9999));
  const q1Group = rows
    .filter((r) => r.q3Time === null && r.q2Time === null && r.eliminatedIn !== 'Q2')
    .sort((a, b) => (a.q1Time ?? 9999) - (b.q1Time ?? 9999));

  const provisional = [...q3Group, ...q2Group, ...q1Group];
  const scored = provisional.map((row, idx) => ({
    row,
    effectiveOrder: idx + 1 + row.gridPenaltyPlaces + (row.gridPenaltyPlaces > 0 ? 0.01 : 0),
  }));
  scored.sort((a, b) => a.effectiveOrder - b.effectiveOrder);
  scored.forEach((entry, idx) => {
    entry.row.gridPosition = idx + 1;
  });
  rows.splice(0, rows.length, ...scored.map((s) => s.row));
}

function buildQualiCarsForStage(
  stage: 'Q1' | 'Q2' | 'Q3',
  teams: Team[],
  drivers: Driver[],
  weekend: RaceWeekendState,
  defaultComp: TyreCompound
): QualifyingCarState[] {
  const stageTotal = stage === 'Q1' ? 1080 : stage === 'Q2' ? 900 : 720;
  return weekend.qualifyingResults.map((row, idx) => {
    const drv = drivers.find((d) => d.id === row.driverId);
    const team = teams.find((t) => t.id === row.teamId);
    const eliminated = Boolean(row.eliminatedIn);
    // Spread 2 AI run dispatch timestamps across session so track has realistic traffic pockets
    const wave1 = stageTotal - 70 - (idx % 10) * 28;
    const wave2 = Math.max(250, Math.round(stageTotal * 0.34) - (idx % 8) * 14);
    return {
      driverId: row.driverId,
      driverCode: row.driverCode,
      driverName: row.driverName,
      teamId: row.teamId,
      teamCode: row.teamCode,
      teamColor: row.teamColor,
      isPlayer: Boolean(team?.isPlayer),
      carSlot: team?.isPlayer ? ((drv?.seatIndex === 2 ? 2 : 1) as 1 | 2) : null,
      phase: eliminated ? 'ELIMINATED' : 'GARAGE',
      splineProgress: 0.96,
      tyreCompound: defaultComp,
      risk: 'BALANCED',
      warmupTempPct: 72,
      dirtyAirTrafficSec: 0,
      lastSectorCheckSec: 0,
      aiTargetWaveAtSec: eliminated ? [] : [wave1, wave2],
      stageRunsCount: 0,
    };
  });
}

function pickQualifyingTyreSet(sets: TyreSet[], preferredId?: string, preferredCompound?: TyreCompound): TyreSet | undefined {
  if (preferredId) {
    const exact = sets.find((s) => s.id === preferredId && s.conditionPct >= 15);
    if (exact) return exact;
  }
  const byComp = sets
    .filter((s) => (!preferredCompound || s.compound === preferredCompound) && s.conditionPct >= 15)
    .sort((a, b) => b.conditionPct - a.conditionPct);
  if (byComp.length > 0) return byComp[0];
  return [...sets].filter((s) => s.conditionPct >= 15).sort((a, b) => b.conditionPct - a.conditionPct)[0];
}

function applyQualifyingSetWear(
  set: TyreSet | undefined,
  compound: TyreCompound,
  risk: 'SAFE' | 'BALANCED' | 'MAXIMUM',
  stage: 'Q1' | 'Q2' | 'Q3'
): { startWearPct: number; endWearPct: number } {
  if (!set) return { startWearPct: 100, endWearPct: 86 };
  const startWearPct = set.conditionPct;
  const baseQualiLoss = compound === 'SOFT' ? 14.5 : compound === 'MEDIUM' ? 9.5 : compound === 'HARD' ? 6.5 : 8.5;
  const riskMult = risk === 'MAXIMUM' ? 1.16 : risk === 'SAFE' ? 0.85 : 1.0;
  set.lapsUsed += 3;
  set.conditionPct = Math.max(10, Number((set.conditionPct - baseQualiLoss * riskMult).toFixed(1)));
  set.usedInSession = set.usedInSession ? `${set.usedInSession}/${stage}` : stage;
  return { startWearPct: Math.round(startWearPct), endWearPct: Math.round(set.conditionPct) };
}

/** Enter Interactive Timed Knockout Qualifying (Q1 18m -> Q2 15m -> Q3 12m) */
export function initializeQualifyingSession(teams: Team[], drivers: Driver[], weekend: RaceWeekendState): void {
  const activeTeamIds = new Set(teams.map((t) => t.id));
  const mainDrivers = drivers.filter((d) => d.contractType === 'MAIN' && d.teamId && activeTeamIds.has(d.teamId));
  const defaultComp: TyreCompound =
    weekend.weatherCondition === 'WET' ? 'WET' : weekend.weatherCondition === 'DAMP' ? 'INTER' : 'SOFT';

  weekend.parcFermeLocked = true;
  weekend.phase = 'QUALIFYING';
  weekend.qualifyingResults = mainDrivers.map((d, idx) => {
    const team = teams.find((t) => t.id === d.teamId)!;
    const gridPenalty = team.isPlayer ? (d.seatIndex === 1 ? weekend.car1GridPenalty : weekend.car2GridPenalty) : 0;
    return {
      driverId: d.id,
      driverCode: d.code,
      driverName: d.name,
      teamId: team.id,
      teamCode: team.code,
      teamColor: team.primaryColor,
      isPlayer: team.isPlayer,
      q1Time: null,
      q2Time: null,
      q3Time: null,
      bestQualiTime: null,
      gridPosition: idx + 1,
      gridPenaltyPlaces: gridPenalty,
      eliminatedIn: null,
    };
  });

  const c1Set = pickQualifyingTyreSet(weekend.car1Tyres, undefined, defaultComp);
  const c2Set = pickQualifyingTyreSet(weekend.car2Tyres, undefined, defaultComp);
  const cars = buildQualiCarsForStage('Q1', teams, drivers, weekend, defaultComp);

  weekend.qualifyingSession = {
    stage: 'Q1',
    clockRemainingSec: 1080,
    stageTotalSec: 1080,
    isRunning: true,
    speedMultiplier: 8,
    trackEvolutionSec: 0,
    riskCar1: 'BALANCED',
    riskCar2: 'BALANCED',
    compoundCar1: c1Set?.compound ?? defaultComp,
    compoundCar2: c2Set?.compound ?? defaultComp,
    tyreSetIdCar1: c1Set?.id,
    tyreSetIdCar2: c2Set?.id,
    car1RunsInStage: 0,
    car2RunsInStage: 0,
    aiSimulatedStages: [],
    cars,
    lapHistory: [],
    log: ['Q1 Green Light (18:00)! Pick fresh or scrubbed tyre sets to conserve rubber for the race, then dispatch cars in clean air.'],
  };
}

/** Live Clean Air Traffic Gauge for pit-wall release timing */
export function computeQualifyingCleanAir(qs: QualifyingSessionState): {
  carsOnTrack: number;
  releaseCleanAirPct: number;
  statusLabel: string;
  car1CleanAirPct: number;
  car2CleanAirPct: number;
} {
  const onTrack = qs.cars.filter((c) => c.phase === 'OUT_LAP' || c.phase === 'FLYING_LAP' || c.phase === 'IN_LAP');
  const releaseTraffic = onTrack.filter((c) => c.splineProgress >= 0.9 || c.splineProgress <= 0.22).length;
  const totalCrowdPenalty = Math.max(0, onTrack.length - 5) * 4 + releaseTraffic * 14;
  const releaseCleanAirPct = Math.max(15, Math.min(100, 100 - totalCrowdPenalty));
  const statusLabel =
    releaseCleanAirPct >= 80
      ? 'Track Clear — Prime Clean Air'
      : releaseCleanAirPct >= 55
        ? 'Moderate Traffic — Gaps Exist'
        : 'Heavy Traffic — Dirty Air Risk';

  const calcCarGapAir = (slot: 1 | 2) => {
    const car = qs.cars.find((c) => c.isPlayer && c.carSlot === slot);
    if (!car || car.phase === 'GARAGE' || car.phase === 'ELIMINATED') return releaseCleanAirPct;
    const minAhead = onTrack
      .filter((o) => o.driverId !== car.driverId)
      .reduce((best, o) => {
        const d = (o.splineProgress - car.splineProgress + 1) % 1;
        return d > 0 && d < best ? d : best;
      }, 1);
    return minAhead < 0.05 ? 35 : minAhead < 0.09 ? 65 : 98;
  };

  return {
    carsOnTrack: onTrack.length,
    releaseCleanAirPct,
    statusLabel,
    car1CleanAirPct: calcCarGapAir(1),
    car2CleanAirPct: calcCarGapAir(2),
  };
}

/** Send Player Car 1 or Car 2 out onto live Qualifying track (supports reusing or choosing specific TyreSet ID) */
export function sendQualifyingCarOut(
  weekend: RaceWeekendState,
  carSlot: 1 | 2,
  tyreSetId?: string
): { ok: boolean; error?: string } {
  const qs = weekend.qualifyingSession;
  if (!qs || qs.stage === 'FINISHED' || qs.stage === 'NOT_STARTED') {
    return { ok: false, error: 'Qualifying session is not active.' };
  }
  const qCar = qs.cars.find((c) => c.isPlayer && c.carSlot === carSlot);
  if (!qCar || qCar.phase === 'ELIMINATED') {
    return { ok: false, error: `Car ${carSlot} has already been knocked out.` };
  }
  if (qCar.phase !== 'GARAGE') {
    return { ok: false, error: `Car ${carSlot} is already on track (${qCar.phase.replace('_', ' ')}).` };
  }
  if (qs.clockRemainingSec < 12) {
    return { ok: false, error: 'Not enough time remaining on session clock for an Out-Lap.' };
  }

  const sets = carSlot === 1 ? weekend.car1Tyres : weekend.car2Tyres;
  const preferredId = tyreSetId ?? (carSlot === 1 ? qs.tyreSetIdCar1 : qs.tyreSetIdCar2);
  const preferredComp = carSlot === 1 ? qs.compoundCar1 : qs.compoundCar2;
  const chosenSet = pickQualifyingTyreSet(sets, preferredId, preferredComp);
  if (!chosenSet) {
    return { ok: false, error: `No usable tyre set (>=15%) remaining for Car ${carSlot}.` };
  }

  qCar.phase = 'OUT_LAP';
  qCar.splineProgress = 0.02;
  qCar.tyreSetId = chosenSet.id;
  qCar.tyreCompound = chosenSet.compound;
  if (carSlot === 1) {
    qs.tyreSetIdCar1 = chosenSet.id;
    qs.compoundCar1 = chosenSet.compound;
  } else {
    qs.tyreSetIdCar2 = chosenSet.id;
    qs.compoundCar2 = chosenSet.compound;
  }
  qCar.risk = carSlot === 1 ? qs.riskCar1 : qs.riskCar2;
  qCar.warmupTempPct = 70;
  qCar.dirtyAirTrafficSec = 0;
  qCar.stageRunsCount += 1;
  if (carSlot === 1) qs.car1RunsInStage += 1;
  else qs.car2RunsInStage += 1;

  qs.isRunning = true;
  qs.log.unshift(
    `${qs.stage} Pit Exit: ${qCar.driverCode} exits on ${chosenSet.id.replace('_', ' #')} (${Math.round(chosenSet.conditionPct)}% ${TYRE_SPECS[chosenSet.compound].label}).`
  );
  if (qs.log.length > 24) qs.log.length = 24;
  return { ok: true };
}

/** Step live timed Qualifying clock & Out-Lap / Flying Lap / Cool-Down In-Lap car positions */
export function stepQualifyingTick(
  teams: Team[],
  drivers: Driver[],
  circuit: Circuit,
  weekend: RaceWeekendState,
  tuning: TuningConfig,
  mentalityMult: number,
  seed: number,
  dtSec: number
): void {
  const qs = weekend.qualifyingSession;
  if (!qs || !qs.isRunning || qs.stage === 'FINISHED' || qs.stage === 'NOT_STARTED') return;

  const stage = qs.stage as 'Q1' | 'Q2' | 'Q3';
  const stageNum = stage === 'Q1' ? 1 : stage === 'Q2' ? 2 : 3;
  const rng = createSeededRng(seed + weekend.roundIndex * 97 + stageNum * 31 + Math.round(qs.clockRemainingSec * 10));

  qs.clockRemainingSec = Math.max(0, Number((qs.clockRemainingSec - dtSec).toFixed(2)));
  const elapsedRatio = 1 - qs.clockRemainingSec / Math.max(1, qs.stageTotalSec);
  qs.trackEvolutionSec = Number(((stageNum - 1) * 0.24 + elapsedRatio * 0.34).toFixed(3));
  qs.lapHistory = qs.lapHistory ?? [];

  // Dispatch AI waves automatically on clock milestones
  qs.cars.forEach((car) => {
    if (car.isPlayer || car.phase !== 'GARAGE' || !car.aiTargetWaveAtSec || car.aiTargetWaveAtSec.length === 0) return;
    const nextWave = car.aiTargetWaveAtSec[0];
    if (qs.clockRemainingSec <= nextWave && qs.clockRemainingSec > 180) {
      car.aiTargetWaveAtSec.shift();
      car.phase = 'OUT_LAP';
      car.splineProgress = 0.02 + rng() * 0.06;
      car.tyreCompound =
        weekend.weatherCondition === 'WET' ? 'WET' : weekend.weatherCondition === 'DAMP' ? 'INTER' : 'SOFT';
      car.risk = car.aiTargetWaveAtSec.length === 0 ? 'MAXIMUM' : 'BALANCED';
      car.warmupTempPct = 76 + rng() * 14;
      car.dirtyAirTrafficSec = 0;
      car.stageRunsCount += 1;
    }
  });

  const onTrackCars = qs.cars.filter((c) => c.phase === 'OUT_LAP' || c.phase === 'FLYING_LAP' || c.phase === 'IN_LAP');
  const lapBase = circuit.baseLapTimeSec;

  onTrackCars.forEach((car) => {
    const phaseLapDuration =
      car.phase === 'OUT_LAP' ? lapBase * 1.14 : car.phase === 'IN_LAP' ? lapBase * 1.18 : lapBase;
    const dProg = dtSec / Math.max(45, phaseLapDuration);
    const prevProg = car.splineProgress;
    car.splineProgress += dProg;

    if (car.phase === 'OUT_LAP') {
      const heatRate = car.risk === 'MAXIMUM' ? 16.5 : car.risk === 'SAFE' ? 9.5 : 13.0;
      car.warmupTempPct = Math.min(100, car.warmupTempPct + dProg * heatRate);
    } else if (car.phase === 'FLYING_LAP') {
      const hasTrafficAhead = onTrackCars.some((other) => {
        if (other.driverId === car.driverId || other.phase === 'FLYING_LAP') return false;
        const dist = (other.splineProgress - car.splineProgress + 1) % 1;
        return dist > 0 && dist < 0.085;
      });
      if (hasTrafficAhead) {
        car.dirtyAirTrafficSec = Number((car.dirtyAirTrafficSec + dProg * 0.52).toFixed(3));
      }
    } else if (car.phase === 'IN_LAP') {
      car.warmupTempPct = Math.max(65, car.warmupTempPct - dProg * 14);
      if (prevProg < 0.94 && car.splineProgress >= 0.94) {
        car.phase = 'GARAGE';
        car.splineProgress = 0.96;
        if (car.isPlayer) {
          qs.log.unshift(`${qs.stage} Cool-Down Complete: ${car.driverCode} returns to garage.`);
          if (qs.log.length > 24) qs.log.length = 24;
        }
        return;
      }
    }

    if (car.splineProgress >= 1.0) {
      car.splineProgress -= 1.0;
      if (car.phase === 'OUT_LAP') {
        car.phase = 'FLYING_LAP';
        car.dirtyAirTrafficSec = 0;
        if (car.isPlayer) {
          qs.log.unshift(`${qs.stage} Flying Lap Started: ${car.driverCode} (${Math.round(car.warmupTempPct)}% tyre prep).`);
        }
      } else if (car.phase === 'FLYING_LAP') {
        const drv = drivers.find((d) => d.id === car.driverId);
        const row = weekend.qualifyingResults.find((r) => r.driverId === car.driverId);
        if (drv && row) {
          const sets = car.isPlayer ? (car.carSlot === 1 ? weekend.car1Tyres : weekend.car2Tyres) : [];
          const activeSet = car.isPlayer ? pickQualifyingTyreSet(sets, car.tyreSetId, car.tyreCompound) : undefined;
          const wearPctBefore = activeSet?.conditionPct ?? 100;

          const lap = calcQualifyingSingleLap(
            drv,
            teams,
            circuit,
            weekend,
            tuning,
            mentalityMult,
            car.risk,
            car.tyreCompound,
            qs.trackEvolutionSec,
            car.dirtyAirTrafficSec,
            car.warmupTempPct,
            rng,
            wearPctBefore
          );
          const prevBest = stage === 'Q1' ? row.q1Time : stage === 'Q2' ? row.q2Time : row.q3Time;
          const improved = prevBest === null || lap < prevBest;
          if (improved) {
            if (stage === 'Q1') row.q1Time = lap;
            else if (stage === 'Q2') row.q2Time = lap;
            else row.q3Time = lap;
          }
          row.bestQualiTime = row.bestQualiTime != null ? Math.min(row.bestQualiTime, lap) : lap;

          if (car.isPlayer) {
            const { startWearPct, endWearPct } = applyQualifyingSetWear(activeSet, car.tyreCompound, car.risk, stage);
            const rec: QualifyingLapRecord = {
              id: `qlap_${stage}_${car.driverCode}_${qs.lapHistory.length + 1}`,
              stage,
              driverId: drv.id,
              driverCode: drv.code,
              carSlot: car.carSlot === 2 ? 2 : 1,
              lapTimeSec: lap,
              compound: car.tyreCompound,
              tyreSetId: activeSet?.id ?? `${TYRE_SPECS[car.tyreCompound].short}_?`,
              startWearPct,
              endWearPct,
              risk: car.risk,
              cleanAir: car.dirtyAirTrafficSec <= 0.08,
              trafficLossSec: Number(car.dirtyAirTrafficSec.toFixed(2)),
            };
            qs.lapHistory.unshift(rec);
            const trafficMsg = car.dirtyAirTrafficSec > 0.08 ? ` (traffic -${car.dirtyAirTrafficSec.toFixed(2)}s)` : ' (Clean Air)';
            qs.log.unshift(`${qs.stage}: ${car.driverCode} sets ${lap.toFixed(3)}s on ${rec.tyreSetId} (${startWearPct}→${endWearPct}%)${trafficMsg}${improved ? ' ★ PB' : ''}`);
          }
          recomputeQualifyingGridPreview(weekend.qualifyingResults);
        }
        car.phase = 'IN_LAP';
      }
    }
  });

  if (qs.log.length > 24) qs.log.length = 24;

  const flyingFinishPending = qs.cars.some((c) => c.phase === 'FLYING_LAP');
  if (qs.clockRemainingSec <= 0 && !flyingFinishPending) {
    qs.isRunning = false;
    qs.cars.forEach((c) => {
      if (c.phase === 'OUT_LAP' || c.phase === 'IN_LAP') {
        c.phase = 'GARAGE';
        c.splineProgress = 0.96;
      }
    });
    qs.log.unshift(`${stage} Checkered Flag! Click "End ${stage}" to apply knockouts and advance.`);
  }
}

/** Run instantaneous lap attempt (for Quick Dispatch / automated tests & ensures AI baseline populated) */
export function runQualifyingStageAttempt(
  teams: Team[],
  drivers: Driver[],
  circuit: Circuit,
  weekend: RaceWeekendState,
  tuning: TuningConfig,
  mentalityMult: number,
  seed: number,
  options: { runCar1?: boolean; runCar2?: boolean; runAi?: boolean; tyreSetId1?: string; tyreSetId2?: string }
): void {
  if (!weekend.qualifyingSession || weekend.qualifyingSession.stage === 'FINISHED' || weekend.qualifyingSession.stage === 'NOT_STARTED') {
    initializeQualifyingSession(teams, drivers, weekend);
  }
  const qs = weekend.qualifyingSession!;
  qs.lapHistory = qs.lapHistory ?? [];
  const stage = qs.stage as 'Q1' | 'Q2' | 'Q3';
  const stageNum = stage === 'Q1' ? 1 : stage === 'Q2' ? 2 : 3;
  const rng = createSeededRng(seed + weekend.roundIndex * 97 + stageNum * 31 + qs.car1RunsInStage * 7 + qs.car2RunsInStage * 11);

  const stageCompoundDefault: TyreCompound =
    weekend.weatherCondition === 'WET' ? 'WET' : weekend.weatherCondition === 'DAMP' ? 'INTER' : 'SOFT';

  if ((options.runAi ?? true) && !qs.aiSimulatedStages.includes(stage)) {
    qs.aiSimulatedStages.push(stage);
    weekend.qualifyingResults.forEach((row) => {
      if (row.isPlayer || row.eliminatedIn !== null) return;
      const existingTime = stage === 'Q1' ? row.q1Time : stage === 'Q2' ? row.q2Time : row.q3Time;
      if (existingTime !== null) return;
      const drv = drivers.find((d) => d.id === row.driverId);
      if (!drv) return;
      const evo1 = (stageNum - 1) * 0.24 + 0.08;
      const evo2 = (stageNum - 1) * 0.24 + 0.32;
      const lap1 = calcQualifyingSingleLap(drv, teams, circuit, weekend, tuning, mentalityMult, 'BALANCED', stageCompoundDefault, evo1, 0.05, 86, rng, 100);
      const lap2 = calcQualifyingSingleLap(drv, teams, circuit, weekend, tuning, mentalityMult, 'MAXIMUM', stageCompoundDefault, evo2, rng() * 0.12, 90, rng, 98);
      const best = Math.min(lap1, lap2);
      if (stage === 'Q1') row.q1Time = best;
      else if (stage === 'Q2') row.q2Time = best;
      else row.q3Time = best;
      row.bestQualiTime = row.bestQualiTime != null ? Math.min(row.bestQualiTime, best) : best;
    });
  }

  ([1, 2] as const).forEach((slot) => {
    const shouldRun = slot === 1 ? options.runCar1 : options.runCar2;
    if (!shouldRun) return;
    const drv = drivers.find((d) => d.teamId === teams.find((t) => t.isPlayer)?.id && d.contractType === 'MAIN' && d.seatIndex === slot);
    if (!drv) return;
    const row = weekend.qualifyingResults.find((r) => r.driverId === drv.id);
    if (!row || row.eliminatedIn !== null) return;

    const runIdx = slot === 1 ? ++qs.car1RunsInStage : ++qs.car2RunsInStage;
    const risk = slot === 1 ? qs.riskCar1 : qs.riskCar2;
    const sets = slot === 1 ? weekend.car1Tyres : weekend.car2Tyres;
    const preferredId = slot === 1 ? (options.tyreSetId1 ?? qs.tyreSetIdCar1) : (options.tyreSetId2 ?? qs.tyreSetIdCar2);
    const preferredComp = slot === 1 ? qs.compoundCar1 : qs.compoundCar2;
    const chosenSet = pickQualifyingTyreSet(sets, preferredId, preferredComp);
    const comp = chosenSet?.compound ?? preferredComp;
    const wearBefore = chosenSet?.conditionPct ?? 100;

    const stageEvo = (stageNum - 1) * 0.24 + Math.min(0.32, runIdx * 0.16);
    const lap = calcQualifyingSingleLap(drv, teams, circuit, weekend, tuning, mentalityMult, risk, comp, stageEvo, 0, 90, rng, wearBefore);

    const prevTime = stage === 'Q1' ? row.q1Time : stage === 'Q2' ? row.q2Time : row.q3Time;
    const improved = prevTime === null || lap < prevTime;
    if (improved) {
      if (stage === 'Q1') row.q1Time = lap;
      else if (stage === 'Q2') row.q2Time = lap;
      else row.q3Time = lap;
    }
    row.bestQualiTime = row.bestQualiTime != null ? Math.min(row.bestQualiTime, lap) : lap;

    const { startWearPct, endWearPct } = applyQualifyingSetWear(chosenSet, comp, risk, stage);
    qs.lapHistory.unshift({
      id: `qlap_${stage}_${drv.code}_${qs.lapHistory.length + 1}`,
      stage,
      driverId: drv.id,
      driverCode: drv.code,
      carSlot: slot,
      lapTimeSec: lap,
      compound: comp,
      tyreSetId: chosenSet?.id ?? `${TYRE_SPECS[comp].short}_?`,
      startWearPct,
      endWearPct,
      risk,
      cleanAir: true,
      trafficLossSec: 0,
    });

    qs.log.unshift(`${stage} Lap #${runIdx}: ${drv.code} clocks ${lap.toFixed(3)}s (${chosenSet?.id ?? TYRE_SPECS[comp].short} ${startWearPct}→${endWearPct}%, ${risk})${improved ? ' ★ PB' : ''}`);
  });

  recomputeQualifyingGridPreview(weekend.qualifyingResults);
}

/** Close current Qualifying Stage, apply knockouts, and advance Q1 -> Q2 -> Q3 -> FINISHED */
export function advanceQualifyingStage(
  teams: Team[],
  drivers: Driver[],
  circuit: Circuit,
  weekend: RaceWeekendState,
  tuning: TuningConfig,
  mentalityMult: number,
  seed: number
): QualifyingStage {
  if (!weekend.qualifyingSession) {
    initializeQualifyingSession(teams, drivers, weekend);
  }
  const qs = weekend.qualifyingSession!;
  if (qs.stage === 'FINISHED') return 'FINISHED';

  // Ensure AI cars have competitive stage laps set
  runQualifyingStageAttempt(teams, drivers, circuit, weekend, tuning, mentalityMult, seed, { runAi: true });

  const defaultComp: TyreCompound =
    weekend.weatherCondition === 'WET' ? 'WET' : weekend.weatherCondition === 'DAMP' ? 'INTER' : 'SOFT';
  const rows = weekend.qualifyingResults;

  if (qs.stage === 'Q1') {
    const active = rows.filter((r) => r.eliminatedIn === null).sort((a, b) => (a.q1Time ?? 9999) - (b.q1Time ?? 9999));
    const q1Cutoff = Math.min(15, Math.max(10, active.length - 5));
    active.forEach((r, idx) => {
      if (idx >= q1Cutoff) r.eliminatedIn = 'Q1';
    });
    qs.stage = 'Q2';
    qs.clockRemainingSec = 900;
    qs.stageTotalSec = 900;
    qs.isRunning = true;
    qs.car1RunsInStage = 0;
    qs.car2RunsInStage = 0;
    const nextC1 = pickQualifyingTyreSet(weekend.car1Tyres, undefined, qs.compoundCar1);
    const nextC2 = pickQualifyingTyreSet(weekend.car2Tyres, undefined, qs.compoundCar2);
    qs.tyreSetIdCar1 = nextC1?.id;
    qs.tyreSetIdCar2 = nextC2?.id;
    qs.cars = buildQualiCarsForStage('Q2', teams, drivers, weekend, defaultComp);
    qs.log.unshift(`Q1 Complete! Top ${q1Cutoff} advance to Q2 (15:00).`);
  } else if (qs.stage === 'Q2') {
    const active = rows.filter((r) => r.eliminatedIn === null).sort((a, b) => (a.q2Time ?? 9999) - (b.q2Time ?? 9999));
    const q2Cutoff = Math.min(10, Math.max(6, active.length - 5));
    active.forEach((r, idx) => {
      if (idx >= q2Cutoff) r.eliminatedIn = 'Q2';
    });
    qs.stage = 'Q3';
    qs.clockRemainingSec = 720;
    qs.stageTotalSec = 720;
    qs.isRunning = true;
    qs.car1RunsInStage = 0;
    qs.car2RunsInStage = 0;
    const nextC1 = pickQualifyingTyreSet(weekend.car1Tyres, undefined, qs.compoundCar1);
    const nextC2 = pickQualifyingTyreSet(weekend.car2Tyres, undefined, qs.compoundCar2);
    qs.tyreSetIdCar1 = nextC1?.id;
    qs.tyreSetIdCar2 = nextC2?.id;
    qs.cars = buildQualiCarsForStage('Q3', teams, drivers, weekend, defaultComp);
    qs.log.unshift(`Q2 Complete! Top ${q2Cutoff} advance to Q3 Pole Shootout (12:00).`);
  } else if (qs.stage === 'Q3') {
    qs.stage = 'FINISHED';
    qs.isRunning = false;
    const pole = [...rows].sort((a, b) => (a.q3Time ?? a.bestQualiTime ?? 9999) - (b.q3Time ?? b.bestQualiTime ?? 9999))[0];
    qs.log.unshift(`Q3 Checkered Flag! ${pole?.driverName ?? 'Pole Sitter'} claims Pole Position!`);
  }

  recomputeQualifyingGridPreview(weekend.qualifyingResults);
  return qs.stage;
}

/** One-shot Knockout Qualifying Q1 -> Q2 -> Q3 (used for Quick Sim & headless tests) */
export function simulateQualifying(
  teams: Team[],
  drivers: Driver[],
  circuit: Circuit,
  weekend: RaceWeekendState,
  tuning: TuningConfig,
  mentalityMult: number,
  riskDial: 'SAFE' | 'BALANCED' | 'MAXIMUM',
  seed: number
): QualifyingResultRow[] {
  initializeQualifyingSession(teams, drivers, weekend);
  const qs = weekend.qualifyingSession!;
  qs.riskCar1 = riskDial;
  qs.riskCar2 = riskDial;
  for (let s = 0; s < 3; s++) {
    runQualifyingStageAttempt(teams, drivers, circuit, weekend, tuning, mentalityMult, seed, {
      runCar1: true,
      runCar2: true,
      runAi: true,
    });
    advanceQualifyingStage(teams, drivers, circuit, weekend, tuning, mentalityMult, seed);
  }
  return weekend.qualifyingResults;
}

/** Initialize live race grid from qualifying order with strictly monotonic totalDistance */
export function initializeLiveRaceState(
  teams: Team[],
  drivers: Driver[],
  circuit: Circuit,
  weekend: RaceWeekendState,
  startingCompound1: TyreCompound,
  startingCompound2: TyreCompound,
  fuelKg1: number,
  fuelKg2: number,
  activeSeries: 'GP2' | 'GP1' = 'GP1',
  options?: {
    startPaused?: boolean;
    formationLap?: boolean;
    plannedStints1?: PlannedStint[];
    plannedStints2?: PlannedStint[];
    autoApprovePitPrompts?: boolean;
  }
): NonNullable<RaceWeekendState['liveRace']> {
  const qual = weekend.qualifyingResults;
  const totalCars = qual.length;
  const raceLaps = getSeriesRaceLaps(circuit, activeSeries);
  const baseFuelKg = getSeriesBaseFuelKg(circuit, activeSeries);
  const presets = buildStrategyPresets(raceLaps, weekend.weatherCondition, circuit);

  const cars: LiveCarState[] = qual.map((q) => {
    const drv = drivers.find((d) => d.id === q.driverId)!;
    const team = teams.find((t) => t.id === q.teamId)!;
    const isPlayer = team.isPlayer;
    const carSlot: 1 | 2 = drv.seatIndex === 2 ? 2 : 1;

    // Mix AI strategies across 1-stop Medium->Hard, Soft->Hard, and occasional 2-stop for genuine mid-race battles!
    const aiPreset = presets[q.gridPosition % presets.length] ?? presets[0];
    const playerStints = carSlot === 1 ? options?.plannedStints1 : options?.plannedStints2;
    const defaultCompound: TyreCompound =
      weekend.weatherCondition === 'WET'
        ? 'WET'
        : weekend.weatherCondition === 'DAMP'
          ? 'INTER'
          : q.gridPosition <= 10
            ? 'SOFT'
            : 'MEDIUM';

    const resolvedStints: PlannedStint[] =
      isPlayer && playerStints && playerStints.length >= 1
        ? playerStints.map((s) => ({ ...s }))
        : isPlayer
          ? [
              {
                compound: carSlot === 1 ? startingCompound1 : startingCompound2,
                startLap: 1,
                endLap: Math.max(6, Math.round(raceLaps * ((carSlot === 1 ? startingCompound1 : startingCompound2) === 'SOFT' ? 0.34 : 0.48))),
              },
              {
                compound: (carSlot === 1 ? startingCompound1 : startingCompound2) === 'HARD' ? 'MEDIUM' : 'HARD',
                startLap: Math.max(6, Math.round(raceLaps * ((carSlot === 1 ? startingCompound1 : startingCompound2) === 'SOFT' ? 0.34 : 0.48))) + 1,
                endLap: raceLaps,
              },
            ]
          : aiPreset.stints.map((s) => ({ ...s }));

    const startCompound = isPlayer
      ? resolvedStints[0]?.compound ?? (carSlot === 1 ? startingCompound1 : startingCompound2)
      : aiPreset.stints[0]?.compound ?? defaultCompound;
    const playerTyrePool = carSlot === 1 ? weekend.car1Tyres : weekend.car2Tyres;
    const chosenStartSetId = isPlayer ? resolvedStints[0]?.tyreSetId : undefined;
    const chosenStartSet = chosenStartSetId
      ? playerTyrePool.find((ts) => ts.id === chosenStartSetId)
      : isPlayer
        ? playerTyrePool.filter((ts) => ts.compound === startCompound).sort((a, b) => b.conditionPct - a.conditionPct)[0]
        : undefined;
    const startWearPct = isPlayer && chosenStartSet ? chosenStartSet.conditionPct : 100;

    // AI cars start with slight natural fuel variety (+0..0.9 kg) and all cars finish with safe fuel margins
    const startFuel = isPlayer ? (carSlot === 1 ? fuelKg1 : fuelKg2) : Number((baseFuelKg + (q.gridPosition % 3) * 0.45).toFixed(2));
    const firstPitLap = resolvedStints.length > 1 ? resolvedStints[0].endLap : null;
    const firstNextCompound = resolvedStints.length > 1 ? resolvedStints[1].compound : startCompound === 'HARD' ? 'MEDIUM' : 'HARD';
    const firstNextSetId = resolvedStints.length > 1 ? resolvedStints[1].tyreSetId : undefined;
    const initialForecast = calculateRaceFuelForecast(startFuel, 'BALANCED', raceLaps, false);

    // P1 starts at 0.000 (just on the grid line), P20 at -0.114 -> strictly monotonic totalDistance!
    const startDist = -((q.gridPosition - 1) * 0.006);
    const wrappedSpline = ((startDist % 1) + 1) % 1;

    return {
      carId: `car_${drv.id}`,
      driverId: drv.id,
      driverName: drv.name,
      driverCode: drv.code,
      driverNumber: drv.number,
      teamId: team.id,
      teamCode: team.code,
      teamColor: team.primaryColor,
      isPlayer,
      carSlot,
      position: q.gridPosition,
      gridPosition: q.gridPosition,
      lap: 1,
      splineProgress: wrappedSpline,
      totalDistance: startDist,
      speedKph: 0,
      lastLapTimeSec: null,
      bestLapTimeSec: null,
      currentSectorTimes: [null, null, null],
      gapToLeaderSec: (q.gridPosition - 1) * 0.28,
      intervalSec: q.gridPosition === 1 ? 0 : 0.28,
      tyreCompound: startCompound,
      tyreSetId: chosenStartSet?.id,
      tyreWearPct: startWearPct,
      tyreSurfaceTempC: weekend.weatherCondition === 'WET' ? 68 : 88,
      tyreCarcassTempC: weekend.weatherCondition === 'WET' ? 66 : 86,
      fuelRemainingKg: startFuel,
      fuelTargetDeltaLaps: initialForecast.projectedDeltaLaps,
      ersChargePct: 100,
      ersDeployedThisLapMj: 0,
      ersHarvestedThisLapMj: 0,
      drsActive: false,
      inDrsRange: false,
      dirtyAirLossPct: 0,
      confidenceLabel: 'HIGH',
      paceMode: 'STANDARD',
      fuelMode: 'BALANCED',
      ersMode: 'NEUTRAL',
      battleAssist: true,
      orders: {
        holdPosition: false,
        dontFightTeammate: false,
        cleanAir: false,
        defendAlways: false,
      },
      pitWallAiEnabled: false,
      pitStops: 0,
      pitPlannedLap: firstPitLap,
      pitBoxApprovedLap: null,
      pitPromptCooldownUntilLap: 0,
      pendingPitPrompt: null,
      pitRequestedCompound: firstNextCompound,
      pitRequestedSetId: firstNextSetId,
      plannedStints: resolvedStints,
      currentStintIndex: 0,
      inPitLane: false,
      pitTimerSec: 0,
      pitCurrentTotalSec: 0,
      duelCooldownSec: 0,
      lastLapMarkSimSec: 0,
      penaltySeconds: 0,
      status: 'RACING',
      stintHistory: [{ compound: startCompound, startLap: 1, endLap: 1 }],
      lapTimesHistory: [],
      pitStopDetails: [],
      overtakesMade: [],
      blockedEventsCount: 0,
      blockedByMap: {},
      timeLostDirtyAirSec: 0,
      timeLostPitTotalSec: 0,
    };
  });

  cars.sort((a, b) => a.position - b.position);
  const focusCar = cars.find((c) => c.isPlayer) || cars[0];
  const formationLap = options?.formationLap ?? true;

  return {
    isRunning: !(options?.startPaused ?? false),
    isFormationLap: formationLap,
    formationTimerSec: formationLap ? 4.5 : 0,
    speedMultiplier: 4,
    simTimeSec: 0,
    currentLap: 1,
    totalLaps: raceLaps,
    flagState: 'GREEN',
    flagTimerSec: 0,
    autoApprovePitPrompts: options?.autoApprovePitPrompts ?? false,
    cars,
    events: [
      {
        id: 'ev_formation',
        lap: 1,
        timeSec: 0,
        type: 'FLAG',
        text: options?.startPaused
          ? `Grid Ready at ${circuit.name} (${totalCars} cars). Configure opening Pace, Fuel & ERS modes, then press Start Race.`
          : formationLap
            ? `Formation Lap underway at ${circuit.name}. Drivers warming carcass temperatures (${totalCars} cars).`
            : `Standing Start Ready at ${circuit.name} (${totalCars} cars).`,
      },
    ],
    radioMessages: [],
    radioCooldownByTemplate: {},
    pitWallAiLogs: [],
    focusCarId: focusCar.carId,
    tvDirectorCarId: focusCar.carId,
    renderMode: '3D_BROADCAST',
    timingMode: 'LEADER',
    timingExpanded: false,
    startingFuelKgCar1: fuelKg1,
    startingFuelKgCar2: fuelKg2,
    startingCompoundCar1: startingCompound1,
    startingCompoundCar2: startingCompound2,
  };
}

/** Deterministic 20 Hz step advance */
export function stepLiveRaceTick(
  live: NonNullable<RaceWeekendState['liveRace']>,
  weekend: RaceWeekendState,
  circuit: Circuit,
  teams: Team[],
  drivers: Driver[],
  tuning: TuningConfig,
  difficultyAI: string,
  chaosMult: number,
  mentalityMult: number,
  dtSec: number,
  rng: () => number
): void {
  if (!live.isRunning) return;

  // Formation lap warm-up phase
  if (live.isFormationLap) {
    live.formationTimerSec -= dtSec;
    live.cars.forEach((c) => {
      c.tyreSurfaceTempC = Math.min(96, c.tyreSurfaceTempC + dtSec * 1.4);
      c.tyreCarcassTempC = Math.min(94, c.tyreCarcassTempC + dtSec * 1.1);
      c.speedKph = 185;
    });
    if (live.formationTimerSec <= 0) {
      live.isFormationLap = false;
      live.events.unshift({
        id: `ev_lights_${Date.now()}`,
        lap: 1,
        timeSec: live.simTimeSec,
        type: 'FLAG',
        text: 'LIGHTS OUT AND AWAY WE GO! Standing start clean across the grid.',
      });
    }
    return;
  }

  live.simTimeSec += dtSec;

  // Dynamic weather evolution
  if (weekend.weatherCondition === 'DAMP') {
    weekend.trackWaterDepthMm = Math.max(0.1, Math.min(1.6, weekend.trackWaterDepthMm + (rng() - 0.52) * 0.008 * dtSec));
  } else if (weekend.weatherCondition === 'WET') {
    weekend.trackWaterDepthMm = Math.max(1.2, Math.min(3.8, weekend.trackWaterDepthMm + (rng() - 0.48) * 0.01 * dtSec));
  } else {
    weekend.trackWaterDepthMm = Math.max(0, weekend.trackWaterDepthMm - 0.01 * dtSec);
  }
  weekend.trackGripLevel = Math.min(1.0, Math.max(0.92, weekend.trackGripLevel + 0.00025 * dtSec));

  if (live.flagState !== 'GREEN') {
    live.flagTimerSec -= dtSec;
    if (live.flagTimerSec <= 0) {
      const prevFlag = live.flagState;
      live.flagState = 'GREEN';
      live.events.unshift({
        id: `ev_green_${live.simTimeSec.toFixed(2)}`,
        lap: live.currentLap,
        timeSec: live.simTimeSec,
        type: 'FLAG',
        text: `Track Clear (${prevFlag} ended). Green flag racing resumes!`,
      });
    }
  }

  const pushRadio = (car: LiveCarState, speaker: 'DRIVER' | 'ENGINEER', templateKey: string, text: string) => {
    const cooldownKey = `${car.carId}_${templateKey}`;
    const lastLap = live.radioCooldownByTemplate[cooldownKey] ?? -99;
    if (car.lap - lastLap < 15) return;
    live.radioCooldownByTemplate[cooldownKey] = car.lap;
    live.radioMessages.unshift({
      id: `rad_${live.simTimeSec.toFixed(2)}_${car.carId}_${templateKey}`,
      lap: car.lap,
      driverCode: car.driverCode,
      driverName: car.driverName,
      teamColor: car.teamColor,
      speaker,
      templateKey,
      text,
    });
    if (live.radioMessages.length > 24) live.radioMessages.pop();
  };

  const activeCars = live.cars
    .filter((c) => c.status === 'RACING' || c.status === 'PITTING')
    .sort((a, b) => b.totalDistance - a.totalDistance);

  const leaderDist = activeCars[0]?.totalDistance ?? 0;
  const avgBaseLap = circuit.baseLapTimeSec + 3.0;
  let pitPromptPausedRace = false;

  activeCars.forEach((car, idx) => {
    const carAhead = idx > 0 ? activeCars[idx - 1] : null;
    const distGap = carAhead ? Math.max(0, carAhead.totalDistance - car.totalDistance) : 99;
    const timeGapAhead = carAhead ? distGap * avgBaseLap : 99;
    car.intervalSec = carAhead ? Number(timeGapAhead.toFixed(2)) : 0;
    car.gapToLeaderSec = Number((Math.max(0, leaderDist - car.totalDistance) * avgBaseLap).toFixed(2));
    car.duelCooldownSec = Math.max(0, (car.duelCooldownSec ?? 0) - dtSec);

    const team = teams.find((t) => t.id === car.teamId)!;
    const driver = drivers.find((d) => d.id === car.driverId)!;
    const ptSpec = POWERTRAIN_SUPPLIERS.find((p) => p.id === team.powertrainId);
    const ptPowerBonus = ptSpec ? ptSpec.power : 84;

    // Handle active Pit Lane Servicing (full pitLaneLossSec + stationarySec!)
    if (car.inPitLane) {
      car.pitTimerSec -= dtSec;
      car.speedKph = 80;
      if (car.pitTimerSec <= 0) {
        car.inPitLane = false;
        car.status = 'RACING';
        car.pitStops += 1;
        const oldCompound = car.tyreCompound;
        const newCompound = car.pitRequestedCompound;
        const totalLost = Number((car.pitCurrentTotalSec ?? circuit.pitLaneLossSec + 2.6).toFixed(1));
        const stationarySec = Number(Math.max(2.1, totalLost - circuit.pitLaneLossSec).toFixed(2));

        car.pitStopDetails = car.pitStopDetails ?? [];
        car.pitStopDetails.push({
          lap: car.lap,
          fromCompound: oldCompound,
          toCompound: newCompound,
          pitLossSec: totalLost,
          stationarySec,
          reason: car.pitReasonPending ?? 'PLANNED',
        });
        car.timeLostPitTotalSec = Number(((car.timeLostPitTotalSec ?? 0) + totalLost).toFixed(1));

        car.tyreCompound = newCompound;
        if (car.isPlayer) {
          const pool = car.carSlot === 1 ? weekend.car1Tyres : weekend.car2Tyres;
          if (car.tyreSetId) {
            const oldSet = pool.find((s) => s.id === car.tyreSetId);
            if (oldSet) {
              oldSet.conditionPct = Math.max(0, Math.round(car.tyreWearPct));
              oldSet.usedInSession = oldSet.usedInSession ? `${oldSet.usedInSession}/RACE` : 'RACE';
            }
          }
          const nextSet =
            (car.pitRequestedSetId ? pool.find((s) => s.id === car.pitRequestedSetId && s.id !== car.tyreSetId) : undefined) ??
            pool
              .filter((s) => s.compound === newCompound && s.id !== car.tyreSetId)
              .sort((a, b) => b.conditionPct - a.conditionPct)[0];
          car.tyreSetId = nextSet?.id;
          car.tyreWearPct = nextSet ? Math.max(15, nextSet.conditionPct) : 100;
        } else {
          car.tyreWearPct = 100;
        }
        car.tyreSurfaceTempC = 76;
        car.tyreCarcassTempC = 74;
        car.pitBoxApprovedLap = null;

        const nextIdx = (car.currentStintIndex ?? 0) + 1;
        car.currentStintIndex = nextIdx;
        if (car.plannedStints && nextIdx < car.plannedStints.length - 1) {
          car.pitPlannedLap = car.plannedStints[nextIdx].endLap;
          car.pitRequestedCompound = car.plannedStints[nextIdx + 1].compound;
          car.pitRequestedSetId = car.plannedStints[nextIdx + 1].tyreSetId;
        } else {
          car.pitPlannedLap = null;
          car.pitRequestedSetId = undefined;
        }

        car.stintHistory[car.stintHistory.length - 1].endLap = car.lap;
        car.stintHistory.push({ compound: car.tyreCompound, startLap: car.lap, endLap: car.lap });
        live.events.unshift({
          id: `ev_pit_${car.carId}_${car.lap}_${car.pitStops}`,
          lap: car.lap,
          timeSec: live.simTimeSec,
          type: 'PIT',
          carId: car.carId,
          text: `Lap ${car.lap}: ${car.driverCode} exits pits (${oldCompound} → ${car.tyreCompound}, -${totalLost.toFixed(1)}s total loss).`,
        });
      }
      return;
    }

    // Weather crossover & wear trigger evaluation (<22% cliff warning)
    const needsWetSwap =
      (weekend.trackWaterDepthMm > 0.9 && (car.tyreCompound === 'SOFT' || car.tyreCompound === 'MEDIUM' || car.tyreCompound === 'HARD')) ||
      (weekend.trackWaterDepthMm > 2.3 && car.tyreCompound !== 'WET') ||
      (weekend.trackWaterDepthMm < 0.35 && (car.tyreCompound === 'INTER' || car.tyreCompound === 'WET'));
    const wearCritical = car.tyreWearPct <= 22 && car.lap < live.totalLaps - 2;
    const plannedTrigger =
      car.pitPlannedLap !== null &&
      car.lap >= car.pitPlannedLap &&
      car.lap < live.totalLaps &&
      (car.splineProgress >= 0.85 || car.lap > car.pitPlannedLap);
    const inPitEntryZone = car.splineProgress >= 0.85 || (plannedTrigger && car.lap > (car.pitPlannedLap ?? 999));

    const chooseRecommendedCompound = (): TyreCompound => {
      if (needsWetSwap) {
        if (weekend.trackWaterDepthMm > 2.2) return 'WET';
        if (weekend.trackWaterDepthMm > 0.7) return 'INTER';
        if (live.totalLaps - car.lap < 18) return 'SOFT';
        return car.tyreCompound === 'MEDIUM' ? 'HARD' : 'MEDIUM';
      }
      if (wearCritical && !plannedTrigger) {
        if (live.totalLaps - car.lap < 16) return 'SOFT';
        return car.tyreCompound === 'MEDIUM' ? 'HARD' : 'MEDIUM';
      }
      return car.pitRequestedCompound;
    };

    // AI Cars or Pit Wall AI thermal/strategy/fuel controller (strictly per-car, zero cross-car bleed)
    if (!car.isPlayer || car.pitWallAiEnabled) {
      const spec = TYRE_SPECS[car.tyreCompound];
      if (car.tyreCarcassTempC > spec.overheatThresholdC - 2 && car.paceMode !== 'CONSERVE') {
        const prev = car.paceMode;
        car.paceMode = 'LIGHT';
        if (car.isPlayer && prev !== 'LIGHT') {
          live.pitWallAiLogs.unshift(`Lap ${car.lap} (${car.driverCode}): Light Pace to cool carcass below ${spec.overheatThresholdC}°C.`);
        }
      } else if (car.tyreCarcassTempC < spec.optimalMinC && car.paceMode !== 'AGGRESSIVE') {
        car.paceMode = 'AGGRESSIVE';
      } else if (car.tyreCarcassTempC >= spec.optimalMinC && car.tyreCarcassTempC <= spec.optimalMaxC) {
        if (!car.isPlayer && difficultyAI !== 'EASY' && car.intervalSec < 1.35) {
          car.paceMode = 'AGGRESSIVE';
          car.ersMode = car.ersChargePct > 22 ? 'DEPLOY' : 'NEUTRAL';
        } else {
          car.paceMode = 'STANDARD';
        }
      }

      // Autonomous AI fuel target management so NPCs conserve when low and finish the Grand Prix
      if (!car.isPlayer) {
        const lapsLeftEst = Math.max(0, live.totalLaps - Math.max(0, car.totalDistance));
        const balDelta = calculateRaceFuelForecast(car.fuelRemainingKg, 'BALANCED', lapsLeftEst, car.orders.cleanAir).projectedDeltaLaps;
        const pushDelta = calculateRaceFuelForecast(car.fuelRemainingKg, 'PUSH', lapsLeftEst, car.orders.cleanAir).projectedDeltaLaps;
        if (balDelta < 0.55) {
          car.fuelMode = 'CONSERVE';
        } else if (car.lap > 2 && pushDelta > 0.95 && car.intervalSec < 1.1 && live.flagState === 'GREEN') {
          car.fuelMode = 'PUSH';
        } else {
          car.fuelMode = 'BALANCED';
        }
      }

      if ((needsWetSwap || wearCritical || plannedTrigger) && inPitEntryZone) {
        const recComp = chooseRecommendedCompound();
        const reasonTag: PitStopDetail['reason'] = needsWetSwap ? 'WEATHER' : wearCritical && !plannedTrigger ? 'WEAR' : car.isPlayer ? 'AI' : 'PLANNED';
        // Even with Pit Wall AI on, if player hasn't manually approved and we're in live interactive mode, ask confirmation first!
        if (car.isPlayer && !live.autoApprovePitPrompts && car.pitBoxApprovedLap !== car.lap && car.lap > (car.pitPromptCooldownUntilLap ?? 0)) {
          car.pendingPitPrompt = {
            lap: car.lap,
            reason:
              needsWetSwap
                ? `Weather crossover (${weekend.trackWaterDepthMm.toFixed(1)}mm) recommends ${TYRE_SPECS[recComp].label}s`
                : wearCritical
                  ? `Critical tyre wear (${Math.round(car.tyreWearPct)}% remaining)`
                  : `Pit Wall AI suggests planned stop onto ${TYRE_SPECS[recComp].label}s`,
            recommendedCompound: recComp,
            estimatedLossSec: Number((circuit.pitLaneLossSec + 2.7).toFixed(1)),
            tyreWearPct: Math.round(car.tyreWearPct),
          };
          pitPromptPausedRace = true;
        } else {
          car.pitRequestedCompound = recComp;
          if (car.isPlayer && car.pitWallAiEnabled) {
            live.pitWallAiLogs.unshift(`Lap ${car.lap} (${car.driverCode}): Pit Wall AI boxed for ${car.pitRequestedCompound}.`);
          }
          triggerCarPitEntry(car, circuit, team, reasonTag, rng);
          return;
        }
      }
    }

    // Player Car with Pit Wall AI OFF: Manual Instant Box OR Confirmation Pop-Up (never surprise-pits!)
    if (car.isPlayer && !car.pitWallAiEnabled) {
      const explicitManualBox = car.pitBoxApprovedLap === car.lap && car.pitPlannedLap === car.lap && inPitEntryZone;
      if (explicitManualBox) {
        triggerCarPitEntry(car, circuit, team, 'MANUAL', rng);
        return;
      }

      const canPromptThisLap = car.lap > (car.pitPromptCooldownUntilLap ?? 0) && !car.pendingPitPrompt && car.lap < live.totalLaps;
      if ((plannedTrigger || wearCritical || needsWetSwap) && inPitEntryZone) {
        if (live.autoApprovePitPrompts) {
          // Sim to Finish / Headless runs execute pre-planned strategy seamlessly
          if (plannedTrigger || wearCritical || needsWetSwap) {
            const recComp = chooseRecommendedCompound();
            car.pitRequestedCompound = recComp;
            triggerCarPitEntry(car, circuit, team, needsWetSwap ? 'WEATHER' : wearCritical ? 'WEAR' : 'PLANNED', rng);
            return;
          }
        } else if (canPromptThisLap) {
          const recComp = chooseRecommendedCompound();
          car.pendingPitPrompt = {
            lap: car.lap,
            reason:
              needsWetSwap
                ? `Track water at ${weekend.trackWaterDepthMm.toFixed(1)}mm — swap to ${TYRE_SPECS[recComp].label}`
                : plannedTrigger
                  ? `Planned Lap ${car.pitPlannedLap} pit window reached (Tyre at ${Math.round(car.tyreWearPct)}%)`
                  : `Tyres worn to ${Math.round(car.tyreWearPct)}% — cliff approaching`,
            recommendedCompound: recComp,
            estimatedLossSec: Number((circuit.pitLaneLossSec + 2.7).toFixed(1)),
            tyreWearPct: Math.round(car.tyreWearPct),
          };
          pitPromptPausedRace = true;
        }
      }
    }

    // Dirty Air, Slipstream & DRS Calculations (supports wrap-around DRS straights)
    car.dirtyAirLossPct = computeDirtyAirLossPct(timeGapAhead, team.carStats.dirtyAirTolerance);
    const inDrsZone = circuit.drsZones.some(([s, e]) =>
      s <= e ? car.splineProgress >= s && car.splineProgress <= e : car.splineProgress >= s || car.splineProgress <= e
    );
    car.inDrsRange = car.lap > 1 && live.flagState === 'GREEN' && timeGapAhead > 0 && timeGapAhead < 1.0;
    car.drsActive = car.inDrsRange && inDrsZone;

    // Pace, Fuel, ERS & Setup Confidence/Balance Contributions
    const paceCfg = PACE_MODE_MODIFIERS[car.paceMode];
    const fuelCfg = FUEL_MODE_MODIFIERS[car.fuelMode];
    const fuelMassSec = computeFuelMassPenaltySec(car.fuelRemainingKg, tuning);
    const tyreDeltaSec = computeTyrePaceDeltaSec(car.tyreCompound, car.tyreWearPct, car.tyreCarcassTempC, weekend.trackWaterDepthMm);

    // Setup confidence & balance meaningfully impacts race pace (~1.0s/lap span between 60% & 100%)
    const setupConf = car.isPlayer
      ? car.carSlot === 1
        ? weekend.car1SetupConfidencePct
        : weekend.car2SetupConfidencePct
      : 84;
    const setupPenaltySec = (90 - setupConf) * 0.025;
    const activeSetup = car.isPlayer ? (car.carSlot === 1 ? weekend.car1Setup : weekend.car2Setup) : undefined;
    const balanceDragBonus = activeSetup
      ? ((computeSetupBalanceSummary(activeSetup).straightSpeedPct - 55) / 100) * -0.18
      : 0;

    // ERS (4.0 MJ max capacity; measurable Deploy vs Harvest pace delta)
    let ersLapDeltaSec = 0;
    const lapFraction = dtSec / avgBaseLap;
    if (car.ersMode === 'DEPLOY' && car.ersChargePct > 1.5 && car.ersDeployedThisLapMj < 4.0) {
      const deployMj = Math.min(4.0 - car.ersDeployedThisLapMj, 3.6 * lapFraction * (car.battleAssist && timeGapAhead < 0.9 ? 1.15 : 1.0));
      car.ersDeployedThisLapMj += deployMj;
      car.ersChargePct = Math.max(0, car.ersChargePct - (deployMj / 4.0) * 100);
      ersLapDeltaSec = -0.65 * (tuning.ers_deploy_kw / 100);
    } else if (car.ersMode === 'HARVEST' && car.ersHarvestedThisLapMj < 2.5) {
      const harvMj = Math.min(2.5 - car.ersHarvestedThisLapMj, 2.4 * lapFraction);
      car.ersHarvestedThisLapMj += harvMj;
      car.ersChargePct = Math.min(100, car.ersChargePct + (harvMj / 4.0) * 100);
      ersLapDeltaSec = 0.34;
    } else if (car.ersMode === 'TOP_UP' && car.ersChargePct < 95 && car.ersHarvestedThisLapMj < 2.2) {
      const harvMj = Math.min(2.2 - car.ersHarvestedThisLapMj, 1.5 * lapFraction);
      car.ersHarvestedThisLapMj += harvMj;
      car.ersChargePct = Math.min(100, car.ersChargePct + (harvMj / 4.0) * 100);
      ersLapDeltaSec = 0.14;
    } else {
      const harvMj = Math.min(2.0 - car.ersHarvestedThisLapMj, 0.9 * lapFraction);
      car.ersHarvestedThisLapMj += harvMj;
      car.ersChargePct = Math.min(100, car.ersChargePct + (harvMj / 4.0) * 100);
    }

    // Car & Driver baseline performance
    const carPerformance =
      (team.carStats.topSpeed +
        team.carStats.lowSpeedCornering +
        team.carStats.mediumSpeedCornering +
        team.carStats.highSpeedCornering +
        ptPowerBonus * 0.4) /
      4.4;
    const drvSkill = getEffectiveDriverSkill(driver, tuning, mentalityMult);
    const perfGapSec = (82 - carPerformance) * 0.11 + (82 - drvSkill) * 0.055;

    const slipstreamSec = car.lap > 1 && live.flagState === 'GREEN' && timeGapAhead > 0.08 && timeGapAhead < 0.95 ? -0.22 : 0;
    // DRS zone spans ~13% of lap; -3.25 rate saves ~0.42s across each straight
    const drsBonusSec = car.drsActive ? -3.25 * (team.carStats.drsEffectiveness / 82) : 0;
    const dirtyAirSec = car.dirtyAirLossPct > 0 ? (car.dirtyAirLossPct / 100) * 0.55 : 0;
    const cleanAirOrderSec = car.orders.cleanAir ? 0.16 : 0;
    const flagPaceMult =
      live.flagState === 'SAFETY_CAR' ? 1.42 : live.flagState === 'VSC' ? 1.32 : live.flagState === 'YELLOW' ? 1.08 : 1.0;

    if (dirtyAirSec > 0 && live.flagState === 'GREEN' && car.lap > 1) {
      car.timeLostDirtyAirSec = Number(((car.timeLostDirtyAirSec ?? 0) + dirtyAirSec * lapFraction).toFixed(3));
    }

    const theoreticalLapTimeSec =
      (avgBaseLap +
        perfGapSec +
        setupPenaltySec +
        balanceDragBonus +
        tyreDeltaSec +
        fuelMassSec +
        paceCfg.lapDeltaSec +
        fuelCfg.lapDeltaSec +
        ersLapDeltaSec +
        slipstreamSec +
        drsBonusSec +
        dirtyAirSec +
        cleanAirOrderSec) *
      flagPaceMult;

    // Strictly monotonic distance advance with cooldown-gated wheel-to-wheel overtaking
    let dProgress = dtSec / Math.max(45, theoreticalLapTimeSec);
    let nextTotalDist = car.totalDistance + dProgress;

    if (carAhead && carAhead.status === 'RACING' && live.flagState === 'GREEN' && nextTotalDist >= carAhead.totalDistance - 0.0018) {
      const ordersHold = car.orders.holdPosition || (car.orders.dontFightTeammate && carAhead.teamId === car.teamId);
      if (ordersHold) {
        nextTotalDist = Math.max(car.totalDistance, carAhead.totalDistance - 0.0022);
      } else if ((car.duelCooldownSec ?? 0) <= 0 && car.lap >= 1) {
        const driverAhead = drivers.find((d) => d.id === carAhead.driverId);
        const circuitPassScale =
          circuit.overtakeDifficulty === 'EASY' ? 1.25 : circuit.overtakeDifficulty === 'HARD' ? 0.65 : 1.0;
        const drsEdge = car.drsActive ? 0.36 : 0.05;
        const ersEdge = car.ersMode === 'DEPLOY' ? 0.22 : 0;
        const paceEdge = car.paceMode === 'ATTACK' ? 0.16 : car.paceMode === 'AGGRESSIVE' ? 0.09 : 0;
        const tyreEdge = Math.max(-0.15, Math.min(0.25, (car.tyreWearPct - carAhead.tyreWearPct) * 0.005));
        const compEdge = TYRE_SPECS[carAhead.tyreCompound].gripBonusSec - TYRE_SPECS[car.tyreCompound].gripBonusSec;
        const skillEdge = (driver.attributes.overtaking - (driverAhead?.attributes.defending ?? 75)) * 0.012;
        const defendPenalty = carAhead.orders.defendAlways ? -0.12 : 0;

        const passChance = Math.max(
          0.12,
          Math.min(0.92, (0.30 + drsEdge + ersEdge + paceEdge + tyreEdge + compEdge * 0.15 + skillEdge + defendPenalty) * circuitPassScale * tuning.overtake_probability_scale)
        );

        if (rng() < passChance) {
          nextTotalDist = carAhead.totalDistance + 0.0015;
          car.duelCooldownSec = 2.0;
        } else {
          nextTotalDist = Math.max(car.totalDistance, carAhead.totalDistance - 0.0020);
          car.duelCooldownSec = 3.5;
          car.blockedEventsCount = (car.blockedEventsCount ?? 0) + 1;
          car.blockedByMap = car.blockedByMap ?? {};
          car.blockedByMap[carAhead.driverCode] = Number(((car.blockedByMap[carAhead.driverCode] ?? 0) + 1.2).toFixed(1));
        }
      } else {
        nextTotalDist = Math.max(car.totalDistance, carAhead.totalDistance - 0.0019);
      }
      dProgress = Math.max(0, nextTotalDist - car.totalDistance);
    }

    car.totalDistance = nextTotalDist;
    car.splineProgress = ((car.totalDistance % 1) + 1) % 1;
    car.speedKph = Math.round((circuit.lapLengthKm / (theoreticalLapTimeSec / 3600)) * (0.94 + rng() * 0.12) + (car.drsActive ? 14 : 0));

    // Tyre Wear & Thermal Update (full floating precision — NO .toFixed(2) quantization at 20Hz!)
    const spec = TYRE_SPECS[car.tyreCompound];
    const stressMult = circuit.tyreStress === 'HIGH' ? 1.18 : circuit.tyreStress === 'LOW' ? 0.84 : 1.0;
    const seriesWearScale = live.totalLaps < 40 ? 1.55 : 1.0;
    const preservationFactor = 1.15 - (team.carStats.tyrePreservation / 100) * 0.32 - (driver.attributes.smoothness / 100) * 0.15;
    const thermalOverheatMult = car.tyreCarcassTempC > spec.overheatThresholdC ? 1.55 : 1.0;
    const wearDrop =
      spec.baseWearPerLap *
      paceCfg.wearMult *
      stressMult *
      seriesWearScale *
      preservationFactor *
      thermalOverheatMult *
      tuning.tyre_wear_multiplier *
      dProgress;
    car.tyreWearPct = Math.max(0, car.tyreWearPct - wearDrop);

    const targetTempC =
      (spec.optimalMinC + spec.optimalMaxC) * 0.5 +
      paceCfg.tempOffsetC +
      (car.orders.cleanAir ? -3.5 : 0) +
      (car.dirtyAirLossPct > 12 ? 3.5 : 0) +
      (weekend.trackTempC - 30) * 0.25 -
      weekend.trackWaterDepthMm * 5.0;
    car.tyreSurfaceTempC = Number((car.tyreSurfaceTempC + (targetTempC - car.tyreSurfaceTempC) * 0.18 * dtSec).toFixed(1));
    car.tyreCarcassTempC = Number((car.tyreCarcassTempC + (car.tyreSurfaceTempC - car.tyreCarcassTempC) * 0.09 * dtSec).toFixed(1));

    // Fuel consumption & reactive fuelTargetDeltaLaps (continuous distance avoids lap-boundary +1 lap jumps!)
    const lapsRemainingNow = Math.max(0, live.totalLaps - Math.max(0, car.totalDistance));
    const preBurnForecast = calculateRaceFuelForecast(car.fuelRemainingKg, car.fuelMode, lapsRemainingNow, car.orders.cleanAir);
    car.fuelRemainingKg = Math.max(0, car.fuelRemainingKg - preBurnForecast.burnPerLapKg * dProgress);
    const postBurnForecast = calculateRaceFuelForecast(car.fuelRemainingKg, car.fuelMode, lapsRemainingNow, car.orders.cleanAir);
    car.fuelTargetDeltaLaps = postBurnForecast.projectedDeltaLaps;

    if (car.fuelRemainingKg <= 0.005 && car.lap < live.totalLaps) {
      car.status = 'DNF';
      car.dnfReason = 'Out of Fuel';
      car.speedKph = 0;
      live.events.unshift({
        id: `ev_fuel_dnf_${car.carId}_${car.lap}`,
        lap: car.lap,
        timeSec: live.simTimeSec,
        type: 'INCIDENT',
        carId: car.carId,
        text: `Lap ${car.lap}: ${car.driverCode} stops on track — Out of Fuel!`,
      });
      return;
    }

    // Radio Messages (15-lap cooldown enforced inside pushRadio!)
    if (car.isPlayer) {
      if (car.tyreCarcassTempC > spec.overheatThresholdC + 2) {
        pushRadio(car, 'DRIVER', 'TYRE_HOT', `Tyre carcass is overheating (${Math.round(car.tyreCarcassTempC)}°C)! Grip is falling off in sector 2.`);
      } else if (car.tyreWearPct < 22) {
        pushRadio(car, 'DRIVER', 'TYRE_CLIFF', `These ${spec.label}s have hit the 20% cliff (${Math.round(car.tyreWearPct)}%). Recommend boxing soon.`);
      } else if (car.fuelTargetDeltaLaps < -0.7) {
        pushRadio(car, 'ENGINEER', 'FUEL_WARN', `${car.driverCode}, fuel delta is ${car.fuelTargetDeltaLaps} laps. Lift & coast or switch Fuel Conserve.`);
      } else if (car.inDrsRange && timeGapAhead < 0.7 && car.lap > 3) {
        pushRadio(car, 'DRIVER', 'DRS_ATTACK', `Closing fast on ${carAhead?.driverCode}! Give me Deploy if you want the overtake.`);
      }
    }

    // Lap completion derived cleanly from monotonic integer totalDistance boundary!
    const computedLap = car.totalDistance < 0 ? 1 : Math.floor(car.totalDistance) + 1;
    if (computedLap > car.lap) {
      const prevLapMark = car.lastLapMarkSimSec ?? 0;
      const overshootFraction = car.totalDistance - Math.floor(car.totalDistance);
      const crossingSimSec = live.simTimeSec - overshootFraction * theoreticalLapTimeSec;
      const realLapTime = Math.max(45, Number((crossingSimSec - prevLapMark).toFixed(3)));
      car.lastLapMarkSimSec = crossingSimSec;
      car.lastLapTimeSec = realLapTime;
      // Best lap tracks clean green non-pit laps accurately
      if ((car.pitStopDetails?.every((p) => p.lap !== car.lap) ?? true) && (car.bestLapTimeSec === null || realLapTime < car.bestLapTimeSec)) {
        car.bestLapTimeSec = realLapTime;
      }
      car.lapTimesHistory.push(realLapTime);
      car.ersDeployedThisLapMj = 0;
      car.ersHarvestedThisLapMj = 0;

      if (computedLap > live.totalLaps) {
        car.lap = live.totalLaps;
        car.status = 'FINISHED';
        car.finishTimeSec = Number(crossingSimSec.toFixed(2));
        car.raceTotalTimeSec = car.finishTimeSec;
        car.stintHistory[car.stintHistory.length - 1].endLap = live.totalLaps;
        if (!live.cars.some((other) => other.status === 'FINISHED' && other.carId !== car.carId)) {
          live.events.unshift({
            id: `ev_win_${car.carId}`,
            lap: live.totalLaps,
            timeSec: live.simTimeSec,
            type: 'FINISH',
            carId: car.carId,
            text: `CHECKERED FLAG! ${car.driverName} (${car.teamCode}) wins at ${circuit.name}!`,
          });
        }
      } else {
        car.lap = computedLap;
        if (car.lap > live.currentLap) {
          live.currentLap = car.lap;
        }
      }
    }

    // Mechanical Failure Probability scaled by chaosMult & worn fitted part condition!
    const fittedParts = team.partsInventory.filter((p) => p.fittedToCar === car.carSlot);
    const minPartCond = fittedParts.length > 0 ? Math.min(...fittedParts.map((p) => p.conditionPct)) : 90;
    const partRiskScale = minPartCond < 20 ? 6.0 : minPartCond < 32 ? 2.5 : 1.0;

    if (car.lap > 2 && live.flagState === 'GREEN' && rng() < 0.00018 * chaosMult * partRiskScale * tuning.incident_chaos_multiplier * dtSec) {
      const incidentRoll = rng();
      if (incidentRoll < (minPartCond < 25 ? 0.55 : 0.32)) {
        car.status = 'DNF';
        car.dnfReason =
          minPartCond < 25
            ? `Worn ${fittedParts.find((p) => p.conditionPct === minPartCond)?.partType.replace('_', ' ') ?? 'Component'} Structural Failure`
            : rng() < 0.5
              ? 'Power Unit Thermal Failure'
              : 'Hydraulic Pressure Loss';
        car.speedKph = 0;
        if (rng() < 0.65) {
          live.flagState = rng() < 0.55 ? 'VSC' : 'SAFETY_CAR';
          live.flagTimerSec = live.flagState === 'SAFETY_CAR' ? 18 : 11;
          live.events.unshift({
            id: `ev_dnf_${car.carId}_${car.lap}`,
            lap: car.lap,
            timeSec: live.simTimeSec,
            type: 'INCIDENT',
            carId: car.carId,
            text: `Lap ${car.lap}: ${live.flagState} DEPLOYED — ${car.driverCode} stops on track (${car.dnfReason}).`,
          });
        } else {
          live.events.unshift({
            id: `ev_dnf_quiet_${car.carId}_${car.lap}`,
            lap: car.lap,
            timeSec: live.simTimeSec,
            type: 'INCIDENT',
            carId: car.carId,
            text: `Lap ${car.lap}: ${car.driverCode} retires in the pit lane (${car.dnfReason}).`,
          });
        }
      }
    }
  });

  // Update positions deterministically
  const finished = live.cars
    .filter((c) => c.status === 'FINISHED')
    .sort((a, b) => (a.finishTimeSec ?? 99999) - (b.finishTimeSec ?? 99999));
  const winnerFinishTime = finished[0]?.finishTimeSec ?? live.simTimeSec;
  finished.forEach((c, idx) => {
    c.gapToLeaderSec = idx === 0 ? 0 : Math.max(0.05, Number(((c.finishTimeSec ?? winnerFinishTime) - winnerFinishTime).toFixed(2)));
  });

  const racing = live.cars.filter((c) => c.status === 'RACING' || c.status === 'PITTING').sort((a, b) => b.totalDistance - a.totalDistance);
  const dnfs = live.cars.filter((c) => c.status === 'DNF');

  const prevPositions = new Map(live.cars.map((c) => [c.carId, c.position]));
  const fullOrdered = [...finished, ...racing, ...dnfs];
  fullOrdered.forEach((c, idx) => {
    const newPos = idx + 1;
    const oldPos = prevPositions.get(c.carId) ?? newPos;
    c.position = newPos;
    if (newPos < oldPos && c.status === 'RACING' && live.flagState === 'GREEN' && c.lap >= 1 && c.totalDistance > 0.08) {
      const passedCar = fullOrdered[idx + 1];
      if (passedCar && !passedCar.inPitLane && passedCar.status === 'RACING') {
        c.overtakesMade = c.overtakesMade ?? [];
        c.overtakesMade.push({ lap: c.lap, opponentCode: passedCar.driverCode, newPosition: newPos });
        live.events.unshift({
          id: `ev_pass_${c.carId}_${c.lap}_${newPos}_${Math.round(live.simTimeSec * 10)}`,
          lap: c.lap,
          timeSec: live.simTimeSec,
          type: 'OVERTAKE',
          carId: c.carId,
          text: `Lap ${c.lap}: ${c.driverCode} overtakes ${passedCar.driverCode} for P${newPos}!`,
        });
      }
    }
  });

  live.cars.sort((a, b) => a.position - b.position);
  if (live.events.length > 55) live.events.length = 55;

  // TV Broadcast Director scoring
  let bestActionScore = -1;
  let bestTvCarId = live.tvDirectorCarId;
  racing.forEach((c) => {
    let score = c.isPlayer ? 2 : 0;
    if (c.intervalSec > 0 && c.intervalSec < 0.75) score += 6;
    if (c.drsActive) score += 3;
    if (c.position <= 3) score += 2;
    if (score > bestActionScore) {
      bestActionScore = score;
      bestTvCarId = c.carId;
    }
  });
  live.tvDirectorCarId = bestTvCarId;

  // Auto-pause if a Pit Call Confirmation Pop-Up awaits the player
  if (pitPromptPausedRace && !live.autoApprovePitPrompts) {
    live.isRunning = false;
  }

  // Race Complete check
  const stillRacing = live.cars.some((c) => c.status === 'RACING' || c.status === 'PITTING');
  if (!stillRacing) {
    live.isRunning = false;
  }
}

function triggerCarPitEntry(
  car: LiveCarState,
  circuit: Circuit,
  team: Team,
  reason: PitStopDetail['reason'],
  rng: () => number
): void {
  car.inPitLane = true;
  car.status = 'PITTING';
  car.pendingPitPrompt = null;
  car.pitReasonPending = reason;
  const fatiguePenalty = team.pitCrewFatiguePct > 70 ? 0.65 + rng() * 1.1 : 0;
  const crewSpeed = Math.max(2.1, 2.75 - (team.pitCrewRating - 75) * 0.025 + fatiguePenalty);
  const fullPitSec = Number((circuit.pitLaneLossSec + crewSpeed).toFixed(2));
  car.pitTimerSec = fullPitSec;
  car.pitCurrentTotalSec = fullPitSec;
}

/** Fast-forward / Staff-Simulated Race using exact same physics ticks */
export function simulateFullRaceHeadless(
  live: NonNullable<RaceWeekendState['liveRace']>,
  weekend: RaceWeekendState,
  circuit: Circuit,
  teams: Team[],
  drivers: Driver[],
  tuning: TuningConfig,
  difficultyAI: string,
  chaosMult: number,
  mentalityMult: number,
  seed: number
): void {
  const rng = createSeededRng(seed + weekend.roundIndex * 313);
  live.isRunning = true;
  live.isFormationLap = false;
  live.autoApprovePitPrompts = true;
  let safetyCounter = 0;
  while (live.isRunning && safetyCounter < 4500) {
    stepLiveRaceTick(live, weekend, circuit, teams, drivers, tuning, difficultyAI, chaosMult, mentalityMult, 2.5, rng);
    safetyCounter++;
  }
  live.isRunning = false;
}
