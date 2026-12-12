import { RACE_PHYSICS_CONSTANTS } from '../../config';
import {
  Circuit,
  LiveCarState,
  PitStopDetail,
  RaceWeekendState,
  Team,
  TyreCompound,
} from '../../types';
import { calculateRaceFuelForecast, getCircuitCompoundSpecs } from './tyres';

export function triggerCarPitEntry(
  car: LiveCarState,
  circuit: Circuit,
  team: Team,
  reason: PitStopDetail['reason'],
  rng: () => number,
  live?: NonNullable<RaceWeekendState['liveRace']>
): boolean {
  const teammateInPit = live
    ? live.cars.some((other) => other.teamId === car.teamId && other.carId !== car.carId && other.inPitLane)
    : false;
  car.inPitLane = true;
  car.status = 'PITTING';
  car.pendingPitPrompt = null;
  car.pitReasonPending = reason;
  const fatiguePenalty = team.pitCrewFatiguePct > 70 ? 0.65 + rng() * 1.1 : 0;
  const crewSpeed = Math.max(2.1, 2.75 - (team.pitCrewRating - 75) * 0.025 + fatiguePenalty);
  const doubleStackHold = teammateInPit ? RACE_PHYSICS_CONSTANTS.DOUBLE_STACK_HOLD_SEC : 0;
  const fullPitSec = Number((circuit.pitLaneLossSec + crewSpeed + doubleStackHold).toFixed(2));
  car.pitTimerSec = fullPitSec;
  car.pitCurrentTotalSec = fullPitSec;
  if (teammateInPit && live) {
    live.events.unshift({
      id: `ev_dstack_${car.carId}_${car.lap}_${Math.round(live.simTimeSec * 10)}`,
      lap: car.lap,
      timeSec: live.simTimeSec,
      type: 'PIT',
      carId: car.carId,
      text: `Lap ${car.lap}: ${car.driverCode} double-stacked behind teammate (+${doubleStackHold.toFixed(1)}s pit hold).`,
    });
  }
  return teammateInPit;
}

export function stepActivePitBoxTimer(
  car: LiveCarState,
  live: NonNullable<RaceWeekendState['liveRace']>,
  weekend: RaceWeekendState,
  circuit: Circuit,
  dtSec: number
): void {
  car.pitTimerSec -= dtSec;
  car.speedKph = 80;
  if (car.pitTimerSec > 0) return;

  car.inPitLane = false;
  car.status = 'RACING';
  car.pitStops += 1;
  const oldCompound = car.tyreCompound;
  const newCompound = car.pitRequestedCompound;
  const totalLost = Number((car.pitCurrentTotalSec ?? circuit.pitLaneLossSec + 2.6).toFixed(1));
  const stationarySec = Number(Math.max(2.1, totalLost - circuit.pitLaneLossSec).toFixed(2));

  car.pitStopDetails = car.pitStopDetails ?? [];
  car.pitStopDetails.push({
    lap: car.lap,
    fromCompound: oldCompound,
    toCompound: newCompound,
    pitLossSec: totalLost,
    stationarySec,
    reason: car.pitReasonPending ?? 'PLANNED',
  });
  car.timeLostPitTotalSec = Number(((car.timeLostPitTotalSec ?? 0) + totalLost).toFixed(1));

  car.tyreCompound = newCompound;
  let newWear = 100;
  if (car.isPlayer) {
    const pool = car.carSlot === 1 ? weekend.car1Tyres : weekend.car2Tyres;
    if (car.tyreSetId) {
      const oldSet = pool.find((s) => s.id === car.tyreSetId);
      if (oldSet) {
        oldSet.conditionPct = Math.max(0, Math.round(car.tyreWearPct));
        oldSet.usedInSession = oldSet.usedInSession ? `${oldSet.usedInSession}/RACE` : 'RACE';
      }
    }
    const nextSet =
      (car.pitRequestedSetId ? pool.find((s) => s.id === car.pitRequestedSetId && s.id !== car.tyreSetId) : undefined) ??
      pool.filter((s) => s.compound === newCompound && s.id !== car.tyreSetId).sort((a, b) => b.conditionPct - a.conditionPct)[0];
    car.tyreSetId = nextSet?.id;
    newWear = nextSet ? Math.max(15, nextSet.conditionPct) : 100;
  }
  car.tyreWearPct = newWear;
  car.tyreWearFrontPct = newWear;
  car.tyreWearRearPct = newWear;
  car.tyreSurfaceTempC = 76;
  car.tyreCarcassTempC = 74;
  car.carcassTempFrontC = 74;
  car.carcassTempRearC = 74;
  car.pitBoxApprovedLap = null;

  const nextIdx = (car.currentStintIndex ?? 0) + 1;
  car.currentStintIndex = nextIdx;
  if (car.plannedStints && nextIdx < car.plannedStints.length - 1) {
    car.pitPlannedLap = car.plannedStints[nextIdx].endLap;
    car.pitRequestedCompound = car.plannedStints[nextIdx + 1].compound;
    car.pitRequestedSetId = car.plannedStints[nextIdx + 1].tyreSetId;
  } else {
    car.pitPlannedLap = null;
    car.pitRequestedSetId = undefined;
  }

  car.stintHistory[car.stintHistory.length - 1].endLap = car.lap;
  car.stintHistory.push({ compound: car.tyreCompound, startLap: car.lap, endLap: car.lap });
  live.events.unshift({
    id: `ev_pit_${car.carId}_${car.lap}_${car.pitStops}`,
    lap: car.lap,
    timeSec: live.simTimeSec,
    type: 'PIT',
    carId: car.carId,
    text: `Lap ${car.lap}: ${car.driverCode} exits pits (${oldCompound} → ${car.tyreCompound}, -${totalLost.toFixed(1)}s total loss).`,
  });
}

