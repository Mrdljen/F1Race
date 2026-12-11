import { POWERTRAIN_SUPPLIERS } from '../data/worldData';
import {
  Circuit,
  Driver,
  ErsMode,
  FuelMode,
  LiveCarState,
  PaceMode,
  PlannedStint,
  QualifyingResultRow,
  QualifyingStage,
  RaceEventLogEntry,
  RaceWeekendState,
  RadioMessage,
  SetupFeedback,
  SetupValues,
  StaffMember,
  Team,
  TrackFlagState,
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
    gripBonusSec: -0.78,
    baseWearPerLap: 4.3,
    optimalMinC: 88,
    optimalMaxC: 108,
    overheatThresholdC: 110,
  },
  MEDIUM: {
    label: 'Medium',
    short: 'M',
    color: '#FFB800',
    gripBonusSec: 0,
    baseWearPerLap: 2.75,
    optimalMinC: 92,
    optimalMaxC: 112,
    overheatThresholdC: 115,
  },
  HARD: {
    label: 'Hard',
    short: 'H',
    color: '#F4F6F9',
    gripBonusSec: 0.58,
    baseWearPerLap: 1.78,
    optimalMinC: 96,
    optimalMaxC: 116,
    overheatThresholdC: 120,
  },
  INTER: {
    label: 'Intermediate',
    short: 'I',
    color: '#00D26A',
    gripBonusSec: 1.85,
    baseWearPerLap: 2.9,
    optimalMinC: 65,
    optimalMaxC: 92,
    overheatThresholdC: 98,
  },
  WET: {
    label: 'Full Wet',
    short: 'W',
    color: '#00A8FF',
    gripBonusSec: 3.4,
    baseWearPerLap: 2.5,
    optimalMinC: 55,
    optimalMaxC: 82,
    overheatThresholdC: 88,
  },
};

export const PACE_MODE_MODIFIERS: Record<
  PaceMode,
  { lapDeltaSec: number; wearMult: number; tempOffsetC: number; label: string }
> = {
  CONSERVE: { lapDeltaSec: 0.45, wearMult: 0.72, tempOffsetC: -6, label: 'Conserve' },
  LIGHT: { lapDeltaSec: 0.22, wearMult: 0.86, tempOffsetC: -3, label: 'Light' },
  STANDARD: { lapDeltaSec: 0.0, wearMult: 1.0, tempOffsetC: 0, label: 'Standard' },
  AGGRESSIVE: { lapDeltaSec: -0.25, wearMult: 1.22, tempOffsetC: 4, label: 'Aggressive' },
  ATTACK: { lapDeltaSec: -0.5, wearMult: 1.5, tempOffsetC: 9, label: 'Attack' },
};

export const FUEL_MODE_MODIFIERS: Record<
  FuelMode,
  { lapDeltaSec: number; kgPerLapDelta: number; label: string }
> = {
  CONSERVE: { lapDeltaSec: 0.25, kgPerLapDelta: -0.15, label: 'Conserve' },
  BALANCED: { lapDeltaSec: 0.0, kgPerLapDelta: 0.0, label: 'Balanced' },
  PUSH: { lapDeltaSec: -0.2, kgPerLapDelta: 0.18, label: 'Push' },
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
  const burnPerLapKg = Math.max(1.2, Number((BASE_FUEL_BURN_KG_PER_LAP + fuelCfg.kgPerLapDelta - (cleanAir ? 0.08 : 0)).toFixed(2)));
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
  wearMultiplier = 1.0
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
        wearMultiplier
      ).toFixed(2)
    )
  );
  const lapsToZero = Number((Math.max(0, wearPct) / wearPerLapPct).toFixed(1));
  const lapsToCliff = Number((Math.max(0, wearPct - 30) / wearPerLapPct).toFixed(1));
  const wearSavePctVsStandard = Math.round((1 - paceCfg.wearMult) * 100);
  return {
    wearPerLapPct,
    lapsToZero,
    lapsToCliff,
    paceDeltaSec: paceCfg.lapDeltaSec,
    wearSavePctVsStandard,
  };
}

/** Non-linear tyre wear cliff & water crossover penalty */
export function computeTyrePaceDeltaSec(
  compound: TyreCompound,
  wearPct: number,
  carcassTempC: number,
  waterDepthMm: number
): number {
  const spec = TYRE_SPECS[compound];
  let delta = spec.gripBonusSec;

  // Gradual loss 100->35%, steep cliff <30%
  if (wearPct >= 35) {
    delta += ((100 - wearPct) / 65) * 0.95;
  } else {
    const below35 = 35 - Math.max(0, wearPct);
    delta += 0.95 + Math.pow(below35 / 12, 1.85) * 0.85;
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
      delta += (0.45 - waterDepthMm) * 4.5; // overheating slick track penalty
    } else if (waterDepthMm > 2.6) {
      delta += (waterDepthMm - 2.6) * 3.1; // standing water aquaplaning
    }
  } else if (compound === 'WET') {
    if (waterDepthMm < 1.5) {
      delta += (1.5 - waterDepthMm) * 3.8;
    }
  }

  return delta;
}

/** Fuel mass penalty: strictly 0.035 sec per kg (overfueling gives zero free power) */
export function computeFuelMassPenaltySec(fuelRemainingKg: number, tuning: TuningConfig): number {
  return Math.max(0, fuelRemainingKg) * tuning.fuel_mass_penalty_sec_per_kg;
}

