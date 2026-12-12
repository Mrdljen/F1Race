import { POWERTRAIN_SUPPLIERS } from '../../data/worldData';
import { FUEL_MODE_MODIFIERS, PACE_MODE_MODIFIERS } from '../../config';
import {
  Circuit,
  Driver,
  LiveCarState,
  RaceWeekendState,
  Team,
  TuningConfig,
} from '../../types';
import {
  handleCarLapAndReliability,
  pushCarTyreAndFuelTelemetry,
  updateCarThermalsAndErs,
} from './raceCarHelpers';
import { computeSetupPhysicsImpact, getEffectiveDriverSkill } from './setup';
import {
  calculateRaceFuelForecast,
  computeDirtyAirLossPct,
  computeFuelMassPenaltySec,
  computeTyrePaceDeltaSec,
  getCircuitCompoundSpecs,
} from './tyres';

export function pushRaceRadio(
  live: NonNullable<RaceWeekendState['liveRace']>,
  car: LiveCarState,
  speaker: 'DRIVER' | 'ENGINEER',
  templateKey: string,
  text: string
): void {
  const cooldownKey = `${car.carId}_${templateKey}`;
  const lastLap = live.radioCooldownByTemplate[cooldownKey] ?? -99;
  if (car.lap - lastLap < 15) return;
  live.radioCooldownByTemplate[cooldownKey] = car.lap;
  live.radioMessages.unshift({
    id: `rad_${live.simTimeSec.toFixed(2)}_${car.carId}_${templateKey}`,
    lap: car.lap,
    driverCode: car.driverCode,
    driverName: car.driverName,
    teamColor: car.teamColor,
    speaker,
    templateKey,
    text,
  });
  if (live.radioMessages.length > 24) live.radioMessages.pop();
}

