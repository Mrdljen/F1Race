import {
  AeroPartType,
  CareerState,
  CarPartUnit,
  DesignProject,
  F1TransitionPrep,
  StaffMember,
  Team,
  TuningConfig,
} from '../../types';
import { evaluateCostCapStatus } from './costCap';

export function getFocusProfileKey(focusProfile: DesignProject['focusProfile']): string {
  return [
    focusProfile.lowSpeed,
    focusProfile.mediumSpeed,
    focusProfile.highSpeed,
    focusProfile.topSpeed,
    focusProfile.cooling,
    focusProfile.tyrePreservation,
  ].join('_');
}

/** Start a new Design / Research / Manufacture project with anti-meta diminishing returns & CFD correlation */
export function startCarPartProject(
  team: Team,
  staff: StaffMember[],
  params: {
    partType: AeroPartType;
    mode: 'DESIGN' | 'RESEARCH' | 'MANUFACTURE';
    pace: 'NORMAL' | 'INTENSE' | 'RUSHED';
    engineersAssigned: number;
    windTunnelHours: number;
    cfdUnits: number;
    weightReductionKg: number;
    focusProfile: DesignProject['focusProfile'];
    unitsToProduce: number;
    linkedPartId?: string;
    targetSeries?: 'GP2' | 'GP1';
    skipCostCap?: boolean;
    isAiAutonomous?: boolean;
  },
  tuning: TuningConfig
): { ok: boolean; error?: string; project?: DesignProject } {
  if (team.aeroFreezeDaysRemaining > 0 && params.mode !== 'MANUFACTURE') {
    return { ok: false, error: `Aerodynamic Design Freeze active (${team.aeroFreezeDaysRemaining} days remaining from Cost Cap sanction).` };
  }
  if (params.windTunnelHours > team.atrPool.windTunnelHoursRemaining || params.cfdUnits > team.atrPool.cfdUnitsRemaining) {
    return { ok: false, error: 'Requested ATR Wind Tunnel hours or CFD units exceed remaining 6-month allocation.' };
  }

  const paceCostMult = params.pace === 'INTENSE' ? 1.5 : params.pace === 'RUSHED' ? 2.0 : 1.0;
  const paceSpeedMult = params.pace === 'INTENSE' ? 0.75 : params.pace === 'RUSHED' ? 0.5 : 1.0;
  const baseDays = params.mode === 'MANUFACTURE' ? 14 : params.targetSeries === 'GP1' && team.tier === 'GP2' ? 16 : 24;
  const designCentre = team.facilities.find((f) => f.id === 'fac_design');
  const speedBoost = 1 + ((designCentre?.level ?? 1) - 1) * 0.08 + (params.engineersAssigned - 1) * 0.1;
  const daysTotal = Math.max(2, Math.round((baseDays * paceSpeedMult) / speedBoost));

  const baseScale = team.tier === 'GP2' ? 0.45 : 1.0;
  const baseCost = params.mode === 'MANUFACTURE' ? 480_000 * params.unitsToProduce : Math.round(1_150_000 * baseScale);
  const costUsd = Math.round(
    baseCost * paceCostMult +
      params.windTunnelHours * (team.tier === 'GP2' ? 8_000 : 18_000) +
      params.cfdUnits * (team.tier === 'GP2' ? 1_600 : 3_500)
  );

  if (team.cashUsd < costUsd) return { ok: false, error: 'Insufficient operating cash for this engineering order.' };

  team.lastDesignProfileByPart ??= {};
  const profileKey = getFocusProfileKey(params.focusProfile);
  const isRepeatedProfile = params.mode === 'DESIGN' && team.lastDesignProfileByPart[params.partType] === profileKey;
  const diminishingReturnPenalty = isRepeatedProfile ? tuning.slider_diminishing_return_pct : 0;

  const headAero = staff.find((s) => s.teamId === team.id && s.role === 'HEAD_OF_AERO');
  const wtFac = team.facilities.find((f) => f.id === 'fac_wind_tunnel');
  const atrBoost = (params.windTunnelHours * 0.06 + params.cfdUnits * 0.012) * (1 + ((wtFac?.level ?? 1) - 1) * 0.1);
  const staffBoost = ((headAero?.rating ?? 75) - 70) * 0.08;
  const rawGain = (1.4 + atrBoost + staffBoost + params.weightReductionKg * 0.75) * (1 - diminishingReturnPenalty) * tuning.expertise_growth_rate;

  const costCapImpactUsd = params.mode === 'MANUFACTURE' || params.skipCostCap ? 0 : costUsd;
  team.cashUsd -= costUsd;
  team.atrPool.windTunnelHoursRemaining -= params.windTunnelHours;
  team.atrPool.cfdUnitsRemaining -= params.cfdUnits;
  if (params.mode === 'DESIGN') team.lastDesignProfileByPart[params.partType] = profileKey;

  if (costCapImpactUsd > 0) {
    team.costCap.spentToDateUsd += costCapImpactUsd;
    team.costCap.committedForecastUsd += costCapImpactUsd;
    team.costCap.breakdown.designAndResearch += costUsd;
  } else if (params.mode === 'MANUFACTURE') {
    team.costCap.excludedWarehouseSparesUsd += costUsd;
  }

  const nextIter = team.partsInventory.filter((p) => p.partType === params.partType).reduce((m, p) => Math.max(m, p.iteration), 1) + 1;
  const project: DesignProject = {
    id: `proj_${Date.now()}_${Math.floor(Math.random() * 999)}`,
    partType: params.partType,
    specName:
      params.targetSeries === 'GP1' && team.tier === 'GP2'
        ? `F1 Next-Gen ${params.partType.replace('_', ' ')}`
        : `${params.partType.replace('_', ' ')} Spec ${nextIter}`,
    mode: params.mode,
    pace: params.pace,
    engineersAssigned: params.engineersAssigned,
    windTunnelHours: params.windTunnelHours,
    cfdUnits: params.cfdUnits,
    weightReductionKg: params.weightReductionKg,
    focusProfile: params.focusProfile,
    diminishingReturnPenalty,
    daysTotal,
    daysRemaining: daysTotal,
    costUsd,
    costCapImpactUsd,
    projectedGain: Number(rawGain.toFixed(2)),
    unitsToProduce: params.unitsToProduce,
    linkedPartId: params.linkedPartId,
    targetSeries: params.targetSeries ?? (team.tier === 'GP2' ? 'GP2' : 'GP1'),
    isAiAutonomous: params.isAiAutonomous,
  };

  team.activeProjects.push(project);
  if (!params.skipCostCap) evaluateCostCapStatus(team, tuning);
  return { ok: true, project };
}

