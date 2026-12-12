import test from 'node:test';
import assert from 'node:assert/strict';
import { RACE_PHYSICS_CONSTANTS } from '../../config';
import { TUNING_DEFAULTS } from '../../data/tuning';
import { createInitialCareerState, createRaceWeekendState, finalizeRaceWeekend } from '../economy';
import {
  computeSetupPhysicsImpact,
  createSeededRng,
  getCircuitCompoundSpecs,
  getSeriesBaseFuelKg,
  initializeLiveRaceState,
  simulateQualifying,
  stepLiveRaceTick,
  stepSingleRacingCar,
  triggerCarPitEntry,
} from '../physics';

test('P1.1 C1-C5 circuit compound specs vary peak grip, wear rate, warmup, and thermal window', () => {
  const state = createInitialCareerState({ mode: 'EXISTING', selectedTeamId: 'team_solis', seed: 901 });
  const sakhir = state.circuits.find((c) => c.id === 'cir_sakhir')!;
  const monza = state.circuits.find((c) => c.id === 'cir_brianza')!;

  const sakhirSoft = getCircuitCompoundSpecs(sakhir, 'SOFT');
  const monzaSoft = getCircuitCompoundSpecs(monza, 'SOFT');
  const sakhirHard = getCircuitCompoundSpecs(sakhir, 'HARD');

  assert.equal(sakhirHard.code, 'C1');
  assert.equal(sakhirSoft.code, 'C3');
  assert.equal(monzaSoft.code, 'C5');
  assert.ok(monzaSoft.gripBonusSec < sakhirSoft.gripBonusSec, 'C5 must offer faster peak grip than C3');
  assert.ok(monzaSoft.baseWearPerLap > sakhirSoft.baseWearPerLap, 'C5 must wear faster than C3');
  assert.ok(monzaSoft.warmupRateMult > sakhirSoft.warmupRateMult, 'C5 must warm up faster than C3');
  assert.ok(monzaSoft.optimalMaxC < sakhirHard.optimalMaxC, 'C5 operating window must sit cooler than C1');
});

test('P1.2 Setup coupling drives drag/top speed and asymmetric front/rear axle wear & carcass heat', () => {
  const state = createInitialCareerState({ mode: 'EXISTING', selectedTeamId: 'team_solis', seed: 902 });
  const monza = state.circuits.find((c) => c.id === 'cir_brianza')!;

  const lowDrag = { frontWing: 22, rearWing: 20, antiRoll: 60, camber: 50, toeOut: 38 };
  const highDrag = { frontWing: 88, rearWing: 88, antiRoll: 60, camber: 50, toeOut: 38 };
  const lowImpact = computeSetupPhysicsImpact(lowDrag, monza, 88);
  const highImpact = computeSetupPhysicsImpact(highDrag, monza, 88);
  assert.ok(lowImpact.topSpeedOffsetKph > highImpact.topSpeedOffsetKph + 8);
  assert.ok(lowImpact.setupPaceDeltaSec < highImpact.setupPaceDeltaSec);

  const oversteerSetup = { frontWing: 84, rearWing: 28, antiRoll: 50, camber: 50, toeOut: 85 };
  const understeerSetup = { frontWing: 28, rearWing: 84, antiRoll: 50, camber: 50, toeOut: 20 };
  const osImpact = computeSetupPhysicsImpact(oversteerSetup, monza, 85);
  const usImpact = computeSetupPhysicsImpact(understeerSetup, monza, 85);
  assert.ok(osImpact.rearWearBias > osImpact.frontWearBias && osImpact.rearTempBiasC > osImpact.frontTempBiasC);
  assert.ok(usImpact.frontWearBias > usImpact.rearWearBias && usImpact.frontTempBiasC > usImpact.rearTempBiasC);

  const weekend = createRaceWeekendState(state, 'DRY');
  weekend.car1Setup = oversteerSetup;
  weekend.car2Setup = understeerSetup;
  weekend.car1SetupConfidencePct = 85;
  weekend.car2SetupConfidencePct = 85;
  weekend.qualifyingResults = simulateQualifying(state.teams, state.drivers, monza, weekend, state.tuning, 1.0, 'BALANCED', 902);
  const fuel = getSeriesBaseFuelKg(monza, 'GP1');
  const live = initializeLiveRaceState(state.teams, state.drivers, monza, weekend, 'MEDIUM', 'MEDIUM', fuel, fuel, 'GP1', {
    startPaused: false,
    formationLap: false,
  });
  const c1 = live.cars.find((c) => c.isPlayer && c.carSlot === 1)!;
  const c2 = live.cars.find((c) => c.isPlayer && c.carSlot === 2)!;
  const rng = createSeededRng(902);
  for (let i = 0; i < 60; i++) {
    stepLiveRaceTick(live, weekend, monza, state.teams, state.drivers, state.tuning, 'STANDARD', 0, 1.0, 1.5, rng);
  }
  assert.ok((c1.tyreWearRearPct ?? 100) < (c1.tyreWearFrontPct ?? 100), 'Oversteer car must wear rear axle faster');
  assert.ok((c2.tyreWearFrontPct ?? 100) < (c2.tyreWearRearPct ?? 100), 'Understeer car must wear front axle faster');
});

