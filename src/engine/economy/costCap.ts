import { CostCapLedger, PowertrainComponentType, Team, TuningConfig } from '../../types';

/** Recalculate Cost Cap compliance & apply Minor/Material sanctions */
export function evaluateCostCapStatus(team: Team, tuning: TuningConfig): {
  status: CostCapLedger['breachStatus'];
  overspendUsd: number;
  fineUsd: number;
  atrCutPct: number;
  wccPointsDeduction: number;
  wdcPointsDeduction: number;
  aeroFreezeDays: number;
} {
  const spent = team.costCap.spentToDateUsd;
  const limit = team.costCap.limitUsd || tuning.cost_cap_limit_usd;
  const overspendUsd = Math.max(0, spent - limit);
  const overspendPct = overspendUsd / limit;

  if (overspendUsd === 0) {
    const status: CostCapLedger['breachStatus'] = spent > limit * 0.92 ? 'WARNING' : 'COMPLIANT';
    team.costCap.breachStatus = status;
    return { status, overspendUsd: 0, fineUsd: 0, atrCutPct: 0, wccPointsDeduction: 0, wdcPointsDeduction: 0, aeroFreezeDays: 0 };
  }

  if (overspendPct < 0.05) {
    team.costCap.breachStatus = 'MINOR_BREACH';
    return {
      status: 'MINOR_BREACH',
      overspendUsd,
      fineUsd: Math.round(overspendUsd * 1.5),
      atrCutPct: 0.125,
      wccPointsDeduction: 0,
      wdcPointsDeduction: 0,
      aeroFreezeDays: 0,
    };
  }

  team.costCap.breachStatus = 'MATERIAL_BREACH';
  const severity = Math.min(1, (overspendPct - 0.05) / 0.1);
  return {
    status: 'MATERIAL_BREACH',
    overspendUsd,
    fineUsd: Math.round(overspendUsd * 2.0),
    atrCutPct: 0.25,
    wccPointsDeduction: Math.round(25 + severity * 50),
    wdcPointsDeduction: Math.round(10 + severity * 15),
    aeroFreezeDays: 60,
  };
}

/** Check Powertrain Pool penalty before fitting a replacement component */
export function previewPowertrainChangePenalty(
  team: Team,
  carSlot: 1 | 2,
  componentType: PowertrainComponentType,
  targetUnitId: string
): { triggersPenalty: boolean; gridDropPlaces: number; reason: string } {
  const pool = carSlot === 1 ? team.powertrainPool.car1 : team.powertrainPool.car2;
  const list = componentType === 'ICE' ? pool.ice : componentType === 'ERS' ? pool.ers : pool.gearbox;
  const unit = list.find((u) => u.id === targetUnitId);
  const seasonPoolLimit = componentType === 'ERS' ? 2 : 4;

  if (!unit) {
    const newUnitNumber = list.length + 1;
    const isFirstOverLimit = newUnitNumber === seasonPoolLimit + 1;
    const places = isFirstOverLimit ? 10 : 5;
    return {
      triggersPenalty: true,
      gridDropPlaces: places,
      reason: `Exceeding annual ${componentType} pool limit (${seasonPoolLimit}/yr). Fitting unit #${newUnitNumber} triggers a ${places}-place grid penalty and $950k Cost Cap deduction.`,
    };
  }

  return {
    triggersPenalty: false,
    gridDropPlaces: 0,
    reason: `Swapping to pool-allocated ${componentType} #${unit.unitNumber} (${unit.conditionPct}% condition) within annual ${seasonPoolLimit}/yr limit — 0 grid drop.`,
  };
}
