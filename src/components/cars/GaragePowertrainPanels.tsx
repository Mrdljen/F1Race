import React from 'react';
import { Cpu, Package, Rocket, Wrench } from 'lucide-react';
import {
  CareerState,
  CarPartUnit,
  ConceptPhilosophy,
  PowertrainComponentType,
  PowertrainSupplier,
  Team,
} from '../../types';
import { CAR_PART_TYPES } from './SpareLogisticsPanel';

const CONCEPT_OPTIONS: { id: ConceptPhilosophy; label: string; summary: string }[] = [
  { id: 'DOWNWASH_COANDA', label: 'Downwash Coanda', summary: 'Balanced all-around downforce & tyre life' },
  { id: 'OUTWASH_HIGH_RAKE', label: 'Outwash High-Rake', summary: 'Aggressive corner rotation & wet-weather bite' },
  { id: 'LOW_DRAG_ZERO_POD', label: 'Low-Drag Zero-Pod', summary: 'Maximum straight-line speed & DRS efficiency' },
];

export const F1TransitionDeck: React.FC<{
  career: CareerState;
  f1Suppliers: PowertrainSupplier[];
  onSetF1TransitionChoice?: (powertrainId: string, concept: ConceptPhilosophy) => void;
}> = ({ career, f1Suppliers, onSetF1TransitionChoice }) => {
  if (!career.f1PrepBonus) return null;
  return (
    <section className="border border-[#00E5FF]/60 bg-[#141923] p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#232B3A] pb-3">
        <div className="flex items-center gap-2">
          <Rocket className="h-4 w-4 text-[#00E5FF]" aria-hidden="true" />
          <h2 className="font-display text-xl font-semibold text-[#F4F6F9]">
            Formula 1 Promotion Prep (Carries Directly to Season 2 F1 Car)
          </h2>
        </div>
        <span className="font-mono-tabular text-xs font-semibold text-[#00D26A]">
          {career.f1PrepBonus.researchProjectsCompleted} F1 Research Completed · $
          {(career.f1PrepBonus.f1BudgetCommittedUsd / 1_000_000).toFixed(2)}M Invested (F1 Cap Exempt)
        </span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <label className="block">
          <span className="text-[#8E9BAE]">Select Season-2 Formula 1 Powertrain Partner</span>
          <select
            value={career.f1PrepBonus.selectedPowertrainId}
            onChange={(e) => onSetF1TransitionChoice?.(e.target.value, career.f1PrepBonus!.selectedConcept)}
            className="mt-1 w-full border border-[#232B3A] bg-[#0B0E14] px-3 py-2 text-sm text-[#F4F6F9]"
          >
            {f1Suppliers.map((sup) => (
              <option key={sup.id} value={sup.id}>
                {sup.name} · Power {sup.power} · Eff {sup.fuelEfficiency} · ${(sup.annualFeeUsd / 1_000_000).toFixed(1)}M/yr
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="text-[#8E9BAE]">Select Season-2 Formula 1 Aero Philosophy</span>
          <select
            value={career.f1PrepBonus.selectedConcept}
            onChange={(e) =>
              onSetF1TransitionChoice?.(career.f1PrepBonus!.selectedPowertrainId, e.target.value as ConceptPhilosophy)
            }
            className="mt-1 w-full border border-[#232B3A] bg-[#0B0E14] px-3 py-2 text-sm text-[#F4F6F9]"
          >
            {CONCEPT_OPTIONS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label} — {c.summary}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-xs">
        {CAR_PART_TYPES.map((p) => (
          <div key={p.id} className="border border-[#232B3A] bg-[#0B0E14] p-2.5">
            <div className="text-[11px] text-[#8E9BAE]">{p.label} F1 Boost</div>
            <div className="font-mono-tabular font-bold text-[#00E5FF]">
              +{(career.f1PrepBonus?.expertiseBoost[p.id] ?? 0).toFixed(1)} pts
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export const GarageWarehouseGrid: React.FC<{
  team: Team;
  warehouseParts: CarPartUnit[];
  isF2: boolean;
  onFitPart: (partId: string, carSlot: 1 | 2) => void;
}> = ({ team, warehouseParts, isF2, onFitPart }) => (
  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
    <section className="border border-[#232B3A] bg-[#141923] p-5 space-y-3">
      <div className="flex items-center gap-2 border-b border-[#232B3A] pb-3">
        <Wrench className="h-4 w-4 text-[#00E5FF]" aria-hidden="true" />
        <h2 className="font-display text-xl font-semibold">Fitted Car Specifications</h2>
      </div>
      <div className="divide-y divide-[#232B3A]">
        {team.partsInventory
          .filter((p) => p.fittedToCar !== null)
          .map((p) => {
            const spareForPart = warehouseParts.find((s) => s.partType === p.partType && s.conditionPct >= 50);
            return (
              <div key={p.id} className="py-3 flex items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-semibold text-[#F4F6F9]">Car {p.fittedToCar} · {p.specName}</div>
                  <div className="text-[#8E9BAE]">
                    {p.partType.replace('_', ' ')} · Lifespan {p.racesUsed}/{p.minLifespanRaces} races ·{' '}
                    {p.correlationRevealed ? `Actual ${p.actualRating}` : `Projected ${p.projectedRating} (FP1 pending)`}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {p.conditionPct <= 45 && spareForPart && (
                    <button
                      type="button"
                      onClick={() => onFitPart(spareForPart.id, p.fittedToCar as 1 | 2)}
                      className="min-h-[30px] border border-[#00D26A] bg-[#0B0E14] px-2.5 py-1 text-[11px] font-semibold text-[#00D26A] hover:bg-[#00D26A] hover:text-[#0B0E14]"
                    >
                      Fit Spare
                    </button>
                  )}
                  <span className={`font-mono-tabular font-bold w-10 text-right ${p.conditionPct <= 32 ? 'text-[#FF2E4C]' : p.conditionPct <= 45 ? 'text-[#FFB800]' : 'text-[#00D26A]'}`}>
                    {p.conditionPct}%
                  </span>
                </div>
              </div>
            );
          })}
      </div>
    </section>

    <section className="border border-[#232B3A] bg-[#141923] p-5 space-y-3">
      <div className="flex items-center justify-between border-b border-[#232B3A] pb-3">
        <div className="flex items-center gap-2">
          <Package className="h-4 w-4 text-[#FFB800]" aria-hidden="true" />
          <h2 className="font-display text-xl font-semibold">
            {isF2 ? 'Warehouse Spares' : 'Warehouse Spares (Cap Exempt)'}
          </h2>
        </div>
        {!isF2 && (
          <span className="font-mono-tabular text-xs text-[#00D26A]">
            ${(team.costCap.excludedWarehouseSparesUsd / 1_000_000).toFixed(2)}M Excluded
          </span>
        )}
      </div>
      {warehouseParts.length === 0 ? (
        <p className="text-xs text-[#8E9BAE]">
          No spare components in warehouse inventory. Order Advance or Emergency Spares above or launch a Manufacturing order.
        </p>
      ) : (
        <div className="divide-y divide-[#232B3A]">
          {warehouseParts.map((p) => (
            <div key={p.id} className="py-3 flex items-center justify-between gap-3 text-xs">
              <div>
                <div className="font-semibold text-[#F4F6F9]">{p.specName}</div>
                <div className="text-[#8E9BAE]">
                  {p.conditionPct}% cond · {p.weightDeltaKg} kg
                  {!isF2 && ` · Fitting adds $${(p.manufactureCostUsd / 1_000_000).toFixed(2)}M to Cap`}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button type="button" onClick={() => onFitPart(p.id, 1)} className="min-h-[34px] border border-[#232B3A] bg-[#0B0E14] px-2.5 py-1 font-semibold hover:border-[#00E5FF]">
                  Fit Car 1
                </button>
                <button type="button" onClick={() => onFitPart(p.id, 2)} className="min-h-[34px] border border-[#232B3A] bg-[#0B0E14] px-2.5 py-1 font-semibold hover:border-[#00E5FF]">
                  Fit Car 2
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  </div>
);

export const PowertrainPoolGrid: React.FC<{
  team: Team;
  onRequestSwap: (carSlot: 1 | 2, type: PowertrainComponentType, unitId: string) => void;
}> = ({ team, onRequestSwap }) => (
  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
    {([1, 2] as const).map((carSlot) => {
      const pool = carSlot === 1 ? team.powertrainPool.car1 : team.powertrainPool.car2;
      const fitted = carSlot === 1 ? team.fittedPowertrain.car1 : team.fittedPowertrain.car2;
      return (
        <section key={carSlot} className="border border-[#232B3A] bg-[#141923] p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#232B3A] pb-3">
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-[#00E5FF]" aria-hidden="true" />
              <h2 className="font-display text-xl font-semibold">Car {carSlot} Powertrain Allocation</h2>
            </div>
            <span className="text-xs text-[#8E9BAE]">ICE 4/yr · ERS 2/yr · Gearbox 4/yr</span>
          </div>
          {(
            [
              { label: 'Internal Combustion (ICE)', type: 'ICE' as const, items: pool.ice, activeId: fitted.iceId },
              { label: 'Energy Recovery System (ERS)', type: 'ERS' as const, items: pool.ers, activeId: fitted.ersId },
              { label: 'Gearbox Cassette', type: 'GEARBOX' as const, items: pool.gearbox, activeId: fitted.gearboxId },
            ]
          ).map((group) => (
            <div key={group.type} className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#CBD5E1]">{group.label}</span>
                <button type="button" onClick={() => onRequestSwap(carSlot, group.type, `EXTRA_${group.type}_${Date.now()}`)} className="text-[#FFB800] hover:underline font-medium">
                  Order Extra Pool Unit (+Grid Penalty)
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {group.items.map((u) => {
                  const isFitted = u.id === group.activeId;
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => onRequestSwap(carSlot, group.type, u.id)}
                      className={`min-h-[44px] border p-2 text-left text-xs transition-colors ${
                        isFitted ? 'border-[#00D26A] bg-[#00D26A]/10 text-[#F4F6F9]' : 'border-[#232B3A] bg-[#0B0E14] text-[#8E9BAE] hover:border-[#00E5FF]'
                      }`}
                    >
                      <div className="font-semibold">#{u.unitNumber} {isFitted ? '· Fitted' : ''}</div>
                      <div className="font-mono-tabular">{u.conditionPct}% cond</div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </section>
      );
    })}
  </div>
);
