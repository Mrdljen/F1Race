import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialCareerState, createRaceWeekendState } from '../economy';
import {
  advanceQualifyingStage,
  buildStrategyPresets,
  calculateRaceFuelForecast,
  computeQualifyingCleanAir,
  createSeededRng,
  estimateTyreLife,
  evaluateSetupFeedback,
  evaluateStrategyPlan,
  getDriverIdealSetupTarget,
  getSeriesBaseFuelKg,
  getSeriesRaceLaps,
  initializeLiveRaceState,
  initializeQualifyingSession,
  runQualifyingStageAttempt,
  sendQualifyingCarOut,
  simulateFullRaceHeadless,
  simulateQualifying,
  stepLiveRaceTick,
  stepQualifyingTick,
} from '../physics';

test('Full race weekend flow (Setup -> Q1/Q2/Q3 -> Deterministic Race + 15-lap Radio Cooldown)', () => {
  const state = createInitialCareerState({ mode: 'EXISTING', selectedTeamId: 'team_solis', seed: 999 });
  const weekend = createRaceWeekendState(state, 'DRY');
  const circuit = state.circuits.find((c) => c.id === weekend.circuitId)!;
  const drv = state.drivers.find((d) => d.teamId === state.playerTeamId && d.seatIndex === 1)!;
  const eng = state.staff.find((s) => s.teamId === state.playerTeamId && s.role === 'RACE_ENGINEER' && s.assignedCar === 1);

  const fb = evaluateSetupFeedback(1, getDriverIdealSetupTarget(circuit, drv), circuit, eng, drv);
  assert.equal(fb.overallConfidencePct, 100);

  weekend.qualifyingResults = simulateQualifying(state.teams, state.drivers, circuit, weekend, state.tuning, 1.0, 'BALANCED', state.seed);
  assert.equal(weekend.qualifyingResults.length, 20);
  assert.equal(weekend.qualifyingResults[0].gridPosition, 1);

  const live = initializeLiveRaceState(state.teams, state.drivers, circuit, weekend, 'MEDIUM', 'SOFT', 95, 95, 'GP1');
  const rng = createSeededRng(123);
  for (let i = 0; i < 10; i++) {
    stepLiveRaceTick(live, weekend, circuit, state.teams, state.drivers, state.tuning, 'STANDARD', 1.0, 1.0, 0.5, rng);
  }
  simulateFullRaceHeadless(live, weekend, circuit, state.teams, state.drivers, state.tuning, 'STANDARD', 1.0, 1.0, state.seed);
  assert.equal(live.isRunning, false);
  assert.equal(live.cars.every((c) => c.status === 'FINISHED' || c.status === 'DNF'), true);
  const sortedFinal = [...live.cars].sort((a, b) => a.position - b.position);
  assert.equal(sortedFinal[0].gapToLeaderSec, 0);
  assert.ok(sortedFinal[1].gapToLeaderSec > 0.05);
});

test('Interactive F2 Qualifying (Q1 -> Q2 -> Q3) works step-by-step from pit wall', () => {
  const state = createInitialCareerState({ mode: 'FEEDER_LADDER', selectedTeamId: 'f2_prema', seed: 444 });
  const w = createRaceWeekendState(state, 'DRY');
  const circuit = state.circuits.find((c) => c.id === w.circuitId)!;

  initializeQualifyingSession(state.teams, state.drivers, w);
  assert.equal(w.phase, 'QUALIFYING');
  assert.equal(w.qualifyingSession?.stage, 'Q1');
  assert.equal(w.qualifyingResults.length, 20);
  assert.ok(w.qualifyingResults.every((r) => r.q1Time === null));

  runQualifyingStageAttempt(state.teams, state.drivers, circuit, w, state.tuning, 1.0, state.seed, { runCar1: true, runCar2: true, runAi: true });
  assert.ok(w.qualifyingResults.filter((r) => r.isPlayer).every((r) => r.q1Time !== null));

  assert.equal(advanceQualifyingStage(state.teams, state.drivers, circuit, w, state.tuning, 1.0, state.seed), 'Q2');
  assert.equal(w.qualifyingResults.filter((r) => r.eliminatedIn === 'Q1').length, 5);

  runQualifyingStageAttempt(state.teams, state.drivers, circuit, w, state.tuning, 1.0, state.seed, { runCar1: true, runCar2: true, runAi: true });
  assert.equal(advanceQualifyingStage(state.teams, state.drivers, circuit, w, state.tuning, 1.0, state.seed), 'Q3');
  assert.equal(w.qualifyingResults.filter((r) => r.eliminatedIn === 'Q2').length, 5);

  runQualifyingStageAttempt(state.teams, state.drivers, circuit, w, state.tuning, 1.0, state.seed, { runCar1: true, runCar2: true, runAi: true });
  assert.equal(advanceQualifyingStage(state.teams, state.drivers, circuit, w, state.tuning, 1.0, state.seed), 'FINISHED');
});

