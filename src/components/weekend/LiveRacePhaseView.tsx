import React, { useEffect, useState } from 'react';
import { Activity, Bot, Radio } from 'lucide-react';
import { handleRaceKeyboardShortcut } from '../../input';
import { TYRE_SPECS } from '../../physics';
import { CareerState, Circuit, LiveCarState, RaceWeekendState, TyreCompound } from '../../types';
import { formatLapTime } from '../../ui';
import { LiveTelemetryStrip } from '../LiveTelemetryStrip';
import { TrackCanvas } from '../TrackCanvas';
import { LiveDriverDeck } from './LiveDriverDeck';
import { LiveRaceControlBar } from './LiveRaceControlBar';
import { PitConfirmationBanner } from './PitConfirmationBanner';

interface LiveRacePhaseViewProps {
  career: CareerState;
  weekend: RaceWeekendState;
  live: NonNullable<RaceWeekendState['liveRace']>;
  circuit: Circuit;
  activeSeries: 'GP2' | 'GP1';
  tickRender: number;
  onUpdateWeekend: (updater: (prev: RaceWeekendState) => RaceWeekendState) => void;
  onMutateCar: (carId: string, fn: (car: LiveCarState, totalLaps: number) => void) => void;
  onSimToFinish: () => void;
}

const CAMERA_MODES = ['OVERVIEW', 'TV_DIRECTOR', 'CAR_1', 'CAR_2'] as const;

