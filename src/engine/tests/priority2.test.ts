import test from 'node:test';
import assert from 'node:assert/strict';
import { RACE_PHYSICS_CONSTANTS } from '../../config';
import {
  advanceCareerDays,
  advanceToNextSeason,
  buildAiWeaknessTargetProfile,
  convertEngineeringPointsToRnD,
  createInitialCareerState,
  getFocusProfileKey,
  runAutonomousAiRnDTick,
  runPrivateTestSession,
  selectAiTargetPartType,
  startCareerProject,
} from '../economy';
import { createSeededRng } from '../physics';

test('P2.1 AI part selector targets weakest expertise and avoids repeating last slider profile', () => {
  const state = createInitialCareerState({ mode: 'EXISTING', selectedTeamId: 'team_solis', seed: 911 });
  const aiTeam = state.teams.find((t) => !t.isPlayer)!;
  aiTeam.partExpertise = {
    CHASSIS: 85,
    FRONT_WING: 84,
    REAR_WING: 86,
    SIDEPODS: 82,
    UNDERFLOOR: 42,
    SUSPENSION: 85,
  };
  aiTeam.carStats.lowSpeedCornering = 68;

  const rng = createSeededRng(911);
  const selected = selectAiTargetPartType(aiTeam, rng);
  assert.equal(selected, 'UNDERFLOOR');

  const firstProfile = buildAiWeaknessTargetProfile(aiTeam, 'UNDERFLOOR', rng);
  aiTeam.lastDesignProfileByPart.UNDERFLOOR = getFocusProfileKey(firstProfile);
  const secondProfile = buildAiWeaknessTargetProfile(aiTeam, 'UNDERFLOOR', rng);
  assert.notEqual(getFocusProfileKey(secondProfile), aiTeam.lastDesignProfileByPart.UNDERFLOOR);
});

test('P2.2 Autonomous AI R&D starts engineering projects and auto-fits superior warehouse spares', () => {
  const state = createInitialCareerState({ mode: 'EXISTING', selectedTeamId: 'team_solis', seed: 912 });
  const aiTeam = state.teams.find((t) => !t.isPlayer)!;
  aiTeam.activeProjects = [];
  aiTeam.cashUsd = 28_000_000;
  const oldUnderfloor = aiTeam.partsInventory.find((p) => p.partType === 'UNDERFLOOR' && p.fittedToCar === 1)!;
  const superSpareId = 'spare_ai_underfloor_test';
  aiTeam.partsInventory.push({
    ...oldUnderfloor,
    id: superSpareId,
    iteration: oldUnderfloor.iteration + 2,
    conditionPct: 100,
    fittedToCar: null,
    actualRating: oldUnderfloor.actualRating + 5.0,
    projectedRating: oldUnderfloor.projectedRating + 5.0,
  });

  const tick = runAutonomousAiRnDTick(state, createSeededRng(912));
  assert.ok(tick.partsFitted >= 1, 'AI must auto-fit superior spare parts');
  assert.ok(tick.projectsStarted >= 1, 'AI must launch autonomous R&D projects');

  const nowFitted = aiTeam.partsInventory.find((p) => p.id === superSpareId)!;
  assert.equal(nowFitted.fittedToCar, 1);
  assert.ok(aiTeam.activeProjects.length >= 1);
});

