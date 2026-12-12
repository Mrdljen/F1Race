import React, { useEffect, useState } from 'react';
import { CreateTeamConfig } from '../engine/economy';
import { handleTitleKeyboardShortcut } from '../input';
import { CareerModeType } from '../types';
import { ConstructorConfigPanel } from './title/ConstructorConfigPanel';
import { ModeSelector } from './title/ModeSelector';

interface TitleScreenProps {
  hasSavedCareer: boolean;
  savedCareerSummary?: string;
  onStartCareer: (opts: {
    mode: CareerModeType;
    selectedTeamId?: string;
    createTeam?: CreateTeamConfig;
    scenarioId?: 'WET_CROSSOVER' | 'COST_CAP_CRUNCH';
  }) => void;
  onLoadSavedCareer: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSavedCareer,
  savedCareerSummary,
  onStartCareer,
  onLoadSavedCareer,
}) => {
  const [selectedMode, setSelectedMode] = useState<CareerModeType>('FEEDER_LADDER');
  const [selectedTeamId, setSelectedTeamId] = useState<string>('team_solis');
  const [selectedF2TeamId, setSelectedF2TeamId] = useState<string>('f2_prema');
  const [scenarioId, setScenarioId] = useState<'WET_CROSSOVER' | 'COST_CAP_CRUNCH'>('WET_CROSSOVER');
  const [customConfig, setCustomConfig] = useState<CreateTeamConfig>({
    name: 'Andretti Cadillac GP',
    code: 'AND',
    hqCountry: 'United States',
    primaryColor: '#00E5FF',
    secondaryColor: '#141923',
    accentColor: '#F4F6F9',
    origin: 'MIDFIELD',
    powertrainId: 'pt_titan',
    conceptPhilosophy: 'DOWNWASH_COANDA',
  });

  const handleLaunch = () => {
    onStartCareer({
      mode: selectedMode,
      selectedTeamId: selectedMode === 'FEEDER_LADDER' ? selectedF2TeamId : selectedTeamId,
      createTeam: selectedMode === 'CREATE_TEAM' ? customConfig : undefined,
      scenarioId: selectedMode === 'SCENARIO' ? scenarioId : undefined,
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => handleTitleKeyboardShortcut(e, handleLaunch);
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className="min-h-screen w-full bg-[#0B0E14] text-[#F4F6F9] flex flex-col justify-between">
      <div className="mx-auto w-full max-w-6xl px-6 py-10 lg:py-14 flex-1 flex flex-col justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <ModeSelector
            selectedMode={selectedMode}
            onSelectMode={setSelectedMode}
            hasSavedCareer={hasSavedCareer}
            savedCareerSummary={savedCareerSummary}
            onLaunch={handleLaunch}
            onLoadSavedCareer={onLoadSavedCareer}
          />
          <ConstructorConfigPanel
            selectedMode={selectedMode}
            selectedTeamId={selectedTeamId}
            onSelectTeamId={setSelectedTeamId}
            selectedF2TeamId={selectedF2TeamId}
            onSelectF2TeamId={setSelectedF2TeamId}
            scenarioId={scenarioId}
            onSelectScenarioId={setScenarioId}
            customConfig={customConfig}
            onUpdateCustomConfig={setCustomConfig}
          />
        </div>
      </div>
    </div>
  );
};
