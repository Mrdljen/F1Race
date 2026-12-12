import { CURRENT_SAVE_VERSION, SAVE_STORAGE_KEY } from '../../config';
import { CareerState } from '../../types';

/** Validate an imported JSON Data Pack before applying */
export function validateDataPack(rawJson: string): { valid: boolean; errors: string[]; parsed?: Partial<CareerState> } {
  try {
    const data = JSON.parse(rawJson);
    const errors: string[] = [];
    if (typeof data !== 'object' || data === null) {
      return { valid: false, errors: ['Root JSON payload must be an object.'] };
    }
    if (data.tuning) {
      if (typeof data.tuning.cost_cap_limit_usd !== 'number' || data.tuning.cost_cap_limit_usd < 10_000_000) {
        errors.push('tuning.cost_cap_limit_usd must be a number >= 10,000,000.');
      }
      if (typeof data.tuning.mentality_stat_cap !== 'number' || data.tuning.mentality_stat_cap > 5) {
        errors.push('tuning.mentality_stat_cap must be <= 5.0.');
      }
    }
    if (data.teams && !Array.isArray(data.teams)) errors.push('teams must be an array of Team objects.');
    if (data.drivers && !Array.isArray(data.drivers)) errors.push('drivers must be an array of Driver objects.');
    return { valid: errors.length === 0, errors, parsed: errors.length === 0 ? data : undefined };
  } catch (err) {
    return { valid: false, errors: [`Invalid JSON syntax: ${(err as Error).message}`] };
  }
}

export function saveCareerToStorage(state: CareerState): void {
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues gracefully
  }
}

export function loadCareerFromStorage(): CareerState | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CareerState;
    if (!parsed || parsed.saveVersion !== CURRENT_SAVE_VERSION || !Array.isArray(parsed.teams)) return null;
    return parsed;
  } catch {
    return null;
  }
}
