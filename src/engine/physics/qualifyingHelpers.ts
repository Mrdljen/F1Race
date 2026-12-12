import {
  Circuit,
  Driver,
  QualifyingCarState,
  QualifyingResultRow,
  RaceWeekendState,
  Team,
  TuningConfig,
  TyreCompound,
  TyreSet,
} from '../../types';
import { computeSetupPhysicsImpact, getEffectiveDriverSkill } from './setup';
import { computeTyrePaceDeltaSec, getCircuitCompoundSpecs } from './tyres';

export function calcQualifyingSingleLap(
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

  const activeSetup = team.isPlayer ? (drv.seatIndex === 1 ? weekend.car1Setup : weekend.car2Setup) : undefined;
  const setupImpactDelta = activeSetup ? computeSetupPhysicsImpact(activeSetup, circuit, setupConf).setupPaceDeltaSec : 0;

  const riskOffset = riskDial === 'MAXIMUM' ? -0.26 : riskDial === 'SAFE' ? 0.16 : 0;
  const mistake = riskDial === 'MAXIMUM' && rng() < 0.14 ? 0.85 : 0;
  const compSpec = getCircuitCompoundSpecs(circuit, compound);
  const softSpec = getCircuitCompoundSpecs(circuit, 'SOFT');
  const compoundOffset = weekend.weatherCondition === 'DRY' ? compSpec.gripBonusSec - softSpec.gripBonusSec : 0;
  const wearPenaltySec =
    computeTyrePaceDeltaSec(compound, tyreWearPct, compSpec.optimalMinC + 4, 0, circuit) - compSpec.gripBonusSec;
  const wetPenalty =
    weekend.weatherCondition === 'WET'
      ? (compound === 'WET' ? 9.2 : compound === 'INTER' ? 11.4 : 16.5) - (drv.attributes.adaptability / 100) * 1.4
      : weekend.weatherCondition === 'DAMP'
        ? (compound === 'INTER' ? 3.5 : compound === 'WET' ? 5.2 : 6.9) - (drv.attributes.adaptability / 100) * 0.7
        : compound === 'INTER' || compound === 'WET'
          ? 3.8
          : 0;

  const tempWindowPenalty =
    warmupTempPct < 78 ? (78 - warmupTempPct) * 0.015 : warmupTempPct > 98 ? (warmupTempPct - 98) * 0.025 : 0;

  const perfGain = (carPace - 78) * 0.12 + (drvSkill - 80) * 0.065 + (setupConf - 75) * 0.018;
  const noise = (rng() - 0.5) * 0.26;
  return Number(
    (
      circuit.baseLapTimeSec -
      perfGain +
      setupImpactDelta * 0.55 -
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

export function recomputeQualifyingGridPreview(rows: QualifyingResultRow[]): void {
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

export function buildQualiCarsForStage(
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

export function pickQualifyingTyreSet(sets: TyreSet[], preferredId?: string, preferredCompound?: TyreCompound): TyreSet | undefined {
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

export function applyQualifyingSetWear(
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