export function startCareerProject(
  state: CareerState,
  params: {
    partType: AeroPartType;
    mode: 'DESIGN' | 'RESEARCH' | 'MANUFACTURE';
    pace: 'NORMAL' | 'INTENSE' | 'RUSHED';
    engineersAssigned: number;
    windTunnelHours: number;
    cfdUnits: number;
    weightReductionKg: number;
    focusProfile: DesignProject['focusProfile'];
    unitsToProduce: number;
    linkedPartId?: string;
  }
): { ok: boolean; error?: string; project?: DesignProject } {
  const team = state.teams.find((t) => t.id === state.playerTeamId)!;
  const isF2 = state.activeSeries === 'GP2';
  const res = startCarPartProject(
    team,
    state.staff,
    { ...params, targetSeries: isF2 && params.mode === 'RESEARCH' ? 'GP1' : isF2 ? 'GP2' : 'GP1', skipCostCap: isF2 },
    state.tuning
  );
  if (res.ok && res.project && isF2 && params.mode === 'RESEARCH' && state.f1PrepBonus) {
    state.f1PrepBonus.f1BudgetCommittedUsd += res.project.costUsd;
  }
  return res;
}

/** Complete a design/research/manufacture project with CFD-to-Track correlation variance (75%-98%) */
export function completeProject(
  team: Team,
  project: DesignProject,
  staff: StaffMember[],
  rng: () => number,
  f1PrepBonus?: F1TransitionPrep
): CarPartUnit | null {
  if (project.mode === 'RESEARCH') {
    const expGain = Number((project.projectedGain * 1.4).toFixed(1));
    team.partExpertise[project.partType] = Math.min(100, Number((team.partExpertise[project.partType] + expGain).toFixed(1)));
    team.nextYearResearchExpertise ??= {};
    team.nextYearResearchExpertise[project.partType] = Number(
      Math.min(25, (team.nextYearResearchExpertise[project.partType] ?? 0) + expGain).toFixed(1)
    );
    if (project.targetSeries === 'GP1' && f1PrepBonus) {
      f1PrepBonus.researchProjectsCompleted += 1;
      f1PrepBonus.expertiseBoost[project.partType] = Number(
        Math.min(25, f1PrepBonus.expertiseBoost[project.partType] + project.projectedGain * 1.6).toFixed(1)
      );
    }
    return null;
  }

  if (project.mode === 'MANUFACTURE') {
    const latestSpec = [...team.partsInventory].filter((p) => p.partType === project.partType).sort((a, b) => b.iteration - a.iteration)[0];
    const templateRating = latestSpec?.actualRating ?? team.carStats.lowSpeedCornering;
    const newPart: CarPartUnit = {
      id: `part_${project.partType}_mfg_${Date.now()}_${Math.floor(rng() * 999)}`,
      partType: project.partType,
      specName: latestSpec?.specName ?? project.specName,
      iteration: latestSpec?.iteration ?? 1,
      conditionPct: 100,
      weightDeltaKg: latestSpec?.weightDeltaKg ?? 0,
      minLifespanRaces: latestSpec?.minLifespanRaces ?? 6,
      racesUsed: 0,
      fittedToCar: null,
      projectedRating: latestSpec?.projectedRating ?? templateRating,
      actualRating: templateRating,
      correlationRevealed: latestSpec?.correlationRevealed ?? true,
      statsContribution: latestSpec?.statsContribution ?? {},
      manufactureCostUsd: 460_000,
    };
    const count = Math.max(1, project.unitsToProduce);
    for (let i = 0; i < count; i++) team.partsInventory.push({ ...newPart, id: `${newPart.id}_${i}` });
    return newPart;
  }

  const wtFac = team.facilities.find((f) => f.id === 'fac_wind_tunnel');
  const cfdFac = team.facilities.find((f) => f.id === 'fac_cfd');
  const headAero = staff.find((s) => s.teamId === team.id && s.role === 'HEAD_OF_AERO');
  const facScore = (((wtFac?.level ?? 1) * (wtFac?.conditionPct ?? 80)) + ((cfdFac?.level ?? 1) * (cfdFac?.conditionPct ?? 80))) / 1000;
  const correlationAccuracy = Math.min(0.98, Math.max(0.75, 0.75 + facScore * 0.16 + ((headAero?.rating ?? 75) / 100) * 0.07));
  const varianceSpan = (1 - correlationAccuracy) * 2.4;
  const correlationFactor = 1 + (rng() * 2 - 1) * varianceSpan;

  const currentBase = team.carStats.lowSpeedCornering;
  const projectedRating = Number(Math.min(99, currentBase + project.projectedGain).toFixed(1));
  const actualRating = Number(Math.min(99, currentBase + project.projectedGain * correlationFactor).toFixed(1));
  const expertiseBonus = project.pace === 'INTENSE' ? project.projectedGain * 1.5 : project.pace === 'RUSHED' ? project.projectedGain * 0.7 : project.projectedGain;
  team.partExpertise[project.partType] = Math.min(100, Number((team.partExpertise[project.partType] + expertiseBonus).toFixed(1)));

  const fp = project.focusProfile;
  const newPart: CarPartUnit = {
    id: `part_${project.partType}_${Date.now()}_${Math.floor(rng() * 999)}`,
    partType: project.partType,
    specName: project.specName,
    iteration: team.partsInventory.filter((p) => p.partType === project.partType).reduce((m, p) => Math.max(m, p.iteration), 1) + 1,
    conditionPct: 100,
    weightDeltaKg: -project.weightReductionKg,
    minLifespanRaces: Math.max(3, Number((6.5 - project.weightReductionKg * 1.8).toFixed(1))),
    racesUsed: 0,
    fittedToCar: null,
    projectedRating,
    actualRating,
    correlationRevealed: false,
    statsContribution: {
      lowSpeedCornering: Number((((fp.lowSpeed - 50) / 15) * 1.2).toFixed(2)),
      mediumSpeedCornering: Number((((fp.mediumSpeed - 50) / 15) * 1.2).toFixed(2)),
      highSpeedCornering: Number((((fp.highSpeed - 50) / 15) * 1.2).toFixed(2)),
      topSpeed: Number((((fp.topSpeed - 50) / 15) * 1.4).toFixed(2)),
      drsEffectiveness: Number((((fp.topSpeed - 50) / 20) * 1.1).toFixed(2)),
      engineCooling: Number((((fp.cooling - 50) / 15) * 1.5).toFixed(2)),
      brakeCooling: Number((((fp.cooling - 50) / 15) * 1.3).toFixed(2)),
      tyrePreservation: Number((((fp.tyrePreservation - 50) / 15) * 1.4).toFixed(2)),
    },
    manufactureCostUsd: 460_000,
  };
  const count = Math.max(1, project.unitsToProduce);
  for (let i = 0; i < count; i++) team.partsInventory.push({ ...newPart, id: `${newPart.id}_${i}` });
  return newPart;
}
