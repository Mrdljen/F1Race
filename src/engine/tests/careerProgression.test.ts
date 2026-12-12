import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceToNextEvent,
  applyMentalityShift,
  createInitialCareerState,
  evaluateCostCapStatus,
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
} from '../economy';
import { runRoundHeadless } from './testHelpers';

test('Cost Cap excludes warehouse spares until fitted and enforces Minor/Material sanctions', () => {
  const state = createInitialCareerState({ mode: 'EXISTING', selectedTeamId: 'team_solis', seed: 101 });
  const team = state.teams.find((t) => t.id === state.playerTeamId)!;
  const initialSpent = team.costCap.spentToDateUsd;
  const initialExcluded = team.costCap.excludedWarehouseSparesUsd;

  const res = startCarPartProject(
    team,
    state.staff,
    {
      partType: 'FRONT_WING', mode: 'MANUFACTURE', pace: 'NORMAL', engineersAssigned: 2,
      windTunnelHours: 0, cfdUnits: 0, weightReductionKg: 0,
      focusProfile: { lowSpeed: 50, mediumSpeed: 50, highSpeed: 50, topSpeed: 50, cooling: 50, tyrePreservation: 50 },
      unitsToProduce: 1,
    },
    state.tuning
  );
  assert.equal(res.ok, true);
  assert.equal(team.costCap.spentToDateUsd, initialSpent);
  assert.ok(team.costCap.excludedWarehouseSparesUsd > initialExcluded);

  const spare = team.partsInventory.find((p) => p.fittedToCar === null)!;
  fitPartToCar(team, spare.id, 1, state.tuning);
  assert.equal(team.costCap.spentToDateUsd, initialSpent + spare.manufactureCostUsd);

  team.costCap.spentToDateUsd = 138_000_000;
  const minor = evaluateCostCapStatus(team, state.tuning);
  assert.equal(minor.status, 'MINOR_BREACH');
  assert.equal(minor.fineUsd, 4_500_000);
  assert.equal(minor.atrCutPct, 0.125);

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

  const first = startCarPartProject(team, state.staff, { partType: 'REAR_WING', mode: 'DESIGN', pace: 'NORMAL', engineersAssigned: 2, windTunnelHours: 10, cfdUnits: 40, weightReductionKg: 0.5, focusProfile: profile, unitsToProduce: 1 }, state.tuning);
  assert.equal(first.ok, true);
  assert.equal(first.project?.diminishingReturnPenalty, 0);

  const second = startCarPartProject(team, state.staff, { partType: 'REAR_WING', mode: 'DESIGN', pace: 'NORMAL', engineersAssigned: 2, windTunnelHours: 10, cfdUnits: 40, weightReductionKg: 0.5, focusProfile: profile, unitsToProduce: 1 }, state.tuning);
  assert.equal(second.ok, true);
  assert.equal(second.project?.diminishingReturnPenalty, 0.25);
  assert.ok((second.project?.projectedGain ?? 99) < (first.project?.projectedGain ?? 0));

  const third = startCarPartProject(team, state.staff, { partType: 'REAR_WING', mode: 'DESIGN', pace: 'NORMAL', engineersAssigned: 2, windTunnelHours: 10, cfdUnits: 40, weightReductionKg: 0.5, focusProfile: { ...profile, cooling: 75 }, unitsToProduce: 1 }, state.tuning);
  assert.equal(third.ok, true);
  assert.equal(third.project?.diminishingReturnPenalty, 0);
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
  assert.equal(topGp2.feederTier, undefined);
  assert.equal(grads.gp3Champ, topGp3.name);
  assert.equal(topGp3.feederTier, 'GP2');
});

test('One-click affiliate promotion moves academy driver into Car 2 race seat', () => {
  const state = createInitialCareerState({ mode: 'EXISTING', selectedTeamId: 'team_albion' });
  const res = promoteAffiliateToSeat(state, 'drv_aff_mercer', 2);
  assert.equal(res.ok, true);
  const mercer = state.drivers.find((d) => d.id === 'drv_aff_mercer')!;
  assert.equal(mercer.contractType, 'MAIN');
  assert.equal(mercer.seatIndex, 2);
});