test('P1.3 Thermal brake fade (>780C) and PU derating (>123C) trigger telemetry & slow lap pace', () => {
  const state = createInitialCareerState({ mode: 'EXISTING', selectedTeamId: 'team_solis', seed: 903 });
  const sakhir = state.circuits[0];
  const weekend = createRaceWeekendState(state, 'DRY');
  weekend.qualifyingResults = simulateQualifying(state.teams, state.drivers, sakhir, weekend, state.tuning, 1.0, 'BALANCED', 903);
  const fuel = getSeriesBaseFuelKg(sakhir, 'GP1');
  const live = initializeLiveRaceState(state.teams, state.drivers, sakhir, weekend, 'MEDIUM', 'MEDIUM', fuel, fuel, 'GP1', {
    startPaused: false,
    formationLap: false,
  });

  const baseCar = live.cars.find((c) => c.isPlayer && c.carSlot === 1)!;
  baseCar.paceMode = 'STANDARD';
  baseCar.fuelMode = 'BALANCED';
  baseCar.ersMode = 'NEUTRAL';
  baseCar.totalDistance = 1.1;

  const coolCar = { ...baseCar, brakeTempC: 420, puTempC: 92 };
  const hotCar = { ...baseCar, brakeTempC: 890, puTempC: 129 };

  stepSingleRacingCar(coolCar, null, 99, live, weekend, sakhir, state.teams, state.drivers, TUNING_DEFAULTS, 0, 1.0, 0.5, createSeededRng(11));
  stepSingleRacingCar(hotCar, null, 99, live, weekend, sakhir, state.teams, state.drivers, TUNING_DEFAULTS, 0, 1.0, 0.5, createSeededRng(11));

  assert.ok((hotCar.brakeTempC ?? 0) > RACE_PHYSICS_CONSTANTS.BRAKE_FADE_THRESHOLD_C);
  assert.ok((hotCar.puTempC ?? 0) > 123);
  assert.equal(hotCar.ersModeActiveReason, 'Thermal PU Derating (>123°C)');
  assert.ok(coolCar.totalDistance > hotCar.totalDistance, 'Overheated brakes and derated PU must lose distance');
});

test('P1.4 Dynamic track evolution increases dry grip and shifts weather/grip on arriving rain', () => {
  const state = createInitialCareerState({ mode: 'EXISTING', selectedTeamId: 'team_solis', seed: 904 });
  const circuit = state.circuits[0];
  const weekend = createRaceWeekendState(state, 'DRY');
  weekend.rainForecastMinutes = [
    { minOffset: 0, intensityMm: 0 },
    { minOffset: 60, intensityMm: 0 },
  ];
  weekend.qualifyingResults = simulateQualifying(state.teams, state.drivers, circuit, weekend, state.tuning, 1.0, 'BALANCED', 904);
  const fuel = getSeriesBaseFuelKg(circuit, 'GP1');
  const live = initializeLiveRaceState(state.teams, state.drivers, circuit, weekend, 'MEDIUM', 'MEDIUM', fuel, fuel, 'GP1', {
    startPaused: false,
    formationLap: false,
  });

  const initialGrip = weekend.trackGripLevel;
  const rng = createSeededRng(904);
  for (let i = 0; i < 40; i++) {
    stepLiveRaceTick(live, weekend, circuit, state.teams, state.drivers, state.tuning, 'STANDARD', 0, 1.0, 2.0, rng);
  }
  const dryPeakGrip = weekend.trackGripLevel;
  assert.ok(dryPeakGrip > initialGrip, `Dry rubbering-in must increase grip (${initialGrip} -> ${dryPeakGrip})`);

  weekend.rainForecastMinutes = [
    { minOffset: 0, intensityMm: 0 },
    { minOffset: 2, intensityMm: 2.8 },
  ];
  live.simTimeSec = 180;
  for (let i = 0; i < 40; i++) {
    stepLiveRaceTick(live, weekend, circuit, state.teams, state.drivers, state.tuning, 'STANDARD', 0, 1.0, 2.0, rng);
  }
  assert.ok(weekend.trackWaterDepthMm >= 1.6, 'Standing water must accumulate when rain hits');
  assert.equal(weekend.weatherCondition, 'WET');
  assert.ok(weekend.trackGripLevel < dryPeakGrip, 'Standing water must wash away track grip');
});

