import { POWERTRAIN_SUPPLIERS } from '../../data/worldData';
import { RACE_PHYSICS_CONSTANTS } from '../../config';
import { Circuit, LiveCarState, PaceMode, RaceWeekendState, Team, TuningConfig } from '../../types';
import { getCircuitCompoundSpecs } from './tyres';

export function updateCarThermalsAndErs(
  car: LiveCarState,
  timeGapAhead: number,
  lapFraction: number,
  dtSec: number,
  team: Team,
  weekend: RaceWeekendState,
  circuit: Circuit,
  tuning: TuningConfig,
  paceCfg: { tempOffsetC: number }
): { brakeFadeSec: number; puDerateSec: number; ersLapDeltaSec: number } {
  const ptSpec = POWERTRAIN_SUPPLIERS.find((p) => p.id === team.powertrainId);
  const targetBrakeC = Math.max(
    240,
    Math.min(
      910,
      465 +
        paceCfg.tempOffsetC * 12 +
        car.dirtyAirLossPct * 2.1 +
        (circuit.downforceDemand === 'HIGH' ? 75 : 35) -
        (team.carStats.brakeCooling - 75) * 3.6 -
        weekend.trackWaterDepthMm * 40
    )
  );
  car.brakeTempC = Number(((car.brakeTempC ?? 420) + (targetBrakeC - (car.brakeTempC ?? 420)) * 0.14 * dtSec).toFixed(1));
  const brakeFadeSec =
    car.brakeTempC > RACE_PHYSICS_CONSTANTS.BRAKE_FADE_THRESHOLD_C
      ? (car.brakeTempC - RACE_PHYSICS_CONSTANTS.BRAKE_FADE_THRESHOLD_C) * 0.018
      : 0;

  const targetPuC = Math.max(
    80,
    Math.min(
      132,
      95 +
        (car.fuelMode === 'PUSH' ? 14 : car.fuelMode === 'CONSERVE' ? -8 : 0) +
        (car.ersMode === 'DEPLOY' ? 7 : 0) +
        (car.dirtyAirLossPct > 8 ? 6 : 0) +
        ((ptSpec?.coolingDemand ?? 75) - 75) * 0.25 -
        (team.carStats.engineCooling - 75) * 0.45 +
        (weekend.trackTempC - 30) * 0.35 -
        weekend.trackWaterDepthMm * 3
    )
  );
  car.puTempC = Number(((car.puTempC ?? 94) + (targetPuC - (car.puTempC ?? 94)) * 0.11 * dtSec).toFixed(1));
  const puDerateSec =
    car.puTempC > RACE_PHYSICS_CONSTANTS.PU_DERATE_THRESHOLD_C
      ? (car.puTempC - RACE_PHYSICS_CONSTANTS.PU_DERATE_THRESHOLD_C) * 0.055
      : 0;

  let ersLapDeltaSec = 0;
  if (car.puTempC > 123) {
    car.ersModeActiveReason = 'Thermal PU Derating (>123°C)';
    ersLapDeltaSec = 0.28;
  } else if (car.ersMode === 'DEPLOY' && car.ersChargePct > 1.5 && car.ersDeployedThisLapMj < 4.0) {
    const assistBoost = car.battleAssist && timeGapAhead < 0.9;
    const deployMj = Math.min(4.0 - car.ersDeployedThisLapMj, 3.6 * lapFraction * (assistBoost ? 1.15 : 1.0));
    car.ersDeployedThisLapMj += deployMj;
    car.ersChargePct = Math.max(0, car.ersChargePct - (deployMj / 4.0) * 100);
    ersLapDeltaSec = -0.65 * (tuning.ers_deploy_kw / 100);
    car.ersModeActiveReason = assistBoost ? 'Overtake / DRS Battle Assist' : 'User Deploy Command';
  } else if (car.ersMode === 'DEPLOY' && car.ersChargePct <= 1.5) {
    car.ersModeActiveReason = 'Battery Depleted — Coasting';
  } else if (car.ersMode === 'HARVEST' && car.ersHarvestedThisLapMj < 2.5) {
    const harvMj = Math.min(2.5 - car.ersHarvestedThisLapMj, 2.4 * lapFraction);
    car.ersHarvestedThisLapMj += harvMj;
    car.ersChargePct = Math.min(100, car.ersChargePct + (harvMj / 4.0) * 100);
    ersLapDeltaSec = 0.34;
    car.ersModeActiveReason = 'Battery Recharge (Harvest)';
  } else if (car.ersMode === 'TOP_UP' && car.ersChargePct < 95 && car.ersHarvestedThisLapMj < 2.2) {
    const harvMj = Math.min(2.2 - car.ersHarvestedThisLapMj, 1.5 * lapFraction);
    car.ersHarvestedThisLapMj += harvMj;
    car.ersChargePct = Math.min(100, car.ersChargePct + (harvMj / 4.0) * 100);
    ersLapDeltaSec = 0.14;
    car.ersModeActiveReason = 'Top-Up Regen Balance';
  } else {
    const harvMj = Math.min(2.0 - car.ersHarvestedThisLapMj, 0.9 * lapFraction);
    car.ersHarvestedThisLapMj += harvMj;
    car.ersChargePct = Math.min(100, car.ersChargePct + (harvMj / 4.0) * 100);
    car.ersModeActiveReason = 'Neutral Balanced Mapping';
  }

  return { brakeFadeSec, puDerateSec, ersLapDeltaSec };
}

