import {
  FUEL_MODE_MODIFIERS,
  PACE_MODE_MODIFIERS,
  PIRELLI_C_SPECS,
  RACE_PHYSICS_CONSTANTS,
  TYRE_SPECS,
} from '../../config';
import {
  Circuit,
  Driver,
  FuelMode,
  PaceMode,
  PirelliCompoundCode,
  Team,
  TuningConfig,
  TyreCompound,
  TyreSet,
} from '../../types';

export { TYRE_SPECS, PACE_MODE_MODIFIERS, FUEL_MODE_MODIFIERS, PIRELLI_C_SPECS };
export const BASE_FUEL_BURN_KG_PER_LAP = RACE_PHYSICS_CONSTANTS.BASE_FUEL_BURN_KG_PER_LAP;

export function getCircuitCompoundSpecs(
  circuit: Circuit | undefined,
  compound: TyreCompound
): {
  code?: PirelliCompoundCode;
  label: string;
  short: string;
  color: string;
  gripBonusSec: number;
  baseWearPerLap: number;
  optimalMinC: number;
  optimalMaxC: number;
  overheatThresholdC: number;
  warmupRateMult: number;
} {
  const base = TYRE_SPECS[compound];
  if (compound === 'INTER' || compound === 'WET') {
    return { ...base, warmupRateMult: 1.05 };
  }
  const alloc = circuit?.tyreAllocation ?? { hard: 'C2', medium: 'C3', soft: 'C4' };
  const code: PirelliCompoundCode = compound === 'HARD' ? alloc.hard : compound === 'MEDIUM' ? alloc.medium : alloc.soft;
  const cSpec = PIRELLI_C_SPECS[code];
  return {
    code,
    label: base.label,
    short: base.short,
    color: base.color,
    gripBonusSec: Number((base.gripBonusSec + cSpec.gripOffsetSec).toFixed(3)),
    baseWearPerLap: Number((base.baseWearPerLap * cSpec.wearMultiplier).toFixed(3)),
    optimalMinC: base.optimalMinC + cSpec.tempOffsetC,
    optimalMaxC: base.optimalMaxC + cSpec.tempOffsetC,
    overheatThresholdC: base.overheatThresholdC + cSpec.tempOffsetC,
    warmupRateMult: cSpec.warmupRateMult,
  };
}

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
  const spec = getCircuitCompoundSpecs(circuit, compound);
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
  const lapsToCliff = Number((Math.max(0, wearPct - RACE_PHYSICS_CONSTANTS.TYRE_CLIFF_PCT) / wearPerLapPct).toFixed(1));
  const wearSavePctVsStandard = Math.round((1 - paceCfg.wearMult) * 100);
  return {
    wearPerLapPct,
    lapsToZero,
    lapsToCliff,
    paceDeltaSec: paceCfg.lapDeltaSec,
    wearSavePctVsStandard,
  };
}

/** Non-linear tyre wear cliff (<20% sharp drop-off) & water crossover physics */
export function computeTyrePaceDeltaSec(
  compound: TyreCompound,
  wearPct: number,
  carcassTempC: number,
  waterDepthMm: number,
  circuit?: Circuit
): number {
  const spec = getCircuitCompoundSpecs(circuit, compound);
  let delta = spec.gripBonusSec;

  if (wearPct >= 25) {
    delta += ((100 - wearPct) / 75) * 1.15;
  } else if (wearPct >= 20) {
    const below25 = 25 - wearPct;
    delta += 1.15 + below25 * 0.13;
  } else {
    const below20 = 20 - Math.max(0, wearPct);
    delta += 1.80 + Math.pow(below20 / 3.8, 1.85) * 1.15;
  }

  if (carcassTempC < spec.optimalMinC) {
    delta += (spec.optimalMinC - carcassTempC) * 0.025;
  } else if (carcassTempC > spec.overheatThresholdC) {
    delta += (carcassTempC - spec.overheatThresholdC) * 0.045;
  }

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

export function computeFuelMassPenaltySec(fuelRemainingKg: number, tuning: TuningConfig): number {
  return Math.max(0, fuelRemainingKg) * tuning.fuel_mass_penalty_sec_per_kg;
}

export function computeDirtyAirLossPct(gapAheadSec: number, followerDirtyAirTolerance: number): number {
  if (gapAheadSec >= 1.5 || gapAheadSec <= 0) return 0;
  const norm = Math.max(0, 1.5 - gapAheadSec) / 1.3;
  const rawLoss = 0.28 * Math.pow(norm, 1.45) * 100;
  const tolFactor = 1.15 - (followerDirtyAirTolerance / 100) * 0.35;
  return Math.max(0, Math.min(32, Number((rawLoss * tolFactor).toFixed(1))));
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
