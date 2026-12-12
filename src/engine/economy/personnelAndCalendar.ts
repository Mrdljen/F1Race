import { RACE_PHYSICS_CONSTANTS } from '../../config';
import {
  CareerState,
  DesignProject,
  InboxMessage,
  MentalityBreakdown,
  MentalityState,
  RaceWeekendState,
  TuningConfig,
} from '../../types';
import { createSeededRng, generateWeekendTyreAllocation } from '../physics';
import { runAutonomousAiRnDTick } from './aiRnD';
import { evaluateCostCapStatus } from './costCap';
import { completeProject } from './development';
import { getProgressionUnlocks } from './progression';

/** Apply Mentality change strictly capped at ±2.5 stat modifier */
export function applyMentalityShift(
  mentality: MentalityBreakdown,
  scoreDelta: number,
  cause: string,
  suggestedFix: string,
  tuning: TuningConfig
): void {
  mentality.score = Math.max(-100, Math.min(100, Math.round(mentality.score + scoreDelta)));
  const cap = tuning.mentality_stat_cap;
  mentality.statModifier = Number(((mentality.score / 100) * cap).toFixed(2));
  mentality.cause = cause;
  mentality.suggestedFix = suggestedFix;

  const s = mentality.score;
  let mState: MentalityState = 'NEUTRAL';
  if (s >= 55) mState = 'ENTHUSIASTIC';
  else if (s >= 18) mState = 'CONFIDENT';
  else if (s <= -55) mState = 'DESPONDENT';
  else if (s <= -18) mState = 'FRUSTRATED';
  mentality.state = mState;
}

export function promoteAffiliateToSeat(
  state: CareerState,
  affiliateDriverId: string,
  targetSeat: 1 | 2
): { ok: boolean; error?: string } {
  const aff = state.drivers.find((d) => d.id === affiliateDriverId);
  if (!aff || aff.teamId !== state.playerTeamId || aff.contractType !== 'AFFILIATE') {
    return { ok: false, error: 'Driver is not an active affiliate on your roster.' };
  }
  const outgoing = state.drivers.find(
    (d) => d.teamId === state.playerTeamId && d.contractType === 'MAIN' && d.seatIndex === targetSeat
  );
  if (outgoing) {
    outgoing.contractType = 'FREE_AGENT';
    outgoing.teamId = null;
    outgoing.seatIndex = null;
  }
  aff.contractType = 'MAIN';
  aff.seatIndex = targetSeat;
  aff.salaryAnnual = Math.max(1_200_000, aff.salaryAnnual * 2);
  applyMentalityShift(aff.mentality, 28, `Promoted directly to Car ${targetSeat} Main Race Seat!`, 'Support adaptation with simulator runs and clear FP1 setup feedback.', state.tuning);
  state.paddockNews.unshift({
    id: `news_promo_${Date.now()}`,
    day: state.dayOfYear,
    headline: `${state.teams.find((t) => t.id === state.playerTeamId)?.name} promotes academy talent ${aff.name} into Car ${targetSeat}!`,
    category: 'TRANSFER',
  });
  return { ok: true };
}

export function graduateFeederSeriesChampions(state: CareerState): { gp2Champ: string; gp3Champ: string } {
  const gp2Drivers = state.drivers.filter((d) => d.feederTier === 'GP2').sort((a, b) => (b.feederPoints ?? 0) - (a.feederPoints ?? 0));
  const gp3Drivers = state.drivers.filter((d) => d.feederTier === 'GP3').sort((a, b) => (b.feederPoints ?? 0) - (a.feederPoints ?? 0));

  let gp2ChampName = 'None';
  if (gp2Drivers.length > 0) {
    const champ = gp2Drivers[0];
    gp2ChampName = champ.name;
    champ.feederTier = undefined;
    champ.feederPoints = 0;
    champ.attributes.cornering = Math.min(95, champ.attributes.cornering + 3);
    champ.attributes.reactions = Math.min(95, champ.attributes.reactions + 3);
    if (champ.teamId !== state.playerTeamId) {
      champ.contractType = 'FREE_AGENT';
      champ.teamId = null;
      champ.seatIndex = null;
    }
  }

  let gp3ChampName = 'None';
  if (gp3Drivers.length > 0) {
    const champ3 = gp3Drivers[0];
    gp3ChampName = champ3.name;
    champ3.feederTier = 'GP2';
    champ3.feederPoints = 0;
    champ3.attributes.cornering = Math.min(92, champ3.attributes.cornering + 3);
  }
  return { gp2Champ: gp2ChampName, gp3Champ: gp3ChampName };
}