export function evaluateCarPitAndAiStrategy(
  car: LiveCarState,
  live: NonNullable<RaceWeekendState['liveRace']>,
  weekend: RaceWeekendState,
  circuit: Circuit,
  team: Team,
  difficultyAI: string,
  rng: () => number
): { enteredPit: boolean; promptedPlayer: boolean } {
  const needsWetSwap =
    (weekend.trackWaterDepthMm > 0.9 && (car.tyreCompound === 'SOFT' || car.tyreCompound === 'MEDIUM' || car.tyreCompound === 'HARD')) ||
    (weekend.trackWaterDepthMm > 2.3 && car.tyreCompound !== 'WET') ||
    (weekend.trackWaterDepthMm < 0.35 && (car.tyreCompound === 'INTER' || car.tyreCompound === 'WET'));
  const wearCritical = car.tyreWearPct <= 22 && car.lap < live.totalLaps - 2;
  const plannedTrigger =
    car.pitPlannedLap !== null &&
    car.lap >= car.pitPlannedLap &&
    car.lap < live.totalLaps &&
    (car.splineProgress >= 0.85 || car.lap > car.pitPlannedLap);
  const inPitEntryZone = car.splineProgress >= 0.85 || (plannedTrigger && car.lap > (car.pitPlannedLap ?? 999));

  const chooseRecommendedCompound = (): TyreCompound => {
    if (needsWetSwap) {
      if (weekend.trackWaterDepthMm > 2.2) return 'WET';
      if (weekend.trackWaterDepthMm > 0.7) return 'INTER';
      if (live.totalLaps - car.lap < 18) return 'SOFT';
      return car.tyreCompound === 'MEDIUM' ? 'HARD' : 'MEDIUM';
    }
    if (wearCritical && !plannedTrigger) {
      if (live.totalLaps - car.lap < 16) return 'SOFT';
      return car.tyreCompound === 'MEDIUM' ? 'HARD' : 'MEDIUM';
    }
    return car.pitRequestedCompound;
  };

  if (!car.isPlayer || car.pitWallAiEnabled) {
    const spec = getCircuitCompoundSpecs(circuit, car.tyreCompound);
    if (car.tyreCarcassTempC > spec.overheatThresholdC - 2 && car.paceMode !== 'CONSERVE') {
      const prev = car.paceMode;
      car.paceMode = 'LIGHT';
      if (car.isPlayer && prev !== 'LIGHT') {
        live.pitWallAiLogs.unshift(`Lap ${car.lap} (${car.driverCode}): Light Pace to cool carcass below ${spec.overheatThresholdC}°C.`);
      }
    } else if (car.tyreCarcassTempC < spec.optimalMinC && car.paceMode !== 'AGGRESSIVE') {
      car.paceMode = 'AGGRESSIVE';
    } else if (car.tyreCarcassTempC >= spec.optimalMinC && car.tyreCarcassTempC <= spec.optimalMaxC) {
      if (!car.isPlayer && difficultyAI !== 'EASY' && car.intervalSec < 1.35) {
        car.paceMode = 'AGGRESSIVE';
        car.ersMode = car.ersChargePct > 22 ? 'DEPLOY' : 'NEUTRAL';
      } else {
        car.paceMode = 'STANDARD';
      }
    }

    if (!car.isPlayer) {
      const lapsLeftEst = Math.max(0, live.totalLaps - Math.max(0, car.totalDistance));
      const balDelta = calculateRaceFuelForecast(car.fuelRemainingKg, 'BALANCED', lapsLeftEst, car.orders.cleanAir).projectedDeltaLaps;
      const pushDelta = calculateRaceFuelForecast(car.fuelRemainingKg, 'PUSH', lapsLeftEst, car.orders.cleanAir).projectedDeltaLaps;
      car.fuelMode = balDelta < 0.55 ? 'CONSERVE' : car.lap > 2 && pushDelta > 0.95 && car.intervalSec < 1.1 && live.flagState === 'GREEN' ? 'PUSH' : 'BALANCED';
    }

    if ((needsWetSwap || wearCritical || plannedTrigger) && inPitEntryZone) {
      const recComp = chooseRecommendedCompound();
      const reasonTag: PitStopDetail['reason'] = needsWetSwap ? 'WEATHER' : wearCritical && !plannedTrigger ? 'WEAR' : car.isPlayer ? 'AI' : 'PLANNED';
      if (car.isPlayer && !live.autoApprovePitPrompts && car.pitBoxApprovedLap !== car.lap && car.lap > (car.pitPromptCooldownUntilLap ?? 0)) {
        car.pendingPitPrompt = {
          lap: car.lap,
          reason: needsWetSwap
            ? `Weather crossover (${weekend.trackWaterDepthMm.toFixed(1)}mm) recommends ${getCircuitCompoundSpecs(circuit, recComp).label}s`
            : wearCritical
              ? `Critical tyre wear (${Math.round(car.tyreWearPct)}% remaining)`
              : `Pit Wall AI suggests planned stop onto ${getCircuitCompoundSpecs(circuit, recComp).label}s`,
          recommendedCompound: recComp,
          estimatedLossSec: Number((circuit.pitLaneLossSec + 2.7).toFixed(1)),
          tyreWearPct: Math.round(car.tyreWearPct),
        };
        return { enteredPit: false, promptedPlayer: true };
      }
      car.pitRequestedCompound = recComp;
      if (car.isPlayer && car.pitWallAiEnabled) {
        live.pitWallAiLogs.unshift(`Lap ${car.lap} (${car.driverCode}): Pit Wall AI boxed for ${car.pitRequestedCompound}.`);
      }
      triggerCarPitEntry(car, circuit, team, reasonTag, rng, live);
      return { enteredPit: true, promptedPlayer: false };
    }
  }

  if (car.isPlayer && !car.pitWallAiEnabled) {
    if (car.pitBoxApprovedLap === car.lap && car.pitPlannedLap === car.lap && inPitEntryZone) {
      triggerCarPitEntry(car, circuit, team, 'MANUAL', rng, live);
      return { enteredPit: true, promptedPlayer: false };
    }
    const canPrompt = car.lap > (car.pitPromptCooldownUntilLap ?? 0) && !car.pendingPitPrompt && car.lap < live.totalLaps;
    if ((plannedTrigger || wearCritical || needsWetSwap) && inPitEntryZone) {
      const recComp = chooseRecommendedCompound();
      if (live.autoApprovePitPrompts) {
        car.pitRequestedCompound = recComp;
        triggerCarPitEntry(car, circuit, team, needsWetSwap ? 'WEATHER' : wearCritical ? 'WEAR' : 'PLANNED', rng, live);
        return { enteredPit: true, promptedPlayer: false };
      }
      if (canPrompt) {
        car.pendingPitPrompt = {
          lap: car.lap,
          reason: needsWetSwap
            ? `Track water at ${weekend.trackWaterDepthMm.toFixed(1)}mm — swap to ${getCircuitCompoundSpecs(circuit, recComp).label}`
            : plannedTrigger
              ? `Planned Lap ${car.pitPlannedLap} pit window reached (Tyre at ${Math.round(car.tyreWearPct)}%)`
              : `Tyres worn to ${Math.round(car.tyreWearPct)}% — cliff approaching`,
          recommendedCompound: recComp,
          estimatedLossSec: Number((circuit.pitLaneLossSec + 2.7).toFixed(1)),
          tyreWearPct: Math.round(car.tyreWearPct),
        };
        return { enteredPit: false, promptedPlayer: true };
      }
    }
  }

  return { enteredPit: false, promptedPlayer: false };
}
