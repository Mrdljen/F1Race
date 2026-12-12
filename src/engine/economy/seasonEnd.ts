import {
  buildInitialParts,
  buildInitialTeams,
  INITIAL_CIRCUITS,
  POWERTRAIN_SUPPLIERS,
} from '../../data/worldData';
import { AeroPartType, CareerState } from '../../types';
import { graduateFeederSeriesChampions } from './personnelAndCalendar';
import { recalculateTeamCarStats } from './sparesAndWear';

const PART_TYPES: AeroPartType[] = ['CHASSIS', 'FRONT_WING', 'REAR_WING', 'SIDEPODS', 'UNDERFLOOR', 'SUSPENSION'];

/** Multi-Season Winter Regulation Reset, Career Record Book, and Priority 2 Next-Year Research Carryover */
export function advanceToNextSeason(state: CareerState): void {
  const sortedTeams = [...state.teams].sort((a, b) => b.points - a.points);
  const playerRank = sortedTeams.findIndex((t) => t.id === state.playerTeamId) + 1;
  const playerTeam = state.teams.find((t) => t.id === state.playerTeamId)!;
  const champTeam = sortedTeams[0];
  const activeTeamIds = new Set(state.teams.map((t) => t.id));
  const topDriver = [...state.drivers]
    .filter((d) => d.contractType === 'MAIN' && d.teamId && activeTeamIds.has(d.teamId))
    .sort((a, b) => (b.seasonPoints ?? 0) - (a.seasonPoints ?? 0))[0];

  const grads = graduateFeederSeriesChampions(state);
  const promotedToF1 = state.activeSeries === 'GP2' && (playerRank <= 2 || (state.f1TransitionUnlocked && playerRank <= 3));

  state.careerRecords.unshift({
    season: state.season,
    championDriverName: topDriver?.name ?? 'Unknown',
    championDriverTeam: state.teams.find((t) => t.id === topDriver?.teamId)?.name ?? champTeam.name,
    championConstructorName: champTeam.name,
    playerTeamFinishRank: playerRank,
    playerTeamPoints: playerTeam.points,
    gp2ChampionName: grads.gp2Champ,
    gp3ChampionName: grads.gp3Champ,
    notableHighlight: promotedToF1
      ? `${playerTeam.name} placed P${playerRank} in Formula 2 (${playerTeam.points} pts) and earned PROMOTION to Formula 1!`
      : `${playerTeam.name} placed P${playerRank} (${state.activeSeries === 'GP2' ? 'F2' : 'F1'}) with ${playerTeam.points} pts.`,
  });

  if (state.activeSeries === 'GP2') {
    if (promotedToF1) {
      const prep = state.f1PrepBonus;
      const boost = prep?.expertiseBoost ?? { CHASSIS: 0, FRONT_WING: 0, REAR_WING: 0, SIDEPODS: 0, UNDERFLOOR: 0, SUSPENSION: 0 };
      const avgBoost = (boost.CHASSIS + boost.FRONT_WING + boost.REAR_WING + boost.SIDEPODS + boost.UNDERFLOOR + boost.SUSPENSION) / 6;
      const rookieBaseRating = Math.min(82, Math.round(71 + avgBoost * 0.55));

      playerTeam.tier = 'GP1';
      playerTeam.originLabel = 'Promoted F2 Works Entry';
      playerTeam.powertrainId = prep?.selectedPowertrainId || 'pt_kronos';
      playerTeam.conceptPhilosophy = prep?.selectedConcept || playerTeam.conceptPhilosophy;
      playerTeam.boardObjective = 'Score Points & Fight Lower Midfield (Top 9)';
      playerTeam.boardObjectiveMaxRank = 9;
      playerTeam.boardConfidence = 82;
      playerTeam.cashUsd += 26_000_000;
      playerTeam.monthlyBoardBudgetUsd = 4_800_000;
      playerTeam.points = 0; playerTeam.wins = 0; playerTeam.podiums = 0;
      playerTeam.activeProjects = []; playerTeam.lastDesignProfileByPart = {};
      playerTeam.nextYearResearchExpertise = {};
      playerTeam.privateTestsCompletedThisSeason = 0;
      playerTeam.partExpertise = {
        CHASSIS: Math.min(85, Math.round(51 + boost.CHASSIS)),
        FRONT_WING: Math.min(85, Math.round(50 + boost.FRONT_WING)),
        REAR_WING: Math.min(85, Math.round(50 + boost.REAR_WING)),
        SIDEPODS: Math.min(85, Math.round(50 + boost.SIDEPODS)),
        UNDERFLOOR: Math.min(85, Math.round(51 + boost.UNDERFLOOR)),
        SUSPENSION: Math.min(85, Math.round(49 + boost.SUSPENSION)),
      };
      playerTeam.partsInventory = buildInitialParts(playerTeam.id, rookieBaseRating);
      recalculateTeamCarStats(playerTeam);

      playerTeam.atrPool = { windTunnelHoursRemaining: 368, windTunnelHoursMax: 368, cfdUnitsRemaining: 1840, cfdUnitsMax: 1840, nextResetDateLabel: 'July 1' };
      playerTeam.costCap = {
        limitUsd: state.tuning.cost_cap_limit_usd, spentToDateUsd: 18_500_000, committedForecastUsd: 18_500_000,
        breakdown: { designAndResearch: 4_500_000, fittedPartsAndRepairs: 6_200_000, staffAndSubTeams: 6_300_000, windTunnelAndCfdFees: 1_500_000 },
        excludedWarehouseSparesUsd: 3_380_000, excludedDriverAndExecSalariesUsd: 6_500_000,
        excludedPowertrainLeaseUsd: POWERTRAIN_SUPPLIERS.find((p) => p.id === playerTeam.powertrainId)?.annualFeeUsd ?? 15_000_000,
        excludedHospitalityUsd: 800_000, breachStatus: 'COMPLIANT',
      };
      playerTeam.powertrainPool = {
        car1: {
          ice: [1, 2, 3, 4].map((n) => ({ id: `${playerTeam.id}_f1_c1_ice_${n}`, type: 'ICE', unitNumber: n, conditionPct: 100, assignedCar: n === 1 ? 1 : null })),
          ers: [1, 2].map((n) => ({ id: `${playerTeam.id}_f1_c1_ers_${n}`, type: 'ERS', unitNumber: n, conditionPct: 100, assignedCar: n === 1 ? 1 : null })),
          gearbox: [1, 2, 3, 4].map((n) => ({ id: `${playerTeam.id}_f1_c1_gbx_${n}`, type: 'GEARBOX', unitNumber: n, conditionPct: 100, assignedCar: n === 1 ? 1 : null })),
        },
        car2: {
          ice: [1, 2, 3, 4].map((n) => ({ id: `${playerTeam.id}_f1_c2_ice_${n}`, type: 'ICE', unitNumber: n, conditionPct: 100, assignedCar: n === 1 ? 2 : null })),
          ers: [1, 2].map((n) => ({ id: `${playerTeam.id}_f1_c2_ers_${n}`, type: 'ERS', unitNumber: n, conditionPct: 100, assignedCar: n === 1 ? 2 : null })),
          gearbox: [1, 2, 3, 4].map((n) => ({ id: `${playerTeam.id}_f1_c2_gbx_${n}`, type: 'GEARBOX', unitNumber: n, conditionPct: 100, assignedCar: n === 1 ? 2 : null })),
        },
      };
      playerTeam.fittedPowertrain = {
        car1: { iceId: `${playerTeam.id}_f1_c1_ice_1`, ersId: `${playerTeam.id}_f1_c1_ers_1`, gearboxId: `${playerTeam.id}_f1_c1_gbx_1` },
        car2: { iceId: `${playerTeam.id}_f1_c2_ice_1`, ersId: `${playerTeam.id}_f1_c2_ers_1`, gearboxId: `${playerTeam.id}_f1_c2_gbx_1` },
      };
      state.drivers.forEach((d) => {
        d.seasonPoints = 0; d.age += 1;
        if (d.teamId === playerTeam.id) {
          d.feederTier = undefined; d.contractType = 'MAIN'; d.salaryAnnual = Math.max(1_400_000, d.salaryAnnual * 3);
          d.attributes.cornering = Math.min(90, d.attributes.cornering + 5);
          d.attributes.braking = Math.min(90, d.attributes.braking + 5);
          d.attributes.smoothness = Math.min(90, d.attributes.smoothness + 4);
        }
      });
      state.staff.forEach((st) => {
        if (st.teamId === playerTeam.id) { st.rating = Math.min(84, st.rating + 6); st.salaryAnnual = Math.max(950_000, st.salaryAnnual * 4); }
      });

      const f1Rivals = (state.f1GridTeams ?? buildInitialTeams('team_solis')).map((t) => ({ ...t, isPlayer: false, points: 0, wins: 0, podiums: 0 }));
      state.teams = [...f1Rivals, playerTeam];
      state.f1GridTeams = undefined; state.activeSeries = 'GP1'; state.progressionStage = 'F1_FULL'; state.f1TransitionUnlocked = true;
      state.calendar = INITIAL_CIRCUITS.map((c) => c.id);
      state.raceDayIndices = state.calendar.map((_, idx) => 14 + idx * 14);
      state.paddockNews.unshift({ id: `news_f1_promo_${state.season}`, day: 1, category: 'GOVERNANCE', headline: `OFFICIAL: ${playerTeam.name} promoted to the ${state.season + 1} Formula 1 World Championship as the 11th constructor!` });
      state.inbox.unshift({
        id: `msg_f1_welcome_${state.season}`, day: 1, sender: 'Formula 1 Board', role: 'Championship CEO',
        subject: `Welcome to Formula 1 — ${state.season + 1} Grid Confirmed!`,
        body: `Congratulations on P${playerRank} in F2! Your rookie F1 challenger enters the grid at Rating ${rookieBaseRating}, paired with ${POWERTRAIN_SUPPLIERS.find((p) => p.id === playerTeam.powertrainId)?.name} power and +$26.0M launch funding.`,
        category: 'URGENT', urgency: 'CRITICAL', resolved: false, targetScreen: 'CARS',
      });
    } else {
      sortedTeams.forEach((team, idx) => {
        team.cashUsd += Math.max(1_800_000, 4_500_000 - idx * 300_000);
        team.points = 0; team.wins = 0; team.podiums = 0; team.activeProjects = []; team.privateTestsCompletedThisSeason = 0;
      });
      state.drivers.forEach((d) => {
        d.seasonPoints = 0; d.age += 1;
        if (d.feederTier === 'GP2' && d.teamId === playerTeam.id) d.attributes.cornering = Math.min(86, d.attributes.cornering + 2);
      });
      state.progressionStage = 'F2_OPERATIONS'; state.f1TransitionUnlocked = false;
      state.calendar = INITIAL_CIRCUITS.slice(0, 8).map((c) => c.id);
      state.raceDayIndices = state.calendar.map((_, idx) => 14 + idx * 14);
      state.paddockNews.unshift({ id: `news_f2_stay_${state.season}`, day: 1, category: 'GOVERNANCE', headline: `${playerTeam.name} prepares for ${state.season + 1} Formula 2 campaign after finishing P${playerRank}.` });
    }
    state.season += 1; state.dayOfYear = 1; state.currentRoundIndex = 0;
    return;
  }

  // F1 Season Transition: Prize money, Winter Regulation Nerf, THEN Priority 2 banked nextYearResearchExpertise!
  sortedTeams.forEach((team, idx) => {
    const prize = Math.max(60_000_000, 140_000_000 - idx * 8_000_000);
    team.cashUsd += Math.round(prize * 0.25);
    team.points = 0; team.wins = 0; team.podiums = 0;
    const nerf = state.tuning.regulation_nerf_magnitude;
    team.partExpertise.UNDERFLOOR = Math.max(20, Number((team.partExpertise.UNDERFLOOR * (1 - nerf)).toFixed(1)));
    team.partExpertise.REAR_WING = Math.max(20, Number((team.partExpertise.REAR_WING * (1 - nerf * 0.6)).toFixed(1)));

    // Apply banked July 1 / Next-Season Research carryover on top of post-nerf baseline!
    if (team.nextYearResearchExpertise) {
      PART_TYPES.forEach((pt) => {
        const banked = team.nextYearResearchExpertise?.[pt] ?? 0;
        if (banked > 0) {
          team.partExpertise[pt] = Math.min(100, Number((team.partExpertise[pt] + banked).toFixed(1)));
        }
      });
      team.nextYearResearchExpertise = {};
    }
    team.privateTestsCompletedThisSeason = 0;
    team.testPoints = Math.round((team.testPoints ?? 0) * 0.25);

    recalculateTeamCarStats(team);
    team.costCap.spentToDateUsd = 18_000_000; team.costCap.committedForecastUsd = 18_000_000; team.costCap.breachStatus = 'COMPLIANT';
    team.atrPool.windTunnelHoursRemaining = team.atrPool.windTunnelHoursMax;
    team.atrPool.cfdUnitsRemaining = team.atrPool.cfdUnitsMax;
    team.powertrainPool = {
      car1: {
        ice: [1, 2, 3, 4].map((n) => ({ id: `${team.id}_s${state.season + 1}_c1_ice_${n}`, type: 'ICE', unitNumber: n, conditionPct: 100, assignedCar: n === 1 ? 1 : null })),
        ers: [1, 2].map((n) => ({ id: `${team.id}_s${state.season + 1}_c1_ers_${n}`, type: 'ERS', unitNumber: n, conditionPct: 100, assignedCar: n === 1 ? 1 : null })),
        gearbox: [1, 2, 3, 4].map((n) => ({ id: `${team.id}_s${state.season + 1}_c1_gbx_${n}`, type: 'GEARBOX', unitNumber: n, conditionPct: 100, assignedCar: n === 1 ? 1 : null })),
      },
      car2: {
        ice: [1, 2, 3, 4].map((n) => ({ id: `${team.id}_s${state.season + 1}_c2_ice_${n}`, type: 'ICE', unitNumber: n, conditionPct: 100, assignedCar: n === 1 ? 2 : null })),
        ers: [1, 2].map((n) => ({ id: `${team.id}_s${state.season + 1}_c2_ers_${n}`, type: 'ERS', unitNumber: n, conditionPct: 100, assignedCar: n === 1 ? 2 : null })),
        gearbox: [1, 2, 3, 4].map((n) => ({ id: `${team.id}_s${state.season + 1}_c2_gbx_${n}`, type: 'GEARBOX', unitNumber: n, conditionPct: 100, assignedCar: n === 1 ? 2 : null })),
      },
    };
    team.fittedPowertrain = {
      car1: { iceId: `${team.id}_s${state.season + 1}_c1_ice_1`, ersId: `${team.id}_s${state.season + 1}_c1_ers_1`, gearboxId: `${team.id}_s${state.season + 1}_c1_gbx_1` },
      car2: { iceId: `${team.id}_s${state.season + 1}_c2_ice_1`, ersId: `${team.id}_s${state.season + 1}_c2_ers_1`, gearboxId: `${team.id}_s${state.season + 1}_c2_gbx_1` },
    };
  });

  state.drivers.forEach((d) => {
    d.seasonPoints = 0; d.age += 1;
    if (d.age >= 34) { d.attributes.reactions = Math.max(55, d.attributes.reactions - 2); d.attributes.stamina = Math.max(55, d.attributes.stamina - 2); }
    else if (d.age <= 24) { d.attributes.cornering = Math.min(98, d.attributes.cornering + 2); d.attributes.smoothness = Math.min(98, d.attributes.smoothness + 2); }
  });
  state.season += 1; state.dayOfYear = 1; state.currentRoundIndex = 0;
}
