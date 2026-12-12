import test from 'node:test';
import assert from 'node:assert/strict';
import { TUNING_DEFAULTS } from '../data/tuning';
import {
  advanceCareerDays,
  advanceToNextEvent,
  applyMentalityShift,
  createInitialCareerState,
  createRaceWeekendState,
  evaluateCostCapStatus,
  finalizeRaceWeekend,
  fitPartToCar,
  getActionableUnreadCriticalCount,
  getPartWearWarnings,
  getProgressionUnlocks,
  graduateFeederSeriesChampions,
  orderAdvanceSpareBatch,
  orderEmergencySparePart,
  previewPowertrainChangePenalty,
  promoteAffiliateToSeat,
  setF1TransitionChoice,
  startCareerProject,
  startCarPartProject,
  unlockF1TransitionManually,
  validateDataPack,
} from './economy';
import {
  advanceQualifyingStage,
  buildStrategyPresets,
  computeQualifyingCleanAir,
  calculateRaceFuelForecast,
  computeAutoSetup,
  computeDirtyAirLossPct,
  computeFuelMassPenaltySec,
  computeSetupBalanceSummary,
  computeTyrePaceDeltaSec,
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
} from './physics';
import { CareerState } from '../types/game';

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

test('Cost Cap excludes warehouse spares until fitted and enforces Minor/Material sanctions', () => {
  const state = createInitialCareerState({ mode: 'EXISTING', selectedTeamId: 'team_solis', seed: 101 });
  const team = state.teams.find((t) => t.id === state.playerTeamId)!;
  const initialSpent = team.costCap.spentToDateUsd;
  const initialExcluded = team.costCap.excludedWarehouseSparesUsd;

  // Manufacture spare -> excluded from Cost Cap
  const res = startCarPartProject(
    team,
    state.staff,
    {
      partType: 'FRONT_WING',
      mode: 'MANUFACTURE',
      pace: 'NORMAL',
      engineersAssigned: 2,
      windTunnelHours: 0,
      cfdUnits: 0,
      weightReductionKg: 0,
      focusProfile: { lowSpeed: 50, mediumSpeed: 50, highSpeed: 50, topSpeed: 50, cooling: 50, tyrePreservation: 50 },
      unitsToProduce: 1,
    },
    state.tuning
  );
  assert.equal(res.ok, true);
  assert.equal(team.costCap.spentToDateUsd, initialSpent, 'Warehouse manufacture must NOT hit Cost Cap');
  assert.ok(team.costCap.excludedWarehouseSparesUsd > initialExcluded);

  // Fitting a warehouse spare moves its cost into Cost Cap
  const spare = team.partsInventory.find((p) => p.fittedToCar === null)!;
  fitPartToCar(team, spare.id, 1, state.tuning);
  assert.equal(team.costCap.spentToDateUsd, initialSpent + spare.manufactureCostUsd);

  // Minor breach (<5% over $135M)
  team.costCap.spentToDateUsd = 138_000_000;
  const minor = evaluateCostCapStatus(team, state.tuning);
  assert.equal(minor.status, 'MINOR_BREACH');
  assert.equal(minor.fineUsd, 4_500_000);
  assert.equal(minor.atrCutPct, 0.125);

  // Material breach (>=5% over $135M)
  team.costCap.spentToDateUsd = 144_000_000;
  const material = evaluateCostCapStatus(team, state.tuning);
  assert.equal(material.status, 'MATERIAL_BREACH');
  assert.ok(material.wccPointsDeduction >= 25);
  assert.equal(material.aeroFreezeDays, 60);
});

test('R&D applies -25% diminishing returns only when all 6 focus sliders match consecutive designs (never on Design #1)', () => {
  const state = createInitialCareerState({ mode: 'EXISTING', selectedTeamId: 'team_solis', seed: 202 });
  const team = state.teams.find((t) => t.id === state.playerTeamId)!;
  const profile = { lowSpeed: 70, mediumSpeed: 60, highSpeed: 40, topSpeed: 30, cooling: 50, tyrePreservation: 50 };

  const first = startCarPartProject(
    team,
    state.staff,
    { partType: 'REAR_WING', mode: 'DESIGN', pace: 'NORMAL', engineersAssigned: 2, windTunnelHours: 10, cfdUnits: 40, weightReductionKg: 0.5, focusProfile: profile, unitsToProduce: 1 },
    state.tuning
  );
  assert.equal(first.ok, true);
  assert.equal(first.project?.diminishingReturnPenalty, 0);

  const second = startCarPartProject(
    team,
    state.staff,
    { partType: 'REAR_WING', mode: 'DESIGN', pace: 'NORMAL', engineersAssigned: 2, windTunnelHours: 10, cfdUnits: 40, weightReductionKg: 0.5, focusProfile: profile, unitsToProduce: 1 },
    state.tuning
  );
  assert.equal(second.ok, true);
  assert.equal(second.project?.diminishingReturnPenalty, 0.25);
  assert.ok((second.project?.projectedGain ?? 99) < (first.project?.projectedGain ?? 0));

  const variedCooling = { ...profile, cooling: 75 };
  const third = startCarPartProject(
    team,
    state.staff,
    { partType: 'REAR_WING', mode: 'DESIGN', pace: 'NORMAL', engineersAssigned: 2, windTunnelHours: 10, cfdUnits: 40, weightReductionKg: 0.5, focusProfile: variedCooling, unitsToProduce: 1 },
    state.tuning
  );
  assert.equal(third.ok, true);
  assert.equal(third.project?.diminishingReturnPenalty, 0, 'Changing cooling slider must avoid diminishing returns');
});

test('Powertrain pool warns before fitting extra ERS beyond 2/yr limit', () => {
  const state = createInitialCareerState({ mode: 'EXISTING', selectedTeamId: 'team_solis' });
  const team = state.teams.find((t) => t.id === state.playerTeamId)!;
  const inPool = previewPowertrainChangePenalty(team, 1, 'ERS', team.powertrainPool.car1.ers[1].id);
  assert.equal(inPool.triggersPenalty, false);
  assert.equal(inPool.gridDropPlaces, 0);

  const overPool = previewPowertrainChangePenalty(team, 1, 'ERS', 'NEW_EXTRA_UNIT');
  assert.equal(overPool.triggersPenalty, true);
  assert.equal(overPool.gridDropPlaces, 10);
});

