import {
  Circuit,
  Driver,
  LiveCarState,
  PlannedStint,
  RaceWeekendState,
  Team,
  TyreCompound,
} from '../../types';
import { getSeriesBaseFuelKg, getSeriesRaceLaps } from './math';
import { computeSetupPhysicsImpact } from './setup';
import { buildStrategyPresets } from './strategy';
import { calculateRaceFuelForecast } from './tyres';

/** Initialize live race grid from qualifying order with Priority 1 axle/thermal telemetry */
export function initializeLiveRaceState(
  teams: Team[],
  drivers: Driver[],
  circuit: Circuit,
  weekend: RaceWeekendState,
  startingCompound1: TyreCompound,
  startingCompound2: TyreCompound,
  fuelKg1: number,
  fuelKg2: number,
  activeSeries: 'GP2' | 'GP1' = 'GP1',
  options?: {
    startPaused?: boolean;
    formationLap?: boolean;
    plannedStints1?: PlannedStint[];
    plannedStints2?: PlannedStint[];
    autoApprovePitPrompts?: boolean;
  }
): NonNullable<RaceWeekendState['liveRace']> {
  const qual = weekend.qualifyingResults;
  const totalCars = qual.length;
  const raceLaps = getSeriesRaceLaps(circuit, activeSeries);
  const baseFuelKg = getSeriesBaseFuelKg(circuit, activeSeries);
  const presets = buildStrategyPresets(raceLaps, weekend.weatherCondition, circuit);

  const cars: LiveCarState[] = qual.map((q) => {
    const drv = drivers.find((d) => d.id === q.driverId)!;
    const team = teams.find((t) => t.id === q.teamId)!;
    const isPlayer = team.isPlayer;
    const carSlot: 1 | 2 = drv.seatIndex === 2 ? 2 : 1;

    const aiPreset = presets[q.gridPosition % presets.length] ?? presets[0];
    const playerStints = carSlot === 1 ? options?.plannedStints1 : options?.plannedStints2;
    const defaultCompound: TyreCompound =
      weekend.weatherCondition === 'WET'
        ? 'WET'
        : weekend.weatherCondition === 'DAMP'
          ? 'INTER'
          : q.gridPosition <= 10
            ? 'SOFT'
            : 'MEDIUM';

    const resolvedStints: PlannedStint[] =
      isPlayer && playerStints && playerStints.length >= 1
        ? playerStints.map((s) => ({ ...s }))
        : isPlayer
          ? [
              {
                compound: carSlot === 1 ? startingCompound1 : startingCompound2,
                startLap: 1,
                endLap: Math.max(6, Math.round(raceLaps * ((carSlot === 1 ? startingCompound1 : startingCompound2) === 'SOFT' ? 0.34 : 0.48))),
              },
              {
                compound: (carSlot === 1 ? startingCompound1 : startingCompound2) === 'HARD' ? 'MEDIUM' : 'HARD',
                startLap: Math.max(6, Math.round(raceLaps * ((carSlot === 1 ? startingCompound1 : startingCompound2) === 'SOFT' ? 0.34 : 0.48))) + 1,
                endLap: raceLaps,
              },
            ]
          : aiPreset.stints.map((s) => ({ ...s }));

    const startCompound = isPlayer
      ? resolvedStints[0]?.compound ?? (carSlot === 1 ? startingCompound1 : startingCompound2)
      : aiPreset.stints[0]?.compound ?? defaultCompound;
    const playerTyrePool = carSlot === 1 ? weekend.car1Tyres : weekend.car2Tyres;
    const chosenStartSetId = isPlayer ? resolvedStints[0]?.tyreSetId : undefined;
    const chosenStartSet = chosenStartSetId
      ? playerTyrePool.find((ts) => ts.id === chosenStartSetId)
      : isPlayer
        ? playerTyrePool.filter((ts) => ts.compound === startCompound).sort((a, b) => b.conditionPct - a.conditionPct)[0]
        : undefined;
    const startWearPct = isPlayer && chosenStartSet ? chosenStartSet.conditionPct : 100;

    const startFuel = isPlayer ? (carSlot === 1 ? fuelKg1 : fuelKg2) : Number((baseFuelKg + (q.gridPosition % 3) * 0.45).toFixed(2));
    const firstPitLap = resolvedStints.length > 1 ? resolvedStints[0].endLap : null;
    const firstNextCompound = resolvedStints.length > 1 ? resolvedStints[1].compound : startCompound === 'HARD' ? 'MEDIUM' : 'HARD';
    const firstNextSetId = resolvedStints.length > 1 ? resolvedStints[1].tyreSetId : undefined;
    const initialForecast = calculateRaceFuelForecast(startFuel, 'BALANCED', raceLaps, false);

    const activeSetup = isPlayer ? (carSlot === 1 ? weekend.car1Setup : weekend.car2Setup) : circuit.idealSetupTarget;
    const setupConf = isPlayer ? (carSlot === 1 ? weekend.car1SetupConfidencePct : weekend.car2SetupConfidencePct) : 84;
    const setupImpact = computeSetupPhysicsImpact(activeSetup, circuit, setupConf);

    const initTemp = weekend.weatherCondition === 'WET' ? 66 : 86;
    const startDist = -((q.gridPosition - 1) * 0.006);
    const wrappedSpline = ((startDist % 1) + 1) % 1;

    return {
      carId: `car_${drv.id}`,
      driverId: drv.id,
      driverName: drv.name,
      driverCode: drv.code,
      driverNumber: drv.number,
      teamId: team.id,
      teamCode: team.code,
      teamColor: team.primaryColor,
      isPlayer,
      carSlot,
      position: q.gridPosition,
      gridPosition: q.gridPosition,
      lap: 1,
      splineProgress: wrappedSpline,
      totalDistance: startDist,
      speedKph: 0,
      lastLapTimeSec: null,
      bestLapTimeSec: null,
      currentSectorTimes: [null, null, null],
      gapToLeaderSec: (q.gridPosition - 1) * 0.28,
      intervalSec: q.gridPosition === 1 ? 0 : 0.28,
      tyreCompound: startCompound,
      tyreSetId: chosenStartSet?.id,
      tyreWearPct: startWearPct,
      tyreWearFrontPct: startWearPct,
      tyreWearRearPct: startWearPct,
      tyreSurfaceTempC: weekend.weatherCondition === 'WET' ? 68 : 88,
      tyreCarcassTempC: initTemp,
      carcassTempFrontC: initTemp,
      carcassTempRearC: initTemp,
      brakeTempC: 420,
      puTempC: 94,
      setupPaceDeltaSec: setupImpact.setupPaceDeltaSec,
      ersModeActiveReason: 'Neutral Balanced Mapping',
      fuelRemainingKg: startFuel,
      fuelTargetDeltaLaps: initialForecast.projectedDeltaLaps,
      ersChargePct: 100,
      ersDeployedThisLapMj: 0,
      ersHarvestedThisLapMj: 0,
      drsActive: false,
      inDrsRange: false,
      dirtyAirLossPct: 0,
      confidenceLabel: 'HIGH',
      paceMode: 'STANDARD',
      fuelMode: 'BALANCED',
      ersMode: 'NEUTRAL',
      battleAssist: true,
      orders: { holdPosition: false, dontFightTeammate: false, cleanAir: false, defendAlways: false },
      pitWallAiEnabled: false,
      pitStops: 0,
      pitPlannedLap: firstPitLap,
      pitBoxApprovedLap: null,
      pitPromptCooldownUntilLap: 0,
      pendingPitPrompt: null,
      pitRequestedCompound: firstNextCompound,
      pitRequestedSetId: firstNextSetId,
      plannedStints: resolvedStints,
      currentStintIndex: 0,
      inPitLane: false,
      pitTimerSec: 0,
      pitCurrentTotalSec: 0,
      duelCooldownSec: 0,
      lastLapMarkSimSec: 0,
      penaltySeconds: 0,
      status: 'RACING',
      stintHistory: [{ compound: startCompound, startLap: 1, endLap: 1 }],
      lapTimesHistory: [],
      pitStopDetails: [],
      overtakesMade: [],
      blockedEventsCount: 0,
      blockedByMap: {},
      timeLostDirtyAirSec: 0,
      timeLostPitTotalSec: 0,
    };
  });

  cars.sort((a, b) => a.position - b.position);
  const focusCar = cars.find((c) => c.isPlayer) || cars[0];
  const formationLap = options?.formationLap ?? true;

  return {
    isRunning: !(options?.startPaused ?? false),
    isFormationLap: formationLap,
    formationTimerSec: formationLap ? 4.5 : 0,
    speedMultiplier: 4,
    simTimeSec: 0,
    currentLap: 1,
    totalLaps: raceLaps,
    flagState: 'GREEN',
    flagTimerSec: 0,
    autoApprovePitPrompts: options?.autoApprovePitPrompts ?? false,
    cars,
    events: [
      {
        id: 'ev_formation',
        lap: 1,
        timeSec: 0,
        type: 'FLAG',
        text: options?.startPaused
          ? `Grid Ready at ${circuit.name} (${totalCars} cars). Configure opening Pace, Fuel & ERS modes, then press Start Race.`
          : formationLap
            ? `Formation Lap underway at ${circuit.name}. Drivers warming carcass temperatures (${totalCars} cars).`
            : `Standing Start Ready at ${circuit.name} (${totalCars} cars).`,
      },
    ],
    radioMessages: [],
    radioCooldownByTemplate: {},
    pitWallAiLogs: [],
    focusCarId: focusCar.carId,
    tvDirectorCarId: focusCar.carId,
    renderMode: '3D_BROADCAST',
    timingMode: 'LEADER',
    timingExpanded: false,
    startingFuelKgCar1: fuelKg1,
    startingFuelKgCar2: fuelKg2,
    startingCompoundCar1: startingCompound1,
    startingCompoundCar2: startingCompound2,
  };
}
