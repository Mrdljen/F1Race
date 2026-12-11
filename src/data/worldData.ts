import {
  AeroPartType,
  CarPartUnit,
  CarTrackStats,
  Circuit,
  Driver,
  Facility,
  PowertrainPoolItem,
  PowertrainSupplier,
  RuleProposal,
  SponsorSlot,
  StaffMember,
  Team,
} from '../types/game';
import { TUNING_DEFAULTS } from './tuning';

export const POWERTRAIN_SUPPLIERS: PowertrainSupplier[] = [
  {
    id: 'pt_kronos',
    name: 'Brixworth Silver HPP',
    origin: 'Brixworth, United Kingdom',
    annualFeeUsd: 18_000_000,
    power: 91,
    fuelEfficiency: 93,
    coolingDemand: 78,
    durability: 90,
  },
  {
    id: 'pt_valenti',
    name: 'Maranello Cavallino PU',
    origin: 'Maranello, Italy',
    annualFeeUsd: 16_500_000,
    power: 94,
    fuelEfficiency: 82,
    coolingDemand: 86,
    durability: 81,
  },
  {
    id: 'pt_titan',
    name: 'Milton Keynes Red-Tech',
    origin: 'Milton Keynes, United Kingdom',
    annualFeeUsd: 15_500_000,
    power: 92,
    fuelEfficiency: 88,
    coolingDemand: 82,
    durability: 87,
  },
  {
    id: 'pt_aurelia',
    name: 'Viry Alpine E-Tech',
    origin: 'Viry-Chatillon, France',
    annualFeeUsd: 11_500_000,
    power: 84,
    fuelEfficiency: 86,
    coolingDemand: 76,
    durability: 92,
  },
  {
    id: 'pt_mecachrome',
    name: 'Nevers Spec V6 Turbo (F2)',
    origin: 'Nevers, France',
    annualFeeUsd: 1_800_000,
    power: 68,
    fuelEfficiency: 85,
    coolingDemand: 72,
    durability: 89,
  },
];

export const FACILITY_TEMPLATES: Omit<Facility, 'level' | 'conditionPct' | 'upgradeDaysRemaining'>[] = [
  // Car Development (6)
  { id: 'fac_design', name: 'Design Centre', category: 'CAR_DEV', maxLevel: 5, upkeepMonthlyUsd: 420_000, upgradeCostUsd: 8_500_000, effectSummary: 'Max concurrent R&D projects & engineer cap (+10% design speed/lvl)' },
  { id: 'fac_wind_tunnel', name: 'Wind Tunnel', category: 'CAR_DEV', maxLevel: 5, upkeepMonthlyUsd: 550_000, upgradeCostUsd: 12_000_000, effectSummary: 'Aero efficiency per ATR hour & CFD-to-track correlation accuracy' },
  { id: 'fac_cfd', name: 'CFD Simulator', category: 'CAR_DEV', maxLevel: 5, upkeepMonthlyUsd: 480_000, upgradeCostUsd: 9_500_000, effectSummary: 'Computational airflow yield per MAUh & reduced correlation variance' },
  { id: 'fac_test', name: 'Test Centre', category: 'CAR_DEV', maxLevel: 5, upkeepMonthlyUsd: 320_000, upgradeCostUsd: 6_200_000, effectSummary: 'Part reliability validation & chassis cooling optimization' },
  { id: 'fac_suspension', name: 'Suspension Simulator', category: 'CAR_DEV', maxLevel: 5, upkeepMonthlyUsd: 300_000, upgradeCostUsd: 5_800_000, effectSummary: 'Mechanical grip & tyre preservation gains on suspension/underfloor' },
  { id: 'fac_factory', name: 'Factory', category: 'CAR_DEV', maxLevel: 5, upkeepMonthlyUsd: 450_000, upgradeCostUsd: 9_000_000, effectSummary: 'Manufacturing throughput & simultaneous warehouse batch capacity' },
  // Staff & Drivers (3)
  { id: 'fac_race_sim', name: 'Race Simulator', category: 'STAFF_DRIVERS', maxLevel: 5, upkeepMonthlyUsd: 260_000, upgradeCostUsd: 5_000_000, effectSummary: 'Driver XP gain rate & Friday setup preparation speed' },
  { id: 'fac_team_hub', name: 'Team Hub', category: 'STAFF_DRIVERS', maxLevel: 5, upkeepMonthlyUsd: 210_000, upgradeCostUsd: 4_200_000, effectSummary: 'Staff development, baseline morale resilience & contract appeal' },
  { id: 'fac_scouting', name: 'Scouting Department', category: 'STAFF_DRIVERS', maxLevel: 5, upkeepMonthlyUsd: 160_000, upgradeCostUsd: 3_400_000, effectSummary: 'Simultaneous scouting slots & feeder-series attribute clarity' },
  // Operations & Revenue (6)
  { id: 'fac_weather', name: 'Weather Centre', category: 'OPS_REVENUE', maxLevel: 5, upkeepMonthlyUsd: 140_000, upgradeCostUsd: 3_000_000, effectSummary: 'Live pit-wall rain radar accuracy (20/40/60 min forecast)' },
  { id: 'fac_board_room', name: 'Board Room', category: 'OPS_REVENUE', maxLevel: 5, upkeepMonthlyUsd: 130_000, upgradeCostUsd: 2_800_000, effectSummary: 'Board patience buffer & sponsor negotiation leverage' },
  { id: 'fac_tour', name: 'Tour Centre', category: 'OPS_REVENUE', maxLevel: 5, upkeepMonthlyUsd: 110_000, upgradeCostUsd: 2_500_000, effectSummary: '+$250k/mo passive commercial income & team marketability' },
  { id: 'fac_memorabilia', name: 'Memorabilia Room', category: 'OPS_REVENUE', maxLevel: 5, upkeepMonthlyUsd: 95_000, upgradeCostUsd: 2_200_000, effectSummary: 'Driver/staff morale floor & prestige appeal' },
  { id: 'fac_helipad', name: 'Helipad', category: 'OPS_REVENUE', maxLevel: 5, upkeepMonthlyUsd: 180_000, upgradeCostUsd: 4_000_000, effectSummary: 'VIP sponsor target payouts (+8% per level)' },
  { id: 'fac_hospitality', name: 'Hospitality Area', category: 'OPS_REVENUE', maxLevel: 5, upkeepMonthlyUsd: 240_000, upgradeCostUsd: 5_200_000, effectSummary: 'Main & secondary sponsor retainer attractiveness (Cost Cap excluded)' },
];

export function buildFacilities(baseLevel: number): Facility[] {
  return FACILITY_TEMPLATES.map((tpl, idx) => {
    const level = Math.max(1, Math.min(5, baseLevel + (idx % 3 === 0 ? 0 : idx % 2 === 0 ? -1 : 0)));
    return {
      ...tpl,
      level,
      conditionPct: 92 - (idx % 4) * 4,
      upgradeDaysRemaining: 0,
    };
  });
}

