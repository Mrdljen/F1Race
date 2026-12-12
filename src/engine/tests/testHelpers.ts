import assert from 'node:assert/strict';
import {
  advanceCareerDays,
  createRaceWeekendState,
  finalizeRaceWeekend,
} from '../economy';
import {
  getSeriesBaseFuelKg,
  getSeriesRaceLaps,
  initializeLiveRaceState,
  simulateFullRaceHeadless,
  simulateQualifying,
} from '../physics';
import { CareerState } from '../../types';

export function runRoundHeadless(state: CareerState, roundSeedOffset: number): void {
  for (let d = 0; d < 25 && !state.activeWeekend; d++) {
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