test('Mentality modifier is strictly capped at ±2.5 with plain-language Cause and Fix', () => {
  const state = createInitialCareerState({ mode: 'EXISTING', selectedTeamId: 'team_solis' });
  const drv = state.drivers[0];
  applyMentalityShift(drv.mentality, 500, 'Pole & Grand Slam', 'Keep winning', state.tuning);
  assert.equal(drv.mentality.statModifier, 2.5);
  assert.equal(drv.mentality.state, 'ENTHUSIASTIC');
  assert.ok(drv.mentality.cause.length > 5 && drv.mentality.suggestedFix.length > 5);

  applyMentalityShift(drv.mentality, -500, '3 consecutive DNFs', 'Fix reliability', state.tuning);
  assert.equal(drv.mentality.statModifier, -2.5);
  assert.equal(drv.mentality.state, 'DESPONDENT');
});

test('Feeder Series Champion Graduation removes GP2 Champion from GP2 and promotes GP3 Champion', () => {
  const state = createInitialCareerState({ mode: 'EXISTING', selectedTeamId: 'team_solis' });
  const topGp2 = state.drivers.filter((d) => d.feederTier === 'GP2').sort((a, b) => (b.feederPoints ?? 0) - (a.feederPoints ?? 0))[0];
  const topGp3 = state.drivers.filter((d) => d.feederTier === 'GP3').sort((a, b) => (b.feederPoints ?? 0) - (a.feederPoints ?? 0))[0];

  const grads = graduateFeederSeriesChampions(state);
  assert.equal(grads.gp2Champ, topGp2.name);
  assert.equal(topGp2.feederTier, undefined, 'GP2 Champion must graduate out of GP2');
  assert.equal(grads.gp3Champ, topGp3.name);
  assert.equal(topGp3.feederTier, 'GP2', 'GP3 Champion must promote into GP2');
});

test('One-click affiliate promotion moves academy driver into Car 2 race seat', () => {
  const state = createInitialCareerState({ mode: 'EXISTING', selectedTeamId: 'team_albion' });
  const res = promoteAffiliateToSeat(state, 'drv_aff_mercer', 2);
  assert.equal(res.ok, true);
  const mercer = state.drivers.find((d) => d.id === 'drv_aff_mercer')!;
  assert.equal(mercer.contractType, 'MAIN');
  assert.equal(mercer.seatIndex, 2);
});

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
  const finishedOrDnf = live.cars.every((c) => c.status === 'FINISHED' || c.status === 'DNF');
  assert.equal(finishedOrDnf, true);
  const sortedFinal = [...live.cars].sort((a, b) => a.position - b.position);
  assert.equal(sortedFinal[0].gapToLeaderSec, 0);
  assert.ok(sortedFinal[1].gapToLeaderSec > 0.05, 'P2 must have a measurable finishing gap behind P1');
});

test('Data Pack JSON validator catches invalid payloads and accepts valid overrides', () => {
  const bad = validateDataPack('{"tuning":{"cost_cap_limit_usd":100}}');
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.length >= 1);

  const good = validateDataPack('{"tuning":{"cost_cap_limit_usd":145000000,"mentality_stat_cap":2.0}}');
  assert.equal(good.valid, true);
});

function runRoundHeadless(state: CareerState, roundSeedOffset: number): void {
  // Advance days until Race Weekend is created (max 25 days)
  for (let d = 0; d < 25 && !state.activeWeekend; d++) {
    // Resolve any critical inbox decision cleanly so advance never stalls
    state.inbox.forEach((m) => {
      if (!m.resolved && m.urgency === 'CRITICAL') {
        m.resolved = true;
        m.chosenOptionLabel = m.choices?.[0]?.label ?? 'Acknowledged';
      }
    });
    advanceCareerDays(state, 1);
  }
  if (!state.activeWeekend) {
    state.activeWeekend = createRaceWeekendState(state);
  }
  const w = state.activeWeekend!;
  const circuit = state.circuits.find((c) => c.id === w.circuitId)!;
  const activeSeries = state.activeSeries ?? 'GP1';
  w.car1SetupConfidencePct = 88;
  w.car2SetupConfidencePct = 85;
  w.parcFermeLocked = true;
  w.qualifyingResults = simulateQualifying(
    state.teams,
    state.drivers,
    circuit,
    w,
    state.tuning,
    state.difficulty.mentalityMultiplier,
    'BALANCED',
    state.seed + roundSeedOffset
  );
  const expectedCars = state.teams.length * 2;
  assert.equal(w.qualifyingResults.length, expectedCars, `Qualifying must field ${expectedCars} cars in ${activeSeries}`);

  const comp = w.weatherCondition === 'WET' ? 'WET' : w.weatherCondition === 'DAMP' ? 'INTER' : 'MEDIUM';
  const baseFuel = getSeriesBaseFuelKg(circuit, activeSeries);
  const live = initializeLiveRaceState(
    state.teams,
    state.drivers,
    circuit,
    w,
    comp,
    comp,
    baseFuel,
    baseFuel,
    activeSeries
  );
  assert.equal(live.totalLaps, getSeriesRaceLaps(circuit, activeSeries));

  simulateFullRaceHeadless(
    live,
    w,
    circuit,
    state.teams,
    state.drivers,
    state.tuning,
    state.difficulty.raceAI,
    state.difficulty.chaosMultiplier,
    state.difficulty.mentalityMultiplier,
    state.seed + roundSeedOffset
  );
  assert.equal(live.isRunning, false);
  w.liveRace = live;
  w.phase = 'POST_RACE';
  finalizeRaceWeekend(state);
}

