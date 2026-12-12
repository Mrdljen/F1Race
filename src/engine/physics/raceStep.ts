import {
  Circuit,
  Driver,
  RaceWeekendState,
  Team,
  TuningConfig,
} from '../../types';
import { createSeededRng } from './math';
import { stepSingleRacingCar } from './raceCarTick';
import { evaluateCarPitAndAiStrategy, stepActivePitBoxTimer } from './racePitLogic';

function updateTrackWeatherAndGrip(
  live: NonNullable<RaceWeekendState['liveRace']>,
  weekend: RaceWeekendState,
  dtSec: number,
  rng: () => number
): void {
  const forecast = weekend.rainForecastMinutes;
  const hasForecastRain = forecast.some((f) => f.intensityMm > 0.05);
  if (hasForecastRain && forecast.length >= 2) {
    const elapsedMin = live.simTimeSec / 60;
    let targetMm = forecast[0].intensityMm;
    for (let i = 0; i < forecast.length - 1; i++) {
      const a = forecast[i];
      const b = forecast[i + 1];
      if (elapsedMin >= a.minOffset && elapsedMin <= b.minOffset) {
        const span = Math.max(1, b.minOffset - a.minOffset);
        const ratio = (elapsedMin - a.minOffset) / span;
        targetMm = a.intensityMm + (b.intensityMm - a.intensityMm) * ratio;
        break;
      }
      if (elapsedMin > b.minOffset) targetMm = b.intensityMm;
    }
    const prevWeather = weekend.weatherCondition;
    weekend.trackWaterDepthMm = Number(
      Math.max(0, Math.min(4.0, weekend.trackWaterDepthMm + (targetMm - weekend.trackWaterDepthMm) * 0.08 * dtSec)).toFixed(3)
    );
    weekend.weatherCondition =
      weekend.trackWaterDepthMm >= 1.6 ? 'WET' : weekend.trackWaterDepthMm >= 0.42 ? 'DAMP' : 'DRY';
    if (weekend.weatherCondition !== prevWeather) {
      live.events.unshift({
        id: `ev_wx_${live.simTimeSec.toFixed(1)}`,
        lap: live.currentLap,
        timeSec: live.simTimeSec,
        type: 'WEATHER',
        text: `Weather Shift: Track is now ${weekend.weatherCondition} (${weekend.trackWaterDepthMm.toFixed(1)}mm standing water).`,
      });
    }
  } else if (weekend.weatherCondition === 'DAMP') {
    weekend.trackWaterDepthMm = Math.max(0.1, Math.min(1.6, weekend.trackWaterDepthMm + (rng() - 0.52) * 0.008 * dtSec));
  } else if (weekend.weatherCondition === 'WET') {
    weekend.trackWaterDepthMm = Math.max(1.2, Math.min(3.8, weekend.trackWaterDepthMm + (rng() - 0.48) * 0.01 * dtSec));
  } else {
    weekend.trackWaterDepthMm = Math.max(0, weekend.trackWaterDepthMm - 0.01 * dtSec);
  }

  // Track evolution: dry running lays down rubber (+), rain washes rubber away (-)
  const activeDryCars = live.cars.filter((c) => c.status === 'RACING').length;
  const rubberGain = weekend.trackWaterDepthMm < 0.35 ? 0.00028 * (activeDryCars / 20) * dtSec : 0;
  const rainWashout = weekend.trackWaterDepthMm * 0.00075 * dtSec;
  weekend.trackGripLevel = Number(Math.min(1.0, Math.max(0.90, weekend.trackGripLevel + rubberGain - rainWashout)).toFixed(5));
}