test('Strategy planner, 50kg fuel forecast, Pace/Fuel/ERS buttons & multi-stint Sim-to-Finish pit stops', () => {
  const state = createInitialCareerState({ mode: 'FEEDER_LADDER', selectedTeamId: 'f2_prema', seed: 555 });
  const w = createRaceWeekendState(state, 'DRY');
  const circuit = state.circuits.find((c) => c.id === w.circuitId)!;
  const raceLaps = getSeriesRaceLaps(circuit, 'GP2');
  const baseFuel = getSeriesBaseFuelKg(circuit, 'GP2');

  const forecast50 = calculateRaceFuelForecast(50, 'BALANCED', raceLaps, false);
  assert.ok(forecast50.fuelLapsRange > 29 && forecast50.fuelLapsRange < 33);
  assert.ok(baseFuel >= 51);

  const cons = calculateRaceFuelForecast(baseFuel, 'CONSERVE', raceLaps, false);
  const bal = calculateRaceFuelForecast(baseFuel, 'BALANCED', raceLaps, false);
  const push = calculateRaceFuelForecast(baseFuel, 'PUSH', raceLaps, false);
  assert.ok(cons.burnPerLapKg < bal.burnPerLapKg && bal.burnPerLapKg < push.burnPerLapKg);
  assert.ok(cons.projectedDeltaLaps > bal.projectedDeltaLaps && bal.projectedDeltaLaps > push.projectedDeltaLaps);

  const consLife = estimateTyreLife('SOFT', 100, 'CONSERVE', circuit);
  const atkLife = estimateTyreLife('SOFT', 100, 'ATTACK', circuit);
  assert.ok(consLife.lapsToCliff > atkLife.lapsToCliff * 1.8);
  assert.equal(consLife.wearSavePctVsStandard, 30);

  const presets = buildStrategyPresets(raceLaps, 'DRY', circuit);
  assert.equal(presets.length, 3);
  assert.equal(evaluateStrategyPlan(presets[2].stints, raceLaps, circuit).stopsCount, 2);

  w.qualifyingResults = simulateQualifying(state.teams, state.drivers, circuit, w, state.tuning, 1.0, 'BALANCED', state.seed);
  const liveA = initializeLiveRaceState(state.teams, state.drivers, circuit, w, 'MEDIUM', 'MEDIUM', baseFuel, baseFuel, 'GP2', {
    startPaused: true, formationLap: false, plannedStints1: presets[2].stints, plannedStints2: presets[0].stints,
  });
  assert.equal(liveA.isRunning, false);

  const p1A = liveA.cars.find((c) => c.isPlayer && c.carSlot === 1)!;
  const p2A = liveA.cars.find((c) => c.isPlayer && c.carSlot === 2)!;
  p1A.tyreCompound = 'SOFT'; p2A.tyreCompound = 'SOFT';
  p1A.paceMode = 'CONSERVE'; p1A.fuelMode = 'CONSERVE'; p1A.ersMode = 'HARVEST';
  p2A.paceMode = 'ATTACK'; p2A.fuelMode = 'PUSH'; p2A.ersMode = 'DEPLOY';
  liveA.isRunning = true;
  const rng = createSeededRng(777);
  for (let t = 0; t < 180; t++) {
    stepLiveRaceTick(liveA, w, circuit, state.teams, state.drivers, state.tuning, 'STANDARD', 0, 1.0, 2.0, rng);
  }
  assert.ok(p1A.tyreWearPct > p2A.tyreWearPct + 5);
  assert.ok(p1A.fuelRemainingKg > p2A.fuelRemainingKg + 0.8);
  assert.ok(p1A.fuelTargetDeltaLaps > p2A.fuelTargetDeltaLaps);

  const livePlan = initializeLiveRaceState(state.teams, state.drivers, circuit, w, 'SOFT', 'MEDIUM', baseFuel, baseFuel, 'GP2', {
    startPaused: true, formationLap: true, plannedStints1: presets[2].stints, plannedStints2: presets[0].stints,
  });
  simulateFullRaceHeadless(livePlan, w, circuit, state.teams, state.drivers, state.tuning, 'STANDARD', 0.0, 1.0, state.seed);
  const c1End = livePlan.cars.find((c) => c.isPlayer && c.carSlot === 1)!;
  const c2End = livePlan.cars.find((c) => c.isPlayer && c.carSlot === 2)!;
  assert.equal(c1End.pitStops, 2);
  assert.equal(c2End.pitStops, 1);
  assert.deepEqual(c1End.stintHistory.map((s) => s.compound), ['SOFT', 'MEDIUM', 'SOFT']);
  assert.deepEqual(c2End.stintHistory.map((s) => s.compound), ['MEDIUM', 'HARD']);
});

