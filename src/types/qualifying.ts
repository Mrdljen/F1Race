import { TyreCompound } from './core';

export interface QualifyingResultRow {
  driverId: string;
  driverCode: string;
  driverName: string;
  teamId: string;
  teamCode: string;
  teamColor: string;
  isPlayer: boolean;
  q1Time: number | null;
  q2Time: number | null;
  q3Time: number | null;
  bestQualiTime?: number | null;
  gridPosition: number;
  gridPenaltyPlaces: number;
  eliminatedIn: 'Q1' | 'Q2' | null;
}

export interface QualifyingLapRecord {
  id: string;
  stage: 'Q1' | 'Q2' | 'Q3';
  driverId: string;
  driverCode: string;
  carSlot: 1 | 2;
  lapTimeSec: number;
  compound: TyreCompound;
  tyreSetId: string;
  startWearPct: number;
  endWearPct: number;
  risk: 'SAFE' | 'BALANCED' | 'MAXIMUM';
  cleanAir: boolean;
  trafficLossSec: number;
}

export type QualifyingStage = 'NOT_STARTED' | 'Q1' | 'Q2' | 'Q3' | 'FINISHED';
export type QualifyingCarPhase = 'GARAGE' | 'OUT_LAP' | 'FLYING_LAP' | 'IN_LAP' | 'ELIMINATED';

export interface QualifyingCarState {
  driverId: string;
  driverCode: string;
  driverName: string;
  teamId: string;
  teamCode: string;
  teamColor: string;
  isPlayer: boolean;
  carSlot: 1 | 2 | null;
  phase: QualifyingCarPhase;
  splineProgress: number;
  tyreCompound: TyreCompound;
  tyreSetId?: string;
  risk: 'SAFE' | 'BALANCED' | 'MAXIMUM';
  warmupTempPct: number;
  dirtyAirTrafficSec: number;
  lastSectorCheckSec: number;
  aiTargetWaveAtSec?: number[];
  stageRunsCount: number;
}

export interface QualifyingSessionState {
  stage: QualifyingStage;
  clockRemainingSec: number;
  stageTotalSec: number;
  isRunning: boolean;
  speedMultiplier: 1 | 2 | 4 | 8 | 16;
  trackEvolutionSec: number;
  riskCar1: 'SAFE' | 'BALANCED' | 'MAXIMUM';
  riskCar2: 'SAFE' | 'BALANCED' | 'MAXIMUM';
  compoundCar1: TyreCompound;
  compoundCar2: TyreCompound;
  tyreSetIdCar1?: string;
  tyreSetIdCar2?: string;
  car1RunsInStage: number;
  car2RunsInStage: number;
  aiSimulatedStages: ('Q1' | 'Q2' | 'Q3')[];
  cars: QualifyingCarState[];
  lapHistory: QualifyingLapRecord[];
  log: string[];
}
