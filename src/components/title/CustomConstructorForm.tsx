import React from 'react';
import { CreateTeamConfig } from '../../engine/economy';
import { ConceptPhilosophy, PowertrainSupplier } from '../../types';

interface CustomConstructorFormProps {
  customConfig: CreateTeamConfig;
  f1Powertrains: PowertrainSupplier[];
  onUpdateCustomConfig: (cfg: CreateTeamConfig) => void;
}

export const CustomConstructorForm: React.FC<CustomConstructorFormProps> = ({
  customConfig,
  f1Powertrains,
  onUpdateCustomConfig,
}) => (
  <div className="space-y-4">
    <div className="flex items-center justify-between border-b border-[#232B3A] pb-3">
      <h2 className="font-display text-2xl font-semibold">Create 11th Constructor</h2>
      <span className="text-xs text-[#8E9BAE]">Custom Origin &amp; Livery</span>
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      <label className="block sm:col-span-2">
        <span className="text-xs text-[#8E9BAE]">Team Name</span>
        <input
          type="text"
          value={customConfig.name}
          onChange={(e) => onUpdateCustomConfig({ ...customConfig, name: e.target.value })}
          className="mt-1 w-full border border-[#232B3A] bg-[#0B0E14] px-3 py-2 text-sm text-[#F4F6F9] focus:border-[#00E5FF] focus:outline-none"
        />
      </label>
      <label className="block">
        <span className="text-xs text-[#8E9BAE]">3-Letter Code</span>
        <input
          type="text"
          maxLength={3}
          value={customConfig.code}
          onChange={(e) => onUpdateCustomConfig({ ...customConfig, code: e.target.value.toUpperCase() })}
          className="mt-1 w-full border border-[#232B3A] bg-[#0B0E14] px-3 py-2 font-mono-tabular text-sm uppercase text-[#F4F6F9] focus:border-[#00E5FF] focus:outline-none"
        />
      </label>
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <label className="block">
        <span className="text-xs text-[#8E9BAE]">Starting Origin Archetype</span>
        <select
          value={customConfig.origin}
          onChange={(e) => onUpdateCustomConfig({ ...customConfig, origin: e.target.value as CreateTeamConfig['origin'] })}
          className="mt-1 w-full border border-[#232B3A] bg-[#0B0E14] px-3 py-2 text-sm text-[#F4F6F9] focus:border-[#00E5FF] focus:outline-none"
        >
          <option value="UNDERDOG">Hungry Newcomer ($15M · Lvl 1 Fac · P10 Target)</option>
          <option value="INNOVATOR">Technical Breakthrough ($25M · Lvl 3 Aero)</option>
          <option value="MIDFIELD">Midfield Contender ($40M · Balanced Lvl 3)</option>
          <option value="COMMERCIAL">Commercial Giant ($65M · High Sponsors)</option>
          <option value="WORKS">Works Manufacturer ($80M · Podium Demand)</option>
        </select>
      </label>
      <label className="block">
        <span className="text-xs text-[#8E9BAE]">Powertrain Supplier</span>
        <select
          value={customConfig.powertrainId}
          onChange={(e) => onUpdateCustomConfig({ ...customConfig, powertrainId: e.target.value })}
          className="mt-1 w-full border border-[#232B3A] bg-[#0B0E14] px-3 py-2 text-sm text-[#F4F6F9] focus:border-[#00E5FF] focus:outline-none"
        >
          {f1Powertrains.map((pt) => (
            <option key={pt.id} value={pt.id}>
              {pt.name} (PWR {pt.power} · EFF {pt.fuelEfficiency} · ${(pt.annualFeeUsd / 1_000_000).toFixed(1)}M)
            </option>
          ))}
        </select>
      </label>
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <label className="block">
        <span className="text-xs text-[#8E9BAE]">Aero Concept Philosophy</span>
        <select
          value={customConfig.conceptPhilosophy}
          onChange={(e) => onUpdateCustomConfig({ ...customConfig, conceptPhilosophy: e.target.value as ConceptPhilosophy })}
          className="mt-1 w-full border border-[#232B3A] bg-[#0B0E14] px-3 py-2 text-sm text-[#F4F6F9] focus:border-[#00E5FF] focus:outline-none"
        >
          <option value="DOWNWASH_COANDA">Downwash Coanda (Balanced Cornering)</option>
          <option value="OUTWASH_HIGH_RAKE">Outwash High-Rake (Peak Low-Speed)</option>
          <option value="LOW_DRAG_ZERO_POD">Zero-Pod Low-Drag (Top Speed Bias)</option>
        </select>
      </label>
      <div className="flex items-end gap-3">
        <label className="flex-1 block">
          <span className="text-xs text-[#8E9BAE]">Primary Livery</span>
          <input
            type="color"
            value={customConfig.primaryColor}
            onChange={(e) => onUpdateCustomConfig({ ...customConfig, primaryColor: e.target.value })}
            className="mt-1 h-9 w-full cursor-pointer border border-[#232B3A] bg-[#0B0E14] p-0.5"
          />
        </label>
        <label className="flex-1 block">
          <span className="text-xs text-[#8E9BAE]">Accent Stripe</span>
          <input
            type="color"
            value={customConfig.accentColor}
            onChange={(e) => onUpdateCustomConfig({ ...customConfig, accentColor: e.target.value })}
            className="mt-1 h-9 w-full cursor-pointer border border-[#232B3A] bg-[#0B0E14] p-0.5"
          />
        </label>
      </div>
    </div>
    <div className="border border-[#232B3A] bg-[#0B0E14] p-3 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="h-8 w-16 flex overflow-hidden border border-[#232B3A]">
          <div className="flex-1" style={{ backgroundColor: customConfig.primaryColor }} />
          <div className="w-3" style={{ backgroundColor: customConfig.accentColor }} />
          <div className="w-4" style={{ backgroundColor: customConfig.secondaryColor }} />
        </div>
        <div>
          <div className="text-sm font-semibold">{customConfig.name || 'Custom Team'}</div>
          <div className="text-xs text-[#8E9BAE]">22-Car Grid · Guaranteed Prize Money Equity</div>
        </div>
      </div>
      <span className="font-mono-tabular text-sm font-bold">{customConfig.code || 'AVG'}</span>
    </div>
  </div>
);