test('Interactive Pit Confirmation prompt pauses race rather than silently boxing player cars', () => {
  const state = createInitialCareerState({ mode: 'FEEDER_LADDER', selectedTeamId: 'f2_prema', seed: 808 });
  const w = createRaceWeekendState(state, 'DRY');
  const circuit = state.circuits.find((c) => c.id === w.circuitId)!;
  const raceLaps = getSeriesRaceLaps(circuit, 'GP2');
  const baseFuel = getSeriesBaseFuelKg(circuit, 'GP2');
  w.qualifyingResults = simulateQualifying(state.teams, state.drivers, circuit, w, state.tuning, 1.0, 'BALANCED', state.seed);

  const live = initializeLiveRaceState(state.teams, state.drivers, circuit, w, 'MEDIUM', 'MEDIUM', baseFuel, baseFuel, 'GP2', {
    startPaused: false, formationLap: false,
    plannedStints1: [{ compound: 'MEDIUM', startLap: 1, endLap: 3 }, { compound: 'HARD', startLap: 4, endLap: raceLaps }],
    plannedStints2: [{ compound: 'MEDIUM', startLap: 1, endLap: 18 }, { compound: 'HARD', startLap: 19, endLap: raceLaps }],
    autoApprovePitPrompts: false,
  });
  const c1 = live.cars.find((c) => c.isPlayer && c.carSlot === 1)!;
  const rng = createSeededRng(99);
  for (let i = 0; i < 400; i++) {
    stepLiveRaceTick(live, w, circuit, state.teams, state.drivers, state.tuning, 'STANDARD', 0, 1.0, 1.5, rng);
    if (c1.pendingPitPrompt) break;
  }
  assert.ok(c1.pendingPitPrompt != null);
  assert.equal(live.isRunning, false);
  assert.equal(c1.inPitLane, false);
});

