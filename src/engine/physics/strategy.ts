import { Circuit, Driver, PlannedStint, Team, TyreSet } from '../../types';
import { getSeriesBaseFuelKg } from './math';
import {
  BASE_FUEL_BURN_KG_PER_LAP,
  computeTyrePaceDeltaSec,
  estimateTyreLife,
  getCircuitCompoundSpecs,
} from './tyres';

export interface StrategyPreset {
  id: string;
  name: string;
  tag: string;
  stints: PlannedStint[];
  predictedRaceTimeSec: number;
  stopsCount: number;
  cliffWarning: boolean;
}

/** Dynamic Strategy Predictor: sums lap-by-lap wear, fuel weight, and full pit stop time loss */
export function evaluateStrategyPlan(
  stints: PlannedStint[],
  raceLaps: number,
  circuit: Circuit,
  team?: Team,
  driver?: Driver,
  wearMultiplier = 1.0,
  startingFuelKg?: number,
  fuelPenaltyPerKg = 0.035,
  startWearByStint?: number[],
  activeSeries?: 'GP2' | 'GP1'
): {
  predictedRaceTimeSec: number;
  stopsCount: number;
  totalPitLossSec: number;
  stintEvaluations: { stint: PlannedStint; laps: number; startWearPct: number; endWearPct: number; hitsCliff: boolean }[];
  cliffWarning: boolean;
  twoCompoundsValid: boolean;
} {
  let totalTime = 0;
  let cliffWarning = false;
  const resolvedSeries = activeSeries ?? (raceLaps < 40 ? 'GP2' : 'GP1');
  const fuelKg = startingFuelKg ?? getSeriesBaseFuelKg(circuit, resolvedSeries);
  const fullPitStopSec = Number((circuit.pitLaneLossSec + 2.85 + 0.65).toFixed(1));
  let totalPitLossSec = 0;

  const stintEvaluations = stints.map((stint, idx) => {
    const laps = Math.max(1, stint.endLap - stint.startLap + 1);
    const startWearPct = Math.max(10, Math.min(100, startWearByStint?.[idx] ?? 100));
    const life = estimateTyreLife(stint.compound, startWearPct, 'STANDARD', circuit, team, driver, undefined, wearMultiplier, resolvedSeries);
    const compSpec = getCircuitCompoundSpecs(circuit, stint.compound);
    let wear = startWearPct;
    for (let l = 0; l < laps; l++) {
      const midWear = Math.max(0, wear - life.wearPerLapPct * 0.5);
      const lapTyreDelta = computeTyrePaceDeltaSec(stint.compound, midWear, compSpec.optimalMinC + 8, 0, circuit);
      const globalLap = stint.startLap + l;
      const estRemFuel = Math.max(1, fuelKg - (globalLap - 1) * BASE_FUEL_BURN_KG_PER_LAP);
      const lapFuelPenalty = estRemFuel * fuelPenaltyPerKg;
      totalTime += circuit.baseLapTimeSec + lapTyreDelta + lapFuelPenalty;
      wear = Math.max(0, wear - life.wearPerLapPct);
    }
    const endWearPct = Math.max(0, Math.round(wear));
    const hitsCliff = endWearPct < 20;
    if (hitsCliff) cliffWarning = true;
    if (idx > 0) {
      totalTime += fullPitStopSec;
      totalPitLossSec += fullPitStopSec;
    }
    return { stint, laps, startWearPct: Math.round(startWearPct), endWearPct, hitsCliff };
  });

  const dryCompounds = new Set(stints.map((s) => s.compound).filter((c) => c === 'SOFT' || c === 'MEDIUM' || c === 'HARD'));
  const hasWetOrInter = stints.some((s) => s.compound === 'INTER' || s.compound === 'WET');
  const twoCompoundsValid = (dryCompounds.size >= 2 && stints.length >= 2) || hasWetOrInter;

  return {
    predictedRaceTimeSec: Number(totalTime.toFixed(1)),
    stopsCount: Math.max(0, stints.length - 1),
    totalPitLossSec: Number(totalPitLossSec.toFixed(1)),
    stintEvaluations,
    cliffWarning,
    twoCompoundsValid,
  };
}

