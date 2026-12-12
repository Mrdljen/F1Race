import React from 'react';
import { Driver } from '../../types';

interface ContractModalProps {
  driver: Driver;
  targetSeat: 1 | 2;
  offerSalary: number;
  offerYears: number;
  negFeedback: string | null;
  onChangeSeat: (seat: 1 | 2) => void;
  onChangeSalary: (salary: number) => void;
  onChangeYears: (years: number) => void;
  onCancel: () => void;
  onSubmit: () => void;
}

export const ContractModal: React.FC<ContractModalProps> = ({
  driver,
  targetSeat,
  offerSalary,
  offerYears,
  negFeedback,
  onChangeSeat,
  onChangeSalary,
  onChangeYears,
  onCancel,
  onSubmit,
}) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" role="dialog" aria-modal="true">
    <div className="w-full max-w-md border border-[#232B3A] bg-[#141923] p-5 space-y-4">
      <div className="border-b border-[#232B3A] pb-3">
        <h3 className="font-display text-2xl font-bold">Contract Offer: {driver.name}</h3>
        <p className="text-xs text-[#8E9BAE]">
          Acceptable Salary Band: ${((driver.salaryAnnual * 0.9) / 1_000_000).toFixed(2)}M – $
          {((driver.salaryAnnual * 1.4) / 1_000_000).toFixed(2)}M/yr
        </p>
      </div>

      {negFeedback && (
        <div className="border border-[#FF2E4C] bg-[#FF2E4C]/10 p-3 text-xs text-[#FF2E4C]">{negFeedback}</div>
      )}

      <div className="space-y-3 text-xs">
        <label className="block">
          <span className="text-[#8E9BAE]">Assigned Race Seat</span>
          <select
            value={targetSeat}
            onChange={(e) => onChangeSeat(Number(e.target.value) as 1 | 2)}
            className="mt-1 w-full border border-[#232B3A] bg-[#0B0E14] px-3 py-2 text-sm text-[#F4F6F9]"
          >
            <option value={1}>Car 1 (Lead Seat)</option>
            <option value={2}>Car 2 (Second Seat)</option>
          </select>
        </label>

        <label className="block">
          <span className="flex justify-between text-[#8E9BAE]">
            <span>Annual Salary Offer</span>
            <span className="font-mono-tabular text-[#F4F6F9]">${(offerSalary / 1_000_000).toFixed(2)}M</span>
          </span>
          <input
            type="range"
            min={500_000}
            max={20_000_000}
            step={100_000}
            value={offerSalary}
            onChange={(e) => onChangeSalary(Number(e.target.value))}
            className="mt-2 w-full accent-[#00D26A]"
          />
        </label>

        <label className="block">
          <span className="text-[#8E9BAE]">Contract Term</span>
          <select
            value={offerYears}
            onChange={(e) => onChangeYears(Number(e.target.value))}
            className="mt-1 w-full border border-[#232B3A] bg-[#0B0E14] px-3 py-2 text-sm text-[#F4F6F9]"
          >
            <option value={1}>1 Season</option>
            <option value={2}>2 Seasons</option>
            <option value={3}>3 Seasons</option>
          </select>
        </label>
      </div>

      <div className="flex justify-end gap-3 pt-2 border-t border-[#232B3A]">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[40px] border border-[#232B3A] bg-[#0B0E14] px-4 py-2 text-xs font-medium"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onSubmit}
          className="min-h-[40px] bg-[#00D26A] px-4 py-2 text-xs font-bold text-[#0B0E14]"
        >
          Submit Offer
        </button>
      </div>
    </div>
  </div>
);
