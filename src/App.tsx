import { useEffect, useState } from 'react';
import { AppShell } from './components/AppShell';
import { CarsRnDView } from './components/CarsRnDView';
import { FinancesFacilitiesView } from './components/FinancesFacilitiesView';
import { HomeDashboard } from './components/HomeDashboard';
import { PersonnelView } from './components/PersonnelView';
import { RaceWeekendView } from './components/RaceWeekendView';
import { RulesRecordsView } from './components/RulesRecordsView';
import { TitleScreen } from './components/TitleScreen';
import { SPONSOR_CATALOG } from './data/worldData';
import {
  advanceCareerDays,
  advanceToNextEvent,
  applyMentalityShift,
  createInitialCareerState,
  createRaceWeekendState,
  CreateTeamConfig,
  evaluateCostCapStatus,
  finalizeRaceWeekend,
  fitPartToCar,
  loadCareerFromStorage,
  orderAdvanceSpareBatch,
  orderEmergencySparePart,
  previewPowertrainChangePenalty,
  promoteAffiliateToSeat,
  saveCareerToStorage,
  setF1TransitionChoice,
  startCareerProject,
  unlockF1TransitionManually,
} from './engine/economy';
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
} from './engine/physics';
import {
  AeroPartType,
  CareerModeType,
  CareerState,
  ConceptPhilosophy,
  DifficultySettings,
  GameScreen,
  InboxChoice,
  PowertrainComponentType,
  SetupValues,
  TuningConfig,
} from './types/game';