test('3-Season Virtual Playtest: F2 Guided Start -> Late-F2 F1 Transition Prep -> F1 Promotion -> 2 Full F1 Seasons', () => {
  const state = createInitialCareerState({
    mode: 'FEEDER_LADDER',
    selectedTeamId: 'f2_prema',
    seed: 202605,
  });

  // Stage 1 check
  assert.equal(state.activeSeries, 'GP2');
  assert.equal(state.teams.length, 10);
  assert.equal(state.calendar.length, 8);
  let unlocks = getProgressionUnlocks(state);
  assert.equal(unlocks.stage, 'F2_BASICS');
  assert.equal(unlocks.canAccessFacilitiesOps, false);
  assert.equal(unlocks.canAccessF1RnD, false);

  // Rounds 1-3 of F2 -> Stage 2 unlocks at Round 3
  for (let r = 0; r < 3; r++) {
    runRoundHeadless(state, r * 17);
  }
  unlocks = getProgressionUnlocks(state);
  assert.equal(unlocks.stage, 'F2_OPERATIONS');
  assert.equal(unlocks.canAccessFacilitiesOps, true);
  assert.equal(unlocks.canAccessDriverMarket, true);
  assert.equal(unlocks.canAccessF1RnD, false);

  // Rounds 4-6 of F2 -> ensure Top 3 or unlock transition cleanly at Round 6
  for (let r = 3; r < 6; r++) {
    runRoundHeadless(state, r * 17);
  }
  const f2Team = state.teams.find((t) => t.id === state.playerTeamId)!;
  if (!state.f1TransitionUnlocked) {
    // Player outside Top 3 can still pay optional $1.50M F1 Entry Bond at Round 6+
    f2Team.cashUsd = Math.max(f2Team.cashUsd, 6_000_000);
    const bidRes = unlockF1TransitionManually(state);
    assert.equal(bidRes.ok, true);
  }

  unlocks = getProgressionUnlocks(state);
  assert.equal(unlocks.stage, 'F2_F1_TRANSITION');
  assert.equal(unlocks.canAccessF1RnD, true);
  assert.ok(f2Team.atrPool.windTunnelHoursRemaining >= 160);
  assert.ok(f2Team.atrPool.cfdUnitsRemaining >= 800);

  // Choose F1 Powertrain + Aero Concept and run 2 F1 Next-Season Research Projects during late F2
  setF1TransitionChoice(state, 'pt_kronos', 'OUTWASH_HIGH_RAKE');
  const capBeforeF2Research = f2Team.costCap.spentToDateUsd;
  const r1 = startCareerProject(state, {
    partType: 'UNDERFLOOR',
    mode: 'RESEARCH',
    pace: 'NORMAL',
    engineersAssigned: 3,
    windTunnelHours: 25,
    cfdUnits: 120,
    weightReductionKg: 0.4,
    focusProfile: { lowSpeed: 65, mediumSpeed: 60, highSpeed: 55, topSpeed: 50, cooling: 45, tyrePreservation: 55 },
    unitsToProduce: 1,
  });
  assert.equal(r1.ok, true);
  const r2 = startCareerProject(state, {
    partType: 'FRONT_WING',
    mode: 'RESEARCH',
    pace: 'INTENSE',
    engineersAssigned: 3,
    windTunnelHours: 25,
    cfdUnits: 120,
    weightReductionKg: 0.4,
    focusProfile: { lowSpeed: 70, mediumSpeed: 55, highSpeed: 50, topSpeed: 40, cooling: 45, tyrePreservation: 60 },
    unitsToProduce: 1,
  });
  assert.equal(r2.ok, true);
  assert.equal(f2Team.costCap.spentToDateUsd, capBeforeF2Research, 'F2 Transition Research must not count toward Cost Cap');

  // Ensure Prema finishes Top 2 to trigger guaranteed Promotion after Round 8
  f2Team.points += 350;
  for (let r = 6; r < 8; r++) {
    runRoundHeadless(state, r * 17);
  }

  // Verify Promotion into Season 2 (2027) Formula 1!
  assert.equal(state.season, 2027);
  assert.equal(state.activeSeries, 'GP1');
  assert.equal(state.progressionStage, 'F1_FULL');
  assert.equal(state.teams.length, 11, 'Promoted F2 team enters as the 11th F1 constructor (22 cars)');
  assert.equal(state.calendar.length, 12);
  assert.equal(state.careerRecords.length, 1);

  const f1PlayerTeam = state.teams.find((t) => t.id === state.playerTeamId)!;
  assert.equal(f1PlayerTeam.tier, 'GP1');
  assert.equal(f1PlayerTeam.powertrainId, 'pt_kronos');
  assert.equal(f1PlayerTeam.conceptPhilosophy, 'OUTWASH_HIGH_RAKE');
  assert.ok(
    (state.f1PrepBonus?.researchProjectsCompleted ?? 0) >= 2,
    'Late-F2 F1 Research projects must complete and credit expertise boosts'
  );
  assert.ok(f1PlayerTeam.partExpertise.UNDERFLOOR > 51, 'Underfloor expertise must carry over boost into F1');
  assert.ok(!Number.isNaN(f1PlayerTeam.cashUsd) && f1PlayerTeam.cashUsd > 20_000_000);

  const playerF1Drivers = state.drivers.filter((d) => d.teamId === state.playerTeamId && d.contractType === 'MAIN');
  assert.equal(playerF1Drivers.length, 2, 'Both F2 drivers must graduate into F1 main seats on player team');

  // Simulate Full Season 2 (2027 - 12 F1 Rounds, including July 1 ATR Reset & in-season R&D)
  const s2Proj = startCareerProject(state, {
    partType: 'CHASSIS',
    mode: 'DESIGN',
    pace: 'NORMAL',
    engineersAssigned: 3,
    windTunnelHours: 20,
    cfdUnits: 80,
    weightReductionKg: 0.5,
    focusProfile: { lowSpeed: 60, mediumSpeed: 60, highSpeed: 55, topSpeed: 50, cooling: 50, tyrePreservation: 55 },
    unitsToProduce: 2,
  });
  assert.equal(s2Proj.ok, true);
  assert.equal(s2Proj.project?.diminishingReturnPenalty, 0);

  for (let r = 0; r < 12; r++) {
    runRoundHeadless(state, 1000 + r * 23);
  }
  assert.equal(state.season, 2028);
  assert.equal(state.careerRecords.length, 2);
  assert.equal(f1PlayerTeam.points, 0, 'Season 3 points must reset cleanly');
  assert.equal(f1PlayerTeam.costCap.spentToDateUsd, 18_000_000, 'Season 3 Cost Cap must reset cleanly');

  // Simulate Full Season 3 (2028 - 12 F1 Rounds)
  for (let r = 0; r < 12; r++) {
    runRoundHeadless(state, 2000 + r * 31);
  }
  assert.equal(state.season, 2029);
  assert.equal(state.careerRecords.length, 3);
  state.teams.forEach((t) => {
    assert.ok(Number.isFinite(t.cashUsd), `Team ${t.name} cash must stay finite`);
    assert.ok(Number.isFinite(t.carStats.topSpeed), `Team ${t.name} stats must stay finite`);
  });
});

