import React from 'react';
import { finalizeRaceWeekend } from '../engine/economy';
import {
  advanceQualifyingStage,
  computeAutoSetup,
  evaluateSetupFeedback,
  getSeriesBaseFuelKg,
  initializeLiveRaceState,
  initializeQualifyingSession,
  runQualifyingStageAttempt,
  sendQualifyingCarOut,
  simulateFullRaceHeadless,
  simulateQualifying,
  stepQualifyingTick,
} from '../engine/physics';
import { CareerState, GameScreen, SetupValues } from '../types';
import { CommitCareerFn } from './useCareerActions';

export function createWeekendActions(
  commitCareer: CommitCareerFn,
  setCareerRaw: React.Dispatch<React.SetStateAction<CareerState | null>>,
  setActiveScreen: (screen: GameScreen) => void
) {
  const cloneState = (prev: CareerState): CareerState => structuredClone(prev);

  const handleRunPracticeStint = (carSlot: 1 | 2) => {
    commitCareer((prev) => {
      const next = cloneState(prev);
      if (!next.activeWeekend) return next;
      const w = next.activeWeekend;
      const circuit = next.circuits.find((c) => c.id === w.circuitId)!;
      const drv = next.drivers.find(
        (d) => d.teamId === next.playerTeamId && d.contractType === 'MAIN' && d.seatIndex === carSlot
      )!;
      const eng = next.staff.find(
        (s) => s.teamId === next.playerTeamId && s.role === 'RACE_ENGINEER' && s.assignedCar === carSlot
      );
      const setup = carSlot === 1 ? w.car1Setup : w.car2Setup;
      const prevFeedback = carSlot === 1 ? w.car1SetupFeedback : w.car2SetupFeedback;

      const fb = evaluateSetupFeedback(prevFeedback.length + 1, setup, circuit, eng, drv);
      const team = next.teams.find((t) => t.id === next.playerTeamId)!;
      team.cashUsd -= fb.costUsd;
      team.partsInventory.forEach((p) => {
        if (p.fittedToCar === carSlot) p.correlationRevealed = true;
      });

      if (carSlot === 1) {
        w.car1SetupFeedback = [fb, ...w.car1SetupFeedback];
        w.car1SetupConfidencePct = fb.overallConfidencePct;
        w.car1AcclimatisationPct = Math.min(100, w.car1AcclimatisationPct + 18);
      } else {
        w.car2SetupFeedback = [fb, ...w.car2SetupFeedback];
        w.car2SetupConfidencePct = fb.overallConfidencePct;
        w.car2AcclimatisationPct = Math.min(100, w.car2AcclimatisationPct + 18);
      }
      return next;
    });
  };

  const handleAutoSetup = (carSlot: 1 | 2) => {
    commitCareer((prev) => {
      const next = cloneState(prev);
      if (!next.activeWeekend) return next;
      const w = next.activeWeekend;
      const circuit = next.circuits.find((c) => c.id === w.circuitId)!;
      const drv = next.drivers.find(
        (d) => d.teamId === next.playerTeamId && d.contractType === 'MAIN' && d.seatIndex === carSlot
      );
      const eng = next.staff.find(
        (s) => s.teamId === next.playerTeamId && s.role === 'RACE_ENGINEER' && s.assignedCar === carSlot
      );
      const auto = computeAutoSetup(circuit, eng, drv);
      if (carSlot === 1) {
        w.car1Setup = auto.setup;
        w.car1SetupConfidencePct = auto.expectedConfidencePct;
      } else {
        w.car2Setup = auto.setup;
        w.car2SetupConfidencePct = auto.expectedConfidencePct;
      }
      return next;
    });
  };

  const handleUpdateSetup = (carSlot: 1 | 2, setup: SetupValues) => {
    commitCareer((prev) => {
      const next = cloneState(prev);
      if (!next.activeWeekend) return next;
      if (carSlot === 1) next.activeWeekend.car1Setup = setup;
      else next.activeWeekend.car2Setup = setup;
      return next;
    });
  };

  const handleEnterQualifying = () => {
    commitCareer((prev) => {
      const next = cloneState(prev);
      if (!next.activeWeekend) return next;
      initializeQualifyingSession(next.teams, next.drivers, next.activeWeekend);
      return next;
    });
  };

  const handleRunQualifyingAttempt = (options: { runCar1?: boolean; runCar2?: boolean; runAi?: boolean }) => {
    commitCareer((prev) => {
      const next = cloneState(prev);
      if (!next.activeWeekend) return next;
      const w = next.activeWeekend;
      const circuit = next.circuits.find((c) => c.id === w.circuitId)!;
      runQualifyingStageAttempt(
        next.teams,
        next.drivers,
        circuit,
        w,
        next.tuning,
        next.difficulty.mentalityMultiplier,
        next.seed,
        options
      );
      return next;
    });
  };

  const handleAdvanceQualifyingStage = () => {
    commitCareer((prev) => {
      const next = cloneState(prev);
      if (!next.activeWeekend) return next;
      const w = next.activeWeekend;
      const circuit = next.circuits.find((c) => c.id === w.circuitId)!;
      advanceQualifyingStage(
        next.teams,
        next.drivers,
        circuit,
        w,
        next.tuning,
        next.difficulty.mentalityMultiplier,
        next.seed
      );
      return next;
    });
  };

  const handleSendQualifyingCarOut = (carSlot: 1 | 2 | 'BOTH', tyreSetId?: string): string | null => {
    let errMsg: string | null = null;
    commitCareer((prev) => {
      const next = cloneState(prev);
      if (!next.activeWeekend) {
        errMsg = 'No active weekend.';
        return prev;
      }
      if (carSlot === 'BOTH') {
        const r1 = sendQualifyingCarOut(next.activeWeekend, 1);
        const r2 = sendQualifyingCarOut(next.activeWeekend, 2);
        if (!r1.ok && !r2.ok) {
          errMsg = r1.error ?? r2.error ?? 'Cannot dispatch cars.';
          return prev;
        }
        return next;
      }
      const res = sendQualifyingCarOut(next.activeWeekend, carSlot, tyreSetId);
      if (!res.ok) {
        errMsg = res.error ?? 'Cannot dispatch car.';
        return prev;
      }
      return next;
    });
    return errMsg;
  };

  const handleTickQualifying = (dtSec: number) => {
    setCareerRaw((prev) => {
      if (!prev || !prev.activeWeekend) return prev;
      const next = cloneState(prev);
      const w = next.activeWeekend!;
      const circuit = next.circuits.find((c) => c.id === w.circuitId)!;
      stepQualifyingTick(
        next.teams,
        next.drivers,
        circuit,
        w,
        next.tuning,
        next.difficulty.mentalityMultiplier,
        next.seed,
        dtSec
      );
      return next;
    });
  };

  const handleRunQualifying = (riskDial: 'SAFE' | 'BALANCED' | 'MAXIMUM') => {
    commitCareer((prev) => {
      const next = cloneState(prev);
      if (!next.activeWeekend) return next;
      const w = next.activeWeekend;
      const circuit = next.circuits.find((c) => c.id === w.circuitId)!;
      w.parcFermeLocked = true;
      w.phase = 'QUALIFYING';
      w.qualifyingResults = simulateQualifying(
        next.teams,
        next.drivers,
        circuit,
        w,
        next.tuning,
        next.difficulty.mentalityMultiplier,
        riskDial,
        next.seed
      );
      return next;
    });
  };

  const handleDelegateWeekend = () => {
    commitCareer((prev) => {
      const next = cloneState(prev);
      if (!next.activeWeekend) return next;
      const w = next.activeWeekend;
      const circuit = next.circuits.find((c) => c.id === w.circuitId)!;
      w.car1SetupConfidencePct = 86;
      w.car2SetupConfidencePct = 84;
      w.parcFermeLocked = true;
      w.qualifyingResults = simulateQualifying(
        next.teams,
        next.drivers,
        circuit,
        w,
        next.tuning,
        next.difficulty.mentalityMultiplier,
        'BALANCED',
        next.seed
      );
      const comp = w.weatherCondition === 'WET' ? 'WET' : w.weatherCondition === 'DAMP' ? 'INTER' : 'MEDIUM';
      const baseFuel = getSeriesBaseFuelKg(circuit, next.activeSeries ?? 'GP1');
      const live = initializeLiveRaceState(
        next.teams,
        next.drivers,
        circuit,
        w,
        comp,
        comp,
        baseFuel,
        baseFuel,
        next.activeSeries ?? 'GP1'
      );
      simulateFullRaceHeadless(
        live,
        w,
        circuit,
        next.teams,
        next.drivers,
        next.tuning,
        next.difficulty.raceAI,
        next.difficulty.chaosMultiplier,
        next.difficulty.mentalityMultiplier,
        next.seed
      );
      w.liveRace = live;
      w.phase = 'POST_RACE';
      return next;
    });
  };

  const handleFinalizeWeekend = () => {
    commitCareer((prev) => {
      const next = cloneState(prev);
      finalizeRaceWeekend(next);
      return next;
    });
    setActiveScreen('HOME');
  };

  return {
    handleRunPracticeStint,
    handleAutoSetup,
    handleUpdateSetup,
    handleEnterQualifying,
    handleRunQualifyingAttempt,
    handleAdvanceQualifyingStage,
    handleSendQualifyingCarOut,
    handleTickQualifying,
    handleRunQualifying,
    handleDelegateWeekend,
    handleFinalizeWeekend,
  };
}