export default function App() {
  const [savedCareer] = useState<CareerState | null>(() => loadCareerFromStorage());
  const [career, setCareer] = useState<CareerState | null>(() => {
    const params = new URLSearchParams(window.location.search);
    const auto = params.get('autostart');
    if (auto === 'f1') {
      return createInitialCareerState({ mode: 'EXISTING', selectedTeamId: 'team_solis' });
    }
    if (auto === '1') {
      return createInitialCareerState({ mode: 'FEEDER_LADDER', selectedTeamId: 'f2_prema' });
    }
    return null;
  });
  const [activeScreen, setActiveScreen] = useState<GameScreen>('HOME');

  useEffect(() => {
    document.body.dataset.state = career ? 'playing' : 'title';
  }, [career]);

  const commitCareer = (next: CareerState | ((prev: CareerState) => CareerState)) => {
    setCareer((prev) => {
      if (!prev && typeof next === 'function') return prev;
      const resolved = typeof next === 'function' ? next(prev!) : next;
      saveCareerToStorage(resolved);
      return resolved;
    });
  };

  const handleStartCareer = (opts: {
    mode: CareerModeType;
    selectedTeamId?: string;
    createTeam?: CreateTeamConfig;
    scenarioId?: 'WET_CROSSOVER' | 'COST_CAP_CRUNCH';
  }) => {
    const created = createInitialCareerState(opts);
    commitCareer(created);
    setActiveScreen(created.activeWeekend ? 'RACE_WEEKEND' : 'HOME');
  };

  const handleLoadSavedCareer = () => {
    if (!savedCareer) return;
    setCareer(savedCareer);
    setActiveScreen(savedCareer.activeWeekend ? 'RACE_WEEKEND' : 'HOME');
  };

  if (!career) {
    return (
      <TitleScreen
        hasSavedCareer={savedCareer !== null}
        savedCareerSummary={
          savedCareer
            ? `${savedCareer.careerName} · Season ${savedCareer.season} · Round ${savedCareer.currentRoundIndex + 1}`
            : undefined
        }
        onStartCareer={handleStartCareer}
        onLoadSavedCareer={handleLoadSavedCareer}
      />
    );
  }

  const cloneState = (prev: CareerState): CareerState => structuredClone(prev);

  const handleContinueDay = (days: number) => {
    commitCareer((prev) => {
      const next = cloneState(prev);
      advanceCareerDays(next, days);
      if (next.activeWeekend) {
        setActiveScreen('RACE_WEEKEND');
      }
      return next;
    });
  };

  const handleContinueToNextEvent = () => {
    commitCareer((prev) => {
      const next = cloneState(prev);
      advanceToNextEvent(next);
      if (next.activeWeekend) {
        setActiveScreen('RACE_WEEKEND');
      }
      return next;
    });
  };

  const handleEnterRaceWeekend = () => {
    commitCareer((prev) => {
      const next = cloneState(prev);
      if (!next.activeWeekend) {
        next.activeWeekend = createRaceWeekendState(next);
      }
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
    const next = cloneState(career);
    const res = startCareerProject(next, params);
    if (!res.ok) {
      return res.error ?? 'Failed to start project.';
    }
    commitCareer(next);
    return null;
  };

  const handleUnlockF1Transition = (): string | null => {
    const next = cloneState(career);
    const res = unlockF1TransitionManually(next);
    if (!res.ok) {
      return res.error ?? 'Could not unlock F1 Transition Window.';
    }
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
    const next = cloneState(career);
    const res = orderAdvanceSpareBatch(next, partType, units);
    if (!res.ok) return res.error ?? 'Could not queue advance spares.';
    commitCareer(next);
    return null;
  };

  const handleOrderEmergencySpare = (partType: AeroPartType, carSlot?: 1 | 2): string | null => {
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

        if (!next.activeWeekend) {
          next.activeWeekend = createRaceWeekendState(next);
        }
        if (carSlot === 1) next.activeWeekend.car1GridPenalty += preview.gridDropPlaces;
        else next.activeWeekend.car2GridPenalty += preview.gridDropPlaces;
      }

      if (type === 'ICE') fitted.iceId = chosenId;
      else if (type === 'ERS') fitted.ersId = chosenId;
      else fitted.gearboxId = chosenId;

      return next;
    });
  };

  const handlePromoteAffiliate = (driverId: string, seat: 1 | 2) => {
    commitCareer((prev) => {
      const next = cloneState(prev);
      promoteAffiliateToSeat(next, driverId, seat);
      return next;
    });
  };

  const handleSignFreeAgentDriver = (
    driverId: string,
    seat: 1 | 2,
    offerSalary: number,
    years: number
  ): string | null => {
    const next = cloneState(career);
    const drv = next.drivers.find((d) => d.id === driverId);
    if (!drv) {
      return 'Driver not found.';
    }
    const minAcceptable = drv.salaryAnnual * 0.9 * next.tuning.contract_salary_curve_scale;
    if (offerSalary < minAcceptable) {
      return `${drv.name} rejected offer: minimum acceptable salary is $${(minAcceptable / 1_000_000).toFixed(2)}M/yr.`;
    }
    const outgoing = next.drivers.find(
      (d) => d.teamId === next.playerTeamId && d.contractType === 'MAIN' && d.seatIndex === seat
    );
    if (outgoing) {
      outgoing.teamId = null;
      outgoing.contractType = 'FREE_AGENT';
      outgoing.seatIndex = null;
    }
    drv.teamId = next.playerTeamId;
    drv.contractType = 'MAIN';
    drv.seatIndex = seat;
    drv.salaryAnnual = offerSalary;
    drv.contractYearsLeft = years;
    commitCareer(next);
    return null;
  };

  const handleToggleSponsorEngagement = (sponsorId: string) => {
    commitCareer((prev) => {
      const next = cloneState(prev);
      const team = next.teams.find((t) => t.id === next.playerTeamId)!;
      const sp = team.sponsors.find((s) => s.id === sponsorId);
      if (sp) sp.engagementActive = !sp.engagementActive;
      return next;
    });
  };

  const handleSignSponsor = (sponsorId: string) => {
    commitCareer((prev) => {
      const next = cloneState(prev);
      const team = next.teams.find((t) => t.id === next.playerTeamId)!;
      const tpl = SPONSOR_CATALOG.find((s) => s.id === sponsorId);
      if (tpl && team.sponsors.length < 6) {
        team.sponsors.push({ ...tpl, engagementActive: true, cyclesRemaining: 6 });
        team.cashUsd += tpl.upfrontLumpSumUsd;
      }
      return next;
    });
  };

  const handleUpgradeFacility = (facilityId: string) => {
    commitCareer((prev) => {
      const next = cloneState(prev);
      const team = next.teams.find((t) => t.id === next.playerTeamId)!;
      const fac = team.facilities.find((f) => f.id === facilityId);
      if (fac && fac.level < fac.maxLevel && fac.upgradeDaysRemaining === 0 && team.cashUsd >= fac.upgradeCostUsd) {
        team.cashUsd -= fac.upgradeCostUsd;
        fac.upgradeDaysRemaining = 14 + fac.level * 6;
      }
      return next;
    });
  };

  const handleRefurbishFacility = (facilityId: string) => {
    commitCareer((prev) => {
      const next = cloneState(prev);
      const team = next.teams.find((t) => t.id === next.playerTeamId)!;
      const fac = team.facilities.find((f) => f.id === facilityId);
      if (fac && team.cashUsd >= 350_000) {
        team.cashUsd -= 350_000;
        fac.conditionPct = 100;
      }
      return next;
    });
  };

  const handleVoteRule = (proposalId: string, vote: 'FOR' | 'AGAINST') => {
    commitCareer((prev) => {
      const next = cloneState(prev);
      const prop = next.ruleProposals.find((r) => r.id === proposalId);
      if (!prop || prop.resolved) return next;
      prop.playerVote = vote;
      const aiFor = Math.floor(next.teams.length * 0.55);
      const aiAgainst = next.teams.length - 1 - aiFor;
      prop.votesFor = aiFor + (vote === 'FOR' ? 1 : 0);
      prop.votesAgainst = aiAgainst + (vote === 'AGAINST' ? 1 : 0);
      prop.resolved = true;
      prop.passed = prop.votesFor > prop.votesAgainst;
      if (prop.passed && prop.id === 'rule_2027_cap') {
        next.tuning.cost_cap_limit_usd = 140_000_000;
        next.teams.forEach((t) => (t.costCap.limitUsd = 140_000_000));
      }
      return next;
    });
  };

  const handleRunPracticeStint = (carSlot: 1 | 2) => {
    commitCareer((prev) => {
      const next = cloneState(prev);
      if (!next.activeWeekend) return next;
      const w = next.activeWeekend;
      const circuit = next.circuits.find((c) => c.id === w.circuitId)!;
      const drv = next.drivers.find((d) => d.teamId === next.playerTeamId && d.contractType === 'MAIN' && d.seatIndex === carSlot)!;
      const eng = next.staff.find((s) => s.teamId === next.playerTeamId && s.role === 'RACE_ENGINEER' && s.assignedCar === carSlot);
      const setup = carSlot === 1 ? w.car1Setup : w.car2Setup;
      const prevFeedback = carSlot === 1 ? w.car1SetupFeedback : w.car2SetupFeedback;

      const fb = evaluateSetupFeedback(prevFeedback.length + 1, setup, circuit, eng, drv);
      const team = next.teams.find((t) => t.id === next.playerTeamId)!;
      team.cashUsd -= fb.costUsd;
      // Reveal CFD-to-track correlation on fitted parts during FP1 calibration runs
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
      const drv = next.drivers.find((d) => d.teamId === next.playerTeamId && d.contractType === 'MAIN' && d.seatIndex === carSlot);
      const eng = next.staff.find((s) => s.teamId === next.playerTeamId && s.role === 'RACE_ENGINEER' && s.assignedCar === carSlot);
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
    setCareer((prev) => {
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

  return (
    <AppShell
      career={career}
      activeScreen={activeScreen}
      onSelectScreen={setActiveScreen}
      onContinueDay={handleContinueDay}
      onContinueToNextEvent={handleContinueToNextEvent}
      onEnterRaceWeekend={handleEnterRaceWeekend}
      onExitToTitle={() => setCareer(null)}
    >
      {activeScreen === 'HOME' && (
        <HomeDashboard
          career={career}
          onResolveInboxChoice={handleResolveInboxChoice}
          onNavigate={setActiveScreen}
          onOrderAdvanceSpares={handleOrderAdvanceSpares}
          onDismissOnboarding={() =>
            commitCareer((prev) => ({ ...prev, onboardingStep: -1 }))
          }
        />
      )}

      {activeScreen === 'CARS' && (
        <CarsRnDView
          career={career}
          onStartProject={handleStartProject}
          onFitPart={handleFitPart}
          onOrderAdvanceSpares={handleOrderAdvanceSpares}
          onOrderEmergencySpare={handleOrderEmergencySpare}
          onFitPowertrainUnit={handleFitPowertrainUnit}
          onUnlockF1Transition={handleUnlockF1Transition}
          onSetF1TransitionChoice={handleSetF1TransitionChoice}
        />
      )}

      {activeScreen === 'PERSONNEL' && (
        <PersonnelView
          career={career}
          onPromoteAffiliate={handlePromoteAffiliate}
          onSignFreeAgentDriver={handleSignFreeAgentDriver}
        />
      )}

      {activeScreen === 'FINANCES' && (
        <FinancesFacilitiesView
          career={career}
          mode="FINANCES"
          onToggleSponsorEngagement={handleToggleSponsorEngagement}
          onSignSponsor={handleSignSponsor}
          onUpgradeFacility={handleUpgradeFacility}
          onRefurbishFacility={handleRefurbishFacility}
        />
      )}

      {activeScreen === 'FACILITIES' && (
        <FinancesFacilitiesView
          career={career}
          mode="FACILITIES"
          onToggleSponsorEngagement={handleToggleSponsorEngagement}
          onSignSponsor={handleSignSponsor}
          onUpgradeFacility={handleUpgradeFacility}
          onRefurbishFacility={handleRefurbishFacility}
        />
      )}

      {activeScreen === 'RULES_RECORDS' && (
        <RulesRecordsView
          career={career}
          onVoteRule={handleVoteRule}
          onUpdateDifficulty={(diff: DifficultySettings) =>
            commitCareer((prev) => ({ ...prev, difficulty: diff }))
          }
          onUpdateTuning={(tuning: TuningConfig) =>
            commitCareer((prev) => ({ ...prev, tuning }))
          }
        />
      )}

      {activeScreen === 'RACE_WEEKEND' && (
        <RaceWeekendView
          career={career}
          onUpdateWeekend={(updater) =>
            commitCareer((prev) => {
              if (!prev.activeWeekend) return prev;
              return { ...prev, activeWeekend: updater(prev.activeWeekend) };
            })
          }
          onRunPracticeStint={handleRunPracticeStint}
          onAutoSetup={handleAutoSetup}
          onUpdateSetup={handleUpdateSetup}
          onEnterQualifying={handleEnterQualifying}
          onSendQualifyingCarOut={handleSendQualifyingCarOut}
          onTickQualifying={handleTickQualifying}
          onRunQualifyingAttempt={handleRunQualifyingAttempt}
          onAdvanceQualifyingStage={handleAdvanceQualifyingStage}
          onRunQualifying={handleRunQualifying}
          onFitPart={handleFitPart}
          onOrderEmergencySpare={handleOrderEmergencySpare}
          onDelegateWeekend={handleDelegateWeekend}
          onFinalizeWeekend={handleFinalizeWeekend}
        />
      )}
    </AppShell>
  );
}
