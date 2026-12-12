import { ErsMode, FuelMode, PaceMode, TyreCompound } from './core';
import { QualifyingResultRow, QualifyingSessionState } from './qualifying';

export interface TyreSet {
  id: string;
  compound: TyreCompound;
  conditionPct: number;
  lapsUsed: number;
  usedInSession: string | null;
}

export interface SetupValues {
  frontWing: number;
  rearWing: number;
  antiRoll: number;
  camber: number;
  toeOut: number;
}

export interface SetupFeedback {
  attempt: number;
  overallConfidencePct: number;
  notes: {
    parameter: keyof SetupValues;
    label: string;
    verdict: 'OPTIMAL' | 'GREAT' | 'GOOD' | 'POOR' | 'BAD' | 'CLOSE' | 'ADJUST_LOW' | 'ADJUST_HIGH';
    hintDirection?: 'IN_WINDOW' | 'HIGHER' | 'LOWER';
    message: string;
    targetRange: [number, number];
  }[];
  balanceSummary?: {
    oversteerPct: number;
    brakingStabilityPct: number;
    tractionPct: number;
    straightSpeedPct: number;
  };
  costUsd: number;
}

export interface PitStopDetail {
  lap: number;
  fromCompound: TyreCompound;
  toCompound: TyreCompound;
  pitLossSec: number;
  stationarySec: number;
  reason: 'PLANNED' | 'MANUAL' | 'WEAR' | 'WEATHER' | 'AI';
}

export interface OvertakeEventDetail {
  lap: number;
  opponentCode: string;
  newPosition: number;
}

export interface PendingPitPrompt {
  lap: number;
  reason: string;
  recommendedCompound: TyreCompound;
  estimatedLossSec: number;
  tyreWearPct: number;
}

export interface PlannedStint {
  compound: TyreCompound;
  startLap: number;
  endLap: number;
  tyreSetId?: string;
}

export interface LiveCarState {
  carId: string;
  driverId: string;
  driverName: string;
  driverCode: string;
  driverNumber: number;
  teamId: string;
  teamCode: string;
  teamColor: string;
  isPlayer: boolean;
  carSlot: 1 | 2;
  position: number;
  gridPosition: number;
  lap: number;
  splineProgress: number;
  totalDistance: number;
  speedKph: number;
  lastLapTimeSec: number | null;
  bestLapTimeSec: number | null;
  currentSectorTimes: [number | null, number | null, number | null];
  gapToLeaderSec: number;
  intervalSec: number;
  tyreCompound: TyreCompound;
  tyreWearPct: number;
  tyreWearFrontPct?: number;
  tyreWearRearPct?: number;
  tyreSurfaceTempC: number;
  tyreCarcassTempC: number;
  carcassTempFrontC?: number;
  carcassTempRearC?: number;
  brakeTempC?: number;
  puTempC?: number;
  setupPaceDeltaSec?: number;
  ersModeActiveReason?: string;
  fuelRemainingKg: number;
  fuelTargetDeltaLaps: number;
  ersChargePct: number;
  ersDeployedThisLapMj: number;
  ersHarvestedThisLapMj: number;
  drsActive: boolean;
  inDrsRange: boolean;
  dirtyAirLossPct: number;
  confidenceLabel: 'LOW' | 'NEUTRAL' | 'HIGH' | 'PEAK';
  paceMode: PaceMode;
  fuelMode: FuelMode;
  ersMode: ErsMode;
  battleAssist: boolean;
  orders: {
    holdPosition: boolean;
    dontFightTeammate: boolean;
    cleanAir: boolean;
    defendAlways: boolean;
  };
  pitWallAiEnabled: boolean;
  pitStops: number;
  pitPlannedLap: number | null;
  pitBoxApprovedLap?: number | null;
  pitPromptCooldownUntilLap?: number;
  pendingPitPrompt?: PendingPitPrompt | null;
  pitRequestedCompound: TyreCompound;
  plannedStints?: PlannedStint[];
  currentStintIndex?: number;
  tyreSetId?: string;
  pitRequestedSetId?: string;
  inPitLane: boolean;
  pitTimerSec: number;
  pitCurrentTotalSec?: number;
  pitReasonPending?: PitStopDetail['reason'];
  duelCooldownSec?: number;
  lastLapMarkSimSec?: number;
  penaltySeconds: number;
  status: 'RACING' | 'PITTING' | 'FINISHED' | 'DNF';
  finishTimeSec?: number;
  raceTotalTimeSec?: number;
  dnfReason?: string;
  stintHistory: { compound: TyreCompound; startLap: number; endLap: number }[];
  lapTimesHistory: number[];
  pitStopDetails?: PitStopDetail[];
  overtakesMade?: OvertakeEventDetail[];
  blockedEventsCount?: number;
  blockedByMap?: Record<string, number>;
  timeLostDirtyAirSec?: number;
  timeLostPitTotalSec?: number;
}

