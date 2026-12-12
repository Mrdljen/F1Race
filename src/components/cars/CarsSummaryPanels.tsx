import React from 'react';
import { Team } from '../../types';
import { CAR_PART_TYPES } from './SpareLogisticsPanel';

interface ExpertiseAtrStripProps {
  team: Team;
}

export const ExpertiseAtrStrip: React.FC<ExpertiseAtrStripProps> = ({ team }) => (
  <section className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
    {CAR_PART_TYPES.map((p) => (
      <div key={p.id} className="border border-[#232B3A] bg-[#141923] p-3">
        <div className="text-[11px] text-[#8E9BAE]">{p.label} Expertise</div>
        <div className="mt-1 font-mono-tabular text-lg font-bold text-[#F4F6F9]">
          {team.partExpertise[p.id].toFixed(1)}
          <span className="text-xs font-normal text-[#8E9BAE]">/100</span>
        </div>
      </div>
    ))}
    <div className="border border-[#232B3A] bg-[#141923] p-3">
      <div className="text-[11px] text-[#8E9BAE]">ATR Wind Tunnel</div>
      <div className="mt-1 font-mono-tabular text-lg font-bold text-[#00E5FF]">
        {team.atrPool.windTunnelHoursRemaining}
        <span className="text-xs font-normal text-[#8E9BAE]">/{team.atrPool.windTunnelHoursMax}h</span>
      </div>
    </div>
    <div className="border border-[#232B3A] bg-[#141923] p-3">
      <div className="text-[11px] text-[#8E9BAE]">ATR CFD Pool</div>
      <div className="mt-1 font-mono-tabular text-lg font-bold text-[#00D26A]">
        {team.atrPool.cfdUnitsRemaining}
        <span className="text-xs font-normal text-[#8E9BAE]">/{team.atrPool.cfdUnitsMax}</span>
      </div>
    </div>
  </section>
);

export const ActiveProjectsQueue: React.FC<{ team: Team }> = ({ team }) => (
  <section className="border border-[#232B3A] bg-[#141923] p-5 space-y-3">
    <div className="flex items-center justify-between border-b border-[#232B3A] pb-3">
      <h2 className="font-display text-xl font-semibold">Active Projects Queue</h2>
      <span className="font-mono-tabular text-xs text-[#8E9BAE]">{team.activeProjects.length} Active</span>
    </div>
    {team.activeProjects.length === 0 ? (
      <p className="text-xs text-[#8E9BAE]">
        No projects currently in progress. Configure a Design, Research, or Manufacturing order on the left.
      </p>
    ) : (
      <div className="space-y-2.5">
        {team.activeProjects.map((proj) => (
          <div key={proj.id} className="border border-[#232B3A] bg-[#0B0E14] p-3 text-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#F4F6F9]">{proj.specName}</span>
              <span className="font-mono-tabular font-bold text-[#00E5FF]">
                {proj.daysRemaining}d / {proj.daysTotal}d
              </span>
            </div>
            <div className="flex items-center justify-between text-[#8E9BAE]">
              <span>
                {proj.mode} · {proj.pace} · {proj.engineersAssigned} Eng
              </span>
              <span>
                {proj.mode === 'MANUFACTURE' ? `${proj.unitsToProduce} spares` : `+${proj.projectedGain} proj gain`}
              </span>
            </div>
          </div>
        ))}
      </div>
    )}
  </section>
);