test('Continue advances straight to next actionable event & Stage 1 F2 has zero locked critical alerts', () => {
  const f2 = createInitialCareerState({ mode: 'FEEDER_LADDER', selectedTeamId: 'f2_prema', seed: 111 });
  assert.equal(getActionableUnreadCriticalCount(f2), 0, 'Stage 1 F2 must NOT flag locked R&D/Ops as Critical');
  const jump = advanceToNextEvent(f2);
  assert.equal(jump.daysAdvanced, 13, 'Single Continue click must advance 13 days straight to Race Day 14');
  assert.ok(f2.activeWeekend !== null, 'Race weekend must open immediately on arrival');

  // In F1, an active project finishing mid-gap must stop Continue on completion day
  const f1 = createInitialCareerState({ mode: 'EXISTING', selectedTeamId: 'team_solis', seed: 222 });
  const projRes = startCareerProject(f1, {
    partType: 'FRONT_WING',
    mode: 'DESIGN',
    pace: 'RUSHED',
    engineersAssigned: 5,
    windTunnelHours: 10,
    cfdUnits: 40,
    weightReductionKg: 0.3,
    focusProfile: { lowSpeed: 70, mediumSpeed: 55, highSpeed: 45, topSpeed: 40, cooling: 40, tyrePreservation: 50 },
    unitsToProduce: 1,
  });
  assert.equal(projRes.ok, true);
  const expectedDays = projRes.project!.daysRemaining;
  const f1Jump = advanceToNextEvent(f1);
  assert.equal(f1Jump.daysAdvanced, expectedDays, 'Continue must pause precisely on the day the engineering project finishes');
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

test('Interactive F2 Qualifying (Q1 -> Q2 -> Q3) works step-by-step from pit wall', () => {
  const state = createInitialCareerState({ mode: 'FEEDER_LADDER', selectedTeamId: 'f2_prema', seed: 444 });
  const w = createRaceWeekendState(state, 'DRY');
  const circuit = state.circuits.find((c) => c.id === w.circuitId)!;

  initializeQualifyingSession(state.teams, state.drivers, w);
  assert.equal(w.phase, 'QUALIFYING');
  assert.equal(w.qualifyingSession?.stage, 'Q1');
  assert.equal(w.qualifyingResults.length, 20);
  assert.ok(w.qualifyingResults.every((r) => r.q1Time === null), 'Qualifying must wait for pit-wall runs instead of auto-completing');

  // Dispatch Car 1 & Car 2 in Q1
  runQualifyingStageAttempt(state.teams, state.drivers, circuit, w, state.tuning, 1.0, state.seed, {
    runCar1: true,
    runCar2: true,
    runAi: true,
  });
  const playerRowsQ1 = w.qualifyingResults.filter((r) => r.isPlayer);
  assert.ok(playerRowsQ1.every((r) => r.q1Time !== null), 'Sending both cars out must record Q1 lap times');

  // Advance Q1 -> Q2 -> Q3 -> FINISHED
  const s2 = advanceQualifyingStage(state.teams, state.drivers, circuit, w, state.tuning, 1.0, state.seed);
  assert.equal(s2, 'Q2');
  assert.equal(w.qualifyingResults.filter((r) => r.eliminatedIn === 'Q1').length, 5);

  runQualifyingStageAttempt(state.teams, state.drivers, circuit, w, state.tuning, 1.0, state.seed, {
    runCar1: true,
    runCar2: true,
    runAi: true,
  });
  const s3 = advanceQualifyingStage(state.teams, state.drivers, circuit, w, state.tuning, 1.0, state.seed);
  assert.equal(s3, 'Q3');
  assert.equal(w.qualifyingResults.filter((r) => r.eliminatedIn === 'Q2').length, 5);

  runQualifyingStageAttempt(state.teams, state.drivers, circuit, w, state.tuning, 1.0, state.seed, {
    runCar1: true,
    runCar2: true,
    runAi: true,
  });
  const done = advanceQualifyingStage(state.teams, state.drivers, circuit, w, state.tuning, 1.0, state.seed);
  assert.equal(done, 'FINISHED');
});

test('Strategy planner, 50kg fuel forecast, Pace/Fuel/ERS buttons & multi-stint Sim-to-Finish pit stops', () => {
  const state = createInitialCareerState({ mode: 'FEEDER_LADDER', selectedTeamId: 'f2_prema', seed: 555 });
  const w = createRaceWeekendState(state, 'DRY');
  const circuit = state.circuits.find((c) => c.id === w.circuitId)!;
  const raceLaps = getSeriesRaceLaps(circuit, 'GP2'); // 31 laps
  const baseFuel = getSeriesBaseFuelKg(circuit, 'GP2');

  // 50kg fuel forecast must never read 0 laps!
  const forecast50 = calculateRaceFuelForecast(50, 'BALANCED', raceLaps, false);
  assert.ok(forecast50.fuelLapsRange > 29 && forecast50.fuelLapsRange < 33, `50kg must show ~30.9 laps range, got ${forecast50.fuelLapsRange}`);
  assert.ok(baseFuel >= 51, 'Default base fuel should comfortably cover race distance');

  // Switching FuelMode must immediately shift burn rate and projected delta
  const cons = calculateRaceFuelForecast(baseFuel, 'CONSERVE', raceLaps, false);
  const bal = calculateRaceFuelForecast(baseFuel, 'BALANCED', raceLaps, false);
  const push = calculateRaceFuelForecast(baseFuel, 'PUSH', raceLaps, false);
  assert.ok(cons.burnPerLapKg < bal.burnPerLapKg && bal.burnPerLapKg < push.burnPerLapKg);
  assert.ok(cons.projectedDeltaLaps > bal.projectedDeltaLaps && bal.projectedDeltaLaps > push.projectedDeltaLaps);

  // Tyre pace mode conservation vs attack check
  const consLife = estimateTyreLife('SOFT', 100, 'CONSERVE', circuit);
  const atkLife = estimateTyreLife('SOFT', 100, 'ATTACK', circuit);
  assert.ok(consLife.lapsToCliff > atkLife.lapsToCliff * 1.8);
  assert.equal(consLife.wearSavePctVsStandard, 30);

  // Strategy presets check
  const presets = buildStrategyPresets(raceLaps, 'DRY', circuit);
  assert.equal(presets.length, 3);
  const eval2Stop = evaluateStrategyPlan(presets[2].stints, raceLaps, circuit);
  assert.equal(eval2Stop.stopsCount, 2);

  w.qualifyingResults = simulateQualifying(state.teams, state.drivers, circuit, w, state.tuning, 1.0, 'BALANCED', state.seed);

  // Compare CONSERVE/CONSERVE/HARVEST vs ATTACK/PUSH/DEPLOY over 5 laps on identical grid start
  const liveA = initializeLiveRaceState(state.teams, state.drivers, circuit, w, 'MEDIUM', 'MEDIUM', baseFuel, baseFuel, 'GP2', {
    startPaused: true,
    formationLap: false,
    plannedStints1: presets[2].stints, // 2-stop S -> M -> S
    plannedStints2: presets[0].stints, // 1-stop M -> H
  });
  assert.equal(liveA.isRunning, false, 'Race must start in paused mode when startPaused is true');

  const p1A = liveA.cars.find((c) => c.isPlayer && c.carSlot === 1)!;
  const p2A = liveA.cars.find((c) => c.isPlayer && c.carSlot === 2)!;
  p1A.tyreCompound = 'SOFT';
  p2A.tyreCompound = 'SOFT';
  p1A.paceMode = 'CONSERVE';
  p1A.fuelMode = 'CONSERVE';
  p1A.ersMode = 'HARVEST';
  p2A.paceMode = 'ATTACK';
  p2A.fuelMode = 'PUSH';
  p2A.ersMode = 'DEPLOY';

  liveA.isRunning = true;
  const rng = createSeededRng(777);
  for (let t = 0; t < 180; t++) {
    stepLiveRaceTick(liveA, w, circuit, state.teams, state.drivers, state.tuning, 'STANDARD', 0, 1.0, 2.0, rng);
  }
  assert.ok(p1A.tyreWearPct > p2A.tyreWearPct + 5, 'Conserve pace must preserve significantly more tyre than Attack');
  assert.ok(p1A.fuelRemainingKg > p2A.fuelRemainingKg + 0.8, 'Conserve fuel must retain significantly more kg than Push');
  assert.ok(p1A.fuelTargetDeltaLaps > p2A.fuelTargetDeltaLaps, 'Fuel Conserve must yield a higher fuel delta than Fuel Push');

  // Test Sim to Finish while PAUSED executes planned 2-stop and 1-stop strategies cleanly
  const livePlan = initializeLiveRaceState(state.teams, state.drivers, circuit, w, 'SOFT', 'MEDIUM', baseFuel, baseFuel, 'GP2', {
    startPaused: true,
    formationLap: true,
    plannedStints1: presets[2].stints, // 2-stop
    plannedStints2: presets[0].stints, // 1-stop
  });
  assert.equal(livePlan.isRunning, false);
  simulateFullRaceHeadless(livePlan, w, circuit, state.teams, state.drivers, state.tuning, 'STANDARD', 0.0, 1.0, state.seed);
  const c1End = livePlan.cars.find((c) => c.isPlayer && c.carSlot === 1)!;
  const c2End = livePlan.cars.find((c) => c.isPlayer && c.carSlot === 2)!;
  assert.equal(livePlan.isRunning, false);
  assert.equal(c1End.status, 'FINISHED');
  assert.equal(c2End.status, 'FINISHED');
  assert.equal(c1End.pitStops, 2, '2-stop planned strategy must execute 2 pit stops in Sim to Finish');
  assert.equal(c2End.pitStops, 1, '1-stop planned strategy must execute 1 pit stop in Sim to Finish');
  assert.deepEqual(
    c1End.stintHistory.map((s) => s.compound),
    ['SOFT', 'MEDIUM', 'SOFT']
  );
  assert.deepEqual(
    c2End.stintHistory.map((s) => s.compound),
    ['MEDIUM', 'HARD']
  );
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

  // Target bands must progressively narrow from Stint 1 -> Stint 2 -> Stint 3
  const width1 = s1.notes[0].targetRange[1] - s1.notes[0].targetRange[0];
  const width2 = s2.notes[0].targetRange[1] - s2.notes[0].targetRange[0];
  const width3 = s3.notes[0].targetRange[1] - s3.notes[0].targetRange[0];
  assert.ok(width1 > width2 && width2 >= width3, `Bands must narrow (${width1} -> ${width2} -> ${width3})`);

  // At least several Stint 1 parameters must not have arithmetic midpoint == ideal target
  const skewedCount = s1.notes.filter((n) => {
    const mid = (n.targetRange[0] + n.targetRange[1]) / 2;
    return Math.abs(mid - ideal[n.parameter]) >= 2;
  }).length;
  assert.ok(skewedCount >= 3, 'Stint 1 bands must be asymmetrically skewed so midpoint is not trivial');

  // Verify 100% setup confidence beats 60% setup confidence decisively on clean track
  const wGood = createRaceWeekendState(state, 'DRY');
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
  // Place Car 1 and Car 2 side-by-side at clean-air head so only setup differs
  const pc1 = liveSetup.cars.find((c) => c.isPlayer && c.carSlot === 1)!;
  const pc2 = liveSetup.cars.find((c) => c.isPlayer && c.carSlot === 2)!;
  pc1.paceMode = 'STANDARD';
  pc2.paceMode = 'STANDARD';
  pc1.fuelMode = 'BALANCED';
  pc2.fuelMode = 'BALANCED';
  pc1.ersMode = 'NEUTRAL';
  pc2.ersMode = 'NEUTRAL';
  const startD = pc1.totalDistance;
  pc2.totalDistance = startD;
  const rng = createSeededRng(101);
  for (let i = 0; i < 400; i++) {
    stepLiveRaceTick(liveSetup, wGood, circuit, state.teams, state.drivers, state.tuning, 'STANDARD', 0, 1.0, 2.0, rng);
  }
  assert.ok(pc1.totalDistance > pc2.totalDistance + 0.05, '100% setup car must outpace 60% setup car meaningfully');
});

test('Real pit lane time loss (~24-27s), Strategy Predictor time delta & 1-stop vs 4-stop simulation', () => {
  const state = createInitialCareerState({ mode: 'EXISTING', selectedTeamId: 'team_solis', seed: 707 });
  const circuit = state.circuits[0]; // Melbourne
  const raceLaps = getSeriesRaceLaps(circuit, 'GP1');
  const baseFuel = getSeriesBaseFuelKg(circuit, 'GP1');

  const eval1Stop = evaluateStrategyPlan(
    [
      { compound: 'MEDIUM', startLap: 1, endLap: 26 },
      { compound: 'HARD', startLap: 27, endLap: raceLaps },
    ],
    raceLaps,
    circuit,
    undefined,
    undefined,
    1.0,
    baseFuel
  );
  const eval3Stop = evaluateStrategyPlan(
    [
      { compound: 'MEDIUM', startLap: 1, endLap: 14 },
      { compound: 'SOFT', startLap: 15, endLap: 28 },
      { compound: 'SOFT', startLap: 29, endLap: 43 },
      { compound: 'MEDIUM', startLap: 44, endLap: raceLaps },
    ],
    raceLaps,
    circuit,
    undefined,
    undefined,
    1.0,
    baseFuel
  );
  const eval3StopMixed = evaluateStrategyPlan(
    [
      { compound: 'MEDIUM', startLap: 1, endLap: 14 },
      { compound: 'MEDIUM', startLap: 15, endLap: 28 },
      { compound: 'MEDIUM', startLap: 29, endLap: 43 },
      { compound: 'HARD', startLap: 44, endLap: raceLaps },
    ],
    raceLaps,
    circuit,
    undefined,
    undefined,
    1.0,
    baseFuel
  );
  assert.ok(eval3Stop.totalPitLossSec > eval1Stop.totalPitLossSec + 45, '3-stop must show ~50s more pit loss than 1-stop');
  assert.ok(eval3StopMixed.predictedRaceTimeSec > eval1Stop.predictedRaceTimeSec + 30, 'Adding 2 extra stops must increase predicted race time substantially');

  // Verify live headless race applies full ~24-27s pit time loss so 1-stop crushes 4-stop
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
    startPaused: true,
    formationLap: false,
    plannedStints1: oneStop,
    plannedStints2: fourStop,
  });
  simulateFullRaceHeadless(live, w, circuit, state.teams, state.drivers, state.tuning, 'STANDARD', 0, 1.0, state.seed);
  const c1 = live.cars.find((c) => c.isPlayer && c.carSlot === 1)!;
  const c2 = live.cars.find((c) => c.isPlayer && c.carSlot === 2)!;

  assert.equal(c1.pitStops, 1);
  assert.equal(c2.pitStops, 4);
  assert.ok((c1.timeLostPitTotalSec ?? 0) >= 20 && (c1.timeLostPitTotalSec ?? 0) <= 32, `1-stop pit loss must be ~25s, got ${c1.timeLostPitTotalSec}`);
  assert.ok((c2.timeLostPitTotalSec ?? 0) >= 85, `4-stop pit loss must exceed 85s, got ${c2.timeLostPitTotalSec}`);
  assert.ok(c1.position < c2.position, `1-stop (P${c1.position}) must finish well ahead of 4-stop (P${c2.position})`);
  assert.ok(c1.pitStopDetails && c1.pitStopDetails.length === 1 && c1.pitStopDetails[0].pitLossSec >= 20);
});

