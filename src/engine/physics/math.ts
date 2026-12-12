import { RACE_PHYSICS_CONSTANTS } from '../../config';
import { Circuit } from '../../types';

/** Deterministic seeded PRNG (Mulberry32) */
export function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth closed-loop Catmull-Rom spline interpolation for circuit rendering & car tracking */
export function sampleCircuitSpline(points: [number, number][], progress: number): { x: number; y: number; angle: number } {
  const n = points.length;
  if (n < 3) return { x: 500, y: 300, angle: 0 };
  const tNorm = ((progress % 1) + 1) % 1;
  const scaled = tNorm * n;
  const idx = Math.floor(scaled);
  const t = scaled - idx;

  const p0 = points[(idx - 1 + n) % n];
  const p1 = points[idx % n];
  const p2 = points[(idx + 1) % n];
  const p3 = points[(idx + 2) % n];

  const t2 = t * t;
  const t3 = t2 * t;

  const x =
    0.5 *
    (2 * p1[0] +
      (-p0[0] + p2[0]) * t +
      (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
      (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
  const y =
    0.5 *
    (2 * p1[1] +
      (-p0[1] + p2[1]) * t +
      (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
      (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);

  const dx =
    0.5 *
    ((-p0[0] + p2[0]) +
      2 * (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t +
      3 * (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t2);
  const dy =
    0.5 *
    ((-p0[1] + p2[1]) +
      2 * (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t +
      3 * (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t2);

  return { x, y, angle: Math.atan2(dy, dx) };
}

export function getSeriesRaceLaps(circuit: Circuit, activeSeries: 'GP2' | 'GP1' = 'GP1'): number {
  if (activeSeries === 'GP2') {
    return Math.max(18, Math.round(circuit.laps * 0.55));
  }
  return circuit.laps;
}

export function getSeriesBaseFuelKg(circuit: Circuit, activeSeries: 'GP2' | 'GP1' = 'GP1'): number {
  const laps = getSeriesRaceLaps(circuit, activeSeries);
  return Math.min(110, Math.ceil(laps * RACE_PHYSICS_CONSTANTS.BASE_FUEL_BURN_KG_PER_LAP + 2.4));
}

export function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