test('Data Pack JSON validator catches invalid payloads and accepts valid overrides', () => {
  const bad = validateDataPack('{"tuning":{"cost_cap_limit_usd":100}}');
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.length >= 1);
  assert.equal(validateDataPack('{"tuning":{"cost_cap_limit_usd":145000000,"mentality_stat_cap":2.0}}').valid, true);
});

test('3-Season Virtual Playtest: F2 Guided Start -> Late-F2 F1 Transition Prep -> F1 Promotion -> 2 Full F1 Seasons', () => {
  const state = createInitialCareerState({ mode: 'FEEDER_LADDER', selectedTeamId: 'f2_prema', seed: 202605 });
  assert.equal(state.activeSeries, 'GP2');
  assert.equal(state.teams.length, 10);
  assert.equal(state.calendar.length, 8);
  let unlocks = getProgressionUnlocks(state);
  assert.equal(unlocks.stage, 'F2_BASICS');
  assert.equal(unlocks.canAccessFacilitiesOps, false);
  assert.equal(unlocks.canAccessF1RnD, false);

  for (let r = 0; r < 3; r++) runRoundHeadless(state, r * 17);
  unlocks = getProgressionUnlocks(state);
  assert.equal(unlocks.stage, 'F2_OPERATIONS');
  assert.equal(unlocks.canAccessFacilitiesOps, true);
  assert.equal(unlocks.canAccessDriverMarket, true);
  assert.equal(unlocks.canAccessF1RnD, false);

  for (let r = 3; r < 6; r++) runRoundHeadless(state, r * 17);
  const f2Team = state.teams.find((t) => t.id === state.playerTeamId)!;
  if (!state.f1TransitionUnlocked) {
    f2Team.cashUsd = Math.max(f2Team.cashUsd, 6_000_000);
    assert.equal(unlockF1TransitionManually(state).ok, true);
  }
  unlocks = getProgressionUnlocks(state);
  assert.equal(unlocks.stage, 'F2_F1_TRANSITION');
  assert.equal(unlocks.canAccessF1RnD, true);

  setF1TransitionChoice(state, 'pt_kronos', 'OUTWASH_HIGH_RAKE');
  const capBefore = f2Team.costCap.spentToDateUsd;
  assert.equal(startCareerProject(state, { partType: 'UNDERFLOOR', mode: 'RESEARCH', pace: 'NORMAL', engineersAssigned: 3, windTunnelHours: 25, cfdUnits: 120, weightReductionKg: 0.4, focusProfile: { lowSpeed: 65, mediumSpeed: 60, highSpeed: 55, topSpeed: 50, cooling: 45, tyrePreservation: 55 }, unitsToProduce: 1 }).ok, true);
  assert.equal(startCareerProject(state, { partType: 'FRONT_WING', mode: 'RESEARCH', pace: 'INTENSE', engineersAssigned: 3, windTunnelHours: 25, cfdUnits: 120, weightReductionKg: 0.4, focusProfile: { lowSpeed: 70, mediumSpeed: 55, highSpeed: 50, topSpeed: 40, cooling: 45, tyrePreservation: 60 }, unitsToProduce: 1 }).ok, true);
  assert.equal(f2Team.costCap.spentToDateUsd, capBefore);

  f2Team.points += 350;
  for (let r = 6; r < 8; r++) runRoundHeadless(state, r * 17);

  assert.equal(state.season, 2027);
  assert.equal(state.activeSeries, 'GP1');
  assert.equal(state.progressionStage, 'F1_FULL');
  assert.equal(state.teams.length, 11);
  assert.equal(state.calendar.length, 12);
  const f1PlayerTeam = state.teams.find((t) => t.id === state.playerTeamId)!;
  assert.equal(f1PlayerTeam.powertrainId, 'pt_kronos');
  assert.equal(f1PlayerTeam.conceptPhilosophy, 'OUTWASH_HIGH_RAKE');
  assert.ok((state.f1PrepBonus?.researchProjectsCompleted ?? 0) >= 2);
  assert.ok(f1PlayerTeam.partExpertise.UNDERFLOOR > 51);
  assert.equal(state.drivers.filter((d) => d.teamId === state.playerTeamId && d.contractType === 'MAIN').length, 2);

  assert.equal(startCareerProject(state, { partType: 'CHASSIS', mode: 'DESIGN', pace: 'NORMAL', engineersAssigned: 3, windTunnelHours: 20, cfdUnits: 80, weightReductionKg: 0.5, focusProfile: { lowSpeed: 60, mediumSpeed: 60, highSpeed: 55, topSpeed: 50, cooling: 50, tyrePreservation: 55 }, unitsToProduce: 2 }).ok, true);
  for (let r = 0; r < 12; r++) runRoundHeadless(state, 1000 + r * 23);
  assert.equal(state.season, 2028);
  assert.equal(f1PlayerTeam.points, 0);
  assert.equal(f1PlayerTeam.costCap.spentToDateUsd, 18_000_000);

  for (let r = 0; r < 12; r++) runRoundHeadless(state, 2000 + r * 31);
  assert.equal(state.season, 2029);
  assert.equal(state.careerRecords.length, 3);
});