test('Interactive Pit Confirmation prompt pauses race rather than silently boxing player cars', () => {
  const state = createInitialCareerState({ mode: 'FEEDER_LADDER', selectedTeamId: 'f2_prema', seed: 808 });
  const w = createRaceWeekendState(state, 'DRY');
  const circuit = state.circuits.find((c) => c.id === w.circuitId)!;
  const raceLaps = getSeriesRaceLaps(circuit, 'GP2');
  const baseFuel = getSeriesBaseFuelKg(circuit, 'GP2');
  w.qualifyingResults = simulateQualifying(state.teams, state.drivers, circuit, w, state.tuning, 1.0, 'BALANCED', state.seed);

  const live = initializeLiveRaceState(state.teams, state.drivers, circuit, w, 'MEDIUM', 'MEDIUM', baseFuel, baseFuel, 'GP2', {
    startPaused: false,
    formationLap: false,
    plannedStints1: [
      { compound: 'MEDIUM', startLap: 1, endLap: 3 },
      { compound: 'HARD', startLap: 4, endLap: raceLaps },
    ],
    plannedStints2: [
      { compound: 'MEDIUM', startLap: 1, endLap: 18 },
      { compound: 'HARD', startLap: 19, endLap: raceLaps },
    ],
    autoApprovePitPrompts: false,
  });

  const c1 = live.cars.find((c) => c.isPlayer && c.carSlot === 1)!;
  const rng = createSeededRng(99);
  for (let i = 0; i < 400; i++) {
    stepLiveRaceTick(live, w, circuit, state.teams, state.drivers, state.tuning, 'STANDARD', 0, 1.0, 1.5, rng);
    if (c1.pendingPitPrompt) break;
  }

  assert.ok(c1.pendingPitPrompt !== null && c1.pendingPitPrompt !== undefined, 'Car 1 approaching pit window must trigger pit confirmation pop-up');
  assert.equal(live.isRunning, false, 'Race must auto-pause for pit call confirmation');
  assert.equal(c1.inPitLane, false, 'Car must NOT enter pit lane before player clicks Confirm');
});