export function createRaceWeekendState(state: CareerState, forcedWeather?: 'DRY' | 'DAMP' | 'WET'): RaceWeekendState {
  const circuitId = state.calendar[state.currentRoundIndex] ?? state.calendar[0];
  const circuit = state.circuits.find((c) => c.id === circuitId) ?? state.circuits[0];
  const rng = createSeededRng(state.seed + state.currentRoundIndex * 71);
  const rainRoll = rng();
  const weatherCondition: 'DRY' | 'DAMP' | 'WET' =
    forcedWeather ?? (rainRoll < circuit.rainProbability * 0.45 ? 'WET' : rainRoll < circuit.rainProbability ? 'DAMP' : 'DRY');

  const trackWaterDepthMm = weatherCondition === 'WET' ? 2.2 : weatherCondition === 'DAMP' ? 0.85 : 0.0;
  const trackTempC = weatherCondition === 'WET' ? 21 : weatherCondition === 'DAMP' ? 26 : 36;

  return {
    roundIndex: state.currentRoundIndex, circuitId: circuit.id, phase: 'PREP', parcFermeLocked: false,
    weatherCondition, trackWaterDepthMm, trackTempC, airTempC: trackTempC - 8, trackGripLevel: 0.93,
    rainForecastMinutes: [
      { minOffset: 0, intensityMm: trackWaterDepthMm },
      { minOffset: 20, intensityMm: Number((trackWaterDepthMm * (0.9 + rng() * 0.3)).toFixed(1)) },
      { minOffset: 40, intensityMm: Number((trackWaterDepthMm * (0.7 + rng() * 0.5)).toFixed(1)) },
      { minOffset: 60, intensityMm: Number((trackWaterDepthMm * (0.5 + rng() * 0.6)).toFixed(1)) },
    ],
    car1Tyres: generateWeekendTyreAllocation(), car2Tyres: generateWeekendTyreAllocation(),
    car1Setup: { frontWing: 50, rearWing: 50, antiRoll: 50, camber: 50, toeOut: 50 },
    car2Setup: { frontWing: 50, rearWing: 50, antiRoll: 50, camber: 50, toeOut: 50 },
    car1SetupFeedback: [], car2SetupFeedback: [],
    car1SetupConfidencePct: 62, car2SetupConfidencePct: 62,
    car1AcclimatisationPct: Math.round(circuit.telemetryKnowledgePct * 0.7),
    car2AcclimatisationPct: Math.round(circuit.telemetryKnowledgePct * 0.7),
    car1GridPenalty: 0, car2GridPenalty: 0, qualifyingResults: [], liveRace: null,
  };
}

export function isInboxMessageActionable(state: CareerState, msg: InboxMessage): boolean {
  if (msg.resolved) return false;
  const unlocks = getProgressionUnlocks(state);
  if (msg.targetScreen === 'CARS' && !unlocks.canAccessF1RnD && msg.category !== 'ENGINEERING') return false;
  if (msg.targetScreen === 'FACILITIES' && !unlocks.canAccessFacilitiesOps) return false;
  if (msg.targetScreen === 'RULES_RECORDS' && !unlocks.canAccessRuleVotes) return false;
  return true;
}

export function getActionableUnreadCriticalCount(state: CareerState): number {
  return state.inbox.filter((m) => m.urgency === 'CRITICAL' && isInboxMessageActionable(state, m)).length;
}

export function getNextEventSummary(state: CareerState): { days: number; label: string } {
  const nextRaceDay = state.raceDayIndices[state.currentRoundIndex] ?? state.dayOfYear;
  const daysToRace = Math.max(0, nextRaceDay - state.dayOfYear);
  if (daysToRace === 0 || state.activeWeekend) return { days: 0, label: 'Race Weekend' };
  const playerTeam = state.teams.find((t) => t.id === state.playerTeamId)!;
  let minDays = daysToRace;
  let label = 'Race Day';

  playerTeam.activeProjects.forEach((p) => {
    if (p.daysRemaining > 0 && p.daysRemaining < minDays) { minDays = p.daysRemaining; label = p.specName; }
  });
  playerTeam.facilities.forEach((f) => {
    if (f.upgradeDaysRemaining > 0 && f.upgradeDaysRemaining < minDays) { minDays = f.upgradeDaysRemaining; label = `${f.name} Upgrade`; }
  });
  return { days: minDays, label };
}