export function stepSingleRacingCar(
  car: LiveCarState,
  carAhead: LiveCarState | null,
  timeGapAhead: number,
  live: NonNullable<RaceWeekendState['liveRace']>,
  weekend: RaceWeekendState,
  circuit: Circuit,
  teams: Team[],
  drivers: Driver[],
  tuning: TuningConfig,
  chaosMult: number,
  mentalityMult: number,
  dtSec: number,
  rng: () => number
): void {
  const team = teams.find((t) => t.id === car.teamId)!;
  const driver = drivers.find((d) => d.id === car.driverId)!;
  const ptSpec = POWERTRAIN_SUPPLIERS.find((p) => p.id === team.powertrainId);
  const ptPowerBonus = ptSpec ? ptSpec.power : 84;
  const avgBaseLap = circuit.baseLapTimeSec + 3.0;
  const lapFraction = dtSec / avgBaseLap;

  car.dirtyAirLossPct = computeDirtyAirLossPct(timeGapAhead, team.carStats.dirtyAirTolerance);
  const inDrsZone = circuit.drsZones.some(([s, e]) =>
    s <= e ? car.splineProgress >= s && car.splineProgress <= e : car.splineProgress >= s || car.splineProgress <= e
  );
  car.inDrsRange = car.lap > 1 && live.flagState === 'GREEN' && timeGapAhead > 0 && timeGapAhead < 1.0;
  car.drsActive = car.inDrsRange && inDrsZone;

  const paceCfg = PACE_MODE_MODIFIERS[car.paceMode];
  const fuelCfg = FUEL_MODE_MODIFIERS[car.fuelMode];
  const fuelMassSec = computeFuelMassPenaltySec(car.fuelRemainingKg, tuning);
  const spec = getCircuitCompoundSpecs(circuit, car.tyreCompound);
  const limitingWear = Math.min(car.tyreWearFrontPct ?? car.tyreWearPct, car.tyreWearRearPct ?? car.tyreWearPct);
  const tyreDeltaSec = computeTyrePaceDeltaSec(car.tyreCompound, limitingWear, car.tyreCarcassTempC, weekend.trackWaterDepthMm, circuit);

  const setupConf = car.isPlayer ? (car.carSlot === 1 ? weekend.car1SetupConfidencePct : weekend.car2SetupConfidencePct) : 84;
  const activeSetup = car.isPlayer ? (car.carSlot === 1 ? weekend.car1Setup : weekend.car2Setup) : circuit.idealSetupTarget;
  const setupImpact = computeSetupPhysicsImpact(activeSetup, circuit, setupConf);
  car.setupPaceDeltaSec = setupImpact.setupPaceDeltaSec;

  const { brakeFadeSec, puDerateSec, ersLapDeltaSec } = updateCarThermalsAndErs(
    car, timeGapAhead, lapFraction, dtSec, team, weekend, circuit, tuning, paceCfg
  );

  const carPerformance =
    (team.carStats.topSpeed + team.carStats.lowSpeedCornering + team.carStats.mediumSpeedCornering + team.carStats.highSpeedCornering + ptPowerBonus * 0.4) / 4.4;
  const drvSkill = getEffectiveDriverSkill(driver, tuning, mentalityMult);
  const perfGapSec = (82 - carPerformance) * 0.11 + (82 - drvSkill) * 0.055;
  const gripEvoSec = (0.98 - weekend.trackGripLevel) * 9.5;
  const slipstreamSec = car.lap > 1 && live.flagState === 'GREEN' && timeGapAhead > 0.08 && timeGapAhead < 0.95 ? -0.22 : 0;
  const drsBonusSec = car.drsActive ? -3.25 * (team.carStats.drsEffectiveness / 82) : 0;
  const dirtyAirSec = car.dirtyAirLossPct > 0 ? (car.dirtyAirLossPct / 100) * 0.55 : 0;
  const flagPaceMult =
    live.flagState === 'SAFETY_CAR' ? 1.42 : live.flagState === 'VSC' ? 1.32 : live.flagState === 'YELLOW' ? 1.08 : 1.0;

  if (dirtyAirSec > 0 && live.flagState === 'GREEN' && car.lap > 1) {
    car.timeLostDirtyAirSec = Number(((car.timeLostDirtyAirSec ?? 0) + dirtyAirSec * lapFraction).toFixed(3));
  }

  const theoreticalLapTimeSec =
    (avgBaseLap + perfGapSec + setupImpact.setupPaceDeltaSec + tyreDeltaSec + fuelMassSec + paceCfg.lapDeltaSec +
      fuelCfg.lapDeltaSec + ersLapDeltaSec + brakeFadeSec + puDerateSec + gripEvoSec + slipstreamSec + drsBonusSec +
      dirtyAirSec + (car.orders.cleanAir ? 0.16 : 0)) * flagPaceMult;

  let dProgress = dtSec / Math.max(45, theoreticalLapTimeSec);
  let nextTotalDist = car.totalDistance + dProgress;

  if (carAhead && carAhead.status === 'RACING' && live.flagState === 'GREEN' && nextTotalDist >= carAhead.totalDistance - 0.0018) {
    const ordersHold = car.orders.holdPosition || (car.orders.dontFightTeammate && carAhead.teamId === car.teamId);
    if (ordersHold) {
      nextTotalDist = Math.max(car.totalDistance, carAhead.totalDistance - 0.0022);
    } else if ((car.duelCooldownSec ?? 0) <= 0 && car.lap >= 1) {
      const driverAhead = drivers.find((d) => d.id === carAhead.driverId);
      const circuitPassScale = circuit.overtakeDifficulty === 'EASY' ? 1.25 : circuit.overtakeDifficulty === 'HARD' ? 0.65 : 1.0;
      const aheadSpec = getCircuitCompoundSpecs(circuit, carAhead.tyreCompound);
      const passChance = Math.max(
        0.12,
        Math.min(
          0.92,
          (0.3 +
            (car.drsActive ? 0.36 : 0.05) +
            (car.ersMode === 'DEPLOY' ? 0.22 : 0) +
            (car.paceMode === 'ATTACK' ? 0.16 : car.paceMode === 'AGGRESSIVE' ? 0.09 : 0) +
            Math.max(-0.15, Math.min(0.25, (car.tyreWearPct - carAhead.tyreWearPct) * 0.005)) +
            (aheadSpec.gripBonusSec - spec.gripBonusSec) * 0.15 +
            (driver.attributes.overtaking - (driverAhead?.attributes.defending ?? 75)) * 0.012 +
            (carAhead.orders.defendAlways ? -0.12 : 0)) *
            circuitPassScale *
            tuning.overtake_probability_scale
        )
      );
      if (rng() < passChance) {
        nextTotalDist = carAhead.totalDistance + 0.0015;
        car.duelCooldownSec = 2.0;
      } else {
        nextTotalDist = Math.max(car.totalDistance, carAhead.totalDistance - 0.0020);
        car.duelCooldownSec = 3.5;
        car.blockedEventsCount = (car.blockedEventsCount ?? 0) + 1;
        car.blockedByMap = car.blockedByMap ?? {};
        car.blockedByMap[carAhead.driverCode] = Number(((car.blockedByMap[carAhead.driverCode] ?? 0) + 1.2).toFixed(1));
      }
    } else {
      nextTotalDist = Math.max(car.totalDistance, carAhead.totalDistance - 0.0019);
    }
    dProgress = Math.max(0, nextTotalDist - car.totalDistance);
  }

  car.totalDistance = nextTotalDist;
  car.splineProgress = ((car.totalDistance % 1) + 1) % 1;
  car.speedKph = Math.round((circuit.lapLengthKm / (theoreticalLapTimeSec / 3600)) * (0.94 + rng() * 0.12) + (car.drsActive ? 14 : 0) + setupImpact.topSpeedOffsetKph);

  const stressMult = circuit.tyreStress === 'HIGH' ? 1.18 : circuit.tyreStress === 'LOW' ? 0.84 : 1.0;
  const seriesWearScale = live.totalLaps < 40 ? 1.55 : 1.0;
  const preservationFactor = 1.15 - (team.carStats.tyrePreservation / 100) * 0.32 - (driver.attributes.smoothness / 100) * 0.15;
  const thermalOverheatMult = car.tyreCarcassTempC > spec.overheatThresholdC ? 1.55 : 1.0;
  const wearDrop = spec.baseWearPerLap * paceCfg.wearMult * stressMult * seriesWearScale * preservationFactor * thermalOverheatMult * tuning.tyre_wear_multiplier * dProgress;
  const brakeWearExtra = brakeFadeSec > 0 ? 1.08 : 1.0;
  car.tyreWearFrontPct = Math.max(0, (car.tyreWearFrontPct ?? car.tyreWearPct) - wearDrop * setupImpact.frontWearBias * brakeWearExtra);
  car.tyreWearRearPct = Math.max(0, (car.tyreWearRearPct ?? car.tyreWearPct) - wearDrop * setupImpact.rearWearBias);
  car.tyreWearPct = Math.min(car.tyreWearFrontPct, car.tyreWearRearPct) * 0.6 + ((car.tyreWearFrontPct + car.tyreWearRearPct) * 0.5) * 0.4;

  const baseTargetTempC =
    (spec.optimalMinC + spec.optimalMaxC) * 0.5 + paceCfg.tempOffsetC + (car.orders.cleanAir ? -3.5 : 0) +
    (car.dirtyAirLossPct > 12 ? 3.5 : 0) + (weekend.trackTempC - 30) * 0.25 - weekend.trackWaterDepthMm * 5.0;
  car.tyreSurfaceTempC = Number((car.tyreSurfaceTempC + (baseTargetTempC - car.tyreSurfaceTempC) * 0.18 * dtSec).toFixed(1));
  car.carcassTempFrontC = Number(((car.carcassTempFrontC ?? car.tyreCarcassTempC) + (baseTargetTempC + setupImpact.frontTempBiasC - (car.carcassTempFrontC ?? car.tyreCarcassTempC)) * 0.09 * dtSec).toFixed(1));
  car.carcassTempRearC = Number(((car.carcassTempRearC ?? car.tyreCarcassTempC) + (baseTargetTempC + setupImpact.rearTempBiasC - (car.carcassTempRearC ?? car.tyreCarcassTempC)) * 0.09 * dtSec).toFixed(1));
  car.tyreCarcassTempC = Number(((car.carcassTempFrontC + car.carcassTempRearC) * 0.5).toFixed(1));

  const lapsRem = Math.max(0, live.totalLaps - Math.max(0, car.totalDistance));
  const preBurn = calculateRaceFuelForecast(car.fuelRemainingKg, car.fuelMode, lapsRem, car.orders.cleanAir);
  car.fuelRemainingKg = Math.max(0, car.fuelRemainingKg - preBurn.burnPerLapKg * dProgress);
  car.fuelTargetDeltaLaps = calculateRaceFuelForecast(car.fuelRemainingKg, car.fuelMode, lapsRem, car.orders.cleanAir).projectedDeltaLaps;

  if (car.fuelRemainingKg <= 0.005 && car.lap < live.totalLaps) {
    car.status = 'DNF';
    car.dnfReason = 'Out of Fuel';
    car.speedKph = 0;
    live.events.unshift({ id: `ev_fuel_dnf_${car.carId}_${car.lap}`, lap: car.lap, timeSec: live.simTimeSec, type: 'INCIDENT', carId: car.carId, text: `Lap ${car.lap}: ${car.driverCode} stops on track — Out of Fuel!` });
    return;
  }

  pushCarTyreAndFuelTelemetry(car, carAhead, timeGapAhead, live, spec, pushRaceRadio);
  handleCarLapAndReliability(car, live, weekend, circuit, team, tuning, chaosMult, theoreticalLapTimeSec, dtSec, rng);
}