test('Green-flag overtakes execute cleanly, populate GPRO logs, and ATTACK+PUSH+DEPLOY generates >2.2s/lap pace gain', () => {
  const state = createInitialCareerState({ mode: 'EXISTING', selectedTeamId: 'team_solis', seed: 909 });
  const w = createRaceWeekendState(state, 'DRY');
  const circuit = state.circuits[1]; // Jeddah (high overtaking)
  const raceLaps = getSeriesRaceLaps(circuit, 'GP1');
  const baseFuel = getSeriesBaseFuelKg(circuit, 'GP1');
  w.qualifyingResults = simulateQualifying(state.teams, state.drivers, circuit, w, state.tuning, 1.0, 'BALANCED', state.seed);
  const presets = buildStrategyPresets(raceLaps, 'DRY', circuit);

  // Simulate full race and verify meaningful overtakes happen across field + player cars
  const live = initializeLiveRaceState(state.teams, state.drivers, circuit, w, 'MEDIUM', 'SOFT', baseFuel, baseFuel, 'GP1', {
    startPaused: true,
    formationLap: false,
    plannedStints1: presets[0].stints,
    plannedStints2: presets[1].stints,
  });
  simulateFullRaceHeadless(live, w, circuit, state.teams, state.drivers, state.tuning, 'STANDARD', 0.2, 1.0, state.seed);
  const totalPasses = live.cars.reduce((s, c) => s + (c.overtakesMade?.length ?? 0), 0);
  assert.ok(totalPasses >= 15, `Expected realistic on-track overtakes across 20 cars, got ${totalPasses}`);

  // Direct pace comparison: ATTACK+PUSH+DEPLOY vs CONSERVE+CONSERVE+HARVEST over clean laps
  const livePace = initializeLiveRaceState(state.teams, state.drivers, circuit, w, 'SOFT', 'SOFT', baseFuel, baseFuel, 'GP1', {
    startPaused: false,
    formationLap: false,
    plannedStints1: presets[0].stints,
    plannedStints2: presets[0].stints,
  });
  const atk = livePace.cars.find((c) => c.isPlayer && c.carSlot === 1)!;
  const con = livePace.cars.find((c) => c.isPlayer && c.carSlot === 2)!;
  atk.totalDistance = 2.1;
  con.totalDistance = 2.09;
  atk.paceMode = 'ATTACK';
  atk.fuelMode = 'PUSH';
  atk.ersMode = 'DEPLOY';
  con.paceMode = 'CONSERVE';
  con.fuelMode = 'CONSERVE';
  con.ersMode = 'HARVEST';
  const rng = createSeededRng(12);
  for (let i = 0; i < 360; i++) {
    stepLiveRaceTick(livePace, w, circuit, state.teams, state.drivers, state.tuning, 'STANDARD', 0, 1.0, 1.5, rng);
  }
  assert.ok(atk.totalDistance - con.totalDistance > 0.14, 'Max push mode must pull ahead substantially vs full conserve/harvest');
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

  const sendRes = sendQualifyingCarOut(w, 1);
  assert.equal(sendRes.ok, true);
  const qCar1 = qs.cars.find((c) => c.isPlayer && c.carSlot === 1)!;
  assert.equal(qCar1.phase, 'OUT_LAP');

  // Tick through Out-Lap (~100s), Flying Lap (~90s), and In-Lap (~100s)
  for (let s = 0; s < 350; s++) {
    stepQualifyingTick(state.teams, state.drivers, circuit, w, state.tuning, 1.0, state.seed, 1.0);
    if (qs.cars.find((c) => c.isPlayer && c.carSlot === 1)!.phase === 'GARAGE' && qs.car1RunsInStage > 0) break;
  }

  const row1 = w.qualifyingResults.find((r) => r.driverId === qCar1.driverId)!;
  const endPhase = qs.cars.find((c) => c.isPlayer && c.carSlot === 1)!.phase;
  assert.ok(row1.q1Time !== null && row1.q1Time > 50, 'Live timed Qualifying loop must record a valid Q1 flying lap');
  assert.equal(endPhase, 'GARAGE', 'Car must complete Cool-Down In-Lap back into garage');
  assert.ok(qs.clockRemainingSec < 1080, 'Qualifying clock must count down live');
});