/** Semi-quadratic dirty air downforce loss (<1.5s gap) */
export function computeDirtyAirLossPct(gapAheadSec: number, followerDirtyAirTolerance: number): number {
  if (gapAheadSec >= 1.5 || gapAheadSec <= 0) return 0;
  // ~8% at 1.0s, ~18% at 0.5s, ~28% at 0.2s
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
  const aggBias = driver.aggression === 'HIGH' ? 4 : driver.aggression === 'LOW' ? -4 : 0;
  const frontEndPref = Math.round(((driver.attributes.overtaking - 75) * 0.22) + aggBias);
  const rearStabPref = Math.round(((driver.attributes.control - 75) * 0.2) - aggBias * 0.6);
  const brakingStiff = Math.round((driver.attributes.braking - 75) * 0.22);
  const smoothCamber = Math.round((driver.attributes.smoothness - 75) * 0.25);
  const seatOffset = driver.seatIndex === 2 ? -2 : driver.seatIndex === 1 ? 2 : 0;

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

/** Hybrid GPRO + F1M Practice Setup Evaluation */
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
  const bandHalfWidth = Math.round(18 - clarity * 12); // high affinity = tighter band (±6 vs ±14)

  const items: { key: keyof SetupValues; label: string }[] = [
    { key: 'frontWing', label: 'Front Wing Angle' },
    { key: 'rearWing', label: 'Rear Wing Balance' },
    { key: 'antiRoll', label: 'Anti-Roll Distribution' },
    { key: 'camber', label: 'Tyre Camber' },
    { key: 'toeOut', label: 'Toe-Out Geometry' },
  ];

  let totalScore = 0;
  const notes = items.map((item) => {
    const val = setup[item.key];
    const target = ideal[item.key];
    const diff = val - target;
    const absDiff = Math.abs(diff);
    totalScore += Math.max(0, 100 - absDiff * 1.8);

    let verdict: SetupFeedback['notes'][number]['verdict'] = 'OPTIMAL';
    let message = `${driver.code}: "Spot on — ${item.label.toLowerCase()} feels planted on entry and apex."`;
    if (absDiff <= 4) {
      verdict = 'OPTIMAL';
    } else if (absDiff <= 10) {
      verdict = 'CLOSE';
      message =
        diff < 0
          ? `${driver.code}: "Very close, could take a touch more ${item.label.toLowerCase()}."`
          : `${driver.code}: "Nearly there, slightly less ${item.label.toLowerCase()} would help rotation."`;
    } else if (diff < 0) {
      verdict = 'ADJUST_LOW';
      message = `${driver.code}: "Struggling with balance — needs noticeably higher ${item.label.toLowerCase()}."`;
    } else {
      verdict = 'ADJUST_HIGH';
      message = `${driver.code}: "Too aggressive here — back off ${item.label.toLowerCase()} for stability."`;
    }

    return {
      parameter: item.key,
      label: item.label,
      verdict,
      message,
      targetRange: [Math.max(0, target - bandHalfWidth), Math.min(100, target + bandHalfWidth)] as [number, number],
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

/** One-click Auto-Setup by Race Engineer tailored to driver target */
export function computeAutoSetup(
  circuit: Circuit,
  engineer: StaffMember | undefined,
  driver?: Driver
): { setup: SetupValues; expectedConfidencePct: number } {
  const skill = engineer ? (engineer.rating * 0.6 + engineer.driverAffinity * 0.4) : 72;
  const maxError = Math.max(3, Math.round((100 - skill) * 0.35));
  const ideal = getDriverIdealSetupTarget(circuit, driver);
  const clamp = (v: number) => Math.max(0, Math.min(100, Math.round(v)));
  const setup: SetupValues = {
    frontWing: clamp(ideal.frontWing + (maxError % 2 === 0 ? maxError : -maxError)),
    rearWing: clamp(ideal.rearWing - Math.floor(maxError * 0.8)),
    antiRoll: clamp(ideal.antiRoll + Math.floor(maxError * 0.6)),
    camber: clamp(ideal.camber - Math.floor(maxError * 0.5)),
    toeOut: clamp(ideal.toeOut + Math.floor(maxError * 0.7)),
  };
  const expectedConfidencePct = Math.min(94, Math.max(72, Math.round(96 - maxError * 1.4)));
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
  return Math.min(110, Math.ceil(laps * BASE_FUEL_BURN_KG_PER_LAP + 1.2));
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

export function evaluateStrategyPlan(
  stints: PlannedStint[],
  raceLaps: number,
  circuit: Circuit,
  team?: Team,
  driver?: Driver,
  wearMultiplier = 1.0
): {
  predictedRaceTimeSec: number;
  stopsCount: number;
  stintEvaluations: { stint: PlannedStint; laps: number; endWearPct: number; hitsCliff: boolean }[];
  cliffWarning: boolean;
  twoCompoundsValid: boolean;
} {
  let totalTime = 0;
  let cliffWarning = false;
  const stintEvaluations = stints.map((stint, idx) => {
    const laps = Math.max(1, stint.endLap - stint.startLap + 1);
    const life = estimateTyreLife(stint.compound, 100, 'STANDARD', circuit, team, driver, undefined, wearMultiplier);
    const endWearPct = Math.max(0, Number((100 - laps * life.wearPerLapPct).toFixed(0)));
    const hitsCliff = endWearPct < 30;
    if (hitsCliff) cliffWarning = true;
    const avgWear = (100 + endWearPct) / 2;
    const avgPaceDelta = computeTyrePaceDeltaSec(stint.compound, avgWear, TYRE_SPECS[stint.compound].optimalMinC + 8, 0);
    totalTime += laps * (circuit.baseLapTimeSec + 2.4 + avgPaceDelta);
    if (idx > 0) {
      totalTime += circuit.pitLaneLossSec + 2.6;
    }
    return { stint, laps, endWearPct, hitsCliff };
  });
  const dryCompounds = new Set(stints.map((s) => s.compound).filter((c) => c === 'SOFT' || c === 'MEDIUM' || c === 'HARD'));
  const twoCompoundsValid = dryCompounds.size >= 2 || stints.some((s) => s.compound === 'INTER' || s.compound === 'WET');
  return {
    predictedRaceTimeSec: Number(totalTime.toFixed(1)),
    stopsCount: Math.max(0, stints.length - 1),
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
  wearMultiplier = 1.0
): StrategyPreset[] {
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
  } else {
    const p1Med = Math.max(8, Math.round(raceLaps * 0.48));
    const p1Soft = Math.max(6, Math.round(raceLaps * 0.34));
    const p2S1 = Math.max(6, Math.round(raceLaps * 0.31));
    const p2S2 = Math.max(p2S1 + 6, Math.round(raceLaps * 0.65));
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
    const evalRes = evaluateStrategyPlan(c.stints, raceLaps, circuit, team, driver, wearMultiplier);
    return {
      ...c,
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
  rng: () => number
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
  const setupConf =
    team.isPlayer
      ? drv.seatIndex === 1
        ? weekend.car1SetupConfidencePct
        : weekend.car2SetupConfidencePct
      : 82 + rng() * 12;

  const riskOffset = team.isPlayer ? (riskDial === 'MAXIMUM' ? -0.28 : riskDial === 'SAFE' ? 0.16 : 0) : 0;
  const mistake = team.isPlayer && riskDial === 'MAXIMUM' && rng() < 0.14 ? 0.85 : 0;
  const compSpec = TYRE_SPECS[compound];
  const compoundOffset =
    weekend.weatherCondition === 'DRY'
      ? compSpec.gripBonusSec - TYRE_SPECS.SOFT.gripBonusSec // Soft = 0, Medium = +0.78, Hard = +1.36
      : 0;
  const wetPenalty =
    weekend.weatherCondition === 'WET'
      ? (compound === 'WET' ? 9.2 : compound === 'INTER' ? 11.4 : 16.5) - (drv.attributes.adaptability / 100) * 1.4
      : weekend.weatherCondition === 'DAMP'
        ? (compound === 'INTER' ? 3.5 : compound === 'WET' ? 5.2 : 6.9) - (drv.attributes.adaptability / 100) * 0.7
        : compound === 'INTER' || compound === 'WET'
          ? 3.8
          : 0;

  const perfGain = (carPace - 78) * 0.12 + (drvSkill - 80) * 0.055 + (setupConf - 75) * 0.018;
  const noise = (rng() - 0.5) * 0.24;
  return Number((circuit.baseLapTimeSec - perfGain - trackEvoBonus + compoundOffset + wetPenalty + riskOffset + mistake + noise).toFixed(3));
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

/** Enter Interactive Knockout Qualifying (Q1 -> Q2 -> Q3) with blank times ready for pit-wall control */
export function initializeQualifyingSession(
  teams: Team[],
  drivers: Driver[],
  weekend: RaceWeekendState
): void {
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
      gridPosition: idx + 1,
      gridPenaltyPlaces: gridPenalty,
      eliminatedIn: null,
    };
  });

  weekend.qualifyingSession = {
    stage: 'Q1',
    riskCar1: 'BALANCED',
    riskCar2: 'BALANCED',
    compoundCar1: defaultComp,
    compoundCar2: defaultComp,
    car1RunsInStage: 0,
    car2RunsInStage: 0,
    aiSimulatedStages: [],
    log: ['Q1 Green Flag! Top 15 advance to Q2. Send Car 1 and Car 2 out for flying laps.'],
  };
}

/** Run Flying Lap(s) for Player Cars and/or AI Field in current Qualifying Stage */
export function runQualifyingStageAttempt(
  teams: Team[],
  drivers: Driver[],
  circuit: Circuit,
  weekend: RaceWeekendState,
  tuning: TuningConfig,
  mentalityMult: number,
  seed: number,
  options: { runCar1?: boolean; runCar2?: boolean; runAi?: boolean }
): void {
  if (!weekend.qualifyingSession || weekend.qualifyingSession.stage === 'FINISHED' || weekend.qualifyingSession.stage === 'NOT_STARTED') {
    initializeQualifyingSession(teams, drivers, weekend);
  }
  const qs = weekend.qualifyingSession!;
  const stage = qs.stage as 'Q1' | 'Q2' | 'Q3';
  const stageNum = stage === 'Q1' ? 1 : stage === 'Q2' ? 2 : 3;
  const rng = createSeededRng(seed + weekend.roundIndex * 97 + stageNum * 31 + qs.car1RunsInStage * 7 + qs.car2RunsInStage * 11);

  const stageCompoundDefault: TyreCompound =
    weekend.weatherCondition === 'WET' ? 'WET' : weekend.weatherCondition === 'DAMP' ? 'INTER' : 'SOFT';

  // Populate AI field laps once per stage
  if ((options.runAi ?? true) && !qs.aiSimulatedStages.includes(stage)) {
    qs.aiSimulatedStages.push(stage);
    weekend.qualifyingResults.forEach((row) => {
      if (row.isPlayer || row.eliminatedIn !== null) return;
      const drv = drivers.find((d) => d.id === row.driverId);
      if (!drv) return;
      const evo = stage === 'Q1' ? 0.0 : stage === 'Q2' ? 0.25 : 0.48;
      const lap = calcQualifyingSingleLap(drv, teams, circuit, weekend, tuning, mentalityMult, 'BALANCED', stageCompoundDefault, evo, rng);
      if (stage === 'Q1') row.q1Time = lap;
      else if (stage === 'Q2') row.q2Time = lap;
      else row.q3Time = lap;
    });
  }

  // Player Cars Run
  ([1, 2] as const).forEach((slot) => {
    const shouldRun = slot === 1 ? options.runCar1 : options.runCar2;
    if (!shouldRun) return;
    const drv = drivers.find((d) => d.teamId === teams.find((t) => t.isPlayer)?.id && d.contractType === 'MAIN' && d.seatIndex === slot);
    if (!drv) return;
    const row = weekend.qualifyingResults.find((r) => r.driverId === drv.id);
    if (!row || row.eliminatedIn !== null) return;

    const runIdx = slot === 1 ? ++qs.car1RunsInStage : ++qs.car2RunsInStage;
    const risk = slot === 1 ? qs.riskCar1 : qs.riskCar2;
    const comp = slot === 1 ? qs.compoundCar1 : qs.compoundCar2;
    const stageEvo = (stage === 'Q1' ? 0.0 : stage === 'Q2' ? 0.25 : 0.48) + Math.min(0.24, (runIdx - 1) * 0.14);
    const lap = calcQualifyingSingleLap(drv, teams, circuit, weekend, tuning, mentalityMult, risk, comp, stageEvo, rng);

    const prevTime = stage === 'Q1' ? row.q1Time : stage === 'Q2' ? row.q2Time : row.q3Time;
    const improved = prevTime === null || lap < prevTime;
    if (improved) {
      if (stage === 'Q1') row.q1Time = lap;
      else if (stage === 'Q2') row.q2Time = lap;
      else row.q3Time = lap;
    }

    // Wear 1 tyre set lightly for qualifying run
    const sets = slot === 1 ? weekend.car1Tyres : weekend.car2Tyres;
    const set = sets.find((s) => s.compound === comp && s.conditionPct === 100) ?? sets.find((s) => s.compound === comp);
    if (set) {
      set.lapsUsed += 3;
      set.conditionPct = Math.max(70, set.conditionPct - 8);
      set.usedInSession = stage;
    }

    qs.log.unshift(`${stage} Run #${runIdx}: ${drv.code} clocks ${lap.toFixed(3)}s on ${TYRE_SPECS[comp].label} (${risk})${improved ? ' — Personal Best!' : ''}`);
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

  // Ensure AI cars have set times for current stage before closing it
  runQualifyingStageAttempt(teams, drivers, circuit, weekend, tuning, mentalityMult, seed, { runAi: true });

  const rows = weekend.qualifyingResults;
  if (qs.stage === 'Q1') {
    const active = rows.filter((r) => r.eliminatedIn === null).sort((a, b) => (a.q1Time ?? 9999) - (b.q1Time ?? 9999));
    const q1Cutoff = Math.min(15, Math.max(10, active.length - 5));
    active.forEach((r, idx) => {
      if (idx >= q1Cutoff) r.eliminatedIn = 'Q1';
    });
    qs.stage = 'Q2';
    qs.car1RunsInStage = 0;
    qs.car2RunsInStage = 0;
    qs.log.unshift(`Q1 Complete! Top ${q1Cutoff} advance to Q2 Shootout.`);
  } else if (qs.stage === 'Q2') {
    const active = rows.filter((r) => r.eliminatedIn === null).sort((a, b) => (a.q2Time ?? 9999) - (b.q2Time ?? 9999));
    const q2Cutoff = Math.min(10, Math.max(6, active.length - 5));
    active.forEach((r, idx) => {
      if (idx >= q2Cutoff) r.eliminatedIn = 'Q2';
    });
    qs.stage = 'Q3';
    qs.car1RunsInStage = 0;
    qs.car2RunsInStage = 0;
    qs.log.unshift(`Q2 Complete! Top ${q2Cutoff} advance to Q3 Pole Shootout.`);
  } else if (qs.stage === 'Q3') {
    qs.stage = 'FINISHED';
    const pole = [...rows].sort((a, b) => (a.q3Time ?? 9999) - (b.q3Time ?? 9999))[0];
    qs.log.unshift(`Q3 Checkered Flag! ${pole?.driverName ?? 'Pole Sitter'} takes Pole Position!`);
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

/** Initialize live race grid from qualifying order */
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

    const aiPreset = q.gridPosition % 2 === 1 ? presets[0] : (presets[1] ?? presets[0]);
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
      ? (resolvedStints[0]?.compound ?? (carSlot === 1 ? startingCompound1 : startingCompound2))
      : (aiPreset.stints[0]?.compound ?? defaultCompound);
    const startFuel = isPlayer ? (carSlot === 1 ? fuelKg1 : fuelKg2) : baseFuelKg;
    const firstPitLap = resolvedStints.length > 1 ? resolvedStints[0].endLap : null;
    const firstNextCompound = resolvedStints.length > 1 ? resolvedStints[1].compound : startCompound === 'HARD' ? 'MEDIUM' : 'HARD';
    const initialForecast = calculateRaceFuelForecast(startFuel, 'BALANCED', raceLaps, false);

    const gridStagger = (q.gridPosition - 1) * 0.008;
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
      splineProgress: 0.99 - gridStagger,
      totalDistance: 0.99 - gridStagger,
      speedKph: 0,
      lastLapTimeSec: null,
      bestLapTimeSec: null,
      currentSectorTimes: [null, null, null],
      gapToLeaderSec: (q.gridPosition - 1) * 0.28,
      intervalSec: q.gridPosition === 1 ? 0 : 0.28,
      tyreCompound: startCompound,
      tyreWearPct: 100,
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
      pitRequestedCompound: firstNextCompound,
      plannedStints: resolvedStints,
      currentStintIndex: 0,
      inPitLane: false,
      pitTimerSec: 0,
      penaltySeconds: 0,
      status: 'RACING',
      stintHistory: [{ compound: startCompound, startLap: 1, endLap: 1 }],
      lapTimesHistory: [],
    };
  });

  // Sort strictly by position 1..N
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
    cars,
    events: [
      {
        id: 'ev_formation',
        lap: 1,
        timeSec: 0,
        type: 'FLAG',
        text: options?.startPaused
          ? `Grid Ready at ${circuit.name} (${totalCars} cars). Configure opening Pace, Fuel & ERS modes, then press Resume.`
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

/** Deterministic 20 Hz step advance (takes dtSec e.g. 0.05 * speedMultiplier) */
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

  // Flag timer countdown (SC / VSC / YELLOW)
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
    if (car.lap - lastLap < 15) return; // Strict 15-lap cooldown!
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

  // Sort current active cars by totalDistance for gap/dirty-air/DRS evaluation
  const activeCars = live.cars
    .filter((c) => c.status === 'RACING' || c.status === 'PITTING')
    .sort((a, b) => b.totalDistance - a.totalDistance);

  const leaderDist = activeCars[0]?.totalDistance ?? 1;
  const avgBaseLap = circuit.baseLapTimeSec + 3.2; // race fuel lap baseline

  activeCars.forEach((car, idx) => {
    const carAhead = idx > 0 ? activeCars[idx - 1] : null;
    const distGap = carAhead ? Math.max(0, carAhead.totalDistance - car.totalDistance) : 99;
    const timeGapAhead = carAhead ? distGap * avgBaseLap : 99;
    car.intervalSec = carAhead ? Number(timeGapAhead.toFixed(2)) : 0;
    car.gapToLeaderSec = Number(((leaderDist - car.totalDistance) * avgBaseLap).toFixed(2));

    const team = teams.find((t) => t.id === car.teamId)!;
    const driver = drivers.find((d) => d.id === car.driverId)!;
    const ptSpec = POWERTRAIN_SUPPLIERS.find((p) => p.id === team.powertrainId);
    const ptPowerBonus = ptSpec ? ptSpec.power : 84;

    // Handle Pit Lane servicing
    if (car.inPitLane) {
      car.pitTimerSec -= dtSec;
      car.speedKph = 80;
      if (car.pitTimerSec <= 0) {
        car.inPitLane = false;
        car.status = 'RACING';
        car.pitStops += 1;
        const oldCompound = car.tyreCompound;
        car.tyreCompound = car.pitRequestedCompound;
        car.tyreWearPct = 100;
        car.tyreSurfaceTempC = 76;
        car.tyreCarcassTempC = 74;

        // Advance multi-stint strategy schedule if another stop remains
        const nextIdx = (car.currentStintIndex ?? 0) + 1;
        car.currentStintIndex = nextIdx;
        if (car.plannedStints && nextIdx < car.plannedStints.length - 1) {
          car.pitPlannedLap = car.plannedStints[nextIdx].endLap;
          car.pitRequestedCompound = car.plannedStints[nextIdx + 1].compound;
        } else {
          car.pitPlannedLap = null;
        }

        car.stintHistory[car.stintHistory.length - 1].endLap = car.lap;
        car.stintHistory.push({ compound: car.tyreCompound, startLap: car.lap, endLap: car.lap });
        live.events.unshift({
          id: `ev_pit_${car.carId}_${car.lap}_${car.pitStops}`,
          lap: car.lap,
          timeSec: live.simTimeSec,
          type: 'PIT',
          carId: car.carId,
          text: `Lap ${car.lap}: ${car.driverCode} boxes (${oldCompound} -> ${car.tyreCompound}). Clean release.`,
        });
      }
      return;
    }

    // Pit Wall AI / AI Strategy Controller
    if (!car.isPlayer || car.pitWallAiEnabled) {
      const spec = TYRE_SPECS[car.tyreCompound];
      // Thermal window auto-management
      if (car.tyreCarcassTempC > spec.overheatThresholdC - 2 && car.paceMode !== 'CONSERVE') {
        const prev = car.paceMode;
        car.paceMode = 'LIGHT';
        if (car.isPlayer && prev !== 'LIGHT') {
          live.pitWallAiLogs.unshift(`Lap ${car.lap} (${car.driverCode}): Light Pace to cool carcass below ${spec.overheatThresholdC}°C.`);
        }
      } else if (car.tyreCarcassTempC < spec.optimalMinC && car.paceMode !== 'AGGRESSIVE') {
        car.paceMode = 'AGGRESSIVE';
      } else if (car.tyreCarcassTempC >= spec.optimalMinC && car.tyreCarcassTempC <= spec.optimalMaxC) {
        if (!car.isPlayer && difficultyAI !== 'EASY' && car.intervalSec < 1.2) {
          car.paceMode = 'AGGRESSIVE';
          car.ersMode = car.ersChargePct > 25 ? 'DEPLOY' : 'NEUTRAL';
        } else {
          car.paceMode = 'STANDARD';
        }
      }

      // Auto Pit Box trigger (robust at all dtSec steps including 2.5s Sim to Finish)
      const needsWetSwap =
        (weekend.trackWaterDepthMm > 0.9 && (car.tyreCompound === 'SOFT' || car.tyreCompound === 'MEDIUM' || car.tyreCompound === 'HARD')) ||
        (weekend.trackWaterDepthMm > 2.3 && car.tyreCompound !== 'WET') ||
        (weekend.trackWaterDepthMm < 0.35 && (car.tyreCompound === 'INTER' || car.tyreCompound === 'WET'));

      const wearCritical = car.tyreWearPct <= 34 && car.lap < live.totalLaps - 3;
      const plannedTrigger = car.pitPlannedLap !== null && car.lap >= car.pitPlannedLap && car.lap < live.totalLaps - 1;
      const inPitEntryZone = car.splineProgress >= 0.90 || (plannedTrigger && car.lap > (car.pitPlannedLap ?? 999));

      if ((needsWetSwap || wearCritical || plannedTrigger) && inPitEntryZone) {
        if (needsWetSwap) {
          if (weekend.trackWaterDepthMm > 2.2) car.pitRequestedCompound = 'WET';
          else if (weekend.trackWaterDepthMm > 0.7) car.pitRequestedCompound = 'INTER';
          else if (live.totalLaps - car.lap < 18) car.pitRequestedCompound = 'SOFT';
          else if (car.tyreCompound === 'MEDIUM') car.pitRequestedCompound = 'HARD';
          else car.pitRequestedCompound = 'MEDIUM';
        } else if (wearCritical && !plannedTrigger) {
          if (live.totalLaps - car.lap < 16) car.pitRequestedCompound = 'SOFT';
          else if (car.tyreCompound === 'MEDIUM') car.pitRequestedCompound = 'HARD';
          else car.pitRequestedCompound = 'MEDIUM';
        }

        if (car.isPlayer && car.pitWallAiEnabled) {
          live.pitWallAiLogs.unshift(`Lap ${car.lap} (${car.driverCode}): Pit Wall AI called Box for ${car.pitRequestedCompound}.`);
        }
        triggerCarPitEntry(car, circuit, team, rng);
        return;
      }
    }

    // Player Manual / Pre-Planned Pit Trigger at pit entry window (never skips even at 2.5s Sim to Finish ticks)
    if (
      car.isPlayer &&
      !car.pitWallAiEnabled &&
      car.pitPlannedLap !== null &&
      car.lap < live.totalLaps &&
      ((car.lap === car.pitPlannedLap && car.splineProgress >= 0.90) || car.lap > car.pitPlannedLap)
    ) {
      triggerCarPitEntry(car, circuit, team, rng);
      return;
    }

    // Dirty Air & DRS Calculations
    car.dirtyAirLossPct = computeDirtyAirLossPct(timeGapAhead, team.carStats.dirtyAirTolerance);
    const inDrsZone = circuit.drsZones.some(([s, e]) => car.splineProgress >= s && car.splineProgress <= e);
    car.inDrsRange = car.lap > 1 && live.flagState === 'GREEN' && timeGapAhead > 0 && timeGapAhead < 1.0;
    car.drsActive = car.inDrsRange && inDrsZone;

    // Pace & Fuel & ERS Contributions
    const paceCfg = PACE_MODE_MODIFIERS[car.paceMode];
    const fuelCfg = FUEL_MODE_MODIFIERS[car.fuelMode];
    const fuelMassSec = computeFuelMassPenaltySec(car.fuelRemainingKg, tuning);
    const tyreDeltaSec = computeTyrePaceDeltaSec(car.tyreCompound, car.tyreWearPct, car.tyreCarcassTempC, weekend.trackWaterDepthMm);

    // ERS (4.0 MJ max capacity; max 2.0 MJ/lap harvest; max 4.0 MJ/lap deploy)
    let ersLapDeltaSec = 0;
    const lapFraction = dtSec / avgBaseLap;
    if (car.ersMode === 'DEPLOY' && car.ersChargePct > 2 && car.ersDeployedThisLapMj < 4.0) {
      const deployMj = Math.min(4.0 - car.ersDeployedThisLapMj, 4.0 * lapFraction * (car.battleAssist && timeGapAhead < 0.8 ? 1.2 : 1.0));
      car.ersDeployedThisLapMj += deployMj;
      car.ersChargePct = Math.max(0, car.ersChargePct - (deployMj / 4.0) * 100);
      ersLapDeltaSec = -0.35 * (tuning.ers_deploy_kw / 100);
    } else if (car.ersMode === 'HARVEST' && car.ersHarvestedThisLapMj < 2.0) {
      const harvMj = Math.min(2.0 - car.ersHarvestedThisLapMj, 2.2 * lapFraction);
      car.ersHarvestedThisLapMj += harvMj;
      car.ersChargePct = Math.min(100, car.ersChargePct + (harvMj / 4.0) * 100);
      ersLapDeltaSec = 0.22;
    } else if (car.ersMode === 'TOP_UP' && car.ersChargePct < 95 && car.ersHarvestedThisLapMj < 2.0) {
      const harvMj = Math.min(2.0 - car.ersHarvestedThisLapMj, 1.4 * lapFraction);
      car.ersHarvestedThisLapMj += harvMj;
      car.ersChargePct = Math.min(100, car.ersChargePct + (harvMj / 4.0) * 100);
      ersLapDeltaSec = 0.1;
    } else {
      const harvMj = Math.min(2.0 - car.ersHarvestedThisLapMj, 0.8 * lapFraction);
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
    const perfGapSec = (82 - carPerformance) * 0.11 + (82 - drvSkill) * 0.05;

    const drsBonusSec = car.drsActive ? -0.36 * (team.carStats.drsEffectiveness / 82) : 0;
    const dirtyAirSec = (car.dirtyAirLossPct / 100) * 1.15;
    const cleanAirOrderSec = car.orders.cleanAir ? 0.18 : 0;
    const flagPaceMult =
      live.flagState === 'SAFETY_CAR' ? 1.42 : live.flagState === 'VSC' ? 1.32 : live.flagState === 'YELLOW' ? 1.08 : 1.0;

    const theoreticalLapTimeSec =
      (avgBaseLap +
        perfGapSec +
        tyreDeltaSec +
        fuelMassSec +
        paceCfg.lapDeltaSec +
        fuelCfg.lapDeltaSec +
        ersLapDeltaSec +
        drsBonusSec +
        dirtyAirSec +
        cleanAirOrderSec) *
      flagPaceMult;

    // Advance spline progress
    const dProgress = dtSec / Math.max(45, theoreticalLapTimeSec);
    const prevProgress = car.splineProgress;
    car.splineProgress += dProgress;
    car.totalDistance += dProgress;
    car.speedKph = Math.round((circuit.lapLengthKm / (theoreticalLapTimeSec / 3600)) * (0.94 + rng() * 0.12));

    // Tyre Wear & Thermal Update
    const spec = TYRE_SPECS[car.tyreCompound];
    const stressMult = circuit.tyreStress === 'HIGH' ? 1.18 : circuit.tyreStress === 'LOW' ? 0.84 : 1.0;
    const preservationFactor = 1.15 - (team.carStats.tyrePreservation / 100) * 0.32 - (driver.attributes.smoothness / 100) * 0.15;
    const thermalOverheatMult = car.tyreCarcassTempC > spec.overheatThresholdC ? 1.55 : 1.0;
    const wearDrop =
      spec.baseWearPerLap *
      paceCfg.wearMult *
      stressMult *
      preservationFactor *
      thermalOverheatMult *
      tuning.tyre_wear_multiplier *
      dProgress;
    car.tyreWearPct = Math.max(0, Number((car.tyreWearPct - wearDrop).toFixed(2)));

    // Thermal target temperature
    const targetTempC =
      (spec.optimalMinC + spec.optimalMaxC) * 0.5 +
      paceCfg.tempOffsetC +
      (car.orders.cleanAir ? -3.5 : 0) +
      (car.dirtyAirLossPct > 12 ? 3.5 : 0) +
      (weekend.trackTempC - 30) * 0.25 -
      weekend.trackWaterDepthMm * 5.0;
    car.tyreSurfaceTempC = Number((car.tyreSurfaceTempC + (targetTempC - car.tyreSurfaceTempC) * 0.18 * dtSec).toFixed(1));
    car.tyreCarcassTempC = Number((car.tyreCarcassTempC + (car.tyreSurfaceTempC - car.tyreCarcassTempC) * 0.09 * dtSec).toFixed(1));

    // Fuel consumption & reactive fuelTargetDeltaLaps
    const lapsRemainingBefore = Math.max(0, live.totalLaps - car.lap + (1 - (car.splineProgress % 1)));
    const preBurnForecast = calculateRaceFuelForecast(car.fuelRemainingKg, car.fuelMode, lapsRemainingBefore, car.orders.cleanAir);
    car.fuelRemainingKg = Math.max(0, Number((car.fuelRemainingKg - preBurnForecast.burnPerLapKg * dProgress).toFixed(2)));
    const postBurnForecast = calculateRaceFuelForecast(car.fuelRemainingKg, car.fuelMode, lapsRemainingBefore, car.orders.cleanAir);
    car.fuelTargetDeltaLaps = postBurnForecast.projectedDeltaLaps;

    if (car.fuelRemainingKg <= 0.01 && (car.lap < live.totalLaps || car.splineProgress < 0.98)) {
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

    // Telemetry-verified Radio Messages (15-lap cooldown enforced inside pushRadio!)
    if (car.isPlayer) {
      if (car.tyreCarcassTempC > spec.overheatThresholdC + 2) {
        pushRadio(car, 'DRIVER', 'TYRE_HOT', `Tyre carcass is overheating (${Math.round(car.tyreCarcassTempC)}°C)! Grip is falling off in sector 2.`);
      } else if (car.tyreWearPct < 30) {
        pushRadio(car, 'DRIVER', 'TYRE_CLIFF', `These ${spec.label}s have hit the cliff (${Math.round(car.tyreWearPct)}%). Recommend boxing soon.`);
      } else if (car.fuelTargetDeltaLaps < -0.7) {
        pushRadio(car, 'ENGINEER', 'FUEL_WARN', `${car.driverCode}, fuel delta is ${car.fuelTargetDeltaLaps} laps. Lift & coast or switch Fuel Conserve.`);
      } else if (car.inDrsRange && timeGapAhead < 0.7 && car.lap > 3) {
        pushRadio(car, 'DRIVER', 'DRS_ATTACK', `Closing fast on ${carAhead?.driverCode}! Give me Deploy if you want the overtake.`);
      }
    }

    // Lap completion check
    if (car.splineProgress >= 1.0) {
      const overshootFraction = car.splineProgress - 1.0;
      car.splineProgress -= 1.0;
      const recordedLap = Number(theoreticalLapTimeSec.toFixed(3));
      car.lastLapTimeSec = recordedLap;
      if (car.bestLapTimeSec === null || recordedLap < car.bestLapTimeSec) {
        car.bestLapTimeSec = recordedLap;
      }
      car.lapTimesHistory.push(recordedLap);
      car.ersDeployedThisLapMj = 0;
      car.ersHarvestedThisLapMj = 0;

      if (car.lap >= live.totalLaps) {
        car.status = 'FINISHED';
        car.finishTimeSec = live.simTimeSec - overshootFraction * theoreticalLapTimeSec;
        car.stintHistory[car.stintHistory.length - 1].endLap = car.lap;
        if (!live.cars.some((other) => other.status === 'FINISHED' && other.carId !== car.carId)) {
          live.events.unshift({
            id: `ev_win_${car.carId}`,
            lap: car.lap,
            timeSec: live.simTimeSec,
            type: 'FINISH',
            carId: car.carId,
            text: `CHECKERED FLAG! ${car.driverName} (${car.teamCode}) wins at ${circuit.name}!`,
          });
        }
      } else {
        car.lap += 1;
        if (car.lap > live.currentLap) {
          live.currentLap = car.lap;
        }
      }
    }

    // Random mechanical failure / incident probability scaled by chaosMult & powertrain durability
    if (car.lap > 2 && live.flagState === 'GREEN' && rng() < 0.00018 * chaosMult * tuning.incident_chaos_multiplier * dtSec) {
      const incidentRoll = rng();
      if (incidentRoll < 0.32) {
        car.status = 'DNF';
        car.dnfReason = rng() < 0.5 ? 'Power Unit Thermal Failure' : 'Hydraulic Pressure Loss';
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

    // Overtake check when directly behind another car under Green Flag
    if (
      carAhead &&
      carAhead.status === 'RACING' &&
      live.flagState === 'GREEN' &&
      !car.orders.holdPosition &&
      !(car.orders.dontFightTeammate && carAhead.teamId === car.teamId) &&
      car.totalDistance > carAhead.totalDistance - 0.002 &&
      prevProgress < 0.99
    ) {
      const circuitPassScale =
        circuit.overtakeDifficulty === 'EASY' ? 1.25 : circuit.overtakeDifficulty === 'HARD' ? 0.58 : 1.0;
      const paceEdge = car.drsActive ? 0.35 : 0.08;
      const skillEdge = (driver.attributes.overtaking - 75) * 0.01;
      const passChance = Math.min(0.85, (0.28 + paceEdge + skillEdge) * circuitPassScale * tuning.overtake_probability_scale);
      if (rng() > passChance && !carAhead.inPitLane) {
        const pushBack = 0.0035;
        car.totalDistance = Math.max(0, carAhead.totalDistance - pushBack);
        car.splineProgress = car.totalDistance % 1;
      }
    }
  });

  // Update positions deterministically (Finished cars sorted by exact finishTimeSec, Racing cars by totalDistance)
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
  [...finished, ...racing, ...dnfs].forEach((c, idx) => {
    const newPos = idx + 1;
    const oldPos = prevPositions.get(c.carId) ?? newPos;
    c.position = newPos;
    if (newPos < oldPos && c.status === 'RACING' && live.flagState === 'GREEN' && c.lap > 1 && idx < 12) {
      const passedCar = [...finished, ...racing, ...dnfs][idx + 1];
      if (passedCar && !passedCar.inPitLane && passedCar.status === 'RACING') {
        live.events.unshift({
          id: `ev_pass_${c.carId}_${c.lap}_${newPos}`,
          lap: c.lap,
          timeSec: live.simTimeSec,
          type: 'OVERTAKE',
          carId: c.carId,
          text: `Lap ${car.lapShort(c.lap)}: ${c.driverCode} overtakes ${passedCar.driverCode} for P${newPos}!`,
        });
      }
    }
  });

  if (live.events.length > 45) live.events.length = 45;

  // TV Broadcast Director scoring (highest battle/action value)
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

  // Race Complete check
  const stillRacing = live.cars.some((c) => c.status === 'RACING' || c.status === 'PITTING');
  if (!stillRacing) {
    live.isRunning = false;
  }
}

const car = {
  lapShort: (lap: number) => lap,
};

function triggerCarPitEntry(car: LiveCarState, circuit: Circuit, team: Team, rng: () => number): void {
  car.inPitLane = true;
  car.status = 'PITTING';
  const fatiguePenalty = team.pitCrewFatiguePct > 70 ? 0.65 + rng() * 1.1 : 0;
  const crewSpeed = 2.65 - (team.pitCrewRating - 75) * 0.025 + fatiguePenalty;
  car.pitTimerSec = Math.max(4.5, circuit.pitLaneLossSec * 0.25 + crewSpeed);
}

/** Fast-forward / Staff-Simulated Race using exact same physics ticks (even if currently paused) */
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
  let safetyCounter = 0;
  while (live.isRunning && safetyCounter < 4500) {
    stepLiveRaceTick(live, weekend, circuit, teams, drivers, tuning, difficultyAI, chaosMult, mentalityMult, 2.5, rng);
    safetyCounter++;
  }
  live.isRunning = false;
}
