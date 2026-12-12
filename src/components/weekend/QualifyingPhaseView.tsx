import React, { useState } from 'react';
import { Clock, Pause, Play } from 'lucide-react';
import { computeQualifyingCleanAir } from '../../physics';
import { Circuit, Driver, QualifyingSessionState, RaceWeekendState } from '../../types';
import { formatQualiClock } from '../../ui';
import { TrackCanvas } from '../TrackCanvas';
import { mapQualifyingTrackCars, QualifyingCarCard } from './QualifyingCarCard';
import { QualifyingResultsPanel } from './QualifyingResultsPanel';

interface QualifyingPhaseViewProps {
  weekend: RaceWeekendState;
  qSession: QualifyingSessionState;
  circuit: Circuit;
  activeSeries: 'GP2' | 'GP1';
  reducedMotion: boolean;
  car1Driver?: Driver;
  car2Driver?: Driver;
  onUpdateWeekend: (updater: (prev: RaceWeekendState) => RaceWeekendState) => void;
  onSendQualifyingCarOut: (carSlot: 1 | 2 | 'BOTH', tyreSetId?: string) => string | null;
  onRunQualifyingAttempt: (options: { runCar1?: boolean; runCar2?: boolean; runAi?: boolean }) => void;
  onAdvanceQualifyingStage: () => void;
  onRunQualifying: (riskDial: 'SAFE' | 'BALANCED' | 'MAXIMUM') => void;
}

