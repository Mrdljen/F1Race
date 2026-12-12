import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { TYRE_SPECS } from '../../physics';
import { LiveCarState, TyreCompound } from '../../types';

interface PitConfirmationBannerProps {
  car: LiveCarState;
  onChangeCompound: (carId: string, compound: TyreCompound) => void;
  onResolve: (decision: 'BOX_NOW' | 'DELAY_3' | 'STAY_OUT') => void;
}

export const PitConfirmationBanner: React.FC<PitConfirmationBannerProps> = ({
  car,
  onChangeCompound,
  onResolve,
}) => {
  const prompt = car.pendingPitPrompt;
  if (!prompt) return null;

  return (
    <div className="border-2 border-[#FFB800] bg-[#141923] p-4 shadow-2xl space-y-3 text-xs" data-testid="pit-confirmation-prompt">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#232B3A] pb-2.5">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-[#FFB800]" aria-hidden="true" />
          <div>
            <div className="font-display text-lg font-bold text-[#F4F6F9]">
              Pit Call Confirmation — Car {car.carSlot} ({car.driverCode}) · Lap {car.lap}
            </div>
            <div className="text-[#CBD5E1]">
              {prompt.reason} · Estimated Pit Loss:{' '}
              <strong className="text-[#FFB800] font-mono-tabular">~{prompt.estimatedLossSec.toFixed(1)}s</strong>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[#8E9BAE]">Fit Next Tyre:</span>
          <select
            value={car.pitRequestedCompound}
            onChange={(e) => onChangeCompound(car.carId, e.target.value as TyreCompound)}
            aria-label="Pit Prompt Compound"
            className="min-h-[36px] border border-[#232B3A] bg-[#0B0E14] px-2.5 py-1 text-xs font-bold text-[#F4F6F9]"
          >
            <option value="SOFT">Soft</option>
            <option value="MEDIUM">Medium</option>
            <option value="HARD">Hard</option>
            <option value="INTER">Inter</option>
            <option value="WET">Full Wet</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="font-mono-tabular text-[#8E9BAE]">
          Current Tyre: <strong className="text-[#F4F6F9]">{TYRE_SPECS[car.tyreCompound].label} ({Math.round(car.tyreWearPct)}%)</strong> · Fuel:{' '}
          <strong className="text-[#F4F6F9]">{car.fuelRemainingKg.toFixed(1)} kg</strong>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onResolve('STAY_OUT')}
            className="min-h-[38px] border border-[#232B3A] bg-[#0B0E14] px-3.5 py-1.5 font-semibold text-[#CBD5E1] hover:border-[#00E5FF]"
          >
            Stay Out (+5L Silence)
          </button>
          <button
            type="button"
            onClick={() => onResolve('DELAY_3')}
            className="min-h-[38px] border border-[#FFB800] bg-[#0B0E14] px-3.5 py-1.5 font-semibold text-[#FFB800] hover:bg-[#FFB800] hover:text-[#0B0E14]"
          >
            Delay +3 Laps
          </button>
          <button
            type="button"
            onClick={() => onResolve('BOX_NOW')}
            className="min-h-[38px] bg-[#00D26A] px-4 py-1.5 font-bold text-[#0B0E14] hover:bg-[#00E575]"
          >
            Confirm Box This Lap
          </button>
        </div>
      </div>
    </div>
  );
};