export interface RadioMessage {
  id: string;
  lap: number;
  driverCode: string;
  driverName: string;
  teamColor: string;
  speaker: 'DRIVER' | 'ENGINEER';
  templateKey: string;
  text: string;
}

export interface RaceEventLogEntry {
  id: string;
  lap: number;
  timeSec: number;
  type: 'OVERTAKE' | 'PIT' | 'INCIDENT' | 'FLAG' | 'PENALTY' | 'WEATHER' | 'PIT_WALL_AI' | 'FINISH';
  text: string;
  carId?: string;
}

export type TrackFlagState = 'GREEN' | 'YELLOW' | 'VSC' | 'SAFETY_CAR' | 'RED_FLAG';
export type WeekendPhase = 'PREP' | 'PRACTICE' | 'QUALIFYING' | 'RACE' | 'POST_RACE';

export interface RaceWeekendState {
  roundIndex: number;
  circuitId: string;
  phase: WeekendPhase;
  parcFermeLocked: boolean;
  weatherCondition: 'DRY' | 'DAMP' | 'WET';
  trackWaterDepthMm: number;
  trackTempC: number;
  airTempC: number;
  trackGripLevel: number;
  rainForecastMinutes: { minOffset: number; intensityMm: number }[];
  car1Tyres: TyreSet[];
  car2Tyres: TyreSet[];
  car1Setup: SetupValues;
  car2Setup: SetupValues;
  car1SetupFeedback: SetupFeedback[];
  car2SetupFeedback: SetupFeedback[];
  car1SetupConfidencePct: number;
  car2SetupConfidencePct: number;
  car1AcclimatisationPct: number;
  car2AcclimatisationPct: number;
  car1GridPenalty: number;
  car2GridPenalty: number;
  qualifyingSession?: QualifyingSessionState;
  qualifyingResults: QualifyingResultRow[];
  plannedStintsCar1?: PlannedStint[];
  plannedStintsCar2?: PlannedStint[];
  liveRace: {
    isRunning: boolean;
    isFormationLap: boolean;
    formationTimerSec: number;
    speedMultiplier: 1 | 2 | 4 | 8 | 16;
    simTimeSec: number;
    currentLap: number;
    totalLaps: number;
    flagState: TrackFlagState;
    flagTimerSec: number;
    autoApprovePitPrompts?: boolean;
    cars: LiveCarState[];
    events: RaceEventLogEntry[];
    radioMessages: RadioMessage[];
    radioCooldownByTemplate: Record<string, number>;
    pitWallAiLogs: string[];
    focusCarId: string | null;
    tvDirectorCarId: string;
    renderMode: '3D_BROADCAST' | '2D_TACTICAL';
    timingMode: 'LEADER' | 'INTERVAL' | 'RELATIVE';
    timingExpanded: boolean;
    startingFuelKgCar1: number;
    startingFuelKgCar2: number;
    startingCompoundCar1: TyreCompound;
    startingCompoundCar2: TyreCompound;
  } | null;
}
