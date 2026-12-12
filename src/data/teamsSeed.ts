import { TUNING_DEFAULTS } from '../config';
import { AeroPartType, CarPartUnit, CarTrackStats, PowertrainPoolItem, Team } from '../types';
import { buildFacilities, SPONSOR_CATALOG } from './facilitiesSponsors';
import { POWERTRAIN_SUPPLIERS } from './powertrains';

export interface RawTeamSeed {
  id: string;
  name: string;
  code: string;
  hqCountry: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  powertrainId: string;
  conceptPhilosophy: Team['conceptPhilosophy'];
  cashUsd: number;
  baseRating: number;
  facilityLevel: number;
  boardObjective: string;
  boardMaxRank: number;
  atrPct: number;
  pitRating: number;
}

export const TEAM_SEEDS: RawTeamSeed[] = [
  { id: 'team_titan', name: 'Red Crest Racing', code: 'RCR', hqCountry: 'Milton Keynes, UK', primaryColor: '#1E40AF', secondaryColor: '#1E293B', accentColor: '#FACC15', powertrainId: 'pt_titan', conceptPhilosophy: 'DOWNWASH_COANDA', cashUsd: 68_000_000, baseRating: 87, facilityLevel: 5, boardObjective: 'Win Constructors Title (Top 2)', boardMaxRank: 2, atrPct: 0.70, pitRating: 91 },
  { id: 'team_valenti', name: 'Scuderia Maranello', code: 'MAR', hqCountry: 'Maranello, Italy', primaryColor: '#DC2626', secondaryColor: '#18181B', accentColor: '#FDE047', powertrainId: 'pt_valenti', conceptPhilosophy: 'OUTWASH_HIGH_RAKE', cashUsd: 65_000_000, baseRating: 86, facilityLevel: 5, boardObjective: 'Finish Top 2 in Constructors', boardMaxRank: 2, atrPct: 0.75, pitRating: 86 },
  { id: 'team_solis', name: 'Papaya Works GP', code: 'PAP', hqCountry: 'Woking, UK', primaryColor: '#F97316', secondaryColor: '#111827', accentColor: '#38BDF8', powertrainId: 'pt_kronos', conceptPhilosophy: 'DOWNWASH_COANDA', cashUsd: 54_000_000, baseRating: 88, facilityLevel: 4, boardObjective: 'Challenge for Title (Top 2)', boardMaxRank: 2, atrPct: 0.80, pitRating: 89 },
  { id: 'team_kronos', name: 'Silver Arrows GP', code: 'SLV', hqCountry: 'Brackley, UK', primaryColor: '#14B8A6', secondaryColor: '#1F2937', accentColor: '#E2E8F0', powertrainId: 'pt_kronos', conceptPhilosophy: 'LOW_DRAG_ZERO_POD', cashUsd: 62_000_000, baseRating: 84, facilityLevel: 5, boardObjective: 'Finish Top 4 in Constructors', boardMaxRank: 4, atrPct: 0.85, pitRating: 88 },
  { id: 'team_emerald', name: 'Silverstone Green GP', code: 'SSG', hqCountry: 'Silverstone, UK', primaryColor: '#059669', secondaryColor: '#064E3B', accentColor: '#A3E635', powertrainId: 'pt_kronos', conceptPhilosophy: 'DOWNWASH_COANDA', cashUsd: 48_000_000, baseRating: 78, facilityLevel: 4, boardObjective: 'Lead the Midfield (Top 5)', boardMaxRank: 5, atrPct: 0.90, pitRating: 82 },
  { id: 'team_vortex', name: 'Faenza Bulls Corsa', code: 'FBC', hqCountry: 'Faenza, Italy', primaryColor: '#3B82F6', secondaryColor: '#1E1B4B', accentColor: '#F43F5E', powertrainId: 'pt_titan', conceptPhilosophy: 'OUTWASH_HIGH_RAKE', cashUsd: 35_000_000, baseRating: 76, facilityLevel: 3, boardObjective: 'Score Regular Points (Top 6)', boardMaxRank: 6, atrPct: 0.95, pitRating: 80 },
  { id: 'team_aurelia', name: 'Enstone Bleu GP', code: 'ENB', hqCountry: 'Enstone, France/UK', primaryColor: '#0EA5E9', secondaryColor: '#0F172A', accentColor: '#EC4899', powertrainId: 'pt_aurelia', conceptPhilosophy: 'LOW_DRAG_ZERO_POD', cashUsd: 39_000_000, baseRating: 74, facilityLevel: 3, boardObjective: 'Finish Top 7 in Constructors', boardMaxRank: 7, atrPct: 1.00, pitRating: 78 },
  { id: 'team_albion', name: 'Grove Heritage GP', code: 'GRV', hqCountry: 'Grove, UK', primaryColor: '#2563EB', secondaryColor: '#0F172A', accentColor: '#38BDF8', powertrainId: 'pt_kronos', conceptPhilosophy: 'LOW_DRAG_ZERO_POD', cashUsd: 32_000_000, baseRating: 75, facilityLevel: 3, boardObjective: 'Beat Midfield Rivals (Top 6)', boardMaxRank: 6, atrPct: 1.05, pitRating: 79 },
  { id: 'team_liberty', name: 'Kannapolis Apex GP', code: 'KNP', hqCountry: 'Kannapolis, USA', primaryColor: '#EF4444', secondaryColor: '#18181B', accentColor: '#F8FAFC', powertrainId: 'pt_valenti', conceptPhilosophy: 'OUTWASH_HIGH_RAKE', cashUsd: 26_000_000, baseRating: 73, facilityLevel: 2, boardObjective: 'Score Championship Points (Top 8)', boardMaxRank: 8, atrPct: 1.10, pitRating: 76 },
  { id: 'team_helvetia', name: 'Hinwil Sauber-Ring', code: 'HSR', hqCountry: 'Hinwil, Switzerland', primaryColor: '#22C55E', secondaryColor: '#09090B', accentColor: '#86EFAC', powertrainId: 'pt_valenti', conceptPhilosophy: 'DOWNWASH_COANDA', cashUsd: 24_000_000, baseRating: 70, facilityLevel: 2, boardObjective: 'Build Toward Works Entry (Top 9)', boardMaxRank: 9, atrPct: 1.15, pitRating: 75 },
];

