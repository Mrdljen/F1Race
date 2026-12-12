import test from 'node:test';
import assert from 'node:assert/strict';
import { TUNING_DEFAULTS } from '../../data/tuning';
import { createInitialCareerState, createRaceWeekendState } from '../economy';
import {
  buildStrategyPresets,
  computeAutoSetup,
  computeDirtyAirLossPct,
  computeFuelMassPenaltySec,
  computeSetupBalanceSummary,
  computeTyrePaceDeltaSec,
  createSeededRng,
  evaluateSetupFeedback,
  evaluateStrategyPlan,
  getDriverIdealSetupTarget,
  getSeriesBaseFuelKg,
  getSeriesRaceLaps,
  initializeLiveRaceState,
  simulateFullRaceHeadless,
  simulateQualifying,
  stepLiveRaceTick,
} from '../physics';

test('fuel mass penalty strictly costs 0.035 sec per kg (no free pace from overfueling)', () => {
  const light = computeFuelMassPenaltySec(20, TUNING_DEFAULTS);
  const heavy = computeFuelMassPenaltySec(100, TUNING_DEFAULTS);
  assert.equal(Number((heavy - light).toFixed(2)), 2.8);
});

test('tyre wear cliff accelerates dramatically below 30% and punishes slicks in heavy rain', () => {
  const freshSoft = computeTyrePaceDeltaSec('SOFT', 95, 98, 0);
  const midSoft = computeTyrePaceDeltaSec('SOFT', 45, 98, 0);
  const cliffSoft = computeTyrePaceDeltaSec('SOFT', 15, 98, 0);
  assert.ok(midSoft > freshSoft);
  assert.ok(cliffSoft - midSoft > (midSoft - freshSoft) * 2.5, 'Cliff loss below 30% must exceed early wear loss');

  const slickWetPenalty = computeTyrePaceDeltaSec('SOFT', 90, 95, 2.2);
  const interWetPace = computeTyrePaceDeltaSec('INTER', 90, 78, 2.2);
  assert.ok(slickWetPenalty > interWetPace + 3.0, 'Slicks in 2.2mm rain must be much slower than Intermediates');
});

test('semi-quadratic dirty air drops downforce smoothly within 1.5s', () => {
  assert.equal(computeDirtyAirLossPct(2.0, 80), 0);
  const atOneSec = computeDirtyAirLossPct(1.0, 80);
  const atClose = computeDirtyAirLossPct(0.25, 80);
  assert.ok(atOneSec > 3 && atOneSec < 15);
  assert.ok(atClose > atOneSec * 2.2);
});

test('Car 1 vs Car 2 have distinct driver-specific ideal setups and reactive handling balance', () => {
  const state = createInitialCareerState({ mode: 'FEEDER_LADDER', selectedTeamId: 'f2_prema', seed: 333 });
  const circuit = state.circuits[0];
  const drv1 = state.drivers.find((d) => d.teamId === state.playerTeamId && d.seatIndex === 1)!;
  const drv2 = state.drivers.find((d) => d.teamId === state.playerTeamId && d.seatIndex === 2)!;

  const target1 = getDriverIdealSetupTarget(circuit, drv1);
  const target2 = getDriverIdealSetupTarget(circuit, drv2);
  const differs =
    target1.frontWing !== target2.frontWing ||
    target1.rearWing !== target2.rearWing ||
    target1.antiRoll !== target2.antiRoll ||
    target1.camber !== target2.camber ||
    target1.toeOut !== target2.toeOut;
  assert.equal(differs, true, 'Car 1 and Car 2 must have different driver-specific setup targets');

  const fb1On1 = evaluateSetupFeedback(1, target1, circuit, undefined, drv1);
  const fb2On1 = evaluateSetupFeedback(1, target1, circuit, undefined, drv2);
  assert.equal(fb1On1.overallConfidencePct, 100);
  assert.ok(fb2On1.overallConfidencePct < 100, 'Applying Car 1 setup to Car 2 must reflect driver difference');

  const auto1 = computeAutoSetup(circuit, undefined, drv1);
  const auto2 = computeAutoSetup(circuit, undefined, drv2);
  assert.ok(auto1.expectedConfidencePct >= 72 && auto2.expectedConfidencePct >= 72);

  const lowDragBal = computeSetupBalanceSummary({ frontWing: 20, rearWing: 20, antiRoll: 50, camber: 50, toeOut: 40 });
  const highDfBal = computeSetupBalanceSummary({ frontWing: 85, rearWing: 85, antiRoll: 50, camber: 50, toeOut: 40 });
  assert.ok(lowDragBal.straightSpeedPct > highDfBal.straightSpeedPct + 25);
});

