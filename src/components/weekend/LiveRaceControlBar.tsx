import React from 'react';
import { FastForward, Pause, Play, Video } from 'lucide-react';
import { Circuit, LiveCarState, RaceWeekendState } from '../../types';

interface LiveRaceControlBarProps {
  live: NonNullable<RaceWeekendState['liveRace']>;
  weekend: RaceWeekendState;
  circuit: Circuit;
  playerCar1: LiveCarState;
  playerCar2: LiveCarState;
  hasPendingPrompt: boolean;
  cameraMode: 'TV_DIRECTOR' | 'OVERVIEW' | 'CAR_1' | 'CAR_2';
  onSetCameraMode: (mode: 'TV_DIRECTOR' | 'OVERVIEW' | 'CAR_1' | 'CAR_2') => void;
  onUpdateLive: (updater: (lr: NonNullable<RaceWeekendState['liveRace']>) => NonNullable<RaceWeekendState['liveRace']>) => void;
  onSimToFinish: () => void;
}

export const LiveRaceControlBar: React.FC<LiveRaceControlBarProps> = ({
  live,
  weekend,
  circuit,
  playerCar1,
  playerCar2,
  hasPendingPrompt,
  cameraMode,
  onSetCameraMode,
  onUpdateLive,
  onSimToFinish,
}) => (
  <>
    {!live.isRunning && !hasPendingPrompt && (
      <div className="border border-[#FFB800] bg-[#FFB800]/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <span className="font-semibold text-[#FFB800]">
          {live.simTimeSec === 0
            ? 'RACE PAUSED ON GRID — Set opening Tyre Pace, Fuel Mode, and ERS for both cars below, then press Resume to start.'
            : 'RACE PAUSED — Adjust strategy or pit calls, then press Resume.'}
        </span>
        <button
          type="button"
          onClick={() => onUpdateLive((lr) => ({ ...lr, isRunning: true }))}
          className="min-h-[34px] bg-[#00D26A] px-4 py-1 font-bold text-[#0B0E14] hover:bg-[#00E575] flex items-center gap-1.5"
        >
          <Play className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{live.simTimeSec === 0 ? 'Start Race / Resume' : 'Resume Race'}</span>
        </button>
      </div>
    )}

    <div className="border border-[#232B3A] bg-[#141923] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-4">
        <span className="font-display text-lg sm:text-xl font-bold text-[#F4F6F9]">
          {live.isFormationLap ? 'FORMATION LAP' : `LAP ${live.currentLap} / ${live.totalLaps}`}
        </span>
        <span
          className={`px-2.5 py-0.5 text-xs font-bold font-mono-tabular ${
            live.flagState === 'GREEN'
              ? 'bg-[#00D26A]/20 text-[#00D26A]'
              : live.flagState === 'RED_FLAG'
                ? 'bg-[#FF2E4C]/20 text-[#FF2E4C]'
                : 'bg-[#FFB800]/20 text-[#FFB800]'
          }`}
        >
          {live.flagState.replace('_', ' ')}
        </span>
        <span className="hidden md:inline text-xs text-[#8E9BAE]">
          {circuit.name} · {weekend.weatherCondition} ({weekend.trackWaterDepthMm.toFixed(1)}mm) · Grip {Math.round(weekend.trackGripLevel * 100)}%
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onUpdateLive((lr) => ({ ...lr, isRunning: !lr.isRunning }))}
          aria-label={live.isRunning ? 'Pause Race' : 'Resume Race'}
          className="min-h-[36px] border border-[#232B3A] bg-[#0B0E14] px-3 py-1 text-xs font-semibold flex items-center gap-1.5"
        >
          {live.isRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 text-[#00D26A]" />}
          <span>{live.isRunning ? 'Pause' : 'Resume'}</span>
        </button>

        <div className="flex border border-[#232B3A] bg-[#0B0E14]">
          {([1, 2, 4, 8, 16] as const).map((spd) => (
            <button
              key={spd}
              type="button"
              onClick={() => onUpdateLive((lr) => ({ ...lr, speedMultiplier: spd }))}
              className={`min-h-[36px] px-2 font-mono-tabular text-xs font-semibold ${
                live.speedMultiplier === spd ? 'bg-[#00E5FF] text-[#0B0E14]' : 'text-[#8E9BAE]'
              }`}
            >
              {spd}x
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() =>
            onUpdateLive((lr) => ({
              ...lr,
              renderMode: lr.renderMode === '3D_BROADCAST' ? '2D_TACTICAL' : '3D_BROADCAST',
            }))
          }
          className="min-h-[36px] border border-[#232B3A] bg-[#0B0E14] px-3 py-1 text-xs font-semibold flex items-center gap-1.5"
        >
          <Video className="h-3.5 w-3.5 text-[#00E5FF]" aria-hidden="true" />
          <span>{live.renderMode === '3D_BROADCAST' ? '3D Broadcast' : '2D Tactical'}</span>
        </button>

        <select
          value={cameraMode}
          onChange={(e) => onSetCameraMode(e.target.value as typeof cameraMode)}
          aria-label="Camera Focus"
          className="min-h-[36px] border border-[#232B3A] bg-[#0B0E14] px-2.5 py-1 text-xs text-[#F4F6F9]"
        >
          <option value="OVERVIEW">Track Overview</option>
          <option value="TV_DIRECTOR">TV Broadcast Director</option>
          <option value="CAR_1">Follow {playerCar1.driverCode}</option>
          <option value="CAR_2">Follow {playerCar2.driverCode}</option>
        </select>

        <button
          type="button"
          onClick={onSimToFinish}
          className="min-h-[36px] bg-[#00E5FF] px-3 py-1 text-xs font-bold text-[#0B0E14] flex items-center gap-1 whitespace-nowrap"
        >
          <FastForward className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Sim to Finish</span>
        </button>
      </div>
    </div>
  </>
);