export const F2_TEAM_SEEDS: RawTeamSeed[] = [
  { id: 'f2_prema', name: 'Prema Corse F2', code: 'PRM', hqCountry: 'Grisignano, Italy', primaryColor: '#DC2626', secondaryColor: '#18181B', accentColor: '#F8FAFC', powertrainId: 'pt_mecachrome', conceptPhilosophy: 'DOWNWASH_COANDA', cashUsd: 7_800_000, baseRating: 64, facilityLevel: 2, boardObjective: 'Finish Top 2 in F2 to Win F1 Promotion', boardMaxRank: 2, atrPct: 0.5, pitRating: 77 },
  { id: 'f2_art', name: 'ART Tricolore F2', code: 'ART', hqCountry: 'Villeneuve, France', primaryColor: '#E2E8F0', secondaryColor: '#1E293B', accentColor: '#EF4444', powertrainId: 'pt_mecachrome', conceptPhilosophy: 'DOWNWASH_COANDA', cashUsd: 7_400_000, baseRating: 65, facilityLevel: 2, boardObjective: 'Finish Top 2 in F2 to Win F1 Promotion', boardMaxRank: 2, atrPct: 0.5, pitRating: 77 },
  { id: 'f2_invicta', name: 'Invicta Racing UK', code: 'INV', hqCountry: 'Attleborough, UK', primaryColor: '#FACC15', secondaryColor: '#111827', accentColor: '#F8FAFC', powertrainId: 'pt_mecachrome', conceptPhilosophy: 'OUTWASH_HIGH_RAKE', cashUsd: 7_200_000, baseRating: 66, facilityLevel: 2, boardObjective: 'Defend F2 Crown & Promote to F1', boardMaxRank: 2, atrPct: 0.5, pitRating: 78 },
  { id: 'f2_campos', name: 'Campos Iberia F2', code: 'CMP', hqCountry: 'Valencia, Spain', primaryColor: '#F97316', secondaryColor: '#0F172A', accentColor: '#FDE047', powertrainId: 'pt_mecachrome', conceptPhilosophy: 'DOWNWASH_COANDA', cashUsd: 6_600_000, baseRating: 65, facilityLevel: 2, boardObjective: 'Earn F1 Promotion Spot (Top 2)', boardMaxRank: 2, atrPct: 0.5, pitRating: 76 },
  { id: 'f2_rodin', name: 'Rodin Kiwi GP', code: 'RDN', hqCountry: 'Farnham, UK', primaryColor: '#64748B', secondaryColor: '#09090B', accentColor: '#FACC15', powertrainId: 'pt_mecachrome', conceptPhilosophy: 'LOW_DRAG_ZERO_POD', cashUsd: 6_400_000, baseRating: 64, facilityLevel: 2, boardObjective: 'Challenge F2 Podiums (Top 3)', boardMaxRank: 3, atrPct: 0.5, pitRating: 75 },
  { id: 'f2_mp', name: 'MP Orange Racing', code: 'MPR', hqCountry: 'Westmaas, Netherlands', primaryColor: '#FB923C', secondaryColor: '#1E293B', accentColor: '#38BDF8', powertrainId: 'pt_mecachrome', conceptPhilosophy: 'DOWNWASH_COANDA', cashUsd: 6_200_000, baseRating: 64, facilityLevel: 2, boardObjective: 'Consistent Top-5 Finishes', boardMaxRank: 5, atrPct: 0.5, pitRating: 75 },
  { id: 'f2_hitech', name: 'Hitech Silverstone', code: 'HIT', hqCountry: 'Silverstone, UK', primaryColor: '#94A3B8', secondaryColor: '#0F172A', accentColor: '#FFFFFF', powertrainId: 'pt_mecachrome', conceptPhilosophy: 'OUTWASH_HIGH_RAKE', cashUsd: 6_500_000, baseRating: 65, facilityLevel: 2, boardObjective: 'Push for Top-3 F1 Promotion Window', boardMaxRank: 3, atrPct: 0.5, pitRating: 76 },
  { id: 'f2_dams', name: 'DAMS Le Mans', code: 'DMS', hqCountry: 'Le Mans, France', primaryColor: '#38BDF8', secondaryColor: '#0B0E14', accentColor: '#F8FAFC', powertrainId: 'pt_mecachrome', conceptPhilosophy: 'LOW_DRAG_ZERO_POD', cashUsd: 5_900_000, baseRating: 63, facilityLevel: 1, boardObjective: 'Lead Lower Midfield (Top 6)', boardMaxRank: 6, atrPct: 0.5, pitRating: 74 },
  { id: 'f2_trident', name: 'Trident Milano', code: 'TRD', hqCountry: 'Milan, Italy', primaryColor: '#2563EB', secondaryColor: '#09090B', accentColor: '#EF4444', powertrainId: 'pt_mecachrome', conceptPhilosophy: 'OUTWASH_HIGH_RAKE', cashUsd: 5_400_000, baseRating: 62, facilityLevel: 1, boardObjective: 'Score Feature Race Points (Top 8)', boardMaxRank: 8, atrPct: 0.5, pitRating: 73 },
  { id: 'f2_aix', name: 'AIX Charouz F2', code: 'AIX', hqCountry: 'Prague, Czechia', primaryColor: '#84CC16', secondaryColor: '#18181B', accentColor: '#F4F6F9', powertrainId: 'pt_mecachrome', conceptPhilosophy: 'DOWNWASH_COANDA', cashUsd: 5_100_000, baseRating: 61, facilityLevel: 1, boardObjective: 'Giant-Killer Points & Survival (Top 8)', boardMaxRank: 8, atrPct: 0.5, pitRating: 72 },
];

