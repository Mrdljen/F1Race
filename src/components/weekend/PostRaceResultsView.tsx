import React from 'react';
import { TYRE_SPECS } from '../../physics';
import { Circuit, RaceWeekendState } from '../../types';
import { formatLapTime, formatRaceDuration } from '../../ui';

interface PostRaceResultsViewProps {
  weekend: RaceWeekendState;
  circuit: Circuit;
  onFinalizeWeekend: () => void;
}

export const PostRaceResultsView: React.FC<PostRaceResultsViewProps> = ({
  weekend,
  circuit,
  onFinalizeWeekend,
}) => {
  const finalCars = [...(weekend.liveRace?.cars ?? [])].sort((a, b) => a.position - b.position);
  const playerResults = finalCars.filter((c) => c.isPlayer);
  const winnerTimeSec = finalCars[0]?.raceTotalTimeSec ?? 0;

  return (
    <div className="mx-auto max-w-[1400px] p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#232B3A] pb-4">
        <div>
          <div className="text-xs text-[#00D26A] font-semibold">GPRO Post-Race Telemetry &amp; Official Classification</div>
          <h1 className="font-display text-3xl font-bold">{circuit.name} — Official Race Analysis</h1>
        </div>
        <button
          type="button"
          onClick={onFinalizeWeekend}
          className="min-h-[44px] bg-[#00D26A] px-6 py-2.5 text-sm font-bold text-[#0B0E14] hover:bg-[#00E575]"
        >
          Complete Weekend &amp; Return to HQ
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {playerResults.map((pr) => {
          const avgLapSec = pr.raceTotalTimeSec && pr.lap > 0 ? pr.raceTotalTimeSec / Math.max(1, pr.lap) : null;
          const blockedList = Object.entries(pr.blockedByMap ?? {}).sort((a, b) => b[1] - a[1]).slice(0, 3);
          const posDelta = pr.gridPosition - pr.position;

          return (
            <section key={pr.carId} className="border border-[#232B3A] bg-[#141923] p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-[#232B3A] pb-2">
                <div>
                  <div className="font-display text-xl font-bold text-[#F4F6F9]">
                    P{pr.position} · {pr.driverName} ({pr.driverCode})
                  </div>
                  <div className="text-[#8E9BAE]">
                    Grid P{pr.gridPosition} · Delta:{' '}
                    <strong className={posDelta >= 0 ? 'text-[#00D26A]' : 'text-[#FF2E4C]'}>{posDelta >= 0 ? `+${posDelta}` : posDelta}</strong>{' '}
                    · Total Time:{' '}
                    <strong className="font-mono-tabular text-[#F4F6F9]">
                      {pr.status === 'DNF' ? `DNF (${pr.dnfReason ?? 'Ret'})` : pr.raceTotalTimeSec ? formatRaceDuration(pr.raceTotalTimeSec) : '—'}
                    </strong>
                  </div>
                </div>
                <span className="font-mono-tabular font-bold text-sm text-[#00E5FF]">{pr.overtakesMade?.length ?? 0} Passes</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="border border-[#232B3A] bg-[#0B0E14] p-2">
                  <div className="text-[10px] text-[#8E9BAE]">Best Lap</div>
                  <div className="font-mono-tabular font-bold text-[#F4F6F9]">{formatLapTime(pr.bestLapTimeSec)}</div>
                </div>
                <div className="border border-[#232B3A] bg-[#0B0E14] p-2">
                  <div className="text-[10px] text-[#8E9BAE]">Avg Lap</div>
                  <div className="font-mono-tabular font-bold text-[#CBD5E1]">{formatLapTime(avgLapSec)}</div>
                </div>
                <div className="border border-[#232B3A] bg-[#0B0E14] p-2">
                  <div className="text-[10px] text-[#8E9BAE]">Total Pit Loss</div>
                  <div className="font-mono-tabular font-bold text-[#FFB800]">-{Number(pr.timeLostPitTotalSec ?? 0).toFixed(1)}s ({pr.pitStops})</div>
                </div>
                <div className="border border-[#232B3A] bg-[#0B0E14] p-2">
                  <div className="text-[10px] text-[#8E9BAE]">Dirty Air Loss</div>
                  <div className="font-mono-tabular font-bold text-[#FF2E4C]">-{Number(pr.timeLostDirtyAirSec ?? 0).toFixed(1)}s ({pr.blockedEventsCount ?? 0}x)</div>
                </div>
              </div>

              <div className="border border-[#232B3A] bg-[#0B0E14] p-2.5 space-y-1">
                <div className="font-semibold text-[#8E9BAE]">Pit Stop Log (Pit Lane + Crew Box Loss):</div>
                {(!pr.pitStopDetails || pr.pitStopDetails.length === 0) ? (
                  <div className="text-[#CBD5E1]">No pit stops executed (Fuel Left: {pr.fuelRemainingKg.toFixed(1)} kg).</div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {pr.pitStopDetails.map((ps, idx) => (
                      <span key={idx} className="font-mono-tabular border border-[#232B3A] bg-[#141923] px-2 py-1 text-[#CBD5E1]">
                        L{ps.lap}: {TYRE_SPECS[ps.fromCompound].short}→{TYRE_SPECS[ps.toCompound].short} (-{ps.pitLossSec.toFixed(1)}s, Box {ps.stationarySec.toFixed(1)}s)
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="border border-[#232B3A] bg-[#0B0E14] p-2.5 space-y-1">
                  <div className="font-semibold text-[#00D26A]">Completed Overtakes ({pr.overtakesMade?.length ?? 0}):</div>
                  {(!pr.overtakesMade || pr.overtakesMade.length === 0) ? (
                    <div className="text-[#8E9BAE]">No on-track passes recorded</div>
                  ) : (
                    <div className="text-[#CBD5E1] font-mono-tabular">
                      {pr.overtakesMade.slice(0, 6).map((ov) => `L${ov.lap} vs ${ov.opponentCode} (P${ov.newPosition})`).join(' · ')}
                    </div>
                  )}
                </div>

                <div className="border border-[#232B3A] bg-[#0B0E14] p-2.5 space-y-1">
                  <div className="font-semibold text-[#FFB800]">Blocked / Held Up By:</div>
                  {blockedList.length === 0 ? (
                    <div className="text-[#8E9BAE]">Clean air running throughout race</div>
                  ) : (
                    <div className="text-[#CBD5E1] font-mono-tabular">
                      {blockedList.map(([code, cnt]) => `${code} (${cnt} sectors)`).join(' · ')}
                    </div>
                  )}
                </div>
              </div>
            </section>
          );
        })}
      </div>

      <section className="border border-[#232B3A] bg-[#141923] overflow-x-auto">
        <div className="border-b border-[#232B3A] px-4 py-3 flex items-center justify-between text-xs">
          <h2 className="font-display text-xl font-semibold text-[#F4F6F9]">Full Race Classification &amp; Pit Strategy Table</h2>
          <span className="text-[#8E9BAE]">Telemetry Knowledge +12% ({circuit.name})</span>
        </div>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#232B3A] bg-[#0B0E14] text-[#8E9BAE] font-semibold">
            <tr>
              <th className="px-3 py-2.5">Pos</th>
              <th className="px-3 py-2.5">Driver</th>
              <th className="px-3 py-2.5">Grid</th>
              <th className="px-3 py-2.5">Pit Stops &amp; Time Lost</th>
              <th className="px-3 py-2.5">Stints</th>
              <th className="px-3 py-2.5">Passes / Blk</th>
              <th className="px-3 py-2.5">Best Lap</th>
              <th className="px-3 py-2.5 text-right">Time / Gap</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#232B3A]">
            {finalCars.map((c) => {
              const delta = c.gridPosition - c.position;
              const pitSummary =
                c.pitStopDetails && c.pitStopDetails.length > 0
                  ? c.pitStopDetails.map((p) => `L${p.lap} (-${p.pitLossSec.toFixed(1)}s)`).join(', ')
                  : `${c.pitStops} stops`;

              return (
                <tr key={c.carId} className={c.isPlayer ? 'bg-[#00E5FF]/10' : ''}>
                  <td className="px-3 py-2 font-mono-tabular font-bold text-[#F4F6F9]">P{c.position}</td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-2">
                      <span className="h-3.5 w-1.5 shrink-0" style={{ backgroundColor: c.teamColor }} />
                      <span className="font-semibold text-[#F4F6F9]">{c.driverName}</span>
                      <span className="text-[#8E9BAE]">({c.teamCode})</span>
                    </div>
                  </td>
                  <td className="px-3 py-2 font-mono-tabular">
                    P{c.gridPosition} <span className={delta >= 0 ? 'text-[#00D26A]' : 'text-[#FF2E4C]'}>({delta >= 0 ? `+${delta}` : delta})</span>
                  </td>
                  <td className="px-3 py-2 font-mono-tabular text-[#CBD5E1]">{pitSummary}</td>
                  <td className="px-3 py-2 font-mono-tabular text-[#CBD5E1]">{c.stintHistory.map((s) => TYRE_SPECS[s.compound].short).join('→')}</td>
                  <td className="px-3 py-2 font-mono-tabular text-[#8E9BAE]">{c.overtakesMade?.length ?? 0} / {c.blockedEventsCount ?? 0}</td>
                  <td className="px-3 py-2 font-mono-tabular text-[#CBD5E1]">{formatLapTime(c.bestLapTimeSec)}</td>
                  <td className="px-3 py-2 font-mono-tabular text-right font-bold text-[#F4F6F9]">
                    {c.status === 'DNF' ? `DNF (${c.dnfReason ?? 'Ret'})` : c.position === 1 ? formatRaceDuration(winnerTimeSec) : `+${c.gapToLeaderSec.toFixed(1)}s`}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
};
