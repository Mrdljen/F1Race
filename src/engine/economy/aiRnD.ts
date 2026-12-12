import { RACE_PHYSICS_CONSTANTS } from '../../config';
import { AeroPartType, CareerState, DesignProject, Team } from '../../types';
import { getFocusProfileKey, startCarPartProject } from './development';
import { fitPartToCar } from './sparesAndWear';

const ALL_AERO_PARTS: AeroPartType[] = ['CHASSIS', 'FRONT_WING', 'REAR_WING', 'SIDEPODS', 'UNDERFLOOR', 'SUSPENSION'];

/** Priority 2: Target weakest expertise weighted by car track deficits */
export function selectAiTargetPartType(team: Team, rng: () => number): AeroPartType {
  const scored = ALL_AERO_PARTS.map((partType) => {
    const exp = team.partExpertise[partType] ?? 50;
    let deficitWeight = 0;
    if (partType === 'FRONT_WING' || partType === 'UNDERFLOOR') deficitWeight += Math.max(0, 82 - team.carStats.lowSpeedCornering) * 0.25;
    if (partType === 'REAR_WING') deficitWeight += Math.max(0, 82 - team.carStats.topSpeed) * 0.25;
    if (partType === 'SIDEPODS') deficitWeight += Math.max(0, 82 - team.carStats.engineCooling) * 0.25;
    if (partType === 'SUSPENSION') deficitWeight += Math.max(0, 82 - team.carStats.tyrePreservation) * 0.25;
    return { partType, score: exp - deficitWeight + rng() * 1.4 };
  });
  scored.sort((a, b) => a.score - b.score);
  return scored[0].partType;
}

/** Priority 2: Generate a 6-slider profile targeting team weaknesses while never repeating lastDesignProfileByPart */
export function buildAiWeaknessTargetProfile(
  team: Team,
  partType: AeroPartType,
  rng: () => number
): DesignProject['focusProfile'] {
  const s = team.carStats;
  const clamp = (v: number) => Math.max(20, Math.min(85, Math.round(v / 5) * 5));
  const profile: DesignProject['focusProfile'] = {
    lowSpeed: clamp(50 + (82 - s.lowSpeedCornering) * 1.4),
    mediumSpeed: clamp(50 + (82 - s.mediumSpeedCornering) * 1.4),
    highSpeed: clamp(50 + (82 - s.highSpeedCornering) * 1.4),
    topSpeed: clamp(50 + (82 - s.topSpeed) * 1.4),
    cooling: clamp(50 + (80 - s.engineCooling) * 1.3),
    tyrePreservation: clamp(50 + (80 - s.tyrePreservation) * 1.3),
  };

  const prevKey = team.lastDesignProfileByPart?.[partType];
  if (prevKey && getFocusProfileKey(profile) === prevKey) {
    const bumpField = rng() < 0.5 ? 'topSpeed' : 'lowSpeed';
    profile[bumpField] = profile[bumpField] >= 80 ? profile[bumpField] - 5 : profile[bumpField] + 5;
  }
  return profile;
}

/** Priority 2: Autonomous weekly AI R&D, warehouse auto-fitment, and July 1 Next-Year Research Pivot */
export function runAutonomousAiRnDTick(
  state: CareerState,
  rng: () => number
): { projectsStarted: number; partsFitted: number } {
  let projectsStarted = 0;
  let partsFitted = 0;
  const isF2 = state.activeSeries === 'GP2';
  const isHyper = state.difficulty.rdAIAggressiveness === 'HYPER_COMPETITIVE';
  const isPostJuly1 = state.dayOfYear >= RACE_PHYSICS_CONSTANTS.JULY_1_DAY_OF_YEAR;

  state.teams.forEach((team) => {
    if (team.isPlayer) return;

    // 1) Auto-fit any superior warehouse parts onto Car 1 & Car 2
    ALL_AERO_PARTS.forEach((partType) => {
      const spares = team.partsInventory
        .filter((p) => p.partType === partType && p.fittedToCar === null && p.conditionPct >= 75)
        .sort((a, b) => b.actualRating - a.actualRating);
      if (spares.length === 0) return;

      ([1, 2] as const).forEach((slot) => {
        const bestSpare = spares.find((s) => s.fittedToCar === null);
        if (!bestSpare) return;
        const fitted = team.partsInventory.find((p) => p.partType === partType && p.fittedToCar === slot);
        const needsReplacement = !fitted || fitted.conditionPct < 42 || bestSpare.actualRating > fitted.actualRating + 0.2;
        if (!needsReplacement) return;
        const capRoom = team.costCap.limitUsd - team.costCap.spentToDateUsd;
        if (!isF2 && capRoom < bestSpare.manufactureCostUsd + 500_000) return;
        fitPartToCar(team, bestSpare.id, slot, state.tuning);
        partsFitted += 1;
      });
    });

    // 2) Launch new autonomous Design or post-July-1 Research projects
    if (team.aeroFreezeDaysRemaining > 0) return;
    const designFac = team.facilities.find((f) => f.id === 'fac_design');
    const maxSlots = Math.min(3, Math.max(1, (designFac?.level ?? 1) >= 4 ? 3 : (designFac?.level ?? 1) >= 2 ? 2 : 1));
    if (team.activeProjects.length >= maxSlots) return;

    const minCash = isF2 ? 1_400_000 : 3_200_000;
    const capHeadroom = team.costCap.limitUsd - team.costCap.spentToDateUsd;
    if (team.cashUsd < minCash || (!isF2 && capHeadroom < 2_600_000)) return;

    const wtAlloc = Math.min(team.atrPool.windTunnelHoursRemaining, isHyper ? 42 : 28);
    const cfdAlloc = Math.min(team.atrPool.cfdUnitsRemaining, isHyper ? 180 : 120);
    if (wtAlloc < 8 || cfdAlloc < 40) return;

    const partType = selectAiTargetPartType(team, rng);
    const focusProfile = buildAiWeaknessTargetProfile(team, partType, rng);
    const pivotResearchProb = !isF2 && isPostJuly1 ? (capHeadroom < 5_000_000 ? 1.0 : 0.90) : 0.22;
    const mode: 'DESIGN' | 'RESEARCH' = rng() < pivotResearchProb ? 'RESEARCH' : 'DESIGN';

    const res = startCarPartProject(
      team,
      state.staff,
      {
        partType,
        mode,
        pace: isHyper && team.cashUsd > minCash * 2.5 ? 'INTENSE' : 'NORMAL',
        engineersAssigned: Math.min(5, Math.max(2, (designFac?.level ?? 1) + 1)),
        windTunnelHours: wtAlloc,
        cfdUnits: cfdAlloc,
        weightReductionKg: mode === 'DESIGN' ? 0.5 : 0,
        focusProfile,
        unitsToProduce: mode === 'DESIGN' ? 2 : 0,
        targetSeries: 'GP1',
        skipCostCap: isF2,
        isAiAutonomous: true,
      },
      state.tuning
    );
    if (res.ok) projectsStarted += 1;
  });

  return { projectsStarted, partsFitted };
}