export function makePowertrainPool(teamId: string, carSlot: 1 | 2): { ice: PowertrainPoolItem[]; ers: PowertrainPoolItem[]; gearbox: PowertrainPoolItem[] } {
  const ice: PowertrainPoolItem[] = [1, 2, 3, 4].map((n) => ({
    id: `${teamId}_c${carSlot}_ice_${n}`,
    type: 'ICE',
    unitNumber: n,
    conditionPct: n === 1 ? 94 : 100,
    assignedCar: n === 1 ? carSlot : null,
  }));
  const ers: PowertrainPoolItem[] = [1, 2].map((n) => ({
    id: `${teamId}_c${carSlot}_ers_${n}`,
    type: 'ERS',
    unitNumber: n,
    conditionPct: n === 1 ? 95 : 100,
    assignedCar: n === 1 ? carSlot : null,
  }));
  const gearbox: PowertrainPoolItem[] = [1, 2, 3, 4].map((n) => ({
    id: `${teamId}_c${carSlot}_gbx_${n}`,
    type: 'GEARBOX',
    unitNumber: n,
    conditionPct: n === 1 ? 93 : 100,
    assignedCar: n === 1 ? carSlot : null,
  }));
  return { ice, ers, gearbox };
}

export function buildInitialParts(teamId: string, baseRating: number): CarPartUnit[] {
  const types: { type: AeroPartType; label: string; cost: number; lifespan: number }[] = [
    { type: 'CHASSIS', label: 'Monocoque Spec A', cost: 850_000, lifespan: 7 },
    { type: 'FRONT_WING', label: 'Aero Wing FW-1', cost: 420_000, lifespan: 6 },
    { type: 'REAR_WING', label: 'Beam Wing RW-1', cost: 460_000, lifespan: 6 },
    { type: 'SIDEPODS', label: 'Inwash Pod SP-1', cost: 520_000, lifespan: 7 },
    { type: 'UNDERFLOOR', label: 'Venturi Floor UF-1', cost: 740_000, lifespan: 6 },
    { type: 'SUSPENSION', label: 'Pushrod Susp SU-1', cost: 390_000, lifespan: 7 },
  ];
  const parts: CarPartUnit[] = [];
  types.forEach((t) => {
    [1, 2].forEach((carSlot) => {
      parts.push({
        id: `${teamId}_${t.type}_c${carSlot}_v1`,
        partType: t.type,
        specName: t.label,
        iteration: 1,
        conditionPct: 96,
        weightDeltaKg: 0,
        minLifespanRaces: t.lifespan,
        racesUsed: 0,
        fittedToCar: carSlot as 1 | 2,
        projectedRating: baseRating,
        actualRating: baseRating,
        correlationRevealed: true,
        statsContribution: {},
        manufactureCostUsd: t.cost,
      });
    });
    parts.push({
      id: `${teamId}_${t.type}_spare_v1`,
      partType: t.type,
      specName: t.label,
      iteration: 1,
      conditionPct: 100,
      weightDeltaKg: 0,
      minLifespanRaces: t.lifespan,
      racesUsed: 0,
      fittedToCar: null,
      projectedRating: baseRating,
      actualRating: baseRating,
      correlationRevealed: true,
      statsContribution: {},
      manufactureCostUsd: t.cost,
    });
  });
  return parts;
}

