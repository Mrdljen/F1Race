import {
  advanceCareerDays,
  advanceToNextEvent,
  applyMentalityShift,
  convertEngineeringPointsToRnD,
  createRaceWeekendState,
  evaluateCostCapStatus,
  fitPartToCar,
  orderAdvanceSpareBatch,
  orderEmergencySparePart,
  previewPowertrainChangePenalty,
  runPrivateTestSession,
  setF1TransitionChoice,
  startCareerProject,
  unlockF1TransitionManually,
} from '../engine/economy';
import {
  AeroPartType,
  CareerState,
  ConceptPhilosophy,
  GameScreen,
  InboxChoice,
  PowertrainComponentType,
  PrivateTestFocusArea,
  PrivateTestIntensity,
} from '../types';
import { CommitCareerFn, createOpsAndMarketActions } from './careerOpsActions';

export type { CommitCareerFn };

export function createCareerActions(
  career: CareerState | null,
  commitCareer: CommitCareerFn,
  setActiveScreen: (screen: GameScreen) => void
) {
  const cloneState = (prev: CareerState): CareerState => structuredClone(prev);

  const handleContinueDay = (days: number) => {
    commitCareer((prev) => {
      const next = cloneState(prev);
      advanceCareerDays(next, days);
      if (next.activeWeekend) setActiveScreen('RACE_WEEKEND');
      return next;
    });
  };

  const handleContinueToNextEvent = () => {
    commitCareer((prev) => {
      const next = cloneState(prev);
      advanceToNextEvent(next);
      if (next.activeWeekend) setActiveScreen('RACE_WEEKEND');
      return next;
    });
  };

  const handleEnterRaceWeekend = () => {
    commitCareer((prev) => {
      const next = cloneState(prev);
      if (!next.activeWeekend) next.activeWeekend = createRaceWeekendState(next);
      return next;
    });
    setActiveScreen('RACE_WEEKEND');
  };

  const handleResolveInboxChoice = (messageId: string, choice: InboxChoice) => {
    commitCareer((prev) => {
      const next = cloneState(prev);
      const msg = next.inbox.find((m) => m.id === messageId);
      if (!msg || msg.resolved) return next;
      msg.resolved = true;
      msg.chosenOptionLabel = choice.label;

      const team = next.teams.find((t) => t.id === next.playerTeamId)!;
      if (choice.cashDeltaUsd) team.cashUsd += choice.cashDeltaUsd;
      if (choice.costCapDeltaUsd) {
        team.costCap.spentToDateUsd += choice.costCapDeltaUsd;
        team.costCap.committedForecastUsd += choice.costCapDeltaUsd;
        team.costCap.breakdown.designAndResearch += choice.costCapDeltaUsd;
        evaluateCostCapStatus(team, next.tuning);
      }
      if (choice.boardConfidenceDelta) {
        team.boardConfidence = Math.max(0, Math.min(100, team.boardConfidence + choice.boardConfidenceDelta));
      }
      if (choice.mentalityDelta) {
        next.drivers
          .filter((d) => d.teamId === team.id && d.contractType === 'MAIN')
          .forEach((d) =>
            applyMentalityShift(
              d.mentality,
              choice.mentalityDelta!,
              `Principal decision on "${msg.subject}".`,
              'Keep communication aligned with team goals.',
              next.tuning
            )
          );
      }
      return next;
    });
  };

  const handleStartProject = (params: {
    partType: AeroPartType;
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
    unitsToProduce: number;
  }): string | null => {
    if (!career) return 'No active career.';
    const next = cloneState(career);
    const res = startCareerProject(next, params);
    if (!res.ok) return res.error ?? 'Failed to start project.';
    commitCareer(next);
    return null;
  };

  const handleRunPrivateTest = (params: {
    driverId: string;
    focusArea: PrivateTestFocusArea;
    intensity: PrivateTestIntensity;
    circuitId?: string;
  }): string | null => {
    if (!career) return 'No active career.';
    const next = cloneState(career);
    const res = runPrivateTestSession(next, params);
    if (!res.ok) return res.error ?? 'Private test failed.';
    commitCareer(next);
    return null;
  };

  const handleConvertEngineeringPoints = (params: { projectId?: string; partType?: AeroPartType }): string | null => {
    if (!career) return 'No active career.';
    const next = cloneState(career);
    const res = convertEngineeringPointsToRnD(next, params);
    if (!res.ok) return res.error ?? 'Could not convert Engineering Points.';
    commitCareer(next);
    return null;
  };

  const handleUnlockF1Transition = (): string | null => {
    if (!career) return 'No active career.';
    const next = cloneState(career);
    const res = unlockF1TransitionManually(next);
    if (!res.ok) return res.error ?? 'Could not unlock F1 Transition Window.';
    commitCareer(next);
    return null;
  };

  const handleSetF1TransitionChoice = (powertrainId: string, concept: ConceptPhilosophy) => {
    commitCareer((prev) => {
      const next = cloneState(prev);
      setF1TransitionChoice(next, powertrainId, concept);
      return next;
    });
  };

  const handleFitPart = (partId: string, carSlot: 1 | 2) => {
    commitCareer((prev) => {
      const next = cloneState(prev);
      const team = next.teams.find((t) => t.id === next.playerTeamId)!;
      fitPartToCar(team, partId, carSlot, next.tuning);
      return next;
    });
  };

  const handleOrderAdvanceSpares = (partType: AeroPartType, units = 2): string | null => {
    if (!career) return 'No active career.';
    const next = cloneState(career);
    const res = orderAdvanceSpareBatch(next, partType, units);
    if (!res.ok) return res.error ?? 'Could not queue advance spares.';
    commitCareer(next);
    return null;
  };

  const handleOrderEmergencySpare = (partType: AeroPartType, carSlot?: 1 | 2): string | null => {
    if (!career) return 'No active career.';
    const next = cloneState(career);
    const res = orderEmergencySparePart(next, partType, carSlot);
    if (!res.ok) return res.error ?? 'Could not complete emergency trackside order.';
    commitCareer(next);
    return null;
  };

  const handleFitPowertrainUnit = (carSlot: 1 | 2, type: PowertrainComponentType, unitId: string) => {
    commitCareer((prev) => {
      const next = cloneState(prev);
      const team = next.teams.find((t) => t.id === next.playerTeamId)!;
      const preview = previewPowertrainChangePenalty(team, carSlot, type, unitId);
      const pool = carSlot === 1 ? team.powertrainPool.car1 : team.powertrainPool.car2;
      const fitted = carSlot === 1 ? team.fittedPowertrain.car1 : team.fittedPowertrain.car2;

      let chosenId = unitId;
      if (preview.triggersPenalty) {
        const list = type === 'ICE' ? pool.ice : type === 'ERS' ? pool.ers : pool.gearbox;
        const newUnit = {
          id: `${team.id}_c${carSlot}_${type}_extra_${list.length + 1}`,
          type,
          unitNumber: list.length + 1,
          conditionPct: 100,
          assignedCar: carSlot,
        };
        list.push(newUnit);
        chosenId = newUnit.id;
        team.costCap.spentToDateUsd += 950_000;
        team.costCap.committedForecastUsd += 950_000;
        team.costCap.breakdown.fittedPartsAndRepairs += 950_000;
        evaluateCostCapStatus(team, next.tuning);
        if (!next.activeWeekend) next.activeWeekend = createRaceWeekendState(next);
        if (carSlot === 1) next.activeWeekend.car1GridPenalty += preview.gridDropPlaces;
        else next.activeWeekend.car2GridPenalty += preview.gridDropPlaces;
      }

      if (type === 'ICE') fitted.iceId = chosenId;
      else if (type === 'ERS') fitted.ersId = chosenId;
      else fitted.gearboxId = chosenId;
      return next;
    });
  };

  return {
    handleContinueDay,
    handleContinueToNextEvent,
    handleEnterRaceWeekend,
    handleResolveInboxChoice,
    handleStartProject,
    handleRunPrivateTest,
    handleConvertEngineeringPoints,
    handleUnlockF1Transition,
    handleSetF1TransitionChoice,
    handleFitPart,
    handleOrderAdvanceSpares,
    handleOrderEmergencySpare,
    handleFitPowertrainUnit,
    ...createOpsAndMarketActions(career, commitCareer),
  };
}