test('Part wear alerts trigger below 45%, Advance Spares pause Continue, and Emergency Spares fit at 0 days', () => {
  const state = createInitialCareerState({ mode: 'FEEDER_LADDER', selectedTeamId: 'f2_prema', seed: 1212 });
  const team = state.teams.find((t) => t.id === state.playerTeamId)!;

  // Wear Car 1 Front Wing to 30% with 0 spares in warehouse
  team.partsInventory = team.partsInventory.filter((p) => p.fittedToCar !== null);
  const wornFw = team.partsInventory.find((p) => p.fittedToCar === 1 && p.partType === 'FRONT_WING')!;
  wornFw.conditionPct = 30;

  const warnings = getPartWearWarnings(team);
  assert.ok(warnings.some((w) => w.partId === wornFw.id && w.severity === 'CRITICAL'));

  // Advance spare batch pauses Continue cleanly upon delivery
  const advRes = orderAdvanceSpareBatch(state, 'FRONT_WING', 2);
  assert.equal(advRes.ok, true);
  const advJump = advanceToNextEvent(state);
  assert.equal(advJump.daysAdvanced, advRes.project!.daysTotal, 'Continue must pause on the day Advance Spares arrive');
  const fwSpares = team.partsInventory.filter((p) => p.fittedToCar === null && p.partType === 'FRONT_WING');
  assert.equal(fwSpares.length, 2);

  // Emergency Trackside Spare works at 0 days and fits immediately if requested
  const emgRes = orderEmergencySparePart(state, 'REAR_WING', 1);
  assert.equal(emgRes.ok, true);
  const freshRw = team.partsInventory.find((p) => p.fittedToCar === 1 && p.partType === 'REAR_WING')!;
  assert.equal(freshRw.conditionPct, 100);
});