test('Continue advances straight to next actionable event & Stage 1 F2 has zero locked critical alerts', () => {
  const f2 = createInitialCareerState({ mode: 'FEEDER_LADDER', selectedTeamId: 'f2_prema', seed: 111 });
  assert.equal(getActionableUnreadCriticalCount(f2), 0);
  const jump = advanceToNextEvent(f2);
  assert.equal(jump.daysAdvanced, 13);
  assert.ok(f2.activeWeekend !== null);

  const f1 = createInitialCareerState({ mode: 'EXISTING', selectedTeamId: 'team_solis', seed: 222 });
  const projRes = startCareerProject(f1, { partType: 'FRONT_WING', mode: 'DESIGN', pace: 'RUSHED', engineersAssigned: 5, windTunnelHours: 10, cfdUnits: 40, weightReductionKg: 0.3, focusProfile: { lowSpeed: 70, mediumSpeed: 55, highSpeed: 45, topSpeed: 40, cooling: 40, tyrePreservation: 50 }, unitsToProduce: 1 });
  assert.equal(projRes.ok, true);
  const expectedDays = projRes.project!.daysRemaining;
  const f1Jump = advanceToNextEvent(f1);
  assert.equal(f1Jump.daysAdvanced, expectedDays);
});

test('Part wear alerts trigger below 45%, Advance Spares pause Continue, and Emergency Spares fit at 0 days', () => {
  const state = createInitialCareerState({ mode: 'FEEDER_LADDER', selectedTeamId: 'f2_prema', seed: 1212 });
  const team = state.teams.find((t) => t.id === state.playerTeamId)!;
  team.partsInventory = team.partsInventory.filter((p) => p.fittedToCar !== null);
  const wornFw = team.partsInventory.find((p) => p.fittedToCar === 1 && p.partType === 'FRONT_WING')!;
  wornFw.conditionPct = 30;
  assert.ok(getPartWearWarnings(team).some((w) => w.partId === wornFw.id && w.severity === 'CRITICAL'));

  const advRes = orderAdvanceSpareBatch(state, 'FRONT_WING', 2);
  assert.equal(advRes.ok, true);
  assert.equal(advanceToNextEvent(state).daysAdvanced, advRes.project!.daysTotal);
  assert.equal(team.partsInventory.filter((p) => p.fittedToCar === null && p.partType === 'FRONT_WING').length, 2);

  assert.equal(orderEmergencySparePart(state, 'REAR_WING', 1).ok, true);
  assert.equal(team.partsInventory.find((p) => p.fittedToCar === 1 && p.partType === 'REAR_WING')!.conditionPct, 100);
});