export function handleCarLapAndReliability(
  car: LiveCarState,
  live: NonNullable<RaceWeekendState['liveRace']>,
  weekend: RaceWeekendState,
  circuit: Circuit,
  team: Team,
  tuning: TuningConfig,
  chaosMult: number,
  theoreticalLapTimeSec: number,
  dtSec: number,
  rng: () => number
): void {
  const computedLap = car.totalDistance < 0 ? 1 : Math.floor(car.totalDistance) + 1;
  if (computedLap > car.lap) {
    const prevMark = car.lastLapMarkSimSec ?? 0;
    const crossingSimSec = live.simTimeSec - (car.totalDistance - Math.floor(car.totalDistance)) * theoreticalLapTimeSec;
    const realLapTime = Math.max(45, Number((crossingSimSec - prevMark).toFixed(3)));
    car.lastLapMarkSimSec = crossingSimSec;
    car.lastLapTimeSec = realLapTime;
    if ((car.pitStopDetails?.every((p) => p.lap !== car.lap) ?? true) && (car.bestLapTimeSec === null || realLapTime < car.bestLapTimeSec)) {
      car.bestLapTimeSec = realLapTime;
    }
    car.lapTimesHistory.push(realLapTime);
    car.ersDeployedThisLapMj = 0;
    car.ersHarvestedThisLapMj = 0;

    if (computedLap > live.totalLaps) {
      car.lap = live.totalLaps;
      car.status = 'FINISHED';
      car.stintHistory[car.stintHistory.length - 1].endLap = live.totalLaps;
      let finishSec = Number(crossingSimSec.toFixed(2));
      const usedWet = car.stintHistory.some((s) => s.compound === 'INTER' || s.compound === 'WET');
      if (weekend.weatherCondition === 'DRY' && !usedWet) {
        const dryUsed = new Set(car.stintHistory.map((s) => s.compound).filter((c) => c === 'SOFT' || c === 'MEDIUM' || c === 'HARD'));
        if (dryUsed.size < 2) {
          car.penaltySeconds += RACE_PHYSICS_CONSTANTS.TWO_COMPOUND_PENALTY_SEC;
          finishSec = Number((finishSec + RACE_PHYSICS_CONSTANTS.TWO_COMPOUND_PENALTY_SEC).toFixed(2));
          live.events.unshift({
            id: `ev_pen_2comp_${car.carId}`,
            lap: live.totalLaps,
            timeSec: live.simTimeSec,
            type: 'PENALTY',
            carId: car.carId,
            text: `PENALTY: ${car.driverCode} receives +${RACE_PHYSICS_CONSTANTS.TWO_COMPOUND_PENALTY_SEC}s for failing to run two dry compounds.`,
          });
        }
      }
      car.finishTimeSec = finishSec;
      car.raceTotalTimeSec = finishSec;
      if (!live.cars.some((other) => other.status === 'FINISHED' && other.carId !== car.carId)) {
        live.events.unshift({
          id: `ev_win_${car.carId}`,
          lap: live.totalLaps,
          timeSec: live.simTimeSec,
          type: 'FINISH',
          carId: car.carId,
          text: `CHECKERED FLAG! ${car.driverName} (${car.teamCode}) wins at ${circuit.name}!`,
        });
      }
    } else {
      car.lap = computedLap;
      if (car.lap > live.currentLap) live.currentLap = car.lap;
    }
  }

  const fittedParts = team.partsInventory.filter((p) => p.fittedToCar === car.carSlot);
  const minPartCond = fittedParts.length > 0 ? Math.min(...fittedParts.map((p) => p.conditionPct)) : 90;
  const partRiskScale = minPartCond < 20 ? 6.0 : minPartCond < 32 ? 2.5 : 1.0;
  if (car.lap > 2 && live.flagState === 'GREEN' && rng() < 0.00018 * chaosMult * partRiskScale * tuning.incident_chaos_multiplier * dtSec) {
    if (rng() < (minPartCond < 25 ? 0.55 : 0.32)) {
      car.status = 'DNF';
      car.dnfReason =
        minPartCond < 25
          ? `Worn ${fittedParts.find((p) => p.conditionPct === minPartCond)?.partType.replace('_', ' ') ?? 'Component'} Failure`
          : rng() < 0.5
            ? 'Power Unit Thermal Failure'
            : 'Hydraulic Pressure Loss';
      car.speedKph = 0;
      if (rng() < 0.65) {
        live.flagState = rng() < 0.55 ? 'VSC' : 'SAFETY_CAR';
        live.flagTimerSec = live.flagState === 'SAFETY_CAR' ? 18 : 11;
        live.events.unshift({
          id: `ev_dnf_${car.carId}_${car.lap}`,
          lap: car.lap,
          timeSec: live.simTimeSec,
          type: 'INCIDENT',
          carId: car.carId,
          text: `Lap ${car.lap}: ${live.flagState} DEPLOYED — ${car.driverCode} stops (${car.dnfReason}).`,
        });
      } else {
        live.events.unshift({
          id: `ev_dnf_quiet_${car.carId}_${car.lap}`,
          lap: car.lap,
          timeSec: live.simTimeSec,
          type: 'INCIDENT',
          carId: car.carId,
          text: `Lap ${car.lap}: ${car.driverCode} retires in pits (${car.dnfReason}).`,
        });
      }
    }
  }
}

