import {
  Circuit,
  Driver,
  SetupFeedback,
  SetupValues,
  StaffMember,
  TuningConfig,
} from '../../types';
import { hashString } from './math';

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

/** Priority 1: Couple wing drag/downforce & balance directly into lap delta, top speed, and F/R axle bias */
export function computeSetupPhysicsImpact(
  setup: SetupValues,
  circuit: Circuit,
  confidencePct = 84
): {
  setupPaceDeltaSec: number;
  topSpeedOffsetKph: number;
  frontWearBias: number;
  rearWearBias: number;
  frontTempBiasC: number;
  rearTempBiasC: number;
  oversteerPct: number;
} {
  const balance = computeSetupBalanceSummary(setup);
  const wingAvg = (setup.frontWing + setup.rearWing) * 0.5;
  const targetWing = circuit.downforceDemand === 'LOW' ? 36 : circuit.downforceDemand === 'HIGH' ? 76 : 56;
  const wingMismatchPenalty = Math.abs(wingAvg - targetWing) * 0.013;

  const ideal = circuit.idealSetupTarget;
  const idealMeanDiff =
    (Math.abs(setup.frontWing - ideal.frontWing) +
      Math.abs(setup.rearWing - ideal.rearWing) +
      Math.abs(setup.antiRoll - ideal.antiRoll) +
      Math.abs(setup.camber - ideal.camber) +
      Math.abs(setup.toeOut - ideal.toeOut)) /
    5;

  const confDeltaSec = (84 - confidencePct) * 0.018;
  const setupPaceDeltaSec = Number(((idealMeanDiff * 0.014 + wingMismatchPenalty) - 0.32 + confDeltaSec).toFixed(3));
  const topSpeedOffsetKph = Number(((52 - wingAvg) * 0.16).toFixed(1));

  // Oversteer shifts load onto rear axle; understeer scrubs front tyres
  const axleDelta = (balance.oversteerPct - 50) * 0.005;
  const rearWearBias = Number(Math.max(0.84, Math.min(1.22, 1 + axleDelta)).toFixed(3));
  const frontWearBias = Number(Math.max(0.84, Math.min(1.22, 1 - axleDelta)).toFixed(3));
  const rearTempBiasC = Number(((balance.oversteerPct - 50) * 0.15).toFixed(1));
  const frontTempBiasC = Number((-(balance.oversteerPct - 50) * 0.15).toFixed(1));

  return {
    setupPaceDeltaSec,
    topSpeedOffsetKph,
    frontWearBias,
    rearWearBias,
    frontTempBiasC,
    rearTempBiasC,
    oversteerPct: balance.oversteerPct,
  };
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

    const h = hashString(`${circuit.id}_${driver.id}_${item.key}_${idx}`);
    const sign = h % 2 === 0 ? 1 : -1;
    const rawMag = Math.max(3, Math.round(halfWidth * (0.42 + ((h >> 3) % 30) / 100)));
    const skew = attempt <= 1 ? sign * rawMag : attempt === 2 ? sign * Math.max(1, Math.round(rawMag * 0.35)) : 0;

    const windowLow = Math.max(0, Math.min(target - 2, target - halfWidth + skew));
    const windowHigh = Math.min(100, Math.max(target + 2, target + halfWidth + skew));

    let verdict: SetupFeedback['notes'][number]['verdict'] = 'OPTIMAL';
    let hintDirection: 'IN_WINDOW' | 'HIGHER' | 'LOWER' = 'IN_WINDOW';
    let message = `${driver.code}: "Spot on — ${item.label.toLowerCase()} feels planted on entry and apex."`;

    if (absDiff <= 3) {
      verdict = 'OPTIMAL';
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

/** Engineer baseline Auto-Setup (~74-83% confidence so 2 practice stints unlock ~15-20% more confidence) */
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