export function buildBaseCarStats(rating: number, ptId: string): CarTrackStats {
  const pt = POWERTRAIN_SUPPLIERS.find((p) => p.id === ptId) || POWERTRAIN_SUPPLIERS[0];
  const r = rating;
  return {
    topSpeed: Math.round(r * 0.65 + pt.power * 0.35),
    acceleration: Math.round(r * 0.68 + pt.power * 0.32),
    drsEffectiveness: Math.round(r),
    lowSpeedCornering: Math.round(r + (Math.random() * 4 - 2)),
    mediumSpeedCornering: Math.round(r + (Math.random() * 4 - 2)),
    highSpeedCornering: Math.round(r + (Math.random() * 4 - 2)),
    dirtyAirTolerance: Math.round(r - 2),
    tyrePreservation: Math.round(r),
    engineCooling: Math.round(r * 0.7 + (100 - pt.coolingDemand) * 0.3 + 10),
    brakeCooling: Math.round(r),
  };
}

function buildTeamsFromSeeds(seeds: RawTeamSeed[], playerTeamId: string, tier: Team['tier']): Team[] {
  return seeds.map((seed) => {
    const wtMax = tier === 'GP2' ? 160 : Math.round(320 * seed.atrPct);
    const cfdMax = tier === 'GP2' ? 800 : Math.round(1600 * seed.atrPct);
    const expertiseBase = Math.max(22, seed.baseRating - 22);
    return {
      id: seed.id,
      name: seed.name,
      code: seed.code,
      hqCountry: seed.hqCountry,
      primaryColor: seed.primaryColor,
      secondaryColor: seed.secondaryColor,
      accentColor: seed.accentColor,
      isPlayer: seed.id === playerTeamId,
      tier,
      originLabel: tier === 'GP2' ? 'F2 Spec Championship Contender' : 'Established F1 Constructor',
      powertrainId: seed.powertrainId,
      conceptPhilosophy: seed.conceptPhilosophy,
      cashUsd: seed.cashUsd,
      monthlyBoardBudgetUsd: tier === 'GP2' ? 950_000 : Math.round(seed.cashUsd * 0.14),
      boardConfidence: 76,
      boardObjective: seed.boardObjective,
      boardObjectiveMaxRank: seed.boardMaxRank,
      atrPool: { windTunnelHoursRemaining: wtMax, windTunnelHoursMax: wtMax, cfdUnitsRemaining: cfdMax, cfdUnitsMax: cfdMax, nextResetDateLabel: 'July 1' },
      partExpertise: { CHASSIS: expertiseBase + 2, FRONT_WING: expertiseBase, REAR_WING: expertiseBase - 1, SIDEPODS: expertiseBase + 1, UNDERFLOOR: expertiseBase + 3, SUSPENSION: expertiseBase - 2 },
      nextYearResearchExpertise: {},
      lastDesignProfileByPart: {},
      carStats: buildBaseCarStats(seed.baseRating, seed.powertrainId),
      partsInventory: buildInitialParts(seed.id, seed.baseRating),
      activeProjects: [],
      testPoints: 0,
      engineeringPoints: 0,
      privateTestsCompletedThisSeason: 0,
      privateTestHistory: [],
      powertrainPool: { car1: makePowertrainPool(seed.id, 1), car2: makePowertrainPool(seed.id, 2) },
      fittedPowertrain: {
        car1: { iceId: `${seed.id}_c1_ice_1`, ersId: `${seed.id}_c1_ers_1`, gearboxId: `${seed.id}_c1_gbx_1` },
        car2: { iceId: `${seed.id}_c2_ice_1`, ersId: `${seed.id}_c2_ers_1`, gearboxId: `${seed.id}_c2_gbx_1` },
      },
      facilities: buildFacilities(seed.facilityLevel),
      sponsors:
        tier === 'GP2'
          ? [{ ...SPONSOR_CATALOG[2], weekendRetainerUsd: 380_000, raceBonusUsd: 220_000, engagementActive: true, cyclesRemaining: 4 }]
          : [
              { ...SPONSOR_CATALOG[seed.baseRating >= 80 ? 1 : 0], engagementActive: true, cyclesRemaining: 6 },
              { ...SPONSOR_CATALOG[3], engagementActive: true, cyclesRemaining: 6 },
              { ...SPONSOR_CATALOG[4], engagementActive: false, cyclesRemaining: 4 },
            ],
      costCap: {
        limitUsd: TUNING_DEFAULTS.cost_cap_limit_usd,
        spentToDateUsd: tier === 'GP2' ? 0 : 24_500_000,
        committedForecastUsd: tier === 'GP2' ? 0 : 24_500_000,
        breakdown: { designAndResearch: tier === 'GP2' ? 0 : 6_200_000, fittedPartsAndRepairs: tier === 'GP2' ? 0 : 8_400_000, staffAndSubTeams: tier === 'GP2' ? 0 : 7_900_000, windTunnelAndCfdFees: tier === 'GP2' ? 0 : 2_000_000 },
        excludedWarehouseSparesUsd: tier === 'GP2' ? 450_000 : 3_380_000,
        excludedDriverAndExecSalariesUsd: tier === 'GP2' ? 1_200_000 : 19_000_000,
        excludedPowertrainLeaseUsd: tier === 'GP2' ? 1_800_000 : 15_000_000,
        excludedHospitalityUsd: tier === 'GP2' ? 150_000 : 1_200_000,
        breachStatus: 'COMPLIANT',
      },
      points: 0,
      wins: 0,
      podiums: 0,
      pitCrewFatiguePct: 12,
      pitCrewRating: seed.pitRating,
      aeroFreezeDaysRemaining: 0,
    };
  });
}

export function buildInitialTeams(playerTeamId: string): Team[] {
  return buildTeamsFromSeeds(TEAM_SEEDS, playerTeamId, 'GP1');
}

export function buildInitialF2Teams(playerTeamId: string): Team[] {
  return buildTeamsFromSeeds(F2_TEAM_SEEDS, playerTeamId, 'GP2');
}