test('P1.5 Double-stack hold, two-compound +30s dry penalty, and thermal PU pool degradation', () => {
  const state = createInitialCareerState({ mode: 'EXISTING', selectedTeamId: 'team_solis', seed: 905 });
  const circuit = state.circuits[0];
  const weekend = createRaceWeekendState(state, 'DRY');
  weekend.rainForecastMinutes = [
    { minOffset: 0, intensityMm: 0 },
    { minOffset: 60, intensityMm: 0 },
  ];
  weekend.qualifyingResults = simulateQualifying(state.teams, state.drivers, circuit, weekend, state.tuning, 1.0, 'BALANCED', 905);
  const fuel = getSeriesBaseFuelKg(circuit, 'GP1');
  const live = initializeLiveRaceState(state.teams, state.drivers, circuit, weekend, 'HARD', 'MEDIUM', fuel, fuel, 'GP1', {
    startPaused: false,
    formationLap: false,
  });

  const c1 = live.cars.find((c) => c.isPlayer && c.carSlot === 1)!;
  const c2 = live.cars.find((c) => c.isPlayer && c.carSlot === 2)!;
  const team = state.teams.find((t) => t.id === c1.teamId)!;
  const rng = createSeededRng(905);

  triggerCarPitEntry(c1, circuit, team, 'PLANNED', rng, live);
  const wasDoubleStacked = triggerCarPitEntry(c2, circuit, team, 'PLANNED', rng, live);
  assert.equal(wasDoubleStacked, true);
  assert.ok((c2.pitCurrentTotalSec ?? 0) >= (c1.pitCurrentTotalSec ?? 0) + 2.0);
  assert.ok(live.events.some((e) => e.id.startsWith('ev_dstack_')));

  // Verify +30s penalty on 0-stop dry race
  const shortLive = initializeLiveRaceState(state.teams, state.drivers, circuit, weekend, 'HARD', 'MEDIUM', fuel, fuel, 'GP1', {
    startPaused: false,
    formationLap: false,
    plannedStints1: [{ compound: 'HARD', startLap: 1, endLap: 2 }],
    plannedStints2: [
      { compound: 'MEDIUM', startLap: 1, endLap: 1 },
      { compound: 'HARD', startLap: 2, endLap: 2 },
    ],
  });
  shortLive.totalLaps = 2;
  shortLive.autoApprovePitPrompts = true;
  for (let i = 0; i < 200 && shortLive.isRunning; i++) {
    stepLiveRaceTick(shortLive, weekend, circuit, state.teams, state.drivers, state.tuning, 'STANDARD', 0, 1.0, 2.0, createSeededRng(12));
  }
  const sc1 = shortLive.cars.find((c) => c.isPlayer && c.carSlot === 1)!;
  const sc2 = shortLive.cars.find((c) => c.isPlayer && c.carSlot === 2)!;
  assert.equal(sc1.status, 'FINISHED');
  assert.equal(sc1.penaltySeconds, RACE_PHYSICS_CONSTANTS.TWO_COMPOUND_PENALTY_SEC);
  assert.equal(sc2.penaltySeconds, 0);

  // Verify thermal PU wear in finalizeRaceWeekend
  sc1.puTempC = 130;
  sc2.puTempC = 92;
  weekend.liveRace = shortLive;
  state.activeWeekend = weekend;
  finalizeRaceWeekend(state);
  const pTeam = state.teams.find((t) => t.id === state.playerTeamId)!;
  const ice1 = pTeam.powertrainPool.car1.ice[0];
  const ice2 = pTeam.powertrainPool.car2.ice[0];
  assert.ok(ice1.conditionPct < ice2.conditionPct, `Hot PU (${ice1.conditionPct}%) must wear faster than cool PU (${ice2.conditionPct}%)`);
});
