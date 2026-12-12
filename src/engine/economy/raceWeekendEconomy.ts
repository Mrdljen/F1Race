import { RACE_PHYSICS_CONSTANTS } from '../../config';
import { POWERTRAIN_SUPPLIERS } from '../../data/worldData';
import { CareerState } from '../../types';
import { applyMentalityShift, graduateFeederSeriesChampions } from './personnelAndCalendar';
import { syncProgressionStage } from './progression';
import { advanceToNextSeason } from './seasonEnd';
import { getPartWearWarnings } from './sparesAndWear';

export { graduateFeederSeriesChampions };

const POINTS_TOP_10 = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];

/** Finalize race weekend -> award championship points, sponsor payouts, part & PU thermal wear, mentality */
export function finalizeRaceWeekend(state: CareerState): void {
  const weekend = state.activeWeekend;
  if (!weekend || !weekend.liveRace) return;

  const circuit = state.circuits.find((c) => c.id === weekend.circuitId)!;
  const cars = [...weekend.liveRace.cars].sort((a, b) => a.position - b.position);

  circuit.telemetryKnowledgePct = Math.min(100, circuit.telemetryKnowledgePct + 12);

  let fastestLapCarId: string | null = null;
  let bestLap = 9999;
  cars.forEach((c) => {
    if (c.bestLapTimeSec !== null && c.bestLapTimeSec < bestLap && c.position <= 10) {
      bestLap = c.bestLapTimeSec;
      fastestLapCarId = c.carId;
    }
  });

  cars.forEach((c) => {
    const drv = state.drivers.find((d) => d.id === c.driverId);
    const team = state.teams.find((t) => t.id === c.teamId);
    if (!drv || !team) return;

    drv.careerStats.starts += 1;
    if (c.position === 1) {
      drv.careerStats.wins += 1;
      team.wins += 1;
    }
    if (c.position <= 3) {
      drv.careerStats.podiums += 1;
      team.podiums += 1;
    }
    if (c.carId === fastestLapCarId) drv.careerStats.fastestLaps += 1;

    if (c.status !== 'DNF' && c.position <= 10) {
      const pts = POINTS_TOP_10[c.position - 1] + (c.carId === fastestLapCarId ? 1 : 0);
      team.points += pts;
      drv.seasonPoints = (drv.seasonPoints ?? 0) + pts;
    }

    // Priority 1: Powertrain Pool thermal & mileage wear scaled by supplier durability + peak PU temp
    if (state.activeSeries === 'GP1') {
      const supplier = POWERTRAIN_SUPPLIERS.find((p) => p.id === team.powertrainId);
      const durabilityScale = 100 / Math.max(60, supplier?.durability ?? 82);
      const thermalExcess = Math.max(0, (c.puTempC ?? 98) - RACE_PHYSICS_CONSTANTS.PU_DERATE_THRESHOLD_C) * 0.45;
      const pool = c.carSlot === 1 ? team.powertrainPool.car1 : team.powertrainPool.car2;
      const fitted = c.carSlot === 1 ? team.fittedPowertrain.car1 : team.fittedPowertrain.car2;
      const iceUnit = pool.ice.find((u) => u.id === fitted.iceId);
      const ersUnit = pool.ers.find((u) => u.id === fitted.ersId);
      const gbxUnit = pool.gearbox.find((u) => u.id === fitted.gearboxId);
      if (iceUnit) iceUnit.conditionPct = Math.max(5, Math.round(iceUnit.conditionPct - (5.4 * durabilityScale + thermalExcess)));
      if (ersUnit) ersUnit.conditionPct = Math.max(5, Math.round(ersUnit.conditionPct - (3.8 * durabilityScale + thermalExcess * 0.6)));
      if (gbxUnit) gbxUnit.conditionPct = Math.max(5, Math.round(gbxUnit.conditionPct - (4.9 * durabilityScale + thermalExcess * 0.4)));
    }

    const teamRank = [...state.teams].sort((a, b) => b.carStats.lowSpeedCornering - a.carStats.lowSpeedCornering).findIndex((t) => t.id === team.id) + 1;
    const expectedPos = teamRank * 2;
    if (c.status === 'DNF') {
      applyMentalityShift(drv.mentality, -18, `Retired at ${circuit.name} (${c.dnfReason}).`, 'Inspect powertrain cooling and part condition before next round.', state.tuning);
    } else if (c.position <= expectedPos - 2) {
      applyMentalityShift(drv.mentality, 14, `Outperformed car expectations with P${c.position} at ${circuit.name}.`, 'Maintain momentum with fresh upgrades.', state.tuning);
    } else if (c.position > expectedPos + 4) {
      applyMentalityShift(drv.mentality, -10, `Finished P${c.position}, below expected P${expectedPos} pace.`, 'Improve practice setup confidence and aero balance.', state.tuning);
    }
  });

  const playerTeam = state.teams.find((t) => t.id === state.playerTeamId)!;
  const playerCars = cars.filter((c) => c.isPlayer);
  const bestPlayerPos = Math.min(...playerCars.map((c) => c.position), 20);
  let sponsorTotal = 0;
  playerTeam.sponsors.forEach((sp) => {
    sponsorTotal += sp.weekendRetainerUsd;
    if (bestPlayerPos <= sp.raceTargetMaxPos) sponsorTotal += sp.raceBonusUsd;
  });
  playerTeam.cashUsd += sponsorTotal;

  playerTeam.partsInventory.forEach((p) => {
    if (p.fittedToCar !== null) {
      p.racesUsed += 1;
      p.conditionPct = Math.max(5, Math.round(p.conditionPct - 100 / Math.max(3, p.minLifespanRaces)));
      p.correlationRevealed = true;
    }
  });
  playerTeam.facilities.forEach((f) => {
    f.conditionPct = Math.max(35, f.conditionPct - 3);
  });

  const wearWarnings = getPartWearWarnings(playerTeam);
  const criticalWear = wearWarnings.filter((w) => w.severity === 'CRITICAL' || w.sparesInStock === 0);
  if (criticalWear.length > 0) {
    const top = criticalWear[0];
    state.inbox.unshift({
      id: `msg_wear_${weekend.roundIndex}_${top.partId}`,
      day: state.dayOfYear, sender: 'Chief Mechanic', role: 'Garage Crew Lead',
      subject: `Wear Alert: Car ${top.carSlot} ${top.specName} at ${top.conditionPct}% (${top.racesLeft} races left)`,
      body: `${criticalWear.length} fitted component(s) are running low (${top.partType.replace('_', ' ')} at ${top.conditionPct}%, ${top.sparesInStock} warehouse spares). Order Advance Spares now in Cars & Garage to avoid 2.2x Emergency fees.`,
      category: 'ENGINEERING', urgency: top.conditionPct <= 32 ? 'CRITICAL' : 'NORMAL', resolved: false, targetScreen: 'CARS',
    });
  }

  state.drivers.forEach((d) => {
    if (d.feederTier === 'GP2' && state.activeSeries === 'GP2') {
      d.feederPoints = d.seasonPoints ?? 0;
    } else if (d.feederTier === 'GP2' || d.feederTier === 'GP3') {
      d.feederPoints = (d.feederPoints ?? 0) + Math.round((d.attributes.cornering - 50) * 0.4 + Math.random() * 14);
    }
  });

  state.paddockNews.unshift({
    id: `news_race_${weekend.roundIndex}`, day: state.dayOfYear, category: 'RACE',
    headline: `${cars[0]?.driverName} (${cars[0]?.teamCode}) claims victory at ${circuit.name}! ${playerTeam.code} finished P${playerCars[0]?.position ?? '-'} & P${playerCars[1]?.position ?? '-'}.`,
  });

  state.currentRoundIndex += 1;
  state.activeWeekend = null;
  syncProgressionStage(state);

  if (state.currentRoundIndex >= state.calendar.length) {
    advanceToNextSeason(state);
  }
}