export const SPONSOR_CATALOG: Omit<SponsorSlot, 'engagementActive' | 'cyclesRemaining'>[] = [
  { id: 'sp_nord_cloud', name: 'NordicGrid Cloud', tier: 'MAIN', industry: 'Enterprise Cloud', upfrontLumpSumUsd: 8_500_000, weekendRetainerUsd: 1_150_000, raceTargetLabel: 'Finish Top 8', raceTargetMaxPos: 8, raceBonusUsd: 650_000 },
  { id: 'sp_velox_pay', name: 'VeloxPay Global', tier: 'MAIN', industry: 'Fintech', upfrontLumpSumUsd: 10_000_000, weekendRetainerUsd: 1_450_000, raceTargetLabel: 'Finish Top 5', raceTargetMaxPos: 5, raceBonusUsd: 900_000 },
  { id: 'sp_solaris_energy', name: 'Solaris Renewables', tier: 'MAIN', industry: 'Clean Energy', upfrontLumpSumUsd: 6_500_000, weekendRetainerUsd: 920_000, raceTargetLabel: 'Finish Top 12', raceTargetMaxPos: 12, raceBonusUsd: 450_000 },
  { id: 'sp_chronos_watch', name: 'Chronos Geneva', tier: 'SECONDARY', industry: 'Horology', upfrontLumpSumUsd: 2_200_000, weekendRetainerUsd: 340_000, raceTargetLabel: 'Both Cars Finish', raceTargetMaxPos: 18, raceBonusUsd: 220_000 },
  { id: 'sp_kinetix_oil', name: 'Kinetix Synthetics', tier: 'SECONDARY', industry: 'Lubricants', upfrontLumpSumUsd: 2_600_000, weekendRetainerUsd: 410_000, raceTargetLabel: 'Finish Top 10', raceTargetMaxPos: 10, raceBonusUsd: 290_000 },
  { id: 'sp_aether_aero', name: 'Aether Carbon', tier: 'SECONDARY', industry: 'Composites', upfrontLumpSumUsd: 1_900_000, weekendRetainerUsd: 290_000, raceTargetLabel: 'Q2 Appearance', raceTargetMaxPos: 15, raceBonusUsd: 180_000 },
  { id: 'sp_meridian_air', name: 'Meridian Aviation', tier: 'SECONDARY', industry: 'Charter Logistics', upfrontLumpSumUsd: 2_400_000, weekendRetainerUsd: 380_000, raceTargetLabel: 'Finish Top 8', raceTargetMaxPos: 8, raceBonusUsd: 260_000 },
  { id: 'sp_vertex_optics', name: 'Vertex Precision', tier: 'SECONDARY', industry: 'Telemetry Optics', upfrontLumpSumUsd: 1_650_000, weekendRetainerUsd: 260_000, raceTargetLabel: 'Clean Pit Stop', raceTargetMaxPos: 16, raceBonusUsd: 160_000 },
];