export function buildStrategyPresets(
  raceLaps: number,
  weatherCondition: 'DRY' | 'DAMP' | 'WET',
  circuit: Circuit,
  team?: Team,
  driver?: Driver,
  wearMultiplier = 1.0,
  startingFuelKg?: number,
  tyreSets?: TyreSet[],
  activeSeries?: 'GP2' | 'GP1'
): StrategyPreset[] {
  const resolvedSeries = activeSeries ?? (raceLaps < 40 ? 'GP2' : 'GP1');
  const candidates: { id: string; name: string; tag: string; stints: PlannedStint[] }[] = [];

  if (weatherCondition === 'WET') {
    const mid = Math.round(raceLaps * 0.5);
    candidates.push(
      {
        id: 'wet_1stop',
        name: 'A · Full Wet 1-Stop',
        tag: 'Heavy Rain Safe',
        stints: [
          { compound: 'WET', startLap: 1, endLap: mid },
          { compound: 'WET', startLap: mid + 1, endLap: raceLaps },
        ],
      },
      {
        id: 'wet_inter',
        name: 'B · Wet → Inter Crossover',
        tag: 'Drying Track',
        stints: [
          { compound: 'WET', startLap: 1, endLap: Math.round(raceLaps * 0.42) },
          { compound: 'INTER', startLap: Math.round(raceLaps * 0.42) + 1, endLap: raceLaps },
        ],
      }
    );
  } else if (weatherCondition === 'DAMP') {
    const mid = Math.round(raceLaps * 0.52);
    candidates.push(
      {
        id: 'damp_inter_1stop',
        name: 'A · Inter 1-Stop',
        tag: 'Damp Optimal',
        stints: [
          { compound: 'INTER', startLap: 1, endLap: mid },
          { compound: 'INTER', startLap: mid + 1, endLap: raceLaps },
        ],
      },
      {
        id: 'damp_inter_med',
        name: 'B · Inter → Medium',
        tag: 'Dry Line Gamble',
        stints: [
          { compound: 'INTER', startLap: 1, endLap: Math.round(raceLaps * 0.45) },
          { compound: 'MEDIUM', startLap: Math.round(raceLaps * 0.45) + 1, endLap: raceLaps },
        ],
      }
    );
  } else {
    const isGp2 = resolvedSeries === 'GP2';
    const p1Med = Math.max(isGp2 ? 8 : 10, Math.round(raceLaps * (isGp2 ? 0.45 : 0.47)));
    const p1Soft = Math.max(isGp2 ? 6 : 8, Math.round(raceLaps * (isGp2 ? 0.34 : 0.31)));
    const p2S1 = Math.max(isGp2 ? 6 : 8, Math.round(raceLaps * (isGp2 ? 0.32 : 0.31)));
    const p2S2 = Math.max(p2S1 + (isGp2 ? 5 : 8), Math.round(raceLaps * (isGp2 ? 0.66 : 0.67)));
    candidates.push(
      {
        id: 'opt_a_med_hard',
        name: 'A · Medium → Hard (1-Stop)',
        tag: 'Balanced Optimal',
        stints: [
          { compound: 'MEDIUM', startLap: 1, endLap: p1Med },
          { compound: 'HARD', startLap: p1Med + 1, endLap: raceLaps },
        ],
      },
      {
        id: 'opt_b_soft_hard',
        name: 'B · Soft → Hard (Undercut)',
        tag: 'Strong Launch',
        stints: [
          { compound: 'SOFT', startLap: 1, endLap: p1Soft },
          { compound: 'HARD', startLap: p1Soft + 1, endLap: raceLaps },
        ],
      },
      {
        id: 'opt_c_2stop',
        name: 'C · Soft → Medium → Soft (2-Stop)',
        tag: 'High Degradation Push',
        stints: [
          { compound: 'SOFT', startLap: 1, endLap: p2S1 },
          { compound: 'MEDIUM', startLap: p2S1 + 1, endLap: p2S2 },
          { compound: 'SOFT', startLap: p2S2 + 1, endLap: raceLaps },
        ],
      }
    );
  }

  return candidates.map((c) => {
    const usedIds = new Set<string>();
    const boundStints = c.stints.map((s) => {
      if (!tyreSets || tyreSets.length === 0) return s;
      const available = tyreSets
        .filter((ts) => ts.compound === s.compound && !usedIds.has(ts.id))
        .sort((a, b) => b.conditionPct - a.conditionPct);
      const picked = available[0];
      if (picked) usedIds.add(picked.id);
      return picked ? { ...s, tyreSetId: picked.id } : s;
    });
    const startWears = boundStints.map((s) =>
      s.tyreSetId && tyreSets ? tyreSets.find((ts) => ts.id === s.tyreSetId)?.conditionPct ?? 100 : 100
    );
    const evalRes = evaluateStrategyPlan(
      boundStints,
      raceLaps,
      circuit,
      team,
      driver,
      wearMultiplier,
      startingFuelKg,
      0.035,
      startWears,
      resolvedSeries
    );
    return {
      ...c,
      stints: boundStints,
      predictedRaceTimeSec: evalRes.predictedRaceTimeSec,
      stopsCount: evalRes.stopsCount,
      cliffWarning: evalRes.cliffWarning,
    };
  });
}
