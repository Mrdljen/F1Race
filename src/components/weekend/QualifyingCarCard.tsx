import React from 'react';
import { TYRE_SPECS } from '../../physics';
import { Driver, LiveCarState, QualifyingCarState, QualifyingSessionState, RaceWeekendState, TyreSet } from '../../types';
import { formatLapTime } from '../../ui';

interface QualifyingCarCardProps {
  slot: 1 | 2;
  stage: 'Q1' | 'Q2' | 'Q3';
  cutoffPos: number;
  driver?: Driver;
  row?: RaceWeekendState['qualifyingResults'][number];
  qCar?: QualifyingCarState;
  tyrePool: TyreSet[];
  selectedSetId?: string;
  runs: number;
  risk: 'SAFE' | 'BALANCED' | 'MAXIMUM';
  bestStageTime: number | null;
  overallBestTime: number | null;
  onSetRisk: (r: 'SAFE' | 'BALANCED' | 'MAXIMUM') => void;
  onSetTyreSet: (setId: string) => void;
  onSendTrack: (slot: 1 | 2, tyreSetId?: string) => void;
  onInstantAttempt: (slot: 1 | 2) => void;
}

export const QualifyingCarCard: React.FC<QualifyingCarCardProps> = ({
  slot,
  stage,
  cutoffPos,
  driver,
  row,
  qCar,
  tyrePool,
  selectedSetId,
  runs,
  risk,
  bestStageTime,
  overallBestTime,
  onSetRisk,
  onSetTyreSet,
  onSendTrack,
  onInstantAttempt,
}) => {
  const isOut = Boolean(row?.eliminatedIn);
  const trackPhase = qCar?.phase ?? 'GARAGE';
  const isOnTrack = trackPhase === 'OUT_LAP' || trackPhase === 'FLYING_LAP' || trackPhase === 'IN_LAP';
  const currentSetId = selectedSetId ?? tyrePool[0]?.id ?? '';

  return (
    <section className="border border-[#232B3A] bg-[#141923] p-3.5 space-y-2.5 text-xs">
      <div className="flex items-center justify-between border-b border-[#232B3A] pb-2">
        <div>
          <div className="font-display text-base font-bold text-[#F4F6F9]">
            Car {slot} · {driver?.name} ({driver?.code})
          </div>
          <div className="text-[#8E9BAE] font-mono-tabular flex flex-wrap items-center gap-2">
            <span>
              {isOut
                ? `Out in ${row?.eliminatedIn} (Best ${formatLapTime(overallBestTime)})`
                : `${stage}: ${formatLapTime(bestStageTime)} · Best: ${formatLapTime(overallBestTime)} · Runs: ${runs}`}
            </span>
            {!isOut && (
              <span
                className={`px-1.5 py-0.5 text-[10px] font-bold ${
                  trackPhase === 'FLYING_LAP'
                    ? 'bg-[#00E5FF]/20 text-[#00E5FF]'
                    : trackPhase === 'OUT_LAP'
                      ? 'bg-[#FFB800]/20 text-[#FFB800]'
                      : trackPhase === 'IN_LAP'
                        ? 'bg-[#00D26A]/20 text-[#00D26A]'
                        : 'bg-[#0B0E14] text-[#8E9BAE]'
                }`}
              >
                {trackPhase.replace('_', ' ')}
                {trackPhase === 'OUT_LAP' ? ` (${Math.round(qCar?.warmupTempPct ?? 75)}°)` : ''}
              </span>
            )}
          </div>
        </div>
        {!isOut && row && (
          <span
            className={`font-mono-tabular font-bold text-sm ${
              row.gridPosition <= cutoffPos || stage === 'Q3' ? 'text-[#00D26A]' : 'text-[#FF2E4C]'
            }`}
          >
            P{row.gridPosition}
          </span>
        )}
      </div>

      {isOut ? (
        <div className="border border-[#232B3A] bg-[#0B0E14] p-2.5 text-[#8E9BAE]">
          Driver knocked out in {row?.eliminatedIn}. Parked in Parc Fermé.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
          <label className="block">
            <span className="text-[11px] text-[#8E9BAE]">Available Tyre Set</span>
            <select
              value={currentSetId}
              disabled={isOnTrack}
              onChange={(e) => onSetTyreSet(e.target.value)}
              aria-label={`Car ${slot} Qualifying Tyre Set`}
              className="mt-1 w-full border border-[#232B3A] bg-[#0B0E14] px-2 py-1.5 text-xs text-[#F4F6F9] disabled:opacity-50"
            >
              {tyrePool.map((ts) => (
                <option key={ts.id} value={ts.id} disabled={ts.conditionPct < 15}>
                  {ts.id.replace('_', '#')} {TYRE_SPECS[ts.compound].label} · {Math.round(ts.conditionPct)}%
                  {ts.usedInSession ? ` (${ts.usedInSession})` : ' (New)'}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-[11px] text-[#8E9BAE]">Push Mode</span>
            <select
              value={risk}
              disabled={isOnTrack}
              onChange={(e) => onSetRisk(e.target.value as 'SAFE' | 'BALANCED' | 'MAXIMUM')}
              className="mt-1 w-full border border-[#232B3A] bg-[#0B0E14] px-2 py-1.5 text-xs text-[#F4F6F9] disabled:opacity-50"
            >
              <option value="SAFE">Safe Banker</option>
              <option value="BALANCED">Balanced</option>
              <option value="MAXIMUM">Max Attack</option>
            </select>
          </label>
          <div className="flex gap-1">
            <button
              type="button"
              disabled={isOnTrack}
              onClick={() => onSendTrack(slot, currentSetId)}
              className="flex-1 min-h-[34px] bg-[#00E5FF] px-2 py-1.5 text-[11px] font-bold text-[#0B0E14] hover:bg-[#33ECFF] disabled:opacity-45"
            >
              {isOnTrack ? 'On Track' : 'Send Out'}
            </button>
            <button
              type="button"
              onClick={() => onInstantAttempt(slot)}
              title="Run immediate simulated lap on selected tyre set without waiting for Out-Lap"
              className="min-h-[34px] border border-[#232B3A] bg-[#0B0E14] px-2 py-1.5 text-[11px] text-[#CBD5E1] hover:border-[#00E5FF]"
            >
              Instant
            </button>
          </div>
        </div>
      )}
    </section>
  );
};

export function mapQualifyingTrackCars(
  qSession: QualifyingSessionState,
  qualifyingResults: RaceWeekendState['qualifyingResults']
): LiveCarState[] {
  return (qSession.cars ?? [])
    .filter((c) => c.phase === 'OUT_LAP' || c.phase === 'FLYING_LAP' || c.phase === 'IN_LAP')
    .map((c, i) => {
      const resPos = qualifyingResults.find((r) => r.driverId === c.driverId)?.gridPosition ?? i + 1;
      return {
        carId: c.driverId, teamId: c.teamId, teamCode: c.teamCode, teamColor: c.teamColor,
        driverId: c.driverId, driverCode: c.driverCode, driverName: c.driverName,
        driverNumber: i + 1, carSlot: c.carSlot ?? 1, isPlayer: c.isPlayer,
        gridPosition: resPos, position: resPos, lap: 1,
        splineProgress: c.splineProgress, totalDistance: c.splineProgress,
        speedKph: c.phase === 'FLYING_LAP' ? 295 : 220, currentSectorTimes: [null, null, null],
        gapToLeaderSec: 0, intervalSec: 0, lastLapTimeSec: null, bestLapTimeSec: null,
        tyreCompound: c.tyreCompound, tyreWearPct: 100, tyreSurfaceTempC: 90, tyreCarcassTempC: 90,
        fuelRemainingKg: 10, fuelTargetDeltaLaps: 1, ersChargePct: 100, ersDeployedThisLapMj: 0, ersHarvestedThisLapMj: 0,
        paceMode: 'ATTACK', fuelMode: 'PUSH', ersMode: 'DEPLOY',
        drsActive: c.phase === 'FLYING_LAP', inDrsRange: false, dirtyAirLossPct: 0,
        confidenceLabel: 'PEAK', battleAssist: false, inPitLane: false, pitTimerSec: 0, pitStops: 0,
        pitPlannedLap: null, pitRequestedCompound: c.tyreCompound, pitWallAiEnabled: false,
        orders: { holdPosition: false, dontFightTeammate: false, cleanAir: false, defendAlways: false },
        penaltySeconds: 0, stintHistory: [], lapTimesHistory: [], status: 'RACING',
      };
    });
}
