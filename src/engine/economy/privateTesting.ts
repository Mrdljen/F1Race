import { PRIVATE_TEST_INTENSITY_CONFIG } from '../../config';
import {
  AeroPartType,
  CareerState,
  PrivateTestFocusArea,
  PrivateTestIntensity,
  PrivateTestSessionResult,
} from '../../types';
import { applyMentalityShift } from './personnelAndCalendar';
import { recalculateTeamCarStats } from './sparesAndWear';

const FOCUS_TO_PART: Record<PrivateTestFocusArea, AeroPartType> = {
  AERO_CORRELATION: 'UNDERFLOOR',
  TYRE_THERMALS: 'CHASSIS',
  SUSPENSION_MECHANICAL: 'SUSPENSION',
  POWER_COOLING: 'SIDEPODS',
  CIRCUIT_TELEMETRY: 'REAR_WING',
};

/** Priority 2: GPRO Paid Private Testing Pipeline */
export function runPrivateTestSession(
  state: CareerState,
  params: {
    driverId: string;
    focusArea: PrivateTestFocusArea;
    intensity: PrivateTestIntensity;
    circuitId?: string;
  }
): { ok: boolean; error?: string; result?: PrivateTestSessionResult; revealedPartIds?: string[] } {
  const team = state.teams.find((t) => t.id === state.playerTeamId)!;
  const driver = state.drivers.find((d) => d.id === params.driverId && d.teamId === team.id);
  if (!driver) return { ok: false, error: 'Select one of your active team drivers for private testing.' };

  const cfg = PRIVATE_TEST_INTENSITY_CONFIG[params.intensity];
  const isF2 = state.activeSeries === 'GP2';
  const costUsd = isF2 ? cfg.costF2Usd : cfg.costF1Usd;
  if (team.cashUsd < costUsd) {
    return { ok: false, error: `Insufficient cash ($${(costUsd / 1_000_000).toFixed(2)}M required for ${cfg.label}).` };
  }

  const circuit =
    state.circuits.find((c) => c.id === (params.circuitId ?? state.calendar[state.currentRoundIndex])) ??
    state.circuits[0];
  const simFac = team.facilities.find((f) => f.id === 'fac_sim');
  const facMult = 1 + ((simFac?.level ?? 1) - 1) * 0.09;
  const targetPartType = FOCUS_TO_PART[params.focusArea];

  const driverAdaptFactor = 0.88 + (driver.attributes.adaptability + driver.attributes.accuracy) / 600;
  const testPointsEarned = Math.round(cfg.baseTestPoints * facMult * driverAdaptFactor);
  const engineeringPointsEarned = Math.round(cfg.baseEngPoints * facMult * driverAdaptFactor);
  const expertiseGain = Number((cfg.baseExpertiseGain * facMult * state.tuning.expertise_growth_rate).toFixed(2));
  const telemetryGainPct = Math.round(cfg.telemetryGain * driverAdaptFactor);

  team.cashUsd -= costUsd;
  team.testPoints = (team.testPoints ?? 0) + testPointsEarned;
  team.engineeringPoints = (team.engineeringPoints ?? 0) + engineeringPointsEarned;
  team.privateTestsCompletedThisSeason = (team.privateTestsCompletedThisSeason ?? 0) + 1;
  team.partExpertise[targetPartType] = Math.min(100, Number((team.partExpertise[targetPartType] + expertiseGain).toFixed(1)));
  circuit.telemetryKnowledgePct = Math.min(100, circuit.telemetryKnowledgePct + telemetryGainPct);

  // Reveal CFD-to-Track correlation on warehouse/fitted parts
  const revealBudget = params.intensity === 'FULL_DAY' ? 3 : params.intensity === 'HALF_DAY' ? 2 : 1;
  const revealedPartIds: string[] = [];
  for (const part of team.partsInventory) {
    if (!part.correlationRevealed && revealedPartIds.length < revealBudget) {
      part.correlationRevealed = true;
      revealedPartIds.push(part.id);
    }
  }

  recalculateTeamCarStats(team);
  applyMentalityShift(
    driver.mentality,
    params.intensity === 'FULL_DAY' ? 6 : 3,
    `Completed ${cfg.laps}-lap Private Test (${params.focusArea.replace(/_/g, ' ')}) at ${circuit.name}.`,
    'Carry baseline telemetry into Friday Practice.',
    state.tuning
  );

  const result: PrivateTestSessionResult = {
    id: `ptest_${Date.now()}_${team.privateTestsCompletedThisSeason}`,
    day: state.dayOfYear,
    circuitId: circuit.id,
    circuitName: circuit.name,
    driverId: driver.id,
    driverName: driver.name,
    focusArea: params.focusArea,
    intensity: params.intensity,
    costUsd,
    lapsCompleted: cfg.laps,
    testPointsEarned,
    engineeringPointsEarned,
    telemetryGainPct,
    expertiseGain,
    targetPartType,
    summary: `${driver.code} logged ${cfg.laps} laps at ${circuit.name}: +${testPointsEarned} TP, +${engineeringPointsEarned} EP, +${expertiseGain} ${targetPartType.replace('_', ' ')} expertise${revealedPartIds.length > 0 ? `, revealed ${revealedPartIds.length} part correlation(s)` : ''}.`,
  };

  team.privateTestHistory = [result, ...(team.privateTestHistory ?? [])].slice(0, 12);
  state.paddockNews.unshift({
    id: `news_ptest_${result.id}`,
    day: state.dayOfYear,
    headline: `${team.name} concludes ${cfg.label.toLowerCase()} at ${circuit.name} with ${driver.name} (${cfg.laps} laps).`,
    category: 'TECH',
  });

  return { ok: true, result, revealedPartIds };
}

/** Priority 2: Convert accumulated Private Testing Engineering Points into active R&D acceleration or direct expertise */
export function convertEngineeringPointsToRnD(
  state: CareerState,
  params: { projectId?: string; partType?: AeroPartType }
): { ok: boolean; error?: string; summary?: string } {
  const COST_EP = 25;
  const team = state.teams.find((t) => t.id === state.playerTeamId)!;
  const currentEp = team.engineeringPoints ?? 0;
  if (currentEp < COST_EP) {
    return { ok: false, error: `Requires ${COST_EP} Engineering Points (currently ${currentEp} EP). Run a Private Test first.` };
  }

  if (params.projectId) {
    const project = team.activeProjects.find((p) => p.id === params.projectId);
    if (!project) return { ok: false, error: 'Selected R&D project is no longer active.' };
    team.engineeringPoints = currentEp - COST_EP;
    const cutDays = project.daysRemaining > 1 ? Math.min(project.daysRemaining - 1, Math.max(2, Math.round(project.daysTotal * 0.3))) : 0;
    project.daysRemaining -= cutDays;
    project.projectedGain = Number((project.projectedGain + 0.55).toFixed(2));
    return {
      ok: true,
      summary: `Applied ${COST_EP} EP to ${project.specName}: -${cutDays} days lead time & +0.55 projected gain.`,
    };
  }

  const targetPart: AeroPartType = params.partType ?? 'UNDERFLOOR';
  team.engineeringPoints = currentEp - COST_EP;
  team.partExpertise[targetPart] = Math.min(100, Number((team.partExpertise[targetPart] + 1.4).toFixed(1)));
  recalculateTeamCarStats(team);
  return {
    ok: true,
    summary: `Converted ${COST_EP} EP into +1.4 ${targetPart.replace('_', ' ')} expertise.`,
  };
}