export const QualifyingPhaseView: React.FC<QualifyingPhaseViewProps> = ({
  weekend,
  qSession,
  circuit,
  activeSeries,
  reducedMotion,
  car1Driver,
  car2Driver,
  onUpdateWeekend,
  onSendQualifyingCarOut,
  onRunQualifyingAttempt,
  onAdvanceQualifyingStage,
  onRunQualifying,
}) => {
  const [qualiError, setQualiError] = useState<string | null>(null);
  const stage = qSession.stage as 'Q1' | 'Q2' | 'Q3';
  const c1Row = weekend.qualifyingResults.find((r) => r.driverId === car1Driver?.id);
  const c2Row = weekend.qualifyingResults.find((r) => r.driverId === car2Driver?.id);
  const cutoffPos = stage === 'Q1' ? Math.min(15, Math.max(10, weekend.qualifyingResults.length - 5)) : stage === 'Q2' ? 10 : 1;
  const cleanAirInfo = computeQualifyingCleanAir(qSession);

  const updateQualOption = (fn: (qs: QualifyingSessionState) => void) => {
    onUpdateWeekend((prev) => {
      if (!prev.qualifyingSession) return prev;
      const copy: QualifyingSessionState = {
        ...prev.qualifyingSession,
        log: [...prev.qualifyingSession.log],
        lapHistory: [...(prev.qualifyingSession.lapHistory ?? [])],
        aiSimulatedStages: [...prev.qualifyingSession.aiSimulatedStages],
        cars: prev.qualifyingSession.cars.map((c) => ({ ...c })),
      };
      fn(copy);
      return { ...prev, qualifyingSession: copy };
    });
  };

  const getStageTime = (row: (typeof weekend.qualifyingResults)[number] | undefined) =>
    !row ? null : stage === 'Q1' ? row.q1Time : stage === 'Q2' ? row.q2Time : row.q3Time;

  const getRowOverallBest = (row: (typeof weekend.qualifyingResults)[number] | undefined) => {
    if (!row) return null;
    const times = [row.bestQualiTime, row.q1Time, row.q2Time, row.q3Time].filter((t): t is number => t != null);
    return times.length > 0 ? Math.min(...times) : null;
  };

  const handleSendTrack = (slot: 1 | 2, tyreSetId?: string) => {
    setQualiError(onSendQualifyingCarOut(slot, tyreSetId));
  };

  const qualiTrackCars = mapQualifyingTrackCars(qSession, weekend.qualifyingResults);

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6 space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#232B3A] pb-4">
        <div>
          <div className="text-xs font-mono-tabular text-[#00E5FF]">
            {activeSeries === 'GP2' ? 'Formula 2' : 'Formula 1'} · Live Timed Knockout Qualifying · Evolution -{qSession.trackEvolutionSec.toFixed(2)}s
          </div>
          <div className="flex items-center gap-3 mt-0.5">
            <h1 className="font-display text-3xl font-bold">
              {stage} — {stage === 'Q1' ? `Top ${cutoffPos} → Q2` : stage === 'Q2' ? 'Top 10 → Q3' : 'Pole Shootout'}
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 border px-3 py-1 font-mono-tabular text-lg font-bold ${
                qSession.clockRemainingSec <= 120
                  ? 'border-[#FF2E4C] bg-[#FF2E4C]/15 text-[#FF2E4C]'
                  : 'border-[#00E5FF]/50 bg-[#0B0E14] text-[#F4F6F9]'
              }`}
              data-testid="quali-clock"
            >
              <Clock className="h-4 w-4 text-[#00E5FF]" aria-hidden="true" />
              {formatQualiClock(qSession.clockRemainingSec)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => updateQualOption((q) => (q.isRunning = !q.isRunning))}
            className="min-h-[38px] border border-[#232B3A] bg-[#141923] px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5"
          >
            {qSession.isRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 text-[#00D26A]" />}
            <span>{qSession.isRunning ? 'Pause Clock' : 'Resume Clock'}</span>
          </button>

          <div className="flex border border-[#232B3A] bg-[#141923]">
            {([1, 2, 4, 8, 16] as const).map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => updateQualOption((q) => (q.speedMultiplier = spd))}
                className={`min-h-[38px] px-2 font-mono-tabular text-xs font-semibold ${
                  qSession.speedMultiplier === spd ? 'bg-[#00E5FF] text-[#0B0E14]' : 'text-[#8E9BAE]'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onRunQualifying('BALANCED')}
            className="min-h-[38px] border border-[#232B3A] bg-[#141923] px-3 py-1.5 text-xs font-semibold text-[#CBD5E1] hover:border-[#00E5FF]"
          >
            Quick Sim All
          </button>

          <button
            type="button"
            onClick={onAdvanceQualifyingStage}
            className="min-h-[38px] bg-[#00D26A] px-4 py-1.5 text-xs sm:text-sm font-bold text-[#0B0E14] hover:bg-[#00E575]"
          >
            {stage === 'Q1' ? 'End Q1 → Q2' : stage === 'Q2' ? 'End Q2 → Q3' : 'Finish Qualifying → Strategy'}
          </button>
        </div>
      </div>

      <div className="border border-[#232B3A] bg-[#141923] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <span className="font-semibold text-[#F4F6F9]">Pit Exit Traffic Window:</span>
          <span
            className={`font-mono-tabular font-bold px-2 py-0.5 border ${
              cleanAirInfo.releaseCleanAirPct >= 80
                ? 'border-[#00D26A]/60 bg-[#00D26A]/10 text-[#00D26A]'
                : cleanAirInfo.releaseCleanAirPct >= 50
                  ? 'border-[#FFB800]/60 bg-[#FFB800]/10 text-[#FFB800]'
                  : 'border-[#FF2E4C]/60 bg-[#FF2E4C]/10 text-[#FF2E4C]'
            }`}
          >
            {cleanAirInfo.releaseCleanAirPct}% — {cleanAirInfo.statusLabel}
          </span>
          <span className="text-[#8E9BAE] font-mono-tabular">
            {cleanAirInfo.carsOnTrack} cars on track (Warm-Up Out-Lap → Flying Lap → Cool-Down In-Lap)
          </span>
        </div>
        <div className="flex items-center gap-2">
          {qualiError && <span className="text-[#FF2E4C] font-semibold">{qualiError}</span>}
          <button
            type="button"
            onClick={() => setQualiError(onSendQualifyingCarOut('BOTH'))}
            className="min-h-[34px] bg-[#00E5FF] px-3.5 py-1 text-xs font-bold text-[#0B0E14] hover:bg-[#33ECFF]"
          >
            Send Both Out (Live Track)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-5 space-y-3">
          <QualifyingCarCard
            slot={1}
            stage={stage}
            cutoffPos={cutoffPos}
            driver={car1Driver}
            row={c1Row}
            qCar={qSession.cars.find((c) => c.isPlayer && c.carSlot === 1)}
            tyrePool={weekend.car1Tyres}
            selectedSetId={qSession.tyreSetIdCar1}
            runs={qSession.car1RunsInStage}
            risk={qSession.riskCar1}
            bestStageTime={getStageTime(c1Row)}
            overallBestTime={getRowOverallBest(c1Row)}
            onSetRisk={(r) => updateQualOption((q) => (q.riskCar1 = r))}
            onSetTyreSet={(setId) =>
              updateQualOption((q) => {
                q.tyreSetIdCar1 = setId;
                const found = weekend.car1Tyres.find((s) => s.id === setId);
                if (found) q.compoundCar1 = found.compound;
              })
            }
            onSendTrack={handleSendTrack}
            onInstantAttempt={() => onRunQualifyingAttempt({ runCar1: true, runAi: true })}
          />
          <QualifyingCarCard
            slot={2}
            stage={stage}
            cutoffPos={cutoffPos}
            driver={car2Driver}
            row={c2Row}
            qCar={qSession.cars.find((c) => c.isPlayer && c.carSlot === 2)}
            tyrePool={weekend.car2Tyres}
            selectedSetId={qSession.tyreSetIdCar2}
            runs={qSession.car2RunsInStage}
            risk={qSession.riskCar2}
            bestStageTime={getStageTime(c2Row)}
            overallBestTime={getRowOverallBest(c2Row)}
            onSetRisk={(r) => updateQualOption((q) => (q.riskCar2 = r))}
            onSetTyreSet={(setId) =>
              updateQualOption((q) => {
                q.tyreSetIdCar2 = setId;
                const found = weekend.car2Tyres.find((s) => s.id === setId);
                if (found) q.compoundCar2 = found.compound;
              })
            }
            onSendTrack={handleSendTrack}
            onInstantAttempt={() => onRunQualifyingAttempt({ runCar2: true, runAi: true })}
          />
        </div>

        <section className="lg:col-span-7 border border-[#232B3A] bg-[#0B0E14] h-[290px] lg:h-auto min-h-[290px] relative">
          <TrackCanvas
            circuit={circuit}
            cars={qualiTrackCars}
            flagState="GREEN"
            waterDepthMm={weekend.trackWaterDepthMm}
            gripLevel={weekend.trackGripLevel}
            renderMode="2D_TACTICAL"
            cameraTargetCarId={null}
            reducedMotion={reducedMotion}
            sessionType="QUALIFYING"
          />
          <div className="pointer-events-none absolute top-2 left-2 bg-[#0B0E14]/85 border border-[#232B3A] px-2.5 py-1 text-[11px] font-mono-tabular text-[#CBD5E1]">
            {stage} Live Circuit · Cyan Wing = Flying Lap · {qualiTrackCars.length} Active on Asphalt
          </div>
        </section>
      </div>

      <QualifyingResultsPanel
        stage={stage}
        cutoffPos={cutoffPos}
        weekend={weekend}
        qSession={qSession}
        getRowOverallBest={getRowOverallBest}
      />
    </div>
  );
};
