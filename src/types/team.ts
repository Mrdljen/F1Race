import {
  AeroPartType,
  ChampionshipTier,
  ConceptPhilosophy,
  PirelliCompoundCode,
  PowertrainComponentType,
  PrivateTestSessionResult,
} from './core';

export interface CarTrackStats {
  topSpeed: number;
  acceleration: number;
  drsEffectiveness: number;
  lowSpeedCornering: number;
  mediumSpeedCornering: number;
  highSpeedCornering: number;
  dirtyAirTolerance: number;
  tyrePreservation: number;
  engineCooling: number;
  brakeCooling: number;
}

export interface CarPartUnit {
  id: string;
  partType: AeroPartType;
  specName: string;
  iteration: number;
  conditionPct: number;
  weightDeltaKg: number;
  minLifespanRaces: number;
  racesUsed: number;
  fittedToCar: 1 | 2 | null;
  projectedRating: number;
  actualRating: number;
  correlationRevealed: boolean;
  statsContribution: Partial<CarTrackStats>;
  manufactureCostUsd: number;
}

export interface DesignProject {
  id: string;
  partType: AeroPartType;
  specName: string;
  mode: 'DESIGN' | 'RESEARCH' | 'MANUFACTURE';
  pace: 'NORMAL' | 'INTENSE' | 'RUSHED';
  engineersAssigned: number;
  windTunnelHours: number;
  cfdUnits: number;
  weightReductionKg: number;
  focusProfile: {
    lowSpeed: number;
    mediumSpeed: number;
    highSpeed: number;
    topSpeed: number;
    cooling: number;
    tyrePreservation: number;
  };
  diminishingReturnPenalty: number;
  daysTotal: number;
  daysRemaining: number;
  costUsd: number;
  costCapImpactUsd: number;
  projectedGain: number;
  unitsToProduce: number;
  linkedPartId?: string;
  targetSeries?: 'GP2' | 'GP1';
  isAiAutonomous?: boolean;
}

export interface PowertrainSupplier {
  id: string;
  name: string;
  origin: string;
  annualFeeUsd: number;
  power: number;
  fuelEfficiency: number;
  coolingDemand: number;
  durability: number;
}

export interface PowertrainPoolItem {
  id: string;
  type: PowertrainComponentType;
  unitNumber: number;
  conditionPct: number;
  assignedCar: 1 | 2 | null;
}

export type FacilityCategory = 'CAR_DEV' | 'STAFF_DRIVERS' | 'OPS_REVENUE';

export interface Facility {
  id: string;
  name: string;
  category: FacilityCategory;
  level: number;
  maxLevel: number;
  conditionPct: number;
  upkeepMonthlyUsd: number;
  upgradeCostUsd: number;
  upgradeDaysRemaining: number;
  effectSummary: string;
}

export interface SponsorSlot {
  id: string;
  name: string;
  tier: 'MAIN' | 'SECONDARY';
  industry: string;
  upfrontLumpSumUsd: number;
  weekendRetainerUsd: number;
  raceTargetLabel: string;
  raceTargetMaxPos: number;
  raceBonusUsd: number;
  engagementActive: boolean;
  cyclesRemaining: number;
}

export interface CostCapLedger {
  limitUsd: number;
  spentToDateUsd: number;
  committedForecastUsd: number;
  breakdown: {
    designAndResearch: number;
    fittedPartsAndRepairs: number;
    staffAndSubTeams: number;
    windTunnelAndCfdFees: number;
  };
  excludedWarehouseSparesUsd: number;
  excludedDriverAndExecSalariesUsd: number;
  excludedPowertrainLeaseUsd: number;
  excludedHospitalityUsd: number;
  breachStatus: 'COMPLIANT' | 'WARNING' | 'MINOR_BREACH' | 'MATERIAL_BREACH';
}

export interface Team {
  id: string;
  name: string;
  code: string;
  hqCountry: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  isPlayer: boolean;
  tier: ChampionshipTier;
  originLabel: string;
  powertrainId: string;
  conceptPhilosophy: ConceptPhilosophy;
  cashUsd: number;
  monthlyBoardBudgetUsd: number;
  boardConfidence: number;
  boardObjective: string;
  boardObjectiveMaxRank: number;
  atrPool: {
    windTunnelHoursRemaining: number;
    windTunnelHoursMax: number;
    cfdUnitsRemaining: number;
    cfdUnitsMax: number;
    nextResetDateLabel: string;
  };
  partExpertise: Record<AeroPartType, number>;
  nextYearResearchExpertise?: Partial<Record<AeroPartType, number>>;
  lastDesignProfileByPart: Partial<Record<AeroPartType, string>>;
  carStats: CarTrackStats;
  partsInventory: CarPartUnit[];
  activeProjects: DesignProject[];
  testPoints?: number;
  engineeringPoints?: number;
  privateTestsCompletedThisSeason?: number;
  privateTestHistory?: PrivateTestSessionResult[];
  powertrainPool: {
    car1: { ice: PowertrainPoolItem[]; ers: PowertrainPoolItem[]; gearbox: PowertrainPoolItem[] };
    car2: { ice: PowertrainPoolItem[]; ers: PowertrainPoolItem[]; gearbox: PowertrainPoolItem[] };
  };
  fittedPowertrain: {
    car1: { iceId: string; ersId: string; gearboxId: string };
    car2: { iceId: string; ersId: string; gearboxId: string };
  };
  facilities: Facility[];
  sponsors: SponsorSlot[];
  costCap: CostCapLedger;
  points: number;
  wins: number;
  podiums: number;
  pitCrewFatiguePct: number;
  pitCrewRating: number;
  aeroFreezeDaysRemaining: number;
}

export interface Circuit {
  id: string;
  name: string;
  location: string;
  countryCode: string;
  laps: number;
  lapLengthKm: number;
  baseLapTimeSec: number;
  pitLaneLossSec: number;
  tyreStress: 'LOW' | 'MEDIUM' | 'HIGH';
  downforceDemand: 'LOW' | 'MEDIUM' | 'HIGH';
  overtakeDifficulty: 'EASY' | 'MODERATE' | 'HARD';
  rainProbability: number;
  isSprintWeekend: boolean;
  drsZoneCount: number;
  drsZones: [number, number][];
  sectorSplits: [number, number];
  splinePoints: [number, number][];
  telemetryKnowledgePct: number;
  tyreAllocation?: {
    hard: PirelliCompoundCode;
    medium: PirelliCompoundCode;
    soft: PirelliCompoundCode;
  };
  idealSetupTarget: {
    frontWing: number;
    rearWing: number;
    antiRoll: number;
    camber: number;
    toeOut: number;
  };
}
