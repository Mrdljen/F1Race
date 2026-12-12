import { TYRE_SPECS } from '../../config';
import {
  Circuit,
  Driver,
  QualifyingResultRow,
  QualifyingStage,
  RaceWeekendState,
  Team,
  TuningConfig,
  TyreCompound,
} from '../../types';
import { createSeededRng } from './math';
import {
  applyQualifyingSetWear,
  buildQualiCarsForStage,
  calcQualifyingSingleLap,
  pickQualifyingTyreSet,
  recomputeQualifyingGridPreview,
} from './qualifyingHelpers';
import { computeQualifyingCleanAir, sendQualifyingCarOut, stepQualifyingTick } from './qualifyingTick';

export { computeQualifyingCleanAir, sendQualifyingCarOut, stepQualifyingTick };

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
    const stageEvo = (stageNum - 1) * 0.24 + Math.min(0.32, runIdx * 0.16);
    const lap = calcQualifyingSingleLap(drv, teams, circuit, weekend, tuning, mentalityMult, risk, comp, stageEvo, 0, 90, rng, chosenSet?.conditionPct ?? 100);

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
      stage, driverId: drv.id, driverCode: drv.code, carSlot: slot,
      lapTimeSec: lap, compound: comp, tyreSetId: chosenSet?.id ?? `${TYRE_SPECS[comp].short}_?`,
      startWearPct, endWearPct, risk, cleanAir: true, trafficLossSec: 0,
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
  if (!weekend.qualifyingSession) initializeQualifyingSession(teams, drivers, weekend);
  const qs = weekend.qualifyingSession!;
  if (qs.stage === 'FINISHED') return 'FINISHED';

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
    qs.tyreSetIdCar1 = pickQualifyingTyreSet(weekend.car1Tyres, undefined, qs.compoundCar1)?.id;
    qs.tyreSetIdCar2 = pickQualifyingTyreSet(weekend.car2Tyres, undefined, qs.compoundCar2)?.id;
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
    qs.tyreSetIdCar1 = pickQualifyingTyreSet(weekend.car1Tyres, undefined, qs.compoundCar1)?.id;
    qs.tyreSetIdCar2 = pickQualifyingTyreSet(weekend.car2Tyres, undefined, qs.compoundCar2)?.id;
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

/** One-shot Knockout Qualifying Q1 -> Q2 -> Q3 */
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
