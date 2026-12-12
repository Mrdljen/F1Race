import { TYRE_SPECS } from './config';
import { PlannedStint, TyreCompound } from './types';

export function formatLapTime(sec: number | null): string {
  if (sec === null) return '—';
  const mins = Math.floor(sec / 60);
  const rem = (sec % 60).toFixed(3).padStart(6, '0');
  return `${mins}:${rem}`;
}

export function formatRaceDuration(sec: number): string {
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const rem = Math.round(sec % 60);
  if (hrs > 0) return `${hrs}h ${String(mins).padStart(2, '0')}m ${String(rem).padStart(2, '0')}s`;
  return `${mins}m ${String(rem).padStart(2, '0')}s`;
}

export function formatQualiClock(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function getTempLabel(carcassC: number, compound: TyreCompound): { text: string; colorClass: string } {
  const spec = TYRE_SPECS[compound];
  if (carcassC < spec.optimalMinC) return { text: 'Cold', colorClass: 'text-[#38BDF8]' };
  if (carcassC > spec.overheatThresholdC) return { text: 'Overheating', colorClass: 'text-[#FF2E4C]' };
  if (carcassC > spec.optimalMaxC) return { text: 'Warm', colorClass: 'text-[#FFB800]' };
  return { text: 'Optimal', colorClass: 'text-[#00D26A]' };
}

export function normalizeStintLaps(stints: PlannedStint[], raceLaps: number): PlannedStint[] {
  if (stints.length === 0) return [{ compound: 'MEDIUM', startLap: 1, endLap: raceLaps }];
  const copy = stints.map((s) => ({ ...s }));
  copy[0].startLap = 1;
  for (let i = 0; i < copy.length; i++) {
    if (i === copy.length - 1) {
      copy[i].endLap = raceLaps;
    } else {
      const minEnd = copy[i].startLap + 3;
      const maxEnd = raceLaps - (copy.length - 1 - i) * 4;
      copy[i].endLap = Math.max(minEnd, Math.min(maxEnd, copy[i].endLap));
      copy[i + 1].startLap = copy[i].endLap + 1;
    }
  }
  return copy;
}

export function formatMillions(usd: number, decimals = 2): string {
  return `$${(usd / 1_000_000).toFixed(decimals)}M`;
}