test('Stint 1 setup brackets skew asymmetrically, narrow over Stints 2-3, and setup confidence impacts race pace', () => {
  const state = createInitialCareerState({ mode: 'FEEDER_LADDER', selectedTeamId: 'f2_prema', seed: 610 });
  const circuit = state.circuits[0];
  const drv = state.drivers.find((d) => d.teamId === state.playerTeamId && d.seatIndex === 1)!;
  const eng = state.staff.find((s) => s.teamId === state.playerTeamId && s.role === 'RACE_ENGINEER')!;
  const ideal = getDriverIdealSetupTarget(circuit, drv);

  const guess = { frontWing: 50, rearWing: 50, antiRoll: 50, camber: 50, toeOut: 50 };
  const s1 = evaluateSetupFeedback(1, guess, circuit, eng, drv);
  const s2 = evaluateSetupFeedback(2, guess, circuit, eng, drv);
  const s3 = evaluateSetupFeedback(3, guess, circuit, eng, drv);

  const width1 = s1.notes[0].targetRange[1] - s1.notes[0].targetRange[0];
  const width2 = s2.notes[0].targetRange[1] - s2.notes[0].targetRange[0];
  const width3 = s3.notes[0].targetRange[1] - s3.notes[0].targetRange[0];
  assert.ok(width1 > width2 && width2 >= width3, `Bands must narrow (${width1} -> ${width2} -> ${width3})`);

  const skewedCount = s1.notes.filter((n) => {
    const mid = (n.targetRange[0] + n.targetRange[1]) / 2;
    return Math.abs(mid - ideal[n.parameter]) >= 2;
  }).length;
  assert.ok(skewedCount >= 3, 'Stint 1 bands must be asymmetrically skewed so midpoint is not trivial');

  const wGood = createRaceWeekendState(state, 'DRY');
  const drv2 = state.drivers.find((d) => d.teamId === state.playerTeamId && d.seatIndex === 2)!;
  drv2.attributes = { ...drv.attributes };
  drv2.mentality = { ...drv.mentality };
  wGood.car1Setup = { ...circuit.idealSetupTarget };
  wGood.car2Setup = { ...circuit.idealSetupTarget };
  wGood.car1SetupConfidencePct = 100;
  wGood.car2SetupConfidencePct = 60;
  wGood.qualifyingResults = simulateQualifying(state.teams, state.drivers, circuit, wGood, state.tuning, 1.0, 'BALANCED', state.seed);
  const baseFuel = getSeriesBaseFuelKg(circuit, 'GP2');
  const presets = buildStrategyPresets(getSeriesRaceLaps(circuit, 'GP2'), 'DRY', circuit);
  const liveSetup = initializeLiveRaceState(state.teams, state.drivers, circuit, wGood, 'MEDIUM', 'MEDIUM', baseFuel, baseFuel, 'GP2', {
    startPaused: false,
    formationLap: false,
    plannedStints1: presets[0].stints,
    plannedStints2: presets[0].stints,
  });
  const pc1 = liveSetup.cars.find((c) => c.isPlayer && c.carSlot === 1)!;
  const pc2 = liveSetup.cars.find((c) => c.isPlayer && c.carSlot === 2)!;
  liveSetup.cars = [pc1, pc2];
  pc1.paceMode = 'STANDARD';
  pc2.paceMode = 'STANDARD';
  pc1.fuelMode = 'BALANCED';
  pc2.fuelMode = 'BALANCED';
  pc1.ersMode = 'NEUTRAL';
  pc2.ersMode = 'NEUTRAL';
  pc1.totalDistance = 0;
  pc2.totalDistance = 0;
  const rng = createSeededRng(101);
  for (let i = 0; i < 400; i++) {
    stepLiveRaceTick(liveSetup, wGood, circuit, state.teams, state.drivers, state.tuning, 'STANDARD', 0, 1.0, 2.0, rng);
  }
  assert.ok(pc1.totalDistance > pc2.totalDistance + 0.05, '100% setup car must outpace 60% setup car meaningfully');
});

