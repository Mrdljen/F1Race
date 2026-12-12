import { TYRE_SPECS } from '../../config';
import {
  Circuit,
  Driver,
  QualifyingLapRecord,
  QualifyingSessionState,
  RaceWeekendState,
  Team,
  TuningConfig,
  TyreCompound,
} from '../../types';
import { createSeededRng } from './math';
import {
  applyQualifyingSetWear,
  calcQualifyingSingleLap,
  pickQualifyingTyreSet,
  recomputeQualifyingGridPreview,
} from './qualifyingHelpers';
import { getCircuitCompoundSpecs } from './tyres';

/** Live Clean Air Traffic Gauge for pit-wall release timing */
export function computeQualifyingCleanAir(qs: QualifyingSessionState): {
  carsOnTrack: number;
  releaseCleanAirPct: number;
  statusLabel: string;
  car1CleanAirPct: number;
  car2CleanAirPct: number;
} {
  const onTrack = qs.cars.filter((c) => c.phase === 'OUT_LAP' || c.phase === 'FLYING_LAP' || c.phase === 'IN_LAP');
  const releaseTraffic = onTrack.filter((c) => c.splineProgress >= 0.9 || c.splineProgress <= 0.22).length;
  const totalCrowdPenalty = Math.max(0, onTrack.length - 5) * 4 + releaseTraffic * 14;
  const releaseCleanAirPct = Math.max(15, Math.min(100, 100 - totalCrowdPenalty));
  const statusLabel =
    releaseCleanAirPct >= 80
      ? 'Track Clear — Prime Clean Air'
      : releaseCleanAirPct >= 55
        ? 'Moderate Traffic — Gaps Exist'
        : 'Heavy Traffic — Dirty Air Risk';

  const calcCarGapAir = (slot: 1 | 2) => {
    const car = qs.cars.find((c) => c.isPlayer && c.carSlot === slot);
    if (!car || car.phase === 'GARAGE' || car.phase === 'ELIMINATED') return releaseCleanAirPct;
    const minAhead = onTrack
      .filter((o) => o.driverId !== car.driverId)
      .reduce((best, o) => {
        const d = (o.splineProgress - car.splineProgress + 1) % 1;
        return d > 0 && d < best ? d : best;
      }, 1);
    return minAhead < 0.05 ? 35 : minAhead < 0.09 ? 65 : 98;
  };

  return {
    carsOnTrack: onTrack.length,
    releaseCleanAirPct,
    statusLabel,
    car1CleanAirPct: calcCarGapAir(1),
    car2CleanAirPct: calcCarGapAir(2),
  };
}

/** Send Player Car 1 or Car 2 out onto live Qualifying track */
export function sendQualifyingCarOut(
  weekend: RaceWeekendState,
  carSlot: 1 | 2,
  tyreSetId?: string
): { ok: boolean; error?: string } {
  const qs = weekend.qualifyingSession;
  if (!qs || qs.stage === 'FINISHED' || qs.stage === 'NOT_STARTED') {
    return { ok: false, error: 'Qualifying session is not active.' };
  }
  const qCar = qs.cars.find((c) => c.isPlayer && c.carSlot === carSlot);
  if (!qCar || qCar.phase === 'ELIMINATED') {
    return { ok: false, error: `Car ${carSlot} has already been knocked out.` };
  }
  if (qCar.phase !== 'GARAGE') {
    return { ok: false, error: `Car ${carSlot} is already on track (${qCar.phase.replace('_', ' ')}).` };
  }
  if (qs.clockRemainingSec < 12) {
    return { ok: false, error: 'Not enough time remaining on session clock for an Out-Lap.' };
  }

  const sets = carSlot === 1 ? weekend.car1Tyres : weekend.car2Tyres;
  const preferredId = tyreSetId ?? (carSlot === 1 ? qs.tyreSetIdCar1 : qs.tyreSetIdCar2);
  const preferredComp = carSlot === 1 ? qs.compoundCar1 : qs.compoundCar2;
  const chosenSet = pickQualifyingTyreSet(sets, preferredId, preferredComp);
  if (!chosenSet) {
    return { ok: false, error: `No usable tyre set (>=15%) remaining for Car ${carSlot}.` };
  }

  qCar.phase = 'OUT_LAP';
  qCar.splineProgress = 0.02;
  qCar.tyreSetId = chosenSet.id;
  qCar.tyreCompound = chosenSet.compound;
  if (carSlot === 1) {
    qs.tyreSetIdCar1 = chosenSet.id;
    qs.compoundCar1 = chosenSet.compound;
    qs.car1RunsInStage += 1;
  } else {
    qs.tyreSetIdCar2 = chosenSet.id;
    qs.compoundCar2 = chosenSet.compound;
    qs.car2RunsInStage += 1;
  }
  qCar.risk = carSlot === 1 ? qs.riskCar1 : qs.riskCar2;
  qCar.warmupTempPct = 70;
  qCar.dirtyAirTrafficSec = 0;
  qCar.stageRunsCount += 1;
  qs.isRunning = true;
  qs.log.unshift(
    `${qs.stage} Pit Exit: ${qCar.driverCode} exits on ${chosenSet.id.replace('_', ' #')} (${Math.round(chosenSet.conditionPct)}% ${TYRE_SPECS[chosenSet.compound].label}).`
  );
  if (qs.log.length > 24) qs.log.length = 24;
  return { ok: true };
}