/** Advance career days (`+1 Day` or multi-day skip) */
export function advanceCareerDays(state: CareerState, daysToAdvance = 1): { pausedReason: string | null } {
  const rng = createSeededRng(state.seed + state.dayOfYear * 17);

  for (let i = 0; i < daysToAdvance; i++) {
    const prevCriticalCount = getActionableUnreadCriticalCount(state);
    let playerActionCompletedToday = false;
    let completedLabel = '';

    state.dayOfYear += 1;

    state.teams.forEach((team) => {
      if (team.aeroFreezeDaysRemaining > 0) team.aeroFreezeDaysRemaining -= 1;
      const finished: DesignProject[] = [];
      team.activeProjects.forEach((p) => {
        p.daysRemaining -= 1;
        if (p.daysRemaining <= 0) finished.push(p);
      });
      team.activeProjects = team.activeProjects.filter((p) => p.daysRemaining > 0);
      finished.forEach((p) => {
        const part = completeProject(team, p, state.staff, rng, team.isPlayer ? state.f1PrepBonus : undefined);
        if (team.isPlayer && (part || p.mode === 'RESEARCH')) {
          playerActionCompletedToday = true;
          completedLabel = `Project Complete: ${p.specName}`;
          state.inbox.unshift({
            id: `msg_proj_${p.id}`, day: state.dayOfYear, sender: 'Design Office', role: 'Head of Aerodynamics',
            subject: `Completed: ${p.specName}`,
            body: p.mode === 'RESEARCH'
              ? `${p.specName} research concluded (+${(p.projectedGain * 1.4).toFixed(1)} part expertise${p.targetSeries === 'GP1' ? ' banked for next year’s chassis!' : ''}).`
              : `${p.specName} has arrived in your Warehouse (${p.unitsToProduce} unit). Fit it to Car 1 or Car 2 in Cars & R&D.`,
            category: 'ENGINEERING', urgency: 'NORMAL', resolved: true, targetScreen: 'CARS',
          });
        }
      });

      team.facilities.forEach((f) => {
        if (f.upgradeDaysRemaining > 0) {
          f.upgradeDaysRemaining -= 1;
          if (f.upgradeDaysRemaining === 0 && f.level < f.maxLevel) {
            f.level += 1;
            f.conditionPct = 100;
            if (team.isPlayer) { playerActionCompletedToday = true; completedLabel = `Facility Ready: ${f.name} Level ${f.level}`; }
          }
        }
      });
    });

    // Weekly Autonomous AI R&D & July 1 pivot check
    if (state.dayOfYear % 7 === 0) {
      runAutonomousAiRnDTick(state, rng);
    }

    // 6-Month ATR Reset (Day 182 = July 1)
    if (state.dayOfYear === RACE_PHYSICS_CONSTANTS.JULY_1_DAY_OF_YEAR) {
      const sortedTeams = [...state.teams].sort((a, b) => b.points - a.points);
      sortedTeams.forEach((team, idx) => {
        const pct = 0.7 + idx * 0.05;
        team.atrPool.windTunnelHoursMax = Math.round(320 * pct);
        team.atrPool.windTunnelHoursRemaining = team.atrPool.windTunnelHoursMax;
        team.atrPool.cfdUnitsMax = Math.round(1600 * pct);
        team.atrPool.cfdUnitsRemaining = team.atrPool.cfdUnitsMax;
        team.atrPool.nextResetDateLabel = 'January 1';
      });
      state.paddockNews.unshift({
        id: `news_atr_${state.season}`, day: state.dayOfYear, category: 'GOVERNANCE',
        headline: 'July 1 ATR Reset complete: Constructors pivot majority of Wind Tunnel & CFD pools toward next-season Research.',
      });
    }

    if (state.dayOfYear % 30 === 0) {
      state.teams.forEach((team) => {
        const facUpkeep = team.facilities.reduce((s, f) => s + f.upkeepMonthlyUsd, 0);
        const tourFac = team.facilities.find((f) => f.id === 'fac_tour');
        const passiveRev = (tourFac?.level ?? 1) * 250_000;
        const driverWages = state.drivers.filter((d) => d.teamId === team.id).reduce((s, d) => s + Math.round(d.salaryAnnual / 12), 0);
        const teamStaff = state.staff.filter((st) => st.teamId === team.id);
        const staffWages = teamStaff.reduce((s, st) => s + Math.round(st.salaryAnnual / 12), 0);
        team.cashUsd += team.monthlyBoardBudgetUsd + passiveRev - facUpkeep - driverWages - staffWages;
        const capStaffWages = teamStaff.filter((st) => st.role === 'RACE_ENGINEER').reduce((s, st) => s + Math.round(st.salaryAnnual / 12), 0);
        team.costCap.spentToDateUsd += capStaffWages;
        team.costCap.committedForecastUsd += capStaffWages;
        team.costCap.breakdown.staffAndSubTeams += capStaffWages;
        evaluateCostCapStatus(team, state.tuning);
        if (state.difficulty.autoRefurbishFacilities && team.isPlayer) {
          team.facilities.forEach((f) => {
            if (f.conditionPct < 75 && team.cashUsd > 500_000) { f.conditionPct = 100; team.cashUsd -= 350_000; }
          });
        }
      });
    }

    const nextRaceDay = state.raceDayIndices[state.currentRoundIndex];
    if (nextRaceDay !== undefined && state.dayOfYear >= nextRaceDay) {
      state.activeWeekend = createRaceWeekendState(state);
      return { pausedReason: `Race Weekend Ready: Round ${state.currentRoundIndex + 1}` };
    }
    if (playerActionCompletedToday) return { pausedReason: completedLabel };
    if (getActionableUnreadCriticalCount(state) > prevCriticalCount) return { pausedReason: 'Urgent Principal Decision Required' };
  }
  return { pausedReason: null };
}

export function advanceToNextEvent(state: CareerState): { daysAdvanced: number; pausedReason: string } {
  const nextRaceDay = state.raceDayIndices[state.currentRoundIndex] ?? state.dayOfYear;
  const maxDays = Math.max(1, nextRaceDay - state.dayOfYear);
  const startDay = state.dayOfYear;
  const res = advanceCareerDays(state, maxDays);
  return { daysAdvanced: state.dayOfYear - startDay, pausedReason: res.pausedReason ?? 'Ready for Next Action' };
}
