import { POWERTRAIN_SUPPLIERS } from '../../data/worldData';
import {
  AeroPartType,
  CareerState,
  CarPartUnit,
  DesignProject,
  PartWearWarning,
  Team,
  TuningConfig,
} from '../../types';
import { evaluateCostCapStatus } from './costCap';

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

/** Fit a warehouse part to Car 1 or Car 2 (moves cost from Excluded Warehouse -> Fitted Cost Cap!) */
export function fitPartToCar(team: Team, partId: string, carSlot: 1 | 2, tuning: TuningConfig): void {
  const target = team.partsInventory.find((p) => p.id === partId);
  if (!target) return;

  const existing = team.partsInventory.find((p) => p.partType === target.partType && p.fittedToCar === carSlot);
  if (existing) existing.fittedToCar = null;

  if (target.fittedToCar === null) {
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

/** Order standard-cost Advance Spare Batch (7-10 days lead time) */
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

  const latestSpec = [...team.partsInventory].filter((p) => p.partType === partType).sort((a, b) => b.iteration - a.iteration)[0];
  const daysTotal = isF2 ? 8 : 10;
  team.cashUsd -= totalCost;
  if (!isF2) team.costCap.excludedWarehouseSparesUsd += totalCost;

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
  const unitCost = isF2 ? 460_000 : 1_050_000;
  if (team.cashUsd < unitCost) {
    return { ok: false, error: `Insufficient cash ($${(unitCost / 1_000_000).toFixed(2)}M needed for Emergency Trackside ${partType.replace('_', ' ')}).` };
  }

  const latestSpec = [...team.partsInventory].filter((p) => p.partType === partType).sort((a, b) => b.iteration - a.iteration)[0];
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
  if (!isF2) team.costCap.excludedWarehouseSparesUsd += unitCost;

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