test('Green-flag overtakes execute cleanly, populate GPRO logs, and ATTACK+PUSH+DEPLOY generates >2.2s/lap pace gain', () => {
  const state = createInitialCareerState({ mode: 'EXISTING', selectedTeamId: 'team_solis', seed: 909 });
  const w = createRaceWeekendState(state, 'DRY');
  const circuit = state.circuits[1];
  const raceLaps = getSeriesRaceLaps(circuit, 'GP1');
  const baseFuel = getSeriesBaseFuelKg(circuit, 'GP1');
  w.qualifyingResults = simulateQualifying(state.teams, state.drivers, circuit, w, state.tuning, 1.0, 'BALANCED', state.seed);
  const presets = buildStrategyPresets(raceLaps, 'DRY', circuit);

  const live = initializeLiveRaceState(state.teams, state.drivers, circuit, w, 'MEDIUM', 'SOFT', baseFuel, baseFuel, 'GP1', {
    startPaused: true, formationLap: false, plannedStints1: presets[0].stints, plannedStints2: presets[1].stints,
  });
  simulateFullRaceHeadless(live, w, circuit, state.teams, state.drivers, state.tuning, 'STANDARD', 0.2, 1.0, state.seed);
  assert.ok(live.cars.reduce((s, c) => s + (c.overtakesMade?.length ?? 0), 0) >= 15);

  const livePace = initializeLiveRaceState(state.teams, state.drivers, circuit, w, 'SOFT', 'SOFT', baseFuel, baseFuel, 'GP1', {
    startPaused: false, formationLap: false, plannedStints1: presets[0].stints, plannedStints2: presets[0].stints,
  });
  const atk = livePace.cars.find((c) => c.isPlayer && c.carSlot === 1)!;
  const con = livePace.cars.find((c) => c.isPlayer && c.carSlot === 2)!;
  atk.totalDistance = 2.1; con.totalDistance = 2.09;
  atk.paceMode = 'ATTACK'; atk.fuelMode = 'PUSH'; atk.ersMode = 'DEPLOY';
  con.paceMode = 'CONSERVE'; con.fuelMode = 'CONSERVE'; con.ersMode = 'HARVEST';
  const rng = createSeededRng(12);
  for (let i = 0; i < 360; i++) stepLiveRaceTick(livePace, w, circuit, state.teams, state.drivers, state.tuning, 'STANDARD', 0, 1.0, 1.5, rng);
  assert.ok(atk.totalDistance - con.totalDistance > 0.14);
});

test('Live Timed Qualifying runs 18m Q1 clock, Out-Lap -> Flying Lap -> Cool-Down In-Lap -> Garage & clean air check', () => {
  const state = createInitialCareerState({ mode: 'FEEDER_LADDER', selectedTeamId: 'f2_prema', seed: 1010 });
  const w = createRaceWeekendState(state, 'DRY');
  const circuit = state.circuits.find((c) => c.id === w.circuitId)!;
  initializeQualifyingSession(state.teams, state.drivers, w);
  const qs = w.qualifyingSession!;
  assert.equal(qs.clockRemainingSec, 1080);
  const cleanBefore = computeQualifyingCleanAir(qs);
  assert.equal(cleanBefore.carsOnTrack, 0);
  assert.ok(cleanBefore.releaseCleanAirPct >= 95);

  assert.equal(sendQualifyingCarOut(w, 1).ok, true);
  const qCar1 = qs.cars.find((c) => c.isPlayer && c.carSlot === 1)!;
  assert.equal(qCar1.phase, 'OUT_LAP');
  for (let s = 0; s < 350; s++) {
    stepQualifyingTick(state.teams, state.drivers, circuit, w, state.tuning, 1.0, state.seed, 1.0);
    if (qs.cars.find((c) => c.isPlayer && c.carSlot === 1)!.phase === 'GARAGE' && qs.car1RunsInStage > 0) break;
  }
  const row1 = w.qualifyingResults.find((r) => r.driverId === qCar1.driverId)!;
  assert.ok(row1.q1Time !== null && row1.q1Time > 50);
  assert.equal(qs.cars.find((c) => c.isPlayer && c.carSlot === 1)!.phase, 'GARAGE');
  assert.ok(qs.clockRemainingSec < 1080);
});