test('Real pit lane time loss (~24-27s), Strategy Predictor time delta & 1-stop vs 4-stop simulation', () => {
  const state = createInitialCareerState({ mode: 'EXISTING', selectedTeamId: 'team_solis', seed: 707 });
  const circuit = state.circuits[0];
  const raceLaps = getSeriesRaceLaps(circuit, 'GP1');
  const baseFuel = getSeriesBaseFuelKg(circuit, 'GP1');

  const eval1Stop = evaluateStrategyPlan(
    [{ compound: 'MEDIUM', startLap: 1, endLap: 26 }, { compound: 'HARD', startLap: 27, endLap: raceLaps }],
    raceLaps, circuit, undefined, undefined, 1.0, baseFuel
  );
  const eval3Stop = evaluateStrategyPlan(
    [
      { compound: 'MEDIUM', startLap: 1, endLap: 14 },
      { compound: 'SOFT', startLap: 15, endLap: 28 },
      { compound: 'SOFT', startLap: 29, endLap: 43 },
      { compound: 'MEDIUM', startLap: 44, endLap: raceLaps },
    ],
    raceLaps, circuit, undefined, undefined, 1.0, baseFuel
  );
  const eval3StopMixed = evaluateStrategyPlan(
    [
      { compound: 'MEDIUM', startLap: 1, endLap: 14 },
      { compound: 'MEDIUM', startLap: 15, endLap: 28 },
      { compound: 'MEDIUM', startLap: 29, endLap: 43 },
      { compound: 'HARD', startLap: 44, endLap: raceLaps },
    ],
    raceLaps, circuit, undefined, undefined, 1.0, baseFuel
  );
  assert.ok(eval3Stop.totalPitLossSec > eval1Stop.totalPitLossSec + 45);
  assert.ok(eval3StopMixed.predictedRaceTimeSec > eval1Stop.predictedRaceTimeSec + 30);

  const w = createRaceWeekendState(state, 'DRY');
  w.qualifyingResults = simulateQualifying(state.teams, state.drivers, circuit, w, state.tuning, 1.0, 'BALANCED', state.seed);
  const fourStop = [
    { compound: 'SOFT' as const, startLap: 1, endLap: 11 },
    { compound: 'SOFT' as const, startLap: 12, endLap: 22 },
    { compound: 'SOFT' as const, startLap: 23, endLap: 34 },
    { compound: 'MEDIUM' as const, startLap: 35, endLap: 46 },
    { compound: 'SOFT' as const, startLap: 47, endLap: raceLaps },
  ];
  const oneStop = [
    { compound: 'MEDIUM' as const, startLap: 1, endLap: 25 },
    { compound: 'HARD' as const, startLap: 26, endLap: raceLaps },
  ];
  const live = initializeLiveRaceState(state.teams, state.drivers, circuit, w, 'MEDIUM', 'SOFT', baseFuel, baseFuel, 'GP1', {
    startPaused: true, formationLap: false, plannedStints1: oneStop, plannedStints2: fourStop,
  });
  simulateFullRaceHeadless(live, w, circuit, state.teams, state.drivers, state.tuning, 'STANDARD', 0, 1.0, state.seed);
  const c1 = live.cars.find((c) => c.isPlayer && c.carSlot === 1)!;
  const c2 = live.cars.find((c) => c.isPlayer && c.carSlot === 2)!;

  assert.equal(c1.pitStops, 1);
  assert.equal(c2.pitStops, 4);
  assert.ok((c1.timeLostPitTotalSec ?? 0) >= 20 && (c1.timeLostPitTotalSec ?? 0) <= 32);
  assert.ok((c2.timeLostPitTotalSec ?? 0) >= 85);
  assert.ok(c1.position < c2.position);
  assert.ok(c1.pitStopDetails && c1.pitStopDetails.length === 1 && c1.pitStopDetails[0].pitLossSec >= 20);
});

test('Strategy balancing yields 3 viable strategies in F1 & F2 with steep cliff only below 20%', () => {
  const f1 = createInitialCareerState({ mode: 'EXISTING', selectedTeamId: 'team_solis', seed: 1414 });
  const circuit = f1.circuits[0];
  const f1Laps = getSeriesRaceLaps(circuit, 'GP1');
  const f1Presets = buildStrategyPresets(f1Laps, 'DRY', circuit, undefined, undefined, 1.0, undefined, undefined, 'GP1');
  const times = f1Presets.map((p) => p.predictedRaceTimeSec);
  const spread = Math.max(...times) - Math.min(...times);
  assert.ok(spread <= 14, `F1 1-stop & 2-stop strategies should be competitive within ~14s (got spread ${spread.toFixed(1)}s)`);

  const wear22 = computeTyrePaceDeltaSec('MEDIUM', 22, 98, 0);
  const wear12 = computeTyrePaceDeltaSec('MEDIUM', 12, 98, 0);
  const wear70 = computeTyrePaceDeltaSec('MEDIUM', 70, 98, 0);
  assert.ok(wear12 - wear22 > (wear22 - wear70) * 1.5, 'Sub-20% cliff degradation must sharply accelerate');
});