export function pushCarTyreAndFuelTelemetry(
  car: LiveCarState,
  carAhead: LiveCarState | null,
  timeGapAhead: number,
  live: NonNullable<RaceWeekendState['liveRace']>,
  spec: ReturnType<typeof getCircuitCompoundSpecs>,
  pushRadio: (live: NonNullable<RaceWeekendState['liveRace']>, car: LiveCarState, speaker: 'DRIVER' | 'ENGINEER', key: string, text: string) => void
): void {
  if (!car.isPlayer) return;
  if (car.tyreCarcassTempC > spec.overheatThresholdC + 2) {
    pushRadio(live, car, 'DRIVER', 'TYRE_HOT', `Tyre carcass is overheating (${Math.round(car.tyreCarcassTempC)}°C)! Grip is falling off in sector 2.`);
  } else if (car.tyreWearPct < 22) {
    pushRadio(live, car, 'DRIVER', 'TYRE_CLIFF', `These ${spec.label}s have hit the 20% cliff (${Math.round(car.tyreWearPct)}%). Recommend boxing soon.`);
  } else if (car.fuelTargetDeltaLaps < -0.7) {
    pushRadio(live, car, 'ENGINEER', 'FUEL_WARN', `${car.driverCode}, fuel delta is ${car.fuelTargetDeltaLaps} laps. Lift & coast or switch Fuel Conserve.`);
  } else if (car.inDrsRange && timeGapAhead < 0.7 && car.lap > 3) {
    pushRadio(live, car, 'DRIVER', 'DRS_ATTACK', `Closing fast on ${carAhead?.driverCode}! Give me Deploy if you want the overtake.`);
  }
}