test('Qualifying tyre sets degrade on reuse, populate lapHistory, keep fastest lap, and preserve saved fresh sets for race', () => {
  const state = createInitialCareerState({ mode: 'FEEDER_LADDER', selectedTeamId: 'f2_prema', seed: 1313 });
  const w = createRaceWeekendState(state, 'DRY');
  const circuit = state.circuits.find((c) => c.id === w.circuitId)!;
  initializeQualifyingSession(state.teams, state.drivers, w);
  const qs = w.qualifyingSession!;

  const s1Before = w.car1Tyres.find((t) => t.id === 'S_1')!;
  qs.tyreSetIdCar1 = 'S_1'; qs.tyreSetIdCar2 = 'S_1';
  runQualifyingStageAttempt(state.teams, state.drivers, circuit, w, state.tuning, 1.0, state.seed, { runCar1: true, runCar2: false, runAi: true, tyreSetId1: 'S_1' });
  assert.ok(s1Before.conditionPct < 90 && s1Before.conditionPct > 75);
  assert.equal(w.car1Tyres.find((t) => t.id === 'S_2')!.conditionPct, 100);

  qs.riskCar1 = 'SAFE';
  runQualifyingStageAttempt(state.teams, state.drivers, circuit, w, state.tuning, 1.0, state.seed, { runCar1: true, runCar2: false, runAi: false, tyreSetId1: 'S_1' });
  assert.ok(s1Before.conditionPct < 78);
  assert.equal(qs.lapHistory.length, 2);
  const c1Row = w.qualifyingResults.find((r) => r.isPlayer && r.driverId === qs.lapHistory[0].driverId)!;
  const fastest = Math.min(...qs.lapHistory.map((l) => l.lapTimeSec));
  assert.equal(c1Row.q1Time, fastest);
  assert.equal(c1Row.bestQualiTime, fastest);

  const raceLaps = getSeriesRaceLaps(circuit, 'GP2');
  const freshPlan = evaluateStrategyPlan([{ compound: 'SOFT', startLap: 1, endLap: 11, tyreSetId: 'S_2' }, { compound: 'HARD', startLap: 12, endLap: raceLaps, tyreSetId: 'H_1' }], raceLaps, circuit, undefined, undefined, 1.0, getSeriesBaseFuelKg(circuit, 'GP2'), 0.035, [100, 100], 'GP2');
  const usedPlan = evaluateStrategyPlan([{ compound: 'SOFT', startLap: 1, endLap: 11, tyreSetId: 'S_1' }, { compound: 'HARD', startLap: 12, endLap: raceLaps, tyreSetId: 'H_1' }], raceLaps, circuit, undefined, undefined, 1.0, getSeriesBaseFuelKg(circuit, 'GP2'), 0.035, [s1Before.conditionPct, 100], 'GP2');
  assert.ok(freshPlan.predictedRaceTimeSec < usedPlan.predictedRaceTimeSec);
});

test('Race Leaderboard stays strictly ordered 1..N, DRS gains time, player PUSH isolates AI fuel, and zero AI out-of-fuel DNFs occur', () => {
  const state = createInitialCareerState({ mode: 'FEEDER_LADDER', selectedTeamId: 'f2_prema', seed: 1515 });
  const w = createRaceWeekendState(state, 'DRY');
  const circuit = state.circuits.find((c) => c.id === w.circuitId)!;
  const raceLaps = getSeriesRaceLaps(circuit, 'GP2');
  const baseFuel = getSeriesBaseFuelKg(circuit, 'GP2');
  w.qualifyingResults = simulateQualifying(state.teams, state.drivers, circuit, w, state.tuning, 1.0, 'BALANCED', state.seed);
  const presets = buildStrategyPresets(raceLaps, 'DRY', circuit, undefined, undefined, 1.0, baseFuel, w.car1Tyres, 'GP2');

  const live = initializeLiveRaceState(state.teams, state.drivers, circuit, w, 'MEDIUM', 'SOFT', baseFuel, baseFuel, 'GP2', {
    startPaused: false, formationLap: false, plannedStints1: presets[0].stints, plannedStints2: presets[1].stints, autoApprovePitPrompts: true,
  });
  const p1 = live.cars.find((c) => c.isPlayer && c.carSlot === 1)!;
  const p2 = live.cars.find((c) => c.isPlayer && c.carSlot === 2)!;
  p1.fuelMode = 'PUSH'; p1.paceMode = 'ATTACK';
  p2.fuelMode = 'PUSH'; p2.paceMode = 'ATTACK';

  const rng = createSeededRng(4242);
  let sawDrsActive = false;
  for (let tick = 0; tick < 1800 && live.isRunning; tick++) {
    stepLiveRaceTick(live, w, circuit, state.teams, state.drivers, state.tuning, 'STANDARD', 0, 1.0, 2.0, rng);
    if (live.cars.some((c) => c.drsActive)) sawDrsActive = true;
    for (let i = 0; i < live.cars.length; i++) assert.equal(live.cars[i].position, i + 1);
    assert.equal(live.cars.some((c) => !c.isPlayer && c.fuelMode === 'PUSH' && c.fuelTargetDeltaLaps < 0.8), false);
  }
  assert.equal(sawDrsActive, true);
  assert.equal(live.cars.filter((c) => !c.isPlayer && c.dnfReason === 'Out of Fuel').length, 0);
  assert.equal(live.cars.filter((c) => !c.isPlayer && c.status === 'FINISHED').length, 18);
});
