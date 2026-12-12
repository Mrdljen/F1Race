# Apex Principal — Architecture & Module Handoff

## Directory Tree (`src/`, every file < 300 lines)
- `src/App.tsx`: Root React state controller (`career`, screen routing, `localStorage` sync).
- `src/types.ts` -> `src/types/{core,team,qualifying,race,career}.ts`: Shared TypeScript domain interfaces.
- `src/config.ts`: Tunable constants (`TYRE_SPECS`, `PIRELLI_C_SPECS`, `PACE_MODE_MODIFIERS`, `FUEL_MODE_MODIFIERS`, `PRIVATE_TEST_INTENSITY_CONFIG`, `RACE_PHYSICS_CONSTANTS`).
- `src/physics.ts` -> `src/engine/physics/{math,tyres,setup,strategy,qualifying,raceInit,racePitLogic,raceCarHelpers,raceCarTick,raceStep}.ts`: Race simulation engine.
- `src/engine/economy.ts` -> `src/engine/economy/{progression,costCap,careerInit,development,sparesAndWear,aiRnD,privateTesting,personnelAndCalendar,raceWeekendEconomy,seasonEnd,storage}.ts`: Career economy, AI R&D & testing.
- `src/renderer.ts`: Stateless Canvas 2D renderer (`renderTrackScene`) for 3D broadcast & 2D tactical track views.
- `src/input.ts`: Keyboard shortcuts (`handleTitleKeyboardShortcut`, `handleRaceKeyboardShortcut`).
- `src/ui.ts`: Pure formatting & stint math (`formatLapTime`, `formatRaceDuration`, `formatQualiClock`, `getTempLabel`, `normalizeStintLaps`).
- `src/data/`: Seed data barrel `worldData.ts` -> `{tuning,powertrains,facilitiesSponsors,teamsSeed,driversSeed,staffSeed,circuits,rulesSeed}.ts`.
- `src/hooks/`: UI action factories (`useCareerActions.ts`, `careerOpsActions.ts`, `useWeekendActions.ts`, `weekendQualifyingActions.ts`).
- `src/components/`: `AppShell`, `TitleScreen`, `HomeDashboard`, `CarsRnDView`, `PersonnelView`, `FinancesFacilitiesView`, `RulesRecordsView`, `RaceWeekendView`.
- `src/components/{cars,title,weekend}/`: Focused sub-panels (`LiveTelemetryStrip`, `CarsPrivateTestPanel`, `LiveRacePhaseView`, `QualifyingPhaseView`, `StrategyPhaseView`, `PostRaceResultsView`, etc.).
- `src/engine/tests/`: Modular test suite (`testHelpers`, `physics`, `qualifyingRace`, `careerProgression`, `priority1`, `priority2`).

## Key Interfaces in `src/types.ts`
- `CareerState`: `{ season, dayOfYear, activeSeries, progressionStage, teams, drivers, staff, circuits, calendar, activeWeekend, tuning, difficulty, inbox, careerRecords }`
- `Team`: `{ id, tier, powertrainId, cashUsd, partExpertise, nextYearResearchExpertise, lastDesignProfileByPart, carStats, partsInventory, activeProjects, testPoints, engineeringPoints, powertrainPool, costCap }`
- `Circuit`: `{ id, laps, baseLapTimeSec, pitLaneLossSec, tyreStress, downforceDemand, drsZones, tyreAllocation, idealSetupTarget, splinePoints, telemetryKnowledgePct }`
- `RaceWeekendState`: `{ phase, weatherCondition, trackWaterDepthMm, trackGripLevel, car1Setup, car2Setup, car1Tyres, car2Tyres, qualifyingSession, qualifyingResults, liveRace }`
- `LiveCarState`: `{ carId, position, lap, splineProgress, totalDistance, tyreCompound, tyreWearFrontPct, tyreWearRearPct, carcassTempFrontC, carcassTempRearC, brakeTempC, puTempC, setupPaceDeltaSec, ersModeActiveReason, fuelRemainingKg, paceMode, fuelMode, ersMode, pitStopDetails, overtakesMade, penaltySeconds, status }`

## Game & 20 Hz Simulation Loop Call Flow
1. **Career Loop**: `AppShell` Continue triggers `useCareerActions` -> `advanceCareerDays` (`personnelAndCalendar.ts`). Every 7 days calls `runAutonomousAiRnDTick` (`aiRnD.ts`); Day 182 resets ATR & triggers Research pivot.
2. **Qualifying**: `QualifyingPhaseView` ticks `useWeekendActions` -> `stepQualifyingTick` (`qualifying.ts`) for Q1/Q2/Q3 warm-up/hot/cool laps and reuses `car1Tyres`/`car2Tyres` sets.
3. **Live Race (20 Hz `dt = 0.05 * speedMultiplier`)**:
   - `LiveRacePhaseView` registers `handleRaceKeyboardShortcut` (`input.ts`) and runs interval calling `stepLiveRaceTick` (`physics.ts` / `raceStep.ts`).
   - `stepLiveRaceTick` evolves weather/grip, checks `evaluateCarPitAndAiStrategy` / `stepActivePitBoxTimer` (`racePitLogic.ts`), steps physics via `stepSingleRacingCar` (`raceCarTick.ts` + `raceCarHelpers.ts`), resolves overtakes, updates 1..N rankings, and pauses on pit prompts.
   - `TrackCanvas` invokes `renderTrackScene` (`renderer.ts`) with `cameraTargetCarId` & `renderMode`.
   - `LiveDriverDeck` & `LiveTelemetryStrip` display formatting via `ui.ts`.
   - Finish triggers `finalizeRaceWeekend` (`raceWeekendEconomy.ts`) applying points, PU thermal wear, part wear, and `advanceToNextSeason` (`seasonEnd.ts`) winter nerfs + research carryover.
