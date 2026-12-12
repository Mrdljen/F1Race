import { useEffect, useState } from 'react';
import { AppShell } from './components/AppShell';
import { CarsRnDView } from './components/CarsRnDView';
import { FinancesFacilitiesView } from './components/FinancesFacilitiesView';
import { HomeDashboard } from './components/HomeDashboard';
import { PersonnelView } from './components/PersonnelView';
import { RaceWeekendView } from './components/RaceWeekendView';
import { RulesRecordsView } from './components/RulesRecordsView';
import { TitleScreen } from './components/TitleScreen';
import {
  createInitialCareerState,
  CreateTeamConfig,
  loadCareerFromStorage,
  saveCareerToStorage,
} from './engine/economy';
import { createCareerActions } from './hooks/useCareerActions';
import { createWeekendActions } from './hooks/useWeekendActions';
import {
  CareerModeType,
  CareerState,
  DifficultySettings,
  GameScreen,
  TuningConfig,
} from './types';

export default function App() {
  const [savedCareer] = useState<CareerState | null>(() => loadCareerFromStorage());
  const [career, setCareer] = useState<CareerState | null>(() => {
    const params = new URLSearchParams(window.location.search);
    const auto = params.get('autostart');
    if (auto === 'f1') return createInitialCareerState({ mode: 'EXISTING', selectedTeamId: 'team_solis' });
    if (auto === '1') return createInitialCareerState({ mode: 'FEEDER_LADDER', selectedTeamId: 'f2_prema' });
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

  const actions = createCareerActions(career, commitCareer, setActiveScreen);
  const wk = createWeekendActions(commitCareer, setCareer, setActiveScreen);

  return (
    <AppShell
      career={career}
      activeScreen={activeScreen}
      onSelectScreen={setActiveScreen}
      onContinueDay={actions.handleContinueDay}
      onContinueToNextEvent={actions.handleContinueToNextEvent}
      onEnterRaceWeekend={actions.handleEnterRaceWeekend}
      onExitToTitle={() => setCareer(null)}
    >
      {activeScreen === 'HOME' && (
        <HomeDashboard
          career={career}
          onResolveInboxChoice={actions.handleResolveInboxChoice}
          onNavigate={setActiveScreen}
          onOrderAdvanceSpares={actions.handleOrderAdvanceSpares}
          onDismissOnboarding={() => commitCareer((prev) => ({ ...prev, onboardingStep: -1 }))}
        />
      )}

      {activeScreen === 'CARS' && (
        <CarsRnDView
          career={career}
          onStartProject={actions.handleStartProject}
          onFitPart={actions.handleFitPart}
          onOrderAdvanceSpares={actions.handleOrderAdvanceSpares}
          onOrderEmergencySpare={actions.handleOrderEmergencySpare}
          onFitPowertrainUnit={actions.handleFitPowertrainUnit}
          onUnlockF1Transition={actions.handleUnlockF1Transition}
          onSetF1TransitionChoice={actions.handleSetF1TransitionChoice}
          onRunPrivateTest={actions.handleRunPrivateTest}
          onConvertEngineeringPoints={actions.handleConvertEngineeringPoints}
        />
      )}

      {activeScreen === 'PERSONNEL' && (
        <PersonnelView
          career={career}
          onPromoteAffiliate={actions.handlePromoteAffiliate}
          onSignFreeAgentDriver={actions.handleSignFreeAgentDriver}
        />
      )}

      {(activeScreen === 'FINANCES' || activeScreen === 'FACILITIES') && (
        <FinancesFacilitiesView
          career={career}
          mode={activeScreen}
          onToggleSponsorEngagement={actions.handleToggleSponsorEngagement}
          onSignSponsor={actions.handleSignSponsor}
          onUpgradeFacility={actions.handleUpgradeFacility}
          onRefurbishFacility={actions.handleRefurbishFacility}
        />
      )}

      {activeScreen === 'RULES_RECORDS' && (
        <RulesRecordsView
          career={career}
          onVoteRule={actions.handleVoteRule}
          onUpdateDifficulty={(diff: DifficultySettings) => commitCareer((prev) => ({ ...prev, difficulty: diff }))}
          onUpdateTuning={(tuning: TuningConfig) => commitCareer((prev) => ({ ...prev, tuning }))}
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
          onRunPracticeStint={wk.handleRunPracticeStint}
          onAutoSetup={wk.handleAutoSetup}
          onUpdateSetup={wk.handleUpdateSetup}
          onEnterQualifying={wk.handleEnterQualifying}
          onSendQualifyingCarOut={wk.handleSendQualifyingCarOut}
          onTickQualifying={wk.handleTickQualifying}
          onRunQualifyingAttempt={wk.handleRunQualifyingAttempt}
          onAdvanceQualifyingStage={wk.handleAdvanceQualifyingStage}
          onRunQualifying={wk.handleRunQualifying}
          onFitPart={actions.handleFitPart}
          onOrderEmergencySpare={actions.handleOrderEmergencySpare}
          onDelegateWeekend={wk.handleDelegateWeekend}
          onFinalizeWeekend={wk.handleFinalizeWeekend}
        />
      )}
    </AppShell>
  );
}