function makePowertrainPool(teamId: string, carSlot: 1 | 2): { ice: PowertrainPoolItem[]; ers: PowertrainPoolItem[]; gearbox: PowertrainPoolItem[] } {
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
    // Add 1 warehouse spare per part type (excluded from Cost Cap!)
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

interface RawTeamSeed {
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

const TEAM_SEEDS: RawTeamSeed[] = [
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
  { id: 'f2_prema', name: 'Prema Corse F2', code: 'PRM', hqCountry: 'Grisignano, Italy', primaryColor: '#DC2626', secondaryColor: '#18181B', accentColor: '#F8FAFC', powertrainId: 'pt_mecachrome', conceptPhilosophy: 'DOWNWASH_COANDA', cashUsd: 7_800_000, baseRating: 65, facilityLevel: 2, boardObjective: 'Finish Top 2 in F2 to Win F1 Promotion', boardMaxRank: 2, atrPct: 0.5, pitRating: 77 },
  { id: 'f2_art', name: 'ART Tricolore F2', code: 'ART', hqCountry: 'Villeneuve, France', primaryColor: '#E2E8F0', secondaryColor: '#1E293B', accentColor: '#EF4444', powertrainId: 'pt_mecachrome', conceptPhilosophy: 'DOWNWASH_COANDA', cashUsd: 7_400_000, baseRating: 64, facilityLevel: 2, boardObjective: 'Finish Top 2 in F2 to Win F1 Promotion', boardMaxRank: 2, atrPct: 0.5, pitRating: 76 },
  { id: 'f2_invicta', name: 'Invicta Racing UK', code: 'INV', hqCountry: 'Attleborough, UK', primaryColor: '#FACC15', secondaryColor: '#111827', accentColor: '#F8FAFC', powertrainId: 'pt_mecachrome', conceptPhilosophy: 'OUTWASH_HIGH_RAKE', cashUsd: 7_200_000, baseRating: 65, facilityLevel: 2, boardObjective: 'Defend F2 Crown & Promote to F1', boardMaxRank: 2, atrPct: 0.5, pitRating: 76 },
  { id: 'f2_campos', name: 'Campos Iberia F2', code: 'CMP', hqCountry: 'Valencia, Spain', primaryColor: '#F97316', secondaryColor: '#0F172A', accentColor: '#FDE047', powertrainId: 'pt_mecachrome', conceptPhilosophy: 'DOWNWASH_COANDA', cashUsd: 6_600_000, baseRating: 64, facilityLevel: 2, boardObjective: 'Earn F1 Promotion Spot (Top 2)', boardMaxRank: 2, atrPct: 0.5, pitRating: 75 },
  { id: 'f2_rodin', name: 'Rodin Kiwi GP', code: 'RDN', hqCountry: 'Farnham, UK', primaryColor: '#64748B', secondaryColor: '#09090B', accentColor: '#FACC15', powertrainId: 'pt_mecachrome', conceptPhilosophy: 'LOW_DRAG_ZERO_POD', cashUsd: 6_400_000, baseRating: 63, facilityLevel: 2, boardObjective: 'Challenge F2 Podiums (Top 3)', boardMaxRank: 3, atrPct: 0.5, pitRating: 74 },
  { id: 'f2_mp', name: 'MP Orange Racing', code: 'MPR', hqCountry: 'Westmaas, Netherlands', primaryColor: '#FB923C', secondaryColor: '#1E293B', accentColor: '#38BDF8', powertrainId: 'pt_mecachrome', conceptPhilosophy: 'DOWNWASH_COANDA', cashUsd: 6_200_000, baseRating: 63, facilityLevel: 2, boardObjective: 'Consistent Top-5 Finishes', boardMaxRank: 5, atrPct: 0.5, pitRating: 74 },
  { id: 'f2_hitech', name: 'Hitech Silverstone', code: 'HIT', hqCountry: 'Silverstone, UK', primaryColor: '#94A3B8', secondaryColor: '#0F172A', accentColor: '#FFFFFF', powertrainId: 'pt_mecachrome', conceptPhilosophy: 'OUTWASH_HIGH_RAKE', cashUsd: 6_500_000, baseRating: 63, facilityLevel: 2, boardObjective: 'Push for Top-3 F1 Promotion Window', boardMaxRank: 3, atrPct: 0.5, pitRating: 75 },
  { id: 'f2_dams', name: 'DAMS Le Mans', code: 'DMS', hqCountry: 'Le Mans, France', primaryColor: '#38BDF8', secondaryColor: '#0B0E14', accentColor: '#F8FAFC', powertrainId: 'pt_mecachrome', conceptPhilosophy: 'LOW_DRAG_ZERO_POD', cashUsd: 5_900_000, baseRating: 62, facilityLevel: 1, boardObjective: 'Lead Lower Midfield (Top 6)', boardMaxRank: 6, atrPct: 0.5, pitRating: 73 },
  { id: 'f2_trident', name: 'Trident Milano', code: 'TRD', hqCountry: 'Milan, Italy', primaryColor: '#2563EB', secondaryColor: '#09090B', accentColor: '#EF4444', powertrainId: 'pt_mecachrome', conceptPhilosophy: 'OUTWASH_HIGH_RAKE', cashUsd: 5_400_000, baseRating: 61, facilityLevel: 1, boardObjective: 'Score Feature Race Points (Top 8)', boardMaxRank: 8, atrPct: 0.5, pitRating: 72 },
  { id: 'f2_aix', name: 'AIX Charouz F2', code: 'AIX', hqCountry: 'Prague, Czechia', primaryColor: '#84CC16', secondaryColor: '#18181B', accentColor: '#F4F6F9', powertrainId: 'pt_mecachrome', conceptPhilosophy: 'DOWNWASH_COANDA', cashUsd: 5_100_000, baseRating: 60, facilityLevel: 1, boardObjective: 'Giant-Killer Points & Survival (Top 8)', boardMaxRank: 8, atrPct: 0.5, pitRating: 72 },
];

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
      atrPool: {
        windTunnelHoursRemaining: wtMax,
        windTunnelHoursMax: wtMax,
        cfdUnitsRemaining: cfdMax,
        cfdUnitsMax: cfdMax,
        nextResetDateLabel: 'July 1',
      },
      partExpertise: {
        CHASSIS: expertiseBase + 2,
        FRONT_WING: expertiseBase,
        REAR_WING: expertiseBase - 1,
        SIDEPODS: expertiseBase + 1,
        UNDERFLOOR: expertiseBase + 3,
        SUSPENSION: expertiseBase - 2,
      },
      lastDesignProfileByPart: {},
      carStats: buildBaseCarStats(seed.baseRating, seed.powertrainId),
      partsInventory: buildInitialParts(seed.id, seed.baseRating),
      activeProjects: [],
      powertrainPool: {
        car1: makePowertrainPool(seed.id, 1),
        car2: makePowertrainPool(seed.id, 2),
      },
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
        breakdown: {
          designAndResearch: tier === 'GP2' ? 0 : 6_200_000,
          fittedPartsAndRepairs: tier === 'GP2' ? 0 : 8_400_000,
          staffAndSubTeams: tier === 'GP2' ? 0 : 7_900_000,
          windTunnelAndCfdFees: tier === 'GP2' ? 0 : 2_000_000,
        },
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

function makeDriver(
  id: string,
  name: string,
  code: string,
  nat: string,
  age: number,
  num: number,
  teamId: string | null,
  seatIndex: 1 | 2 | null,
  contractType: Driver['contractType'],
  baseOvr: number,
  salary: number,
  bio: string,
  hue: number,
  feederTier?: 'GP2' | 'GP3',
  feederPoints?: number
): Driver {
  const clamp = (v: number) => Math.max(40, Math.min(99, Math.round(v)));
  return {
    id,
    name,
    code,
    nationality: nat,
    age,
    number: num,
    contractType,
    seatIndex,
    teamId,
    feederTier,
    feederPoints: feederPoints ?? 0,
    salaryAnnual: salary,
    contractYearsLeft: teamId ? (seatIndex === 1 ? 2 : 1) : 0,
    buyoutFee: Math.round(salary * 0.4),
    attributes: {
      cornering: clamp(baseOvr + 1),
      braking: clamp(baseOvr),
      reactions: clamp(baseOvr + (age < 25 ? 2 : -1)),
      control: clamp(baseOvr - 1),
      smoothness: clamp(baseOvr + (age > 28 ? 3 : -2)),
      adaptability: clamp(baseOvr),
      overtaking: clamp(baseOvr + 1),
      defending: clamp(baseOvr - 1),
      accuracy: clamp(baseOvr),
      stamina: clamp(baseOvr + (age < 30 ? 4 : -3)),
    },
    aggression: baseOvr >= 88 ? 'HIGH' : baseOvr >= 78 ? 'MEDIUM' : 'LOW',
    marketability: clamp(baseOvr - 4 + (age < 26 ? 6 : 0)),
    developmentPotential: clamp(age < 23 ? baseOvr + 14 : age < 27 ? baseOvr + 6 : baseOvr),
    mentality: {
      state: 'CONFIDENT',
      score: 32,
      statModifier: 0.8,
      cause: 'Pre-season simulator correlation matched expectations.',
      suggestedFix: 'Deliver a clean Friday setup and score points at Round 1.',
    },
    seasonPoints: 0,
    careerStats: {
      starts: Math.max(0, (age - 20) * 18),
      wins: baseOvr >= 90 ? 34 : baseOvr >= 85 ? 9 : baseOvr >= 80 ? 2 : 0,
      podiums: baseOvr >= 90 ? 78 : baseOvr >= 85 ? 29 : baseOvr >= 80 ? 8 : 1,
      poles: baseOvr >= 90 ? 28 : baseOvr >= 85 ? 8 : 1,
      fastestLaps: baseOvr >= 90 ? 22 : 4,
      titles: baseOvr >= 92 ? 3 : baseOvr >= 89 ? 1 : 0,
    },
    bio,
    portraitHue: hue,
  };
}

export function buildInitialDrivers(): Driver[] {
  return [
    // Red Crest Racing (Red Bull spirit)
    makeDriver('drv_vermeer', 'Maxie "Mad Max" Verhoeven', 'MAX', 'Netherlands', 27, 1, 'team_titan', 1, 'MAIN', 95, 19_500_000, 'Relentless multi-time champion renowned for surgical wet-weather precision and late-braking aggression.', 215),
    makeDriver('drv_salazar', 'Liam Lawsen', 'LAW', 'New Zealand', 23, 30, 'team_titan', 2, 'MAIN', 81, 4_200_000, 'Fearless Kiwi charger promoted to partner Mad Max after impressing in the sister squad.', 35),
    // Scuderia Maranello (Ferrari spirit)
    makeDriver('drv_moreau', 'Charly Leclair', 'LEC', 'Monaco', 27, 16, 'team_valenti', 1, 'MAIN', 92, 15_000_000, 'Lightning single-lap qualifier carrying Maranello title hopes as Il Predestinato.', 350),
    makeDriver('drv_kerr', 'Lewie "Sir Lew" Hammerton', 'HAM', 'United Kingdom', 40, 44, 'team_valenti', 2, 'MAIN', 91, 17_500_000, 'Seven-time champion bringing unmatched late-race craft and tyre whispering to Maranello.', 18),
    // Papaya Works GP (McLaren spirit)
    makeDriver('drv_harper', 'Lando Norcross', 'NOR', 'United Kingdom', 25, 4, 'team_solis', 1, 'MAIN', 91, 13_500_000, 'Razor-sharp British pace-setter known for blinding qualifying flyers and fearless high-speed turns.', 24),
    makeDriver('drv_callahan', 'Ozzie Pastori', 'PIA', 'Australia', 23, 81, 'team_solis', 2, 'MAIN', 89, 9_400_000, 'Ice-cold Aussie phenom unfazed in wheel-to-wheel championship battles.', 195),
    // Silver Arrows GP (Mercedes spirit)
    makeDriver('drv_whitaker', 'Georgie Russ', 'RUS', 'United Kingdom', 27, 63, 'team_kronos', 1, 'MAIN', 89, 11_200_000, 'Methodical Brackley team leader who extracts every millisecond from tricky aero balances.', 170),
    makeDriver('drv_falkner', 'Kimi Antinelli', 'ANT', 'Italy', 18, 12, 'team_kronos', 2, 'MAIN', 81, 3_200_000, 'Generational Italian teenage prodigy fast-tracked straight into a Silver Arrows race seat.', 160),
    // Silverstone Green GP (Aston Martin spirit)
    makeDriver('drv_navarro', 'Nando "El Nano" Alonzo', 'ALO', 'Spain', 43, 14, 'team_emerald', 1, 'MAIN', 86, 9_800_000, 'Tactical genius with two titles and razor-sharp defensive racecraft.', 145),
    makeDriver('drv_stirling', 'Lance Stroller', 'STR', 'Canada', 26, 18, 'team_emerald', 2, 'MAIN', 77, 4_200_000, 'Strong wet-weather starter converting midfield speed into opportunistic points.', 130),
    // Faenza Bulls Corsa (Racing Bulls spirit)
    makeDriver('drv_nakamura', 'Yuki Takahashi', 'YUK', 'Japan', 24, 22, 'team_vortex', 1, 'MAIN', 82, 3_900_000, 'Fiery late-braker whose consistency has matured rapidly into top-ten speed.', 240),
    makeDriver('drv_bennett', 'Izzy Hadji', 'HAD', 'France', 20, 6, 'team_vortex', 2, 'MAIN', 78, 2_100_000, 'Explosive F2 runner-up thriving under pressure in chaotic midfield duels.', 260),
    // Enstone Bleu GP (Alpine spirit)
    makeDriver('drv_delacroix', 'Pierrot Gascoigne', 'GAS', 'France', 29, 10, 'team_aurelia', 1, 'MAIN', 83, 5_800_000, 'Fluid high-speed cornering specialist anchoring Enstone.', 205),
    makeDriver('drv_kessler', 'Jacky Doohan-R', 'DOO', 'Australia', 22, 7, 'team_aurelia', 2, 'MAIN', 76, 2_000_000, 'Composed Aussie rookie promoted from Enstone testing duty.', 190),
    // Grove Heritage GP (Williams spirit)
    makeDriver('drv_costa', 'Alexi Albono', 'ALB', 'Thailand', 28, 23, 'team_albion', 1, 'MAIN', 84, 6_400_000, 'Resilient race-day overachiever famous for dragging midfield cars into Q3.', 220),
    makeDriver('drv_ibarra', 'Carlitos Sainz-Vega', 'SAI', 'Spain', 30, 55, 'team_albion', 2, 'MAIN', 87, 8_800_000, 'The "Smooth Operator" — calculating strategist with race-winning pedigree.', 10),
    // Kannapolis Apex GP (Haas spirit)
    makeDriver('drv_lindqvist', 'Este Oconnor', 'OCO', 'France', 28, 31, 'team_liberty', 1, 'MAIN', 80, 4_500_000, 'Relentless defensive racer known for maximizing wet and chaotic weekends.', 5),
    makeDriver('drv_rossi_f', 'Ollie Beerman', 'BEA', 'United Kingdom', 19, 87, 'team_liberty', 2, 'MAIN', 79, 2_400_000, 'Standout British rookie who stunned Maranello as a teenage substitute.', 355),
    // Hinwil Sauber-Ring (Sauber/Audi spirit)
    makeDriver('drv_schmidt', 'Nico "Hulk" Bergmann', 'HUL', 'Germany', 37, 27, 'team_helvetia', 1, 'MAIN', 82, 5_100_000, 'Qualifying specialist "The Hulk" delivering crisp telemetry feedback.', 120),
    makeDriver('drv_silva_b', 'Gabi Bortoletto', 'BOR', 'Brazil', 20, 5, 'team_helvetia', 2, 'MAIN', 78, 2_000_000, 'Reigning F2 champion known for fearless overtakes into heavy braking zones.', 95),

    // F2 Championship Grid (20 Recognizable F2 Drivers on the 10 F2 Teams!)
    makeDriver('drv_f2_prema1', 'Seb Montoya-J', 'MON', 'Colombia', 19, 9, 'f2_prema', 1, 'MAIN', 72, 420_000, 'Hard-charging second-generation racer spearheading Prema Corse.', 0, 'GP2', 0),
    makeDriver('drv_f2_prema2', 'Gabby Mini', 'MIN', 'Italy', 19, 10, 'f2_prema', 2, 'MAIN', 74, 460_000, 'Razor-sharp Sicilian talent tipped as Italy’s next big star.', 12, 'GP2', 0),
    makeDriver('drv_f2_art1', 'Vic Martino', 'MRT', 'France', 23, 1, 'f2_art', 1, 'MAIN', 75, 510_000, 'Rapid French F3 graduate chasing the F2 crown with ART.', 205, 'GP2', 0),
    makeDriver('drv_f2_art2', 'Ritomo Miyata-K', 'MIY', 'Japan', 25, 2, 'f2_art', 2, 'MAIN', 73, 450_000, 'Super Formula champion adapting fast to European street tracks.', 235, 'GP2', 0),
    makeDriver('drv_f2_inv1', 'Leo Fornari', 'FOR', 'Italy', 20, 3, 'f2_invicta', 1, 'MAIN', 75, 480_000, 'Consistent F3 champion stepping up into Invicta’s lead seat.', 48, 'GP2', 0),
    makeDriver('drv_f2_inv2', 'Roman Stanek-B', 'STA', 'Czechia', 20, 4, 'f2_invicta', 2, 'MAIN', 71, 390_000, 'Methodical Czech racer with clean tyre life management.', 52, 'GP2', 0),
    makeDriver('drv_f2_cam1', 'Arvid Lindblom', 'LIN', 'United Kingdom', 17, 5, 'f2_campos', 1, 'MAIN', 74, 440_000, 'Lightning-quick teenage junior fast-tracked by Red Crest academy.', 215, 'GP2', 0),
    makeDriver('drv_f2_cam2', 'Pepe Martinez', 'MAR', 'Spain', 19, 6, 'f2_campos', 2, 'MAIN', 72, 400_000, 'Aggressive Spanish overtaking specialist at home in Valencia.', 24, 'GP2', 0),
    makeDriver('drv_f2_rod1', 'Alex Dunne-K', 'DUN', 'Ireland', 19, 7, 'f2_rodin', 1, 'MAIN', 73, 410_000, 'Fearless Irish charger thriving on low-grip circuits.', 140, 'GP2', 0),
    makeDriver('drv_f2_rod2', 'Amaury Cordel', 'COR', 'Belgium', 22, 8, 'f2_rodin', 2, 'MAIN', 70, 360_000, 'Steady Belgian pack racer bringing reliable finishes.', 180, 'GP2', 0),
    makeDriver('drv_f2_mp1', 'Richie Verschuren', 'VRS', 'Netherlands', 24, 11, 'f2_mp', 1, 'MAIN', 74, 470_000, 'Street-track specialist and fan favorite in papaya-orange colours.', 28, 'GP2', 0),
    makeDriver('drv_f2_mp2', 'Oliver Goethe-R', 'GOE', 'Germany', 20, 12, 'f2_mp', 2, 'MAIN', 71, 380_000, 'Smooth German prospect building weekend consistency.', 165, 'GP2', 0),
    makeDriver('drv_f2_hit1', 'Lukey Brown', 'BRO', 'United Kingdom', 22, 14, 'f2_hitech', 1, 'MAIN', 74, 450_000, 'Grove academy standout strong in wet Silverstone conditions.', 220, 'GP2', 0),
    makeDriver('drv_f2_hit2', 'Dino Begovic', 'BEG', 'Sweden', 21, 15, 'f2_hitech', 2, 'MAIN', 73, 420_000, 'Maranello junior graduate with fierce qualifying speed.', 350, 'GP2', 0),
    makeDriver('drv_f2_dam1', 'Jak Crawshaw', 'CRA', 'United States', 19, 16, 'f2_dams', 1, 'MAIN', 73, 430_000, 'American prospect climbing fast on the European ladder.', 190, 'GP2', 0),
    makeDriver('drv_f2_dam2', 'Kush Maini-R', 'MAI', 'India', 24, 17, 'f2_dams', 2, 'MAIN', 71, 390_000, 'Resilient qualifier bringing sharp feedback to Le Mans.', 175, 'GP2', 0),
    makeDriver('drv_f2_tri1', 'Sami Meguetoun', 'MEG', 'France', 20, 18, 'f2_trident', 1, 'MAIN', 70, 350_000, 'Quick French rookie with brave late-braking moves.', 200, 'GP2', 0),
    makeDriver('drv_f2_tri2', 'Max Esterson-K', 'EST', 'United States', 22, 19, 'f2_trident', 2, 'MAIN', 69, 330_000, 'Sim-racer turned real-world open-wheel charger.', 195, 'GP2', 0),
    makeDriver('drv_f2_aix1', 'Josh Duerksen', 'DUE', 'Paraguay', 21, 20, 'f2_aix', 1, 'MAIN', 72, 370_000, 'Breakout underdog turning heads with sprint victories.', 95, 'GP2', 0),
    makeDriver('drv_f2_aix2', 'Cian Shields-B', 'SHI', 'United Kingdom', 19, 21, 'f2_aix', 2, 'MAIN', 68, 310_000, 'Scottish racer gaining confidence every round.', 150, 'GP2', 0),

    // Affiliates, Recognizable Free Agents & GP3 Prospects
    makeDriver('drv_aff_mercer', 'Jamie Chadwick-K', 'JAM', 'United Kingdom', 26, 42, 'team_albion', null, 'AFFILIATE', 73, 650_000, 'Multi-time champion & simulator ace anchoring Grove driver development.', 28, 'GP2', 88),
    makeDriver('drv_aff_petrov', 'Paul Aron-K', 'ARO', 'Estonia', 21, 39, 'team_aurelia', null, 'AFFILIATE', 75, 780_000, 'Ultra-consistent Enstone reserve driver pushing for an F1 race seat.', 185, 'GP2', 114),
    makeDriver('drv_aff_sato', 'Fred Vesti-R', 'VES', 'Denmark', 23, 45, 'team_kronos', null, 'AFFILIATE', 74, 720_000, 'Brackley simulator workhorse and former F2 vice-champion.', 230, 'GP2', 108),
    makeDriver('drv_aff_bianchi', 'Franco Colapino', 'COL', 'Argentina', 21, 43, 'team_aurelia', null, 'AFFILIATE', 77, 920_000, 'Electric overtaking sensation with massive fan support.', 340, 'GP2', 102),
    makeDriver('drv_fa_okafor', 'Checo Morales', 'CHE', 'Mexico', 35, 11, null, null, 'FREE_AGENT', 82, 4_400_000, 'Veteran "Minister of Defense" and multi-time Grand Prix winner seeking a fresh project.', 140),
    makeDriver('drv_fa_chen', 'Val Bottasen', 'BOT', 'Finland', 35, 77, null, null, 'FREE_AGENT', 81, 3_600_000, 'Ice-cool ten-time GP winner famous for Saturday qualifying flyers.', 210),
    makeDriver('drv_fa_ricco', 'Danny "Honey Badger" Ricco', 'RIC', 'Australia', 35, 3, null, null, 'FREE_AGENT', 80, 3_400_000, 'Late-braking fan favorite chasing one last comeback drive.', 25),
    makeDriver('drv_fa_kmag', 'K-Mag Magnussen-H', 'MAG', 'Denmark', 32, 20, null, null, 'FREE_AGENT', 78, 2_600_000, 'Tenacious wheel-to-wheel street fighter.', 5),
    makeDriver('drv_fa_schumi', 'Mick Schumi', 'MSC', 'Germany', 25, 47, null, null, 'FREE_AGENT', 76, 1_950_000, 'Methodical German reserve hungry for an F1 return.', 15),
    makeDriver('drv_fa_zhou', 'Joe Guanyu', 'ZHO', 'China', 25, 24, null, null, 'FREE_AGENT', 76, 2_100_000, 'Clean finisher bringing huge commercial backing.', 355),
    makeDriver('drv_gp3_novak', 'Rafa Camara', 'CAM', 'Brazil', 19, 91, null, null, 'FREE_AGENT', 66, 350_000, 'Maranello GP3 prodigy commanding wet tracks.', 50, 'GP3', 112),
    makeDriver('drv_gp3_alvarez', 'Tuukka Tapio', 'TAP', 'Finland', 18, 93, null, null, 'FREE_AGENT', 65, 380_000, 'Flying Finn leading GP3 with elite cornering pace.', 195, 'GP3', 104),
  ];
}

export function buildInitialStaff(): StaffMember[] {
  const list: StaffMember[] = [];
  const allSeeds = [...TEAM_SEEDS, ...F2_TEAM_SEEDS];
  allSeeds.forEach((t, idx) => {
    const isF2 = idx >= TEAM_SEEDS.length;
    const f1Idx = idx % TEAM_SEEDS.length;
    const base = Math.min(94, t.baseRating + (isF2 ? 8 : 2));
    const salaryScale = isF2 ? 0.18 : 1;
    list.push(
      {
        id: `${t.id}_tc`,
        name: isF2
          ? ['Marco Bellini', 'Sebastien Roy', 'Gareth Hunt', 'Javier Soler', 'Callum Reid', 'Bas Van Dijk', 'Craig Evans', 'Luc Bertrand', 'Andrea Costa', 'Tomas Kral'][f1Idx]
          : ['Pierre Wache-K', 'Enrico Cardini', 'Pete Prodrom', 'Jimmy Allis', 'Adrian "Aero" Newby', 'Jody Egginton-R', 'Dave Sanchez-R', 'Pat Fry-K', 'Andrea De Zordo-K', 'Jan Monchaux-K'][f1Idx],
        nationality: t.hqCountry,
        age: 44 + (idx % 9),
        role: 'TECHNICAL_CHIEF',
        teamId: t.id,
        rating: base,
        driverAffinity: 80,
        salaryAnnual: Math.round((2_800_000 + Math.max(0, base - 70) * 120_000) * salaryScale),
        contractYearsLeft: 2,
        mentality: { state: 'CONFIDENT', score: 25, statModifier: 0.6, cause: 'Chassis prep programme on schedule.', suggestedFix: 'Keep workshop maintenance above 75%.' },
        specialty: isF2 ? 'Spec Chassis Mechanical Balance' : 'Underfloor & Cooling Architecture',
      },
      {
        id: `${t.id}_aero`,
        name: isF2
          ? ['Sofia Ferri', 'Theo Garnier', 'Emma Shaw', 'Luis Vega', 'Sam Taylor', 'Niels Bakker', 'Rob Price', 'Chloe Laurent', 'Luca Gallo', 'Eva Novak'][f1Idx]
          : ['Ben Waterhouse-K', 'Diego Tondi-K', 'Neil Houldey-K', 'John Owen-K', 'Dan Fallows-K', 'Tim Goss-K', 'Ciaron Pilbeam-K', 'Adam Kenyon-K', 'Ayao Komatsu-K', 'James Key-K'][f1Idx],
        nationality: t.hqCountry,
        age: 38 + (idx % 7),
        role: 'HEAD_OF_AERO',
        teamId: t.id,
        rating: base - 1,
        driverAffinity: 78,
        salaryAnnual: Math.round((2_400_000 + Math.max(0, base - 70) * 100_000) * salaryScale),
        contractYearsLeft: 2,
        mentality: { state: 'CONFIDENT', score: 22, statModifier: 0.5, cause: 'Track correlation within target window.', suggestedFix: 'Maintain simulator & tunnel readiness.' },
        specialty: isF2 ? 'Setup & Ride-Height Window' : 'High-Speed Downforce & Dirty Air',
      },
      {
        id: `${t.id}_sd`,
        name: isF2
          ? ['Paolo Bruni', 'Guillaume Moreau', 'Dave Bennett', 'Carlos Ruiz', 'Andy Clarke', 'Sander Dorp', 'Oliver Oakes-K', 'Francois Sicard', 'Maurizio Salvadori', 'Bob Vavrik'][f1Idx]
          : ['Jonathan Wheatley-K', 'Freddie Vasseur-K', 'Gabi "Stella" Stellari', 'Toto Wolfmann', 'Andy Cowell-K', 'Laurent Mekies-K', 'Ollie Oakes-R', 'James Vowles-K', 'Gunther Steini', 'Mattia Binotto-K'][f1Idx],
        nationality: t.hqCountry,
        age: 44 + (idx % 8),
        role: 'SPORTING_DIRECTOR',
        teamId: t.id,
        rating: base - 2,
        driverAffinity: 82,
        salaryAnnual: Math.round((1_900_000 + Math.max(0, base - 70) * 85_000) * salaryScale),
        contractYearsLeft: 3,
        mentality: { state: 'NEUTRAL', score: 12, statModifier: 0.3, cause: 'Pit crew rotation balanced for season start.', suggestedFix: 'Avoid consecutive high-fatigue pit weeks.' },
        specialty: 'Pit Crew Choreography & Strategy',
      },
      {
        id: `${t.id}_re1`,
        name: isF2
          ? ['Matteo Rossi', 'Julien Blanc', 'Kieran Scott', 'Diego Navarro', 'Matt Green', 'Bram Vermeer', 'Harry Bell', 'Romain Petit', 'Marco Villa', 'Petr Dvorak'][f1Idx]
          : ['GP Lambi', 'Ricci Adamini', 'Willie Joe', 'Georgie’s Eng (Dudley)', 'Chris Cronin-K', 'Mattia Spini-K', 'Josh Peckett-K', 'James Urwin-K', 'Gary Gannon-K', 'Steven Petrik-K'][f1Idx],
        nationality: t.hqCountry,
        age: 34 + (idx % 8),
        role: 'RACE_ENGINEER',
        teamId: t.id,
        assignedCar: 1,
        rating: base,
        driverAffinity: 86 - (idx % 4) * 3,
        salaryAnnual: Math.round((1_250_000 + Math.max(0, base - 70) * 45_000) * salaryScale),
        contractYearsLeft: 2,
        mentality: { state: 'CONFIDENT', score: 30, statModifier: 0.8, cause: 'Strong radio rapport with Car 1 driver.', suggestedFix: 'Run Setup Calibration in FP1.' },
        specialty: 'Tyre Thermal Window Management',
      },
      {
        id: `${t.id}_re2`,
        name: isF2
          ? ['Fabio Neri', 'Antoine Lefevre', 'Josh Ward', 'Pablo Ortiz', 'Ben Morris', 'Tim Visser', 'Sam Fox', 'Theo Mercier', 'Enzo Longo', 'Jan Horak'][f1Idx]
          : ['Hugh Bird-K', 'Bryan Bozzi-K', 'Tom Stallard-K', 'Pete "Bono" Bonning', 'Ben Michell-K', 'Pierre Hamelin-K', 'Karel Vasseur-K', 'Gaetan Jego-K', 'Ronan O’Hare-K', 'Mark Slade-K'][f1Idx],
        nationality: t.hqCountry,
        age: 33 + (idx % 9),
        role: 'RACE_ENGINEER',
        teamId: t.id,
        assignedCar: 2,
        rating: base - 3,
        driverAffinity: 79 - (idx % 5) * 3,
        salaryAnnual: Math.round((1_100_000 + Math.max(0, base - 70) * 40_000) * salaryScale),
        contractYearsLeft: 2,
        mentality: { state: 'NEUTRAL', score: 15, statModifier: 0.4, cause: 'Building telemetry baseline with Car 2.', suggestedFix: 'Complete full practice runs.' },
        specialty: 'Fuel & ERS Deployment Mapping',
      }
    );
  });

  // Free Agent Staff (Recognizable)
  list.push(
    { id: 'fa_tc_1', name: 'Otmar Szafnauer-K', nationality: 'United States', age: 58, role: 'TECHNICAL_CHIEF', teamId: null, rating: 84, driverAffinity: 78, salaryAnnual: 2_600_000, contractYearsLeft: 0, mentality: { state: 'NEUTRAL', score: 0, statModifier: 0, cause: 'Available free agent.', suggestedFix: 'Offer F1 project leadership.' }, specialty: 'Operations & Chassis Integration' },
    { id: 'fa_aero_1', name: 'Mike Elliott-K', nationality: 'United Kingdom', age: 50, role: 'HEAD_OF_AERO', teamId: null, rating: 83, driverAffinity: 75, salaryAnnual: 2_200_000, contractYearsLeft: 0, mentality: { state: 'NEUTRAL', score: 0, statModifier: 0, cause: 'Available free agent.', suggestedFix: 'Provide Level 3+ Wind Tunnel.' }, specialty: 'Low-Drag Floor Sealing' },
    { id: 'fa_re_1', name: 'Hannah "Strategy" Schmitz-R', nationality: 'United Kingdom', age: 39, role: 'RACE_ENGINEER', teamId: null, rating: 88, driverAffinity: 82, salaryAnnual: 1_550_000, contractYearsLeft: 0, mentality: { state: 'NEUTRAL', score: 0, statModifier: 0, cause: 'Available free agent.', suggestedFix: 'Pair for wet-weather masterclasses.' }, specialty: 'Wet-Weather Crossover Calls' },
    { id: 'fa_re_2', name: 'Bernie Collins-K', nationality: 'United Kingdom', age: 38, role: 'RACE_ENGINEER', teamId: null, rating: 82, driverAffinity: 78, salaryAnnual: 1_100_000, contractYearsLeft: 0, mentality: { state: 'NEUTRAL', score: 0, statModifier: 0, cause: 'Available free agent.', suggestedFix: 'Assign to Car 1 or Car 2.' }, specialty: 'Undercut & Pit Window Timing' },
    { id: 'fa_sd_1', name: 'Zack Brownley', nationality: 'United States', age: 53, role: 'SPORTING_DIRECTOR', teamId: null, rating: 86, driverAffinity: 84, salaryAnnual: 2_100_000, contractYearsLeft: 0, mentality: { state: 'NEUTRAL', score: 0, statModifier: 0, cause: 'Available free agent.', suggestedFix: 'Sign for commercial & pit wall gains.' }, specialty: 'Commercial & Pit Stop Consistency' }
  );
  return list;
}

export const INITIAL_CIRCUITS: Circuit[] = [
  {
    id: 'cir_sakhir',
    name: 'Sakhir International',
    location: 'Sakhir, Bahrain',
    countryCode: 'BHR',
    laps: 57,
    lapLengthKm: 5.41,
    baseLapTimeSec: 92.4,
    pitLaneLossSec: 22.8,
    tyreStress: 'HIGH',
    downforceDemand: 'MEDIUM',
    overtakeDifficulty: 'EASY',
    rainProbability: 0.04,
    isSprintWeekend: false,
    drsZoneCount: 3,
    drsZones: [[0.01, 0.14], [0.22, 0.34], [0.76, 0.89]],
    sectorSplits: [0.32, 0.67],
    telemetryKnowledgePct: 45,
    idealSetupTarget: { frontWing: 54, rearWing: 56, antiRoll: 48, camber: 62, toeOut: 44 },
    splinePoints: [[140, 480], [450, 480], [670, 480], [790, 465], [820, 390], [720, 330], [610, 370], [560, 290], [700, 210], [840, 180], [780, 110], [540, 140], [360, 175], [240, 125], [140, 200], [190, 320], [115, 410]],
  },
  {
    id: 'cir_jeddah',
    name: 'Jeddah Corniche',
    location: 'Jeddah, Saudi Arabia',
    countryCode: 'KSA',
    laps: 50,
    lapLengthKm: 6.17,
    baseLapTimeSec: 90.2,
    pitLaneLossSec: 20.5,
    tyreStress: 'MEDIUM',
    downforceDemand: 'LOW',
    overtakeDifficulty: 'MODERATE',
    rainProbability: 0.03,
    isSprintWeekend: false,
    drsZoneCount: 3,
    drsZones: [[0.02, 0.13], [0.61, 0.72], [0.85, 0.96]],
    sectorSplits: [0.35, 0.68],
    telemetryKnowledgePct: 40,
    idealSetupTarget: { frontWing: 36, rearWing: 34, antiRoll: 64, camber: 58, toeOut: 52 },
    splinePoints: [[120, 470], [380, 495], [640, 440], [860, 415], [900, 340], [790, 270], [660, 295], [520, 235], [380, 260], [260, 185], [130, 130], [95, 225], [175, 310], [115, 395]],
  },
  {
    id: 'cir_albert',
    name: 'Albert Park Melbourne',
    location: 'Melbourne, Australia',
    countryCode: 'AUS',
    laps: 58,
    lapLengthKm: 5.28,
    baseLapTimeSec: 80.5,
    pitLaneLossSec: 21.0,
    tyreStress: 'MEDIUM',
    downforceDemand: 'MEDIUM',
    overtakeDifficulty: 'MODERATE',
    rainProbability: 0.22,
    isSprintWeekend: false,
    drsZoneCount: 3,
    drsZones: [[0.01, 0.14], [0.18, 0.29], [0.52, 0.66]],
    sectorSplits: [0.31, 0.64],
    telemetryKnowledgePct: 50,
    idealSetupTarget: { frontWing: 60, rearWing: 58, antiRoll: 52, camber: 65, toeOut: 49 },
    splinePoints: [[160, 470], [490, 470], [690, 430], [820, 345], [840, 210], [720, 135], [550, 180], [410, 120], [240, 165], [160, 255], [220, 345], [120, 415]],
  },
  {
    id: 'cir_kanto',
    name: 'Suzuka Twin-Ring',
    location: 'Suzuka, Japan',
    countryCode: 'JPN',
    laps: 53,
    lapLengthKm: 5.81,
    baseLapTimeSec: 91.6,
    pitLaneLossSec: 22.2,
    tyreStress: 'HIGH',
    downforceDemand: 'HIGH',
    overtakeDifficulty: 'HARD',
    rainProbability: 0.32,
    isSprintWeekend: false,
    drsZoneCount: 1,
    drsZones: [[0.86, 0.98]],
    sectorSplits: [0.34, 0.68],
    telemetryKnowledgePct: 48,
    idealSetupTarget: { frontWing: 74, rearWing: 72, antiRoll: 68, camber: 72, toeOut: 42 },
    splinePoints: [[120, 430], [420, 460], [630, 410], [740, 310], [860, 250], [840, 145], [680, 140], [540, 240], [440, 340], [320, 210], [200, 145], [110, 245], [155, 345]],
  },
  {
    id: 'cir_harbour_sprint',
    name: 'Shanghai International',
    location: 'Shanghai, China',
    countryCode: 'CHN',
    laps: 56,
    lapLengthKm: 5.45,
    baseLapTimeSec: 95.1,
    pitLaneLossSec: 23.4,
    tyreStress: 'HIGH',
    downforceDemand: 'MEDIUM',
    overtakeDifficulty: 'EASY',
    rainProbability: 0.25,
    isSprintWeekend: true,
    drsZoneCount: 2,
    drsZones: [[0.66, 0.82], [0.89, 0.99]],
    sectorSplits: [0.33, 0.65],
    telemetryKnowledgePct: 42,
    idealSetupTarget: { frontWing: 58, rearWing: 55, antiRoll: 50, camber: 68, toeOut: 47 },
    splinePoints: [[150, 475], [470, 475], [610, 410], [530, 310], [680, 240], [840, 210], [855, 130], [620, 130], [380, 160], [250, 120], [130, 210], [220, 330], [110, 410]],
  },
  {
    id: 'cir_port_azur',
    name: 'Monte Carlo Harbor',
    location: 'Monaco',
    countryCode: 'MCO',
    laps: 78,
    lapLengthKm: 3.34,
    baseLapTimeSec: 73.2,
    pitLaneLossSec: 19.4,
    tyreStress: 'LOW',
    downforceDemand: 'HIGH',
    overtakeDifficulty: 'HARD',
    rainProbability: 0.20,
    isSprintWeekend: false,
    drsZoneCount: 1,
    drsZones: [[0.84, 0.96]],
    sectorSplits: [0.33, 0.66],
    telemetryKnowledgePct: 60,
    idealSetupTarget: { frontWing: 92, rearWing: 94, antiRoll: 34, camber: 76, toeOut: 62 },
    splinePoints: [[170, 455], [440, 455], [620, 395], [760, 425], [840, 340], [770, 220], [640, 145], [460, 165], [340, 240], [220, 185], [125, 250], [160, 360]],
  },
  {
    id: 'cir_montreal',
    name: 'Montreal Gilles Island',
    location: 'Montreal, Canada',
    countryCode: 'CAN',
    laps: 70,
    lapLengthKm: 4.36,
    baseLapTimeSec: 74.8,
    pitLaneLossSec: 18.8,
    tyreStress: 'MEDIUM',
    downforceDemand: 'LOW',
    overtakeDifficulty: 'EASY',
    rainProbability: 0.34,
    isSprintWeekend: false,
    drsZoneCount: 3,
    drsZones: [[0.01, 0.12], [0.56, 0.68], [0.76, 0.90]],
    sectorSplits: [0.32, 0.66],
    telemetryKnowledgePct: 52,
    idealSetupTarget: { frontWing: 42, rearWing: 40, antiRoll: 42, camber: 54, toeOut: 46 },
    splinePoints: [[125, 450], [450, 465], [780, 440], [875, 365], [790, 290], [540, 285], [350, 210], [180, 145], [115, 225], [225, 315], [105, 385]],
  },
  {
    id: 'cir_styria',
    name: 'Spielberg Alpine Ring',
    location: 'Spielberg, Austria',
    countryCode: 'AUT',
    laps: 71,
    lapLengthKm: 4.32,
    baseLapTimeSec: 66.8,
    pitLaneLossSec: 19.6,
    tyreStress: 'MEDIUM',
    downforceDemand: 'MEDIUM',
    overtakeDifficulty: 'EASY',
    rainProbability: 0.36,
    isSprintWeekend: true,
    drsZoneCount: 3,
    drsZones: [[0.02, 0.14], [0.19, 0.32], [0.36, 0.48]],
    sectorSplits: [0.33, 0.67],
    telemetryKnowledgePct: 55,
    idealSetupTarget: { frontWing: 52, rearWing: 50, antiRoll: 60, camber: 64, toeOut: 45 },
    splinePoints: [[155, 465], [510, 470], [740, 390], [860, 230], [780, 130], [540, 165], [380, 225], [240, 155], [135, 230], [180, 355]],
  },
  {
    id: 'cir_brookwood',
    name: 'Silverstone Aerodrome',
    location: 'Silverstone, UK',
    countryCode: 'GBR',
    laps: 52,
    lapLengthKm: 5.89,
    baseLapTimeSec: 88.2,
    pitLaneLossSec: 20.2,
    tyreStress: 'HIGH',
    downforceDemand: 'HIGH',
    overtakeDifficulty: 'MODERATE',
    rainProbability: 0.42,
    isSprintWeekend: false,
    drsZoneCount: 2,
    drsZones: [[0.25, 0.37], [0.64, 0.77]],
    sectorSplits: [0.31, 0.67],
    telemetryKnowledgePct: 62,
    idealSetupTarget: { frontWing: 70, rearWing: 68, antiRoll: 74, camber: 70, toeOut: 40 },
    splinePoints: [[160, 465], [470, 480], [660, 420], [835, 360], [855, 220], [720, 135], [540, 195], [410, 120], [220, 150], [120, 270], [205, 365]],
  },
  {
    id: 'cir_ardennes',
    name: 'Spa Ardennes Forest',
    location: 'Spa-Francorchamps, Belgium',
    countryCode: 'BEL',
    laps: 44,
    lapLengthKm: 7.00,
    baseLapTimeSec: 105.4,
    pitLaneLossSec: 21.8,
    tyreStress: 'HIGH',
    downforceDemand: 'LOW',
    overtakeDifficulty: 'EASY',
    rainProbability: 0.48,
    isSprintWeekend: false,
    drsZoneCount: 2,
    drsZones: [[0.14, 0.28], [0.87, 0.98]],
    sectorSplits: [0.34, 0.69],
    telemetryKnowledgePct: 50,
    idealSetupTarget: { frontWing: 38, rearWing: 36, antiRoll: 58, camber: 62, toeOut: 38 },
    splinePoints: [[140, 460], [340, 480], [520, 390], [770, 320], [890, 230], [820, 125], [610, 165], [470, 235], [310, 165], [150, 210], [115, 345]],
  },
  {
    id: 'cir_brianza',
    name: 'Monza Temple of Speed',
    location: 'Monza, Italy',
    countryCode: 'ITA',
    laps: 53,
    lapLengthKm: 5.79,
    baseLapTimeSec: 81.4,
    pitLaneLossSec: 24.1,
    tyreStress: 'LOW',
    downforceDemand: 'LOW',
    overtakeDifficulty: 'EASY',
    rainProbability: 0.16,
    isSprintWeekend: false,
    drsZoneCount: 2,
    drsZones: [[0.01, 0.16], [0.46, 0.60]],
    sectorSplits: [0.33, 0.66],
    telemetryKnowledgePct: 58,
    idealSetupTarget: { frontWing: 20, rearWing: 18, antiRoll: 62, camber: 50, toeOut: 36 },
    splinePoints: [[130, 470], [640, 470], [840, 435], [875, 330], [740, 240], [560, 195], [360, 150], [175, 160], [120, 290], [135, 390]],
  },
  {
    id: 'cir_pearl',
    name: 'Yas Marina Twilight',
    location: 'Abu Dhabi, UAE',
    countryCode: 'UAE',
    laps: 58,
    lapLengthKm: 5.28,
    baseLapTimeSec: 87.6,
    pitLaneLossSec: 21.5,
    tyreStress: 'MEDIUM',
    downforceDemand: 'MEDIUM',
    overtakeDifficulty: 'MODERATE',
    rainProbability: 0.02,
    isSprintWeekend: false,
    drsZoneCount: 2,
    drsZones: [[0.34, 0.48], [0.54, 0.66]],
    sectorSplits: [0.32, 0.66],
    telemetryKnowledgePct: 50,
    idealSetupTarget: { frontWing: 58, rearWing: 56, antiRoll: 55, camber: 62, toeOut: 48 },
    splinePoints: [[140, 465], [440, 470], [710, 425], [860, 355], [850, 200], [670, 145], [470, 195], [290, 145], [135, 225], [160, 360]],
  },
];

export const INITIAL_RULE_PROPOSALS: RuleProposal[] = [
  {
    id: 'rule_2027_aero',
    title: 'Active Front Wing Flap & Narrow Floor Regulation',
    description: 'World Motorsport Council proposes reducing underfloor Venturi suction by 14% while permitting active straight-line aero efficiency.',
    category: 'TECHNICAL',
    impactSummary: 'Reduces Underfloor expertise by 14% at winter reset; rewards teams starting early Research.',
    votesFor: 0,
    votesAgainst: 0,
    playerVote: null,
    resolved: false,
    passed: null,
  },
  {
    id: 'rule_2027_points',
    title: 'Expand Championship Points to Top 12 Finishers',
    description: 'Sporting Working Group proposes awarding points down to P12 (25-18-15-12-10-8-6-5-4-3-2-1) to reward midfield battles.',
    category: 'SPORTING',
    impactSummary: 'Lower midfield & backmarker teams gain stronger prize-money equity.',
    votesFor: 0,
    votesAgainst: 0,
    playerVote: null,
    resolved: false,
    passed: null,
  },
  {
    id: 'rule_2027_cap',
    title: 'Cost Cap Inflation Index (+$5M Ceiling)',
    description: 'Finance Panel proposes raising the annual Cost Cap ceiling from $135M to $140M to offset composite material inflation.',
    category: 'FINANCIAL',
    impactSummary: 'Expands R&D headroom by $5M for well-funded constructors.',
    votesFor: 0,
    votesAgainst: 0,
    playerVote: null,
    resolved: false,
    passed: null,
  },
];