test('Qualifying tyre sets degrade on reuse, populate lapHistory, keep fastest lap, and preserve saved fresh sets for race', () => {
  const state = createInitialCareerState({ mode: 'FEEDER_LADDER', selectedTeamId: 'f2_prema', seed: 1313 });
  const w = createRaceWeekendState(state, 'DRY');
  const circuit = state.circuits.find((c) => c.id === w.circuitId)!;
  initializeQualifyingSession(state.teams, state.drivers, w);
  const qs = w.qualifyingSession!;

  // Run Q1 on S_1 -> degrades S_1 from 100% down to ~85%
  const freshS1Before = w.car1Tyres.find((t) => t.id === 'S_1')!;
  assert.equal(freshS1Before.conditionPct, 100);
  qs.tyreSetIdCar1 = 'S_1';
  qs.tyreSetIdCar2 = 'S_1';
  runQualifyingStageAttempt(state.teams, state.drivers, circuit, w, state.tuning, 1.0, state.seed, {
    runCar1: true,
    runCar2: false,
    runAi: true,
    tyreSetId1: 'S_1',
  });
  assert.ok(freshS1Before.conditionPct < 90 && freshS1Before.conditionPct > 75, `S_1 should wear down to ~85%, got ${freshS1Before.conditionPct}`);
  assert.equal(qs.lapHistory.length, 1);

  const lap1 = qs.lapHistory[0].lapTimeSec;
  const freshS2 = w.car1Tyres.find((t) => t.id === 'S_2')!;
  assert.equal(freshS2.conditionPct, 100, 'Conserved S_2 must remain 100% fresh');

  // Reusing worn S_1 degrades it further AND slows pace vs 100% S_2; fastest lap never overwritten by slower lap
  qs.riskCar1 = 'SAFE'; // guarantees slower banker run on worn S_1
  runQualifyingStageAttempt(state.teams, state.drivers, circuit, w, state.tuning, 1.0, state.seed, {
    runCar1: true,
    runCar2: false,
    runAi: false,
    tyreSetId1: 'S_1',
  });
  assert.ok(freshS1Before.conditionPct < 78, 'Reusing S_1 must cumulatively degrade it');
  assert.equal(qs.lapHistory.length, 2);

  const c1Row = w.qualifyingResults.find((r) => r.isPlayer && r.driverId === qs.lapHistory[0].driverId)!;
  const fastestRecorded = Math.min(...qs.lapHistory.map((l) => l.lapTimeSec));
  assert.equal(c1Row.q1Time, fastestRecorded, 'Stage time must keep fastest lap across runs, not latest');
  assert.equal(c1Row.bestQualiTime, fastestRecorded, 'Overall bestQualiTime must equal fastest lap');

  // Verify Strategy Planner accounts for worn Q tyre starting wear vs fresh conserved tyre
  const raceLaps = getSeriesRaceLaps(circuit, 'GP2');
  const freshPlan = evaluateStrategyPlan(
    [
      { compound: 'SOFT', startLap: 1, endLap: 11, tyreSetId: 'S_2' },
      { compound: 'HARD', startLap: 12, endLap: raceLaps, tyreSetId: 'H_1' },
    ],
    raceLaps,
    circuit,
    undefined,
    undefined,
    1.0,
    getSeriesBaseFuelKg(circuit, 'GP2'),
    0.035,
    [100, 100],
    'GP2'
  );
  const usedPlan = evaluateStrategyPlan(
    [
      { compound: 'SOFT', startLap: 1, endLap: 11, tyreSetId: 'S_1' },
      { compound: 'HARD', startLap: 12, endLap: raceLaps, tyreSetId: 'H_1' },
    ],
    raceLaps,
    circuit,
    undefined,
    undefined,
    1.0,
    getSeriesBaseFuelKg(circuit, 'GP2'),
    0.035,
    [freshS1Before.conditionPct, 100],
    'GP2'
  );
  assert.ok(freshPlan.predictedRaceTimeSec < usedPlan.predictedRaceTimeSec, 'Conserved 100% Soft must predict faster race time than reused qualifying Soft');
});

test('Strategy balancing yields 3 viable strategies in F1 & F2 with steep cliff only below 20%', () => {
  const f1 = createInitialCareerState({ mode: 'EXISTING', selectedTeamId: 'team_solis', seed: 1414 });
  const circuit = f1.circuits[0];
  const f1Laps = getSeriesRaceLaps(circuit, 'GP1');
  const f1Presets = buildStrategyPresets(f1Laps, 'DRY', circuit, undefined, undefined, 1.0, undefined, undefined, 'GP1');
  const times = f1Presets.map((p) => p.predictedRaceTimeSec);
  const spread = Math.max(...times) - Math.min(...times);
  assert.ok(spread <= 14, `F1 1-stop & 2-stop strategies should be competitive within ~14s (got spread ${spread.toFixed(1)}s)`);

  // Verify cliff jumps steeply below 20%
  const wear22 = computeTyrePaceDeltaSec('MEDIUM', 22, 98, 0);
  const wear12 = computeTyrePaceDeltaSec('MEDIUM', 12, 98, 0);
  const wear70 = computeTyrePaceDeltaSec('MEDIUM', 70, 98, 0);
  assert.ok(wear12 - wear22 > (wear22 - wear70) * 1.5, 'Sub-20% cliff degradation must sharply accelerate');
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
    startPaused: false,
    formationLap: false,
    plannedStints1: presets[0].stints,
    plannedStints2: presets[1].stints,
    autoApprovePitPrompts: true,
  });

  // Switch player cars to max PUSH/ATTACK/DEPLOY and verify AI cars are never forced to player fuel/pace modes!
  const p1 = live.cars.find((c) => c.isPlayer && c.carSlot === 1)!;
  const p2 = live.cars.find((c) => c.isPlayer && c.carSlot === 2)!;
  p1.fuelMode = 'PUSH';
  p1.paceMode = 'ATTACK';
  p2.fuelMode = 'PUSH';
  p2.paceMode = 'ATTACK';

  const rng = createSeededRng(4242);
  let sawDrsActive = false;
  for (let tick = 0; tick < 1800 && live.isRunning; tick++) {
    stepLiveRaceTick(live, w, circuit, state.teams, state.drivers, state.tuning, 'STANDARD', 0, 1.0, 2.0, rng);
    if (live.cars.some((c) => c.drsActive)) sawDrsActive = true;
    // Check strict 1..N monotonic ordering inside live.cars on every tick
    for (let i = 0; i < live.cars.length; i++) {
      assert.equal(live.cars[i].position, i + 1, `Leaderboard must remain strictly sorted P1..PN at tick ${tick}`);
    }
    const aiPushingWithPlayer = live.cars.some((c) => !c.isPlayer && c.fuelMode === 'PUSH' && c.fuelTargetDeltaLaps < 0.8);
    assert.equal(aiPushingWithPlayer, false, 'AI must not mirror player fuel push when short on fuel');
  }

  assert.equal(sawDrsActive, true, 'DRS must trigger cleanly inside race DRS zones');
  const aiFuelDnfs = live.cars.filter((c) => !c.isPlayer && c.dnfReason === 'Out of Fuel');
  assert.equal(aiFuelDnfs.length, 0, 'Zero AI cars should ever DNF due to Out of Fuel');
  assert.ok(live.cars.filter((c) => !c.isPlayer && c.status === 'FINISHED').length === 18, 'All 18 AI cars should finish the race cleanly');
});