export const LiveRacePhaseView: React.FC<LiveRacePhaseViewProps> = ({
  career,
  weekend,
  live,
  circuit,
  activeSeries,
  tickRender,
  onUpdateWeekend,
  onMutateCar,
  onSimToFinish,
}) => {
  const [mobileDeckCar, setMobileDeckCar] = useState<1 | 2>(1);
  const [cameraMode, setCameraMode] = useState<'TV_DIRECTOR' | 'OVERVIEW' | 'CAR_1' | 'CAR_2'>('OVERVIEW');

  const updateLive = (updater: (lr: NonNullable<RaceWeekendState['liveRace']>) => NonNullable<RaceWeekendState['liveRace']>) => {
    onUpdateWeekend((prev) => ({
      ...prev,
      liveRace: prev.liveRace ? updater(prev.liveRace) : null,
    }));
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      handleRaceKeyboardShortcut(e, {
        onToggleRun: () => updateLive((lr) => ({ ...lr, isRunning: !lr.isRunning })),
        onSetSpeed: (speed) => updateLive((lr) => ({ ...lr, speedMultiplier: speed })),
        onCycleCamera: () =>
          setCameraMode((prev) => CAMERA_MODES[(CAMERA_MODES.indexOf(prev) + 1) % CAMERA_MODES.length]),
        onToggleRenderMode: () =>
          updateLive((lr) => ({
            ...lr,
            renderMode: lr.renderMode === '3D_BROADCAST' ? '2D_TACTICAL' : '3D_BROADCAST',
          })),
      });
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const playerCar1 = live.cars.find((c) => c.isPlayer && c.carSlot === 1) ?? live.cars[0];
  const playerCar2 = live.cars.find((c) => c.isPlayer && c.carSlot === 2) ?? live.cars[1];
  const activeTargetCarId =
    cameraMode === 'TV_DIRECTOR'
      ? live.tvDirectorCarId
      : cameraMode === 'CAR_1'
        ? playerCar1.carId
        : cameraMode === 'CAR_2'
          ? playerCar2.carId
          : null;

  const relReferenceCar =
    live.focusCarId ? live.cars.find((c) => c.carId === live.focusCarId) ?? playerCar1 : playerCar1;
  const pendingPromptCar = [playerCar1, playerCar2].find((c) => c.pendingPitPrompt != null);

  const handleResolvePitPrompt = (decision: 'BOX_NOW' | 'DELAY_3' | 'STAY_OUT') => {
    if (!pendingPromptCar?.pendingPitPrompt) return;
    const activePrompt = pendingPromptCar.pendingPitPrompt;
    onUpdateWeekend((prev) => {
      if (!prev.liveRace) return prev;
      const cars = prev.liveRace.cars.map((c) => {
        if (c.carId !== pendingPromptCar.carId) return c;
        const next = { ...c, pendingPitPrompt: null };
        if (decision === 'BOX_NOW') {
          next.pitRequestedCompound = c.pitRequestedCompound || activePrompt.recommendedCompound;
          next.pitPlannedLap = next.lap;
          next.pitBoxApprovedLap = next.lap;
        } else if (decision === 'DELAY_3') {
          next.pitPlannedLap = Math.min(prev.liveRace!.totalLaps - 1, next.lap + 3);
          next.pitBoxApprovedLap = null;
          next.pitPromptCooldownUntilLap = next.lap + 2;
        } else {
          next.pitPlannedLap = null;
          next.pitBoxApprovedLap = null;
          next.pitPromptCooldownUntilLap = next.lap + 5;
        }
        return next;
      });
      const stillWaiting = cars.some((c) => c.pendingPitPrompt != null);
      return { ...prev, liveRace: { ...prev.liveRace, cars, isRunning: !stillWaiting } };
    });
  };

  return (
    <div className="mx-auto max-w-[1440px] p-3 sm:p-4 space-y-3" data-tick={tickRender}>
      {pendingPromptCar && (
        <PitConfirmationBanner
          car={pendingPromptCar}
          onChangeCompound={(carId, compound: TyreCompound) =>
            onMutateCar(carId, (c) => {
              c.pitRequestedCompound = compound;
              c.pitRequestedSetId = undefined;
            })
          }
          onResolve={handleResolvePitPrompt}
        />
      )}

      <LiveRaceControlBar
        live={live}
        weekend={weekend}
        circuit={circuit}
        playerCar1={playerCar1}
        playerCar2={playerCar2}
        hasPendingPrompt={Boolean(pendingPromptCar)}
        cameraMode={cameraMode}
        onSetCameraMode={setCameraMode}
        onUpdateLive={updateLive}
        onSimToFinish={onSimToFinish}
      />

      <LiveTelemetryStrip car={relReferenceCar} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        <section className="lg:col-span-4 border border-[#232B3A] bg-[#141923] flex flex-col max-h-[345px]">
          <div className="border-b border-[#232B3A] px-3 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              {(['LEADER', 'INTERVAL', 'RELATIVE'] as const).map((tm) => (
                <button
                  key={tm}
                  type="button"
                  onClick={() => updateLive((lr) => ({ ...lr, timingMode: tm }))}
                  className={`px-2 py-1 text-[11px] font-semibold ${
                    live.timingMode === tm ? 'bg-[#00E5FF] text-[#0B0E14]' : 'text-[#8E9BAE] hover:text-[#F4F6F9]'
                  }`}
                >
                  {tm}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => updateLive((lr) => ({ ...lr, timingExpanded: !lr.timingExpanded }))}
              className="text-[11px] text-[#00E5FF] hover:underline whitespace-nowrap"
            >
              {live.timingExpanded ? 'Compact' : 'Extended'}
            </button>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#232B3A] text-xs" data-testid="race-leaderboard">
            {[...live.cars]
              .sort((a, b) => a.position - b.position)
              .map((car) => {
                const gapDisplay =
                  car.status === 'DNF'
                    ? 'OUT'
                    : live.timingMode === 'LEADER'
                      ? car.position === 1
                        ? 'LDR'
                        : `+${car.gapToLeaderSec.toFixed(1)}s`
                      : live.timingMode === 'INTERVAL'
                        ? car.position === 1
                          ? 'INT'
                          : `+${car.intervalSec.toFixed(1)}s`
                        : `${car.gapToLeaderSec - relReferenceCar.gapToLeaderSec >= 0 ? '+' : ''}${(
                            car.gapToLeaderSec - relReferenceCar.gapToLeaderSec
                          ).toFixed(1)}s`;

                return (
                  <button
                    key={car.carId}
                    type="button"
                    onClick={() => updateLive((lr) => ({ ...lr, focusCarId: car.carId }))}
                    className={`w-full px-3 py-1.5 flex items-center justify-between text-left hover:bg-[#1C2331] ${
                      car.isPlayer ? 'bg-[#00D26A]/10' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono-tabular font-bold w-5 text-[#8E9BAE]">{car.position}</span>
                      <span className="h-3.5 w-1 shrink-0" style={{ backgroundColor: car.teamColor }} />
                      <span className="font-mono-tabular font-bold text-[#F4F6F9] w-8">{car.driverCode}</span>
                      <span className="font-mono-tabular font-bold w-4 text-center" style={{ color: TYRE_SPECS[car.tyreCompound].color }}>
                        {TYRE_SPECS[car.tyreCompound].short}
                      </span>
                      <span className="text-[11px] text-[#8E9BAE] font-mono-tabular">{Math.round(car.tyreWearPct)}%</span>
                      {car.inPitLane && <span className="text-[10px] font-bold text-[#FFB800]">PIT</span>}
                      {car.drsActive && <span className="text-[10px] font-bold text-[#00E5FF]">DRS</span>}
                    </div>

                    <div className="font-mono-tabular flex items-center gap-2 shrink-0">
                      {live.timingExpanded && <span className="text-[11px] text-[#8E9BAE]">{formatLapTime(car.lastLapTimeSec)}</span>}
                      <span className="text-[#CBD5E1] w-14 text-right">{gapDisplay}</span>
                    </div>
                  </button>
                );
              })}
          </div>
        </section>

        <section className="lg:col-span-5 border border-[#232B3A] bg-[#0B0E14] h-[280px] sm:h-[320px] lg:h-[345px] relative">
          <TrackCanvas
            circuit={circuit}
            cars={live.cars}
            flagState={live.flagState}
            waterDepthMm={weekend.trackWaterDepthMm}
            gripLevel={weekend.trackGripLevel}
            renderMode={live.renderMode}
            cameraTargetCarId={activeTargetCarId}
            reducedMotion={career.difficulty.reducedMotion}
          />
        </section>

        <section className="lg:col-span-3 border border-[#232B3A] bg-[#141923] flex flex-col max-h-[345px]">
          <div className="border-b border-[#232B3A] px-3 py-2 flex items-center gap-2">
            <Radio className="h-3.5 w-3.5 text-[#00E5FF]" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold">Team Radio &amp; Race Control</h2>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2 text-xs">
            {live.radioMessages.slice(0, 4).map((r) => (
              <div key={r.id} className="border border-[#232B3A] bg-[#0B0E14] p-2.5 space-y-0.5">
                <div className="flex justify-between font-semibold">
                  <span style={{ color: r.teamColor }}>{r.driverCode} ({r.speaker})</span>
                  <span className="font-mono-tabular text-[#8E9BAE]">L{r.lap}</span>
                </div>
                <p className="text-[#CBD5E1]">{r.text}</p>
              </div>
            ))}

            {live.pitWallAiLogs.slice(0, 3).map((log, i) => (
              <div key={i} className="border border-[#00E5FF]/40 bg-[#00E5FF]/5 p-2 text-[#00E5FF] flex items-start gap-1.5">
                <Bot className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{log}</span>
              </div>
            ))}

            <div className="space-y-1.5 pt-1">
              {live.events.slice(0, 12).map((ev) => (
                <div key={ev.id} className="text-[11px] text-[#8E9BAE] leading-snug border-b border-[#232B3A]/60 pb-1">
                  <Activity className="inline h-3 w-3 mr-1 text-[#00D26A]" aria-hidden="true" />
                  <span>{ev.text}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      <div className="lg:hidden grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setMobileDeckCar(1)}
          className={`min-h-[40px] text-xs font-bold border ${mobileDeckCar === 1 ? 'border-[#00E5FF] bg-[#00E5FF] text-[#0B0E14]' : 'border-[#232B3A] bg-[#141923] text-[#CBD5E1]'}`}
        >
          Car 1 · {playerCar1.driverCode} (P{playerCar1.position})
        </button>
        <button
          type="button"
          onClick={() => setMobileDeckCar(2)}
          className={`min-h-[40px] text-xs font-bold border ${mobileDeckCar === 2 ? 'border-[#00E5FF] bg-[#00E5FF] text-[#0B0E14]' : 'border-[#232B3A] bg-[#141923] text-[#CBD5E1]'}`}
        >
          Car 2 · {playerCar2.driverCode} (P{playerCar2.position})
        </button>
      </div>

      <div className="hidden lg:grid grid-cols-2 gap-3">
        <LiveDriverDeck car={playerCar1} totalLaps={live.totalLaps} circuit={circuit} activeSeries={activeSeries} wearMultiplier={career.tuning.tyre_wear_multiplier} driverObj={career.drivers.find((d) => d.id === playerCar1.driverId)} teamObj={career.teams.find((t) => t.id === playerCar1.teamId)} onMutateCar={onMutateCar} />
        <LiveDriverDeck car={playerCar2} totalLaps={live.totalLaps} circuit={circuit} activeSeries={activeSeries} wearMultiplier={career.tuning.tyre_wear_multiplier} driverObj={career.drivers.find((d) => d.id === playerCar2.driverId)} teamObj={career.teams.find((t) => t.id === playerCar2.teamId)} onMutateCar={onMutateCar} />
      </div>
      <div className="lg:hidden">
        {(() => {
          const mobileCar = mobileDeckCar === 1 ? playerCar1 : playerCar2;
          return <LiveDriverDeck car={mobileCar} totalLaps={live.totalLaps} circuit={circuit} activeSeries={activeSeries} wearMultiplier={career.tuning.tyre_wear_multiplier} driverObj={career.drivers.find((d) => d.id === mobileCar.driverId)} teamObj={career.teams.find((t) => t.id === mobileCar.teamId)} onMutateCar={onMutateCar} />;
        })()}
      </div>
    </div>
  );
};
