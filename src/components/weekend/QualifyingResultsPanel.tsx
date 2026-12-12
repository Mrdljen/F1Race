import React from 'react';
import { TYRE_SPECS } from '../../physics';
import { QualifyingSessionState, RaceWeekendState } from '../../types';
import { formatLapTime } from '../../ui';

interface QualifyingResultsPanelProps {
  stage: 'Q1' | 'Q2' | 'Q3';
  cutoffPos: number;
  weekend: RaceWeekendState;
  qSession: QualifyingSessionState;
  getRowOverallBest: (row: RaceWeekendState['qualifyingResults'][number] | undefined) => number | null;
}

export const QualifyingResultsPanel: React.FC<QualifyingResultsPanelProps> = ({
  stage,
  cutoffPos,
  weekend,
  qSession,
  getRowOverallBest,
}) => (
  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
    <section className="lg:col-span-7 border border-[#232B3A] bg-[#141923]">
      <div className="border-b border-[#232B3A] px-5 py-3 flex items-center justify-between">
        <h2 className="font-display text-xl font-semibold">{stage} Live Classification</h2>
        <span className="text-xs text-[#8E9BAE]">
          {stage === 'Q1' ? `Knockout Line: P${cutoffPos}` : stage === 'Q2' ? 'Knockout Line: P10' : 'Top 10 Grid Order'}
        </span>
      </div>
      <div className="divide-y divide-[#232B3A] max-h-[360px] overflow-y-auto text-xs">
        {weekend.qualifyingResults.map((r, idx) => {
          const pos = idx + 1;
          const isDropZone = (stage === 'Q1' && pos > cutoffPos) || (stage === 'Q2' && pos > 10 && !r.eliminatedIn);
          const activeOnTrack = qSession.cars.find(
            (c) => c.driverId === r.driverId && c.phase !== 'GARAGE' && c.phase !== 'ELIMINATED'
          );
          const overallBest = getRowOverallBest(r);
          return (
            <div
              key={r.driverId}
              className={`px-4 py-2 flex items-center justify-between gap-2 ${
                r.isPlayer ? 'bg-[#00E5FF]/10' : ''
              } ${pos === cutoffPos && stage !== 'Q3' ? 'border-b-2 border-[#FF2E4C]' : ''}`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className={`font-mono-tabular font-bold w-6 ${isDropZone || r.eliminatedIn ? 'text-[#FF2E4C]' : 'text-[#8E9BAE]'}`}>
                  P{pos}
                </span>
                <span className="h-4 w-1.5 shrink-0" style={{ backgroundColor: r.teamColor }} />
                <span className="font-semibold text-[#F4F6F9] truncate">{r.driverName} ({r.driverCode})</span>
                {activeOnTrack && (
                  <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 bg-[#00E5FF]/15 text-[#00E5FF]">
                    {activeOnTrack.phase.replace('_', ' ')}
                  </span>
                )}
              </div>
              <div className="font-mono-tabular flex items-center gap-2.5 text-[#CBD5E1] shrink-0">
                <span className="text-[#8E9BAE]">Q1 {formatLapTime(r.q1Time)}</span>
                <span className="text-[#8E9BAE]">Q2 {formatLapTime(r.q2Time)}</span>
                <span className="text-[#00D26A] font-semibold" title="Fastest lap across Q1/Q2/Q3">
                  ★ {formatLapTime(overallBest)}
                </span>
                <span className="font-bold text-[#F4F6F9] w-14 text-right">
                  {r.eliminatedIn ? r.eliminatedIn : stage === 'Q3' ? formatLapTime(r.q3Time) : ''}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>

    <section className="lg:col-span-5 border border-[#232B3A] bg-[#141923] p-4 space-y-3 text-xs">
      <div className="flex items-center justify-between border-b border-[#232B3A] pb-2">
        <h2 className="font-display text-lg font-semibold">Your Qualifying Laps ({(qSession.lapHistory ?? []).length})</h2>
        <span className="text-[11px] text-[#00D26A] font-mono-tabular">Fastest lap counts for Grid</span>
      </div>
      <div className="space-y-1.5 max-h-[210px] overflow-y-auto" data-testid="quali-lap-history">
        {(qSession.lapHistory ?? []).length === 0 ? (
          <div className="border border-[#232B3A] bg-[#0B0E14] p-3 text-[#8E9BAE]">
            No timed player laps recorded yet. Dispatch Car 1 or Car 2 above.
          </div>
        ) : (
          (qSession.lapHistory ?? []).map((rec) => {
            const rowBest = getRowOverallBest(weekend.qualifyingResults.find((r) => r.driverId === rec.driverId));
            const isFastestForDriver = rowBest !== null && Math.abs(rec.lapTimeSec - rowBest) < 0.0005;
            return (
              <div
                key={rec.id}
                className={`border px-2.5 py-2 flex items-center justify-between gap-2 ${
                  isFastestForDriver ? 'border-[#00D26A]/60 bg-[#00D26A]/5' : 'border-[#232B3A] bg-[#0B0E14]'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 font-semibold text-[#F4F6F9]">
                    <span className="font-mono-tabular text-[#00E5FF]">{rec.stage}</span>
                    <span>{rec.driverCode}</span>
                    <span className="font-mono-tabular" style={{ color: TYRE_SPECS[rec.compound].color }}>
                      {rec.tyreSetId.replace('_', '#')} ({rec.startWearPct}→{rec.endWearPct}%)
                    </span>
                    {isFastestForDriver && <span className="bg-[#00D26A]/20 text-[#00D26A] px-1.5 py-0.5 text-[10px] font-bold">★ FASTEST</span>}
                  </div>
                  <div className="text-[10px] text-[#8E9BAE]">
                    {rec.risk} · {rec.cleanAir ? 'Clean Air' : `Traffic -${rec.trafficLossSec.toFixed(2)}s`}
                  </div>
                </div>
                <span className="font-mono-tabular font-bold text-sm text-[#F4F6F9] shrink-0">{formatLapTime(rec.lapTimeSec)}</span>
              </div>
            );
          })
        )}
      </div>

      <h3 className="font-display text-sm font-semibold border-t border-[#232B3A] pt-2 text-[#8E9BAE]">Pit Wall Radio &amp; Events</h3>
      <div className="space-y-1.5 max-h-[120px] overflow-y-auto">
        {qSession.log.map((entry, idx) => (
          <div key={idx} className="border border-[#232B3A] bg-[#0B0E14] px-2.5 py-1.5 text-[11px] text-[#CBD5E1]">{entry}</div>
        ))}
      </div>
    </section>
  </div>
);
