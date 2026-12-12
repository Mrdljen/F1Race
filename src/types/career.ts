import {
  AeroPartType,
  CareerModeType,
  ConceptPhilosophy,
  DifficultySettings,
  Driver,
  GameScreen,
  StaffMember,
  TuningConfig,
} from './core';
import { RaceWeekendState } from './race';
import { Circuit, PowertrainSupplier, Team } from './team';

export interface InboxChoice {
  id: string;
  label: string;
  consequenceSummary: string;
  cashDeltaUsd?: number;
  costCapDeltaUsd?: number;
  boardConfidenceDelta?: number;
  mentalityDelta?: number;
}

export interface InboxMessage {
  id: string;
  day: number;
  sender: string;
  role: string;
  subject: string;
  body: string;
  category: 'URGENT' | 'ENGINEERING' | 'FINANCE' | 'PERSONNEL' | 'GOVERNANCE';
  urgency: 'CRITICAL' | 'NORMAL' | 'INFO';
  resolved: boolean;
  chosenOptionLabel?: string;
  choices?: InboxChoice[];
  targetScreen?: GameScreen;
}

export interface RuleProposal {
  id: string;
  title: string;
  description: string;
  category: 'TECHNICAL' | 'SPORTING' | 'FINANCIAL';
  impactSummary: string;
  votesFor: number;
  votesAgainst: number;
  playerVote: 'FOR' | 'AGAINST' | null;
  resolved: boolean;
  passed: boolean | null;
}

export interface CareerRecordEntry {
  season: number;
  championDriverName: string;
  championDriverTeam: string;
  championConstructorName: string;
  playerTeamFinishRank: number;
  playerTeamPoints: number;
  gp2ChampionName: string;
  gp3ChampionName: string;
  notableHighlight: string;
}

export interface PaddockNewsItem {
  id: string;
  day: number;
  headline: string;
  category: 'TRANSFER' | 'TECH' | 'RACE' | 'GOVERNANCE';
}

export type ProgressionStage = 'F2_BASICS' | 'F2_OPERATIONS' | 'F2_F1_TRANSITION' | 'F1_FULL';

export interface F1TransitionPrep {
  selectedPowertrainId: string;
  selectedConcept: ConceptPhilosophy;
  researchProjectsCompleted: number;
  expertiseBoost: Record<AeroPartType, number>;
  f1BudgetCommittedUsd: number;
}

export interface PartWearWarning {
  partId: string;
  carSlot: 1 | 2;
  partType: AeroPartType;
  specName: string;
  conditionPct: number;
  racesLeft: number;
  sparesInStock: number;
  severity: 'CRITICAL' | 'WARNING';
}

export interface CareerState {
  saveVersion: number;
  seed: number;
  careerName: string;
  mode: CareerModeType;
  activeSeries: 'GP2' | 'GP1';
  progressionStage: ProgressionStage;
  f1TransitionUnlocked: boolean;
  f1GridTeams?: Team[];
  f1PrepBonus?: F1TransitionPrep;
  season: number;
  dayOfYear: number;
  currentRoundIndex: number;
  calendar: string[];
  raceDayIndices: number[];
  playerTeamId: string;
  teams: Team[];
  drivers: Driver[];
  staff: StaffMember[];
  circuits: Circuit[];
  powertrains: PowertrainSupplier[];
  inbox: InboxMessage[];
  paddockNews: PaddockNewsItem[];
  ruleProposals: RuleProposal[];
  careerRecords: CareerRecordEntry[];
  difficulty: DifficultySettings;
  tuning: TuningConfig;
  activeWeekend: RaceWeekendState | null;
  onboardingStep: number;
  isGameOver: boolean;
  gameOverReason?: string;
}

export interface CreateTeamConfig {
  teamName: string;
  teamCode: string;
  primaryColor: string;
  accentColor: string;
  originTier: 'BACKMARKER' | 'MIDFIELD' | 'WORKS';
  powertrainId: string;
  conceptPhilosophy: ConceptPhilosophy;
}