test('P2.3 Post-July-1 AI Research pivot & next-season expertise carryover applied after winter nerfs', () => {
  const state = createInitialCareerState({ mode: 'EXISTING', selectedTeamId: 'team_solis', seed: 913 });
  state.dayOfYear = RACE_PHYSICS_CONSTANTS.JULY_1_DAY_OF_YEAR + 7;
  state.teams.forEach((t) => {
    if (!t.isPlayer) {
      t.activeProjects = [];
      t.cashUsd = 30_000_000;
    }
  });

  runAutonomousAiRnDTick(state, createSeededRng(913));
  const aiProjects = state.teams.filter((t) => !t.isPlayer).flatMap((t) => t.activeProjects);
  const researchCount = aiProjects.filter((p) => p.mode === 'RESEARCH').length;
  assert.ok(aiProjects.length >= 5);
  assert.ok(researchCount / aiProjects.length >= 0.7, `Expected post-July-1 Research pivot (>=70%, got ${researchCount}/${aiProjects.length})`);

  const playerTeam = state.teams.find((t) => t.id === state.playerTeamId)!;
  const baselineUnderfloor = 70;
  playerTeam.partExpertise.UNDERFLOOR = baselineUnderfloor;
  playerTeam.nextYearResearchExpertise = { UNDERFLOOR: 6.5 };

  advanceToNextSeason(state);
  const expectedPostNerf = Number((baselineUnderfloor * (1 - state.tuning.regulation_nerf_magnitude)).toFixed(1));
  const expectedWithCarryover = Number((expectedPostNerf + 6.5).toFixed(1));
  assert.equal(playerTeam.partExpertise.UNDERFLOOR, expectedWithCarryover);
});

test('P2.4 Private Testing session reveals part correlation and builds TP, EP, expertise & telemetry', () => {
  const state = createInitialCareerState({ mode: 'EXISTING', selectedTeamId: 'team_solis', seed: 914 });
  const playerTeam = state.teams.find((t) => t.id === state.playerTeamId)!;
  const driver = state.drivers.find((d) => d.teamId === playerTeam.id && d.seatIndex === 1)!;
  const circuit = state.circuits[0];

  playerTeam.partsInventory[0].correlationRevealed = false;
  const prevCash = playerTeam.cashUsd;
  const prevExp = playerTeam.partExpertise.UNDERFLOOR;
  const prevTelem = circuit.telemetryKnowledgePct;

  const res = runPrivateTestSession(state, {
    driverId: driver.id,
    focusArea: 'AERO_CORRELATION',
    intensity: 'HALF_DAY',
    circuitId: circuit.id,
  });

  assert.equal(res.ok, true);
  assert.ok(res.result);
  assert.ok(playerTeam.cashUsd < prevCash);
  assert.ok((playerTeam.testPoints ?? 0) > 0);
  assert.ok((playerTeam.engineeringPoints ?? 0) > 0);
  assert.ok(playerTeam.partExpertise.UNDERFLOOR > prevExp);
  assert.ok(circuit.telemetryKnowledgePct > prevTelem);
  assert.equal(playerTeam.partsInventory[0].correlationRevealed, true);
});

test('P2.5 Converting 25 Engineering Points accelerates active R&D lead time and boosts projected gain', () => {
  const state = createInitialCareerState({ mode: 'EXISTING', selectedTeamId: 'team_solis', seed: 915 });
  const playerTeam = state.teams.find((t) => t.id === state.playerTeamId)!;
  playerTeam.engineeringPoints = 30;
  playerTeam.cashUsd = 20_000_000;

  const startRes = startCareerProject(state, {
    partType: 'UNDERFLOOR',
    mode: 'DESIGN',
    pace: 'NORMAL',
    engineersAssigned: 2,
    windTunnelHours: 24,
    cfdUnits: 120,
    weightReductionKg: 0.5,
    focusProfile: { lowSpeed: 65, mediumSpeed: 60, highSpeed: 60, topSpeed: 55, cooling: 50, tyrePreservation: 55 },
    unitsToProduce: 2,
  });
  assert.equal(startRes.ok, true);
  const project = startRes.project!;
  const prevDays = project.daysRemaining;
  const prevGain = project.projectedGain;

  const conv = convertEngineeringPointsToRnD(state, { projectId: project.id });
  assert.equal(conv.ok, true);
  assert.equal(playerTeam.engineeringPoints, 5);
  assert.ok(project.daysRemaining < prevDays, 'EP boost must shorten R&D lead time');
  assert.equal(project.projectedGain, Number((prevGain + 0.55).toFixed(2)));

  advanceCareerDays(state, 1);
  assert.ok(project.daysRemaining <= prevDays - 1);
});