/** Deterministic 20 Hz step advance */
export function stepLiveRaceTick(
  live: NonNullable<RaceWeekendState['liveRace']>,
  weekend: RaceWeekendState,
  circuit: Circuit,
  teams: Team[],
  drivers: Driver[],
  tuning: TuningConfig,
  difficultyAI: string,
  chaosMult: number,
  mentalityMult: number,
  dtSec: number,
  rng: () => number
): void {
  if (!live.isRunning) return;

  if (live.isFormationLap) {
    live.formationTimerSec -= dtSec;
    live.cars.forEach((c) => {
      c.tyreSurfaceTempC = Math.min(96, c.tyreSurfaceTempC + dtSec * 1.4);
      c.tyreCarcassTempC = Math.min(94, c.tyreCarcassTempC + dtSec * 1.1);
      c.carcassTempFrontC = c.tyreCarcassTempC;
      c.carcassTempRearC = c.tyreCarcassTempC;
      c.speedKph = 185;
    });
    if (live.formationTimerSec <= 0) {
      live.isFormationLap = false;
      live.events.unshift({
        id: `ev_lights_${Date.now()}`,
        lap: 1,
        timeSec: live.simTimeSec,
        type: 'FLAG',
        text: 'LIGHTS OUT AND AWAY WE GO! Standing start clean across the grid.',
      });
    }
    return;
  }

  live.simTimeSec += dtSec;
  updateTrackWeatherAndGrip(live, weekend, dtSec, rng);

  if (live.flagState !== 'GREEN') {
    live.flagTimerSec -= dtSec;
    if (live.flagTimerSec <= 0) {
      const prevFlag = live.flagState;
      live.flagState = 'GREEN';
      live.events.unshift({
        id: `ev_green_${live.simTimeSec.toFixed(2)}`,
        lap: live.currentLap,
        timeSec: live.simTimeSec,
        type: 'FLAG',
        text: `Track Clear (${prevFlag} ended). Green flag racing resumes!`,
      });
    }
  }

  const activeCars = live.cars
    .filter((c) => c.status === 'RACING' || c.status === 'PITTING')
    .sort((a, b) => b.totalDistance - a.totalDistance);

  const leaderDist = activeCars[0]?.totalDistance ?? 0;
  const avgBaseLap = circuit.baseLapTimeSec + 3.0;
  let pitPromptPausedRace = false;

  activeCars.forEach((car, idx) => {
    const carAhead = idx > 0 ? activeCars[idx - 1] : null;
    const timeGapAhead = carAhead ? Math.max(0, carAhead.totalDistance - car.totalDistance) * avgBaseLap : 99;
    car.intervalSec = carAhead ? Number(timeGapAhead.toFixed(2)) : 0;
    car.gapToLeaderSec = Number((Math.max(0, leaderDist - car.totalDistance) * avgBaseLap).toFixed(2));
    car.duelCooldownSec = Math.max(0, (car.duelCooldownSec ?? 0) - dtSec);

    if (car.inPitLane) {
      stepActivePitBoxTimer(car, live, weekend, circuit, dtSec);
      return;
    }

    const team = teams.find((t) => t.id === car.teamId)!;
    const pitDecision = evaluateCarPitAndAiStrategy(car, live, weekend, circuit, team, difficultyAI, rng);
    if (pitDecision.promptedPlayer) pitPromptPausedRace = true;
    if (pitDecision.enteredPit) return;

    stepSingleRacingCar(car, carAhead, timeGapAhead, live, weekend, circuit, teams, drivers, tuning, chaosMult, mentalityMult, dtSec, rng);
  });

  const finished = live.cars
    .filter((c) => c.status === 'FINISHED')
    .sort((a, b) => (a.finishTimeSec ?? 99999) - (b.finishTimeSec ?? 99999));
  const winnerFinishTime = finished[0]?.finishTimeSec ?? live.simTimeSec;
  finished.forEach((c, idx) => {
    c.gapToLeaderSec = idx === 0 ? 0 : Math.max(0.05, Number(((c.finishTimeSec ?? winnerFinishTime) - winnerFinishTime).toFixed(2)));
  });

  const racing = live.cars.filter((c) => c.status === 'RACING' || c.status === 'PITTING').sort((a, b) => b.totalDistance - a.totalDistance);
  const dnfs = live.cars.filter((c) => c.status === 'DNF');
  const prevPositions = new Map(live.cars.map((c) => [c.carId, c.position]));
  const fullOrdered = [...finished, ...racing, ...dnfs];

  fullOrdered.forEach((c, idx) => {
    const newPos = idx + 1;
    const oldPos = prevPositions.get(c.carId) ?? newPos;
    c.position = newPos;
    if (newPos < oldPos && c.status === 'RACING' && live.flagState === 'GREEN' && c.lap >= 1 && c.totalDistance > 0.08) {
      const passedCar = fullOrdered[idx + 1];
      if (passedCar && !passedCar.inPitLane && passedCar.status === 'RACING') {
        c.overtakesMade = c.overtakesMade ?? [];
        c.overtakesMade.push({ lap: c.lap, opponentCode: passedCar.driverCode, newPosition: newPos });
        live.events.unshift({
          id: `ev_pass_${c.carId}_${c.lap}_${newPos}_${Math.round(live.simTimeSec * 10)}`,
          lap: c.lap, timeSec: live.simTimeSec, type: 'OVERTAKE', carId: c.carId,
          text: `Lap ${c.lap}: ${c.driverCode} overtakes ${passedCar.driverCode} for P${newPos}!`,
        });
      }
    }
  });

  live.cars.sort((a, b) => a.position - b.position);
  if (live.events.length > 55) live.events.length = 55;

  let bestScore = -1;
  let bestTvCarId = live.tvDirectorCarId;
  racing.forEach((c) => {
    let score = c.isPlayer ? 2 : 0;
    if (c.intervalSec > 0 && c.intervalSec < 0.75) score += 6;
    if (c.drsActive) score += 3;
    if (c.position <= 3) score += 2;
    if (score > bestScore) {
      bestScore = score;
      bestTvCarId = c.carId;
    }
  });
  live.tvDirectorCarId = bestTvCarId;

  if (pitPromptPausedRace && !live.autoApprovePitPrompts) live.isRunning = false;
  if (!live.cars.some((c) => c.status === 'RACING' || c.status === 'PITTING')) live.isRunning = false;
}

/** Fast-forward / Staff-Simulated Race using exact same physics ticks */
export function simulateFullRaceHeadless(
  live: NonNullable<RaceWeekendState['liveRace']>,
  weekend: RaceWeekendState,
  circuit: Circuit,
  teams: Team[],
  drivers: Driver[],
  tuning: TuningConfig,
  difficultyAI: string,
  chaosMult: number,
  mentalityMult: number,
  seed: number
): void {
  const rng = createSeededRng(seed + weekend.roundIndex * 313);
  live.isRunning = true;
  live.isFormationLap = false;
  live.autoApprovePitPrompts = true;
  let safetyCounter = 0;
  while (live.isRunning && safetyCounter < 4500) {
    stepLiveRaceTick(live, weekend, circuit, teams, drivers, tuning, difficultyAI, chaosMult, mentalityMult, 2.5, rng);
    safetyCounter++;
  }
  live.isRunning = false;
}
