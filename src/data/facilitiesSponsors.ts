import { Facility, SponsorSlot } from '../types';

export const FACILITY_TEMPLATES: Omit<Facility, 'level' | 'conditionPct' | 'upgradeDaysRemaining'>[] = [
  { id: 'fac_design', name: 'Design Centre', category: 'CAR_DEV', maxLevel: 5, upkeepMonthlyUsd: 420_000, upgradeCostUsd: 8_500_000, effectSummary: 'Max concurrent R&D projects & engineer cap (+10% design speed/lvl)' },
  { id: 'fac_wind_tunnel', name: 'Wind Tunnel', category: 'CAR_DEV', maxLevel: 5, upkeepMonthlyUsd: 550_000, upgradeCostUsd: 12_000_000, effectSummary: 'Aero efficiency per ATR hour & CFD-to-track correlation accuracy' },
  { id: 'fac_cfd', name: 'CFD Simulator', category: 'CAR_DEV', maxLevel: 5, upkeepMonthlyUsd: 480_000, upgradeCostUsd: 9_500_000, effectSummary: 'Computational airflow yield per MAUh & reduced correlation variance' },
  { id: 'fac_test', name: 'Test Centre', category: 'CAR_DEV', maxLevel: 5, upkeepMonthlyUsd: 320_000, upgradeCostUsd: 6_200_000, effectSummary: 'Part reliability validation & chassis cooling optimization' },
  { id: 'fac_suspension', name: 'Suspension Simulator', category: 'CAR_DEV', maxLevel: 5, upkeepMonthlyUsd: 300_000, upgradeCostUsd: 5_800_000, effectSummary: 'Mechanical grip & tyre preservation gains on suspension/underfloor' },
  { id: 'fac_factory', name: 'Factory', category: 'CAR_DEV', maxLevel: 5, upkeepMonthlyUsd: 450_000, upgradeCostUsd: 9_000_000, effectSummary: 'Manufacturing throughput & simultaneous warehouse batch capacity' },
  { id: 'fac_race_sim', name: 'Race Simulator', category: 'STAFF_DRIVERS', maxLevel: 5, upkeepMonthlyUsd: 260_000, upgradeCostUsd: 5_000_000, effectSummary: 'Driver XP gain rate & Friday setup preparation speed' },
  { id: 'fac_team_hub', name: 'Team Hub', category: 'STAFF_DRIVERS', maxLevel: 5, upkeepMonthlyUsd: 210_000, upgradeCostUsd: 4_200_000, effectSummary: 'Staff development, baseline morale resilience & contract appeal' },
  { id: 'fac_scouting', name: 'Scouting Department', category: 'STAFF_DRIVERS', maxLevel: 5, upkeepMonthlyUsd: 160_000, upgradeCostUsd: 3_400_000, effectSummary: 'Simultaneous scouting slots & feeder-series attribute clarity' },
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