/** Step live timed Qualifying clock & Out-Lap / Flying Lap / Cool-Down In-Lap car positions */
export function stepQualifyingTick(
  teams: Team[],
  drivers: Driver[],
  circuit: Circuit,
  weekend: RaceWeekendState,
  tuning: TuningConfig,
  mentalityMult: number,
  seed: number,
  dtSec: number
): void {
  const qs = weekend.qualifyingSession;
  if (!qs || !qs.isRunning || qs.stage === 'FINISHED' || qs.stage === 'NOT_STARTED') return;

  const stage = qs.stage as 'Q1' | 'Q2' | 'Q3';
  const stageNum = stage === 'Q1' ? 1 : stage === 'Q2' ? 2 : 3;
  const rng = createSeededRng(seed + weekend.roundIndex * 97 + stageNum * 31 + Math.round(qs.clockRemainingSec * 10));

  qs.clockRemainingSec = Math.max(0, Number((qs.clockRemainingSec - dtSec).toFixed(2)));
  const elapsedRatio = 1 - qs.clockRemainingSec / Math.max(1, qs.stageTotalSec);
  qs.trackEvolutionSec = Number(((stageNum - 1) * 0.24 + elapsedRatio * 0.34).toFixed(3));
  qs.lapHistory = qs.lapHistory ?? [];

  qs.cars.forEach((car) => {
    if (car.isPlayer || car.phase !== 'GARAGE' || !car.aiTargetWaveAtSec || car.aiTargetWaveAtSec.length === 0) return;
    const nextWave = car.aiTargetWaveAtSec[0];
    if (qs.clockRemainingSec <= nextWave && qs.clockRemainingSec > 180) {
      car.aiTargetWaveAtSec.shift();
      car.phase = 'OUT_LAP';
      car.splineProgress = 0.02 + rng() * 0.06;
      car.tyreCompound =
        weekend.weatherCondition === 'WET' ? 'WET' : weekend.weatherCondition === 'DAMP' ? 'INTER' : 'SOFT';
      car.risk = car.aiTargetWaveAtSec.length === 0 ? 'MAXIMUM' : 'BALANCED';
      car.warmupTempPct = 76 + rng() * 14;
      car.dirtyAirTrafficSec = 0;
      car.stageRunsCount += 1;
    }
  });

  const onTrackCars = qs.cars.filter((c) => c.phase === 'OUT_LAP' || c.phase === 'FLYING_LAP' || c.phase === 'IN_LAP');
  const lapBase = circuit.baseLapTimeSec;

  onTrackCars.forEach((car) => {
    const phaseLapDuration =
      car.phase === 'OUT_LAP' ? lapBase * 1.14 : car.phase === 'IN_LAP' ? lapBase * 1.18 : lapBase;
    const dProg = dtSec / Math.max(45, phaseLapDuration);
    const prevProg = car.splineProgress;
    car.splineProgress += dProg;

    if (car.phase === 'OUT_LAP') {
      const warmupMult = getCircuitCompoundSpecs(circuit, car.tyreCompound).warmupRateMult;
      const heatRate = (car.risk === 'MAXIMUM' ? 16.5 : car.risk === 'SAFE' ? 9.5 : 13.0) * warmupMult;
      car.warmupTempPct = Math.min(100, car.warmupTempPct + dProg * heatRate);
    } else if (car.phase === 'FLYING_LAP') {
      const hasTrafficAhead = onTrackCars.some((other) => {
        if (other.driverId === car.driverId || other.phase === 'FLYING_LAP') return false;
        const dist = (other.splineProgress - car.splineProgress + 1) % 1;
        return dist > 0 && dist < 0.085;
      });
      if (hasTrafficAhead) {
        car.dirtyAirTrafficSec = Number((car.dirtyAirTrafficSec + dProg * 0.52).toFixed(3));
      }
    } else if (car.phase === 'IN_LAP') {
      car.warmupTempPct = Math.max(65, car.warmupTempPct - dProg * 14);
      if (prevProg < 0.94 && car.splineProgress >= 0.94) {
        car.phase = 'GARAGE';
        car.splineProgress = 0.96;
        if (car.isPlayer) qs.log.unshift(`${qs.stage} Cool-Down Complete: ${car.driverCode} returns to garage.`);
        return;
      }
    }

    if (car.splineProgress >= 1.0) {
      car.splineProgress -= 1.0;
      if (car.phase === 'OUT_LAP') {
        car.phase = 'FLYING_LAP';
        car.dirtyAirTrafficSec = 0;
        if (car.isPlayer) qs.log.unshift(`${qs.stage} Flying Lap Started: ${car.driverCode} (${Math.round(car.warmupTempPct)}% tyre prep).`);
      } else if (car.phase === 'FLYING_LAP') {
        const drv = drivers.find((d) => d.id === car.driverId);
        const row = weekend.qualifyingResults.find((r) => r.driverId === car.driverId);
        if (drv && row) {
          const sets = car.isPlayer ? (car.carSlot === 1 ? weekend.car1Tyres : weekend.car2Tyres) : [];
          const activeSet = car.isPlayer ? pickQualifyingTyreSet(sets, car.tyreSetId, car.tyreCompound) : undefined;
          const lap = calcQualifyingSingleLap(
            drv, teams, circuit, weekend, tuning, mentalityMult, car.risk, car.tyreCompound,
            qs.trackEvolutionSec, car.dirtyAirTrafficSec, car.warmupTempPct, rng, activeSet?.conditionPct ?? 100
          );
          const prevBest = stage === 'Q1' ? row.q1Time : stage === 'Q2' ? row.q2Time : row.q3Time;
          const improved = prevBest === null || lap < prevBest;
          if (improved) {
            if (stage === 'Q1') row.q1Time = lap;
            else if (stage === 'Q2') row.q2Time = lap;
            else row.q3Time = lap;
          }
          row.bestQualiTime = row.bestQualiTime != null ? Math.min(row.bestQualiTime, lap) : lap;

          if (car.isPlayer) {
            const { startWearPct, endWearPct } = applyQualifyingSetWear(activeSet, car.tyreCompound, car.risk, stage);
            const rec: QualifyingLapRecord = {
              id: `qlap_${stage}_${car.driverCode}_${qs.lapHistory.length + 1}`,
              stage, driverId: drv.id, driverCode: drv.code, carSlot: car.carSlot === 2 ? 2 : 1,
              lapTimeSec: lap, compound: car.tyreCompound, tyreSetId: activeSet?.id ?? `${TYRE_SPECS[car.tyreCompound].short}_?`,
              startWearPct, endWearPct, risk: car.risk, cleanAir: car.dirtyAirTrafficSec <= 0.08,
              trafficLossSec: Number(car.dirtyAirTrafficSec.toFixed(2)),
            };
            qs.lapHistory.unshift(rec);
            const trafficMsg = car.dirtyAirTrafficSec > 0.08 ? ` (traffic -${car.dirtyAirTrafficSec.toFixed(2)}s)` : ' (Clean Air)';
            qs.log.unshift(`${qs.stage}: ${car.driverCode} sets ${lap.toFixed(3)}s on ${rec.tyreSetId} (${startWearPct}→${endWearPct}%)${trafficMsg}${improved ? ' ★ PB' : ''}`);
          }
          recomputeQualifyingGridPreview(weekend.qualifyingResults);
        }
        car.phase = 'IN_LAP';
      }
    }
  });

  if (qs.log.length > 24) qs.log.length = 24;
  if (qs.clockRemainingSec <= 0 && !qs.cars.some((c) => c.phase === 'FLYING_LAP')) {
    qs.isRunning = false;
    qs.cars.forEach((c) => {
      if (c.phase === 'OUT_LAP' || c.phase === 'IN_LAP') {
        c.phase = 'GARAGE';
        c.splineProgress = 0.96;
      }
    });
    qs.log.unshift(`${stage} Checkered Flag! Click "End ${stage}" to apply knockouts and advance.`);
  }
}
