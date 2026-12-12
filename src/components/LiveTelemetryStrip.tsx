import React from 'react';
import { Activity, Cpu, Flame, Gauge, Zap } from 'lucide-react';
import { LiveCarState } from '../types';

interface LiveTelemetryStripProps {
  car: LiveCarState;
}

export const LiveTelemetryStrip: React.FC<LiveTelemetryStripProps> = ({ car }) => {
  const frontWear = Math.round(car.tyreWearFrontPct ?? car.tyreWearPct);
  const rearWear = Math.round(car.tyreWearRearPct ?? car.tyreWearPct);
  const frontTemp = Math.round(car.carcassTempFrontC ?? car.tyreCarcassTempC);
  const rearTemp = Math.round(car.carcassTempRearC ?? car.tyreCarcassTempC);
  const brakeTemp = Math.round(car.brakeTempC ?? 540);
  const puTemp = Math.round(car.puTempC ?? 102);
  const setupDelta = car.setupPaceDeltaSec ?? 0;
  const ersReason = car.ersModeActiveReason ?? `${car.ersMode} (${Math.round(car.ersChargePct)}%)`;

  const brakeWarn = brakeTemp > 780;
  const puWarn = puTemp > 118;

  return (
    <section
      data-testid="live-telemetry-strip"
      aria-label="Focused Car Engineering Telemetry"
      className="border border-[#232B3A] bg-[#141923] px-3 py-2 text-xs"
    >
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 items-center">
        <div className="flex items-center gap-2 min-w-0">
          <span className="h-5 w-1.5 shrink-0" style={{ backgroundColor: car.teamColor }} />
          <div className="min-w-0">
            <div className="text-[10px] text-[#8E9BAE] uppercase tracking-wider">Telemetry Focus</div>
            <div className="font-mono-tabular font-bold text-[#F4F6F9] truncate">
              P{car.position} · {car.driverCode} ({car.speedKph} kph)
            </div>
          </div>
        </div>

        <div className="border-l border-[#232B3A] pl-2.5">
          <div className="text-[10px] text-[#8E9BAE] flex items-center gap-1">
            <Activity className="h-3 w-3 text-[#00E5FF]" aria-hidden="true" />
            <span>Axle Wear (F / R)</span>
          </div>
          <div className="font-mono-tabular font-bold text-[#F4F6F9]">
            <span className={frontWear < 25 ? 'text-[#FF2E4C]' : ''}>{frontWear}%</span>
            <span className="text-[#8E9BAE] mx-1">/</span>
            <span className={rearWear < 25 ? 'text-[#FF2E4C]' : ''}>{rearWear}%</span>
          </div>
        </div>

        <div className="border-l border-[#232B3A] pl-2.5">
          <div className="text-[10px] text-[#8E9BAE]">Carcass Temp (F / R)</div>
          <div className="font-mono-tabular font-bold text-[#CBD5E1]">
            {frontTemp}°C <span className="text-[#8E9BAE]">/</span> {rearTemp}°C
          </div>
        </div>

        <div className="border-l border-[#232B3A] pl-2.5">
          <div className="text-[10px] text-[#8E9BAE] flex items-center gap-1">
            <Flame className="h-3 w-3 text-[#FFB800]" aria-hidden="true" />
            <span>Brakes / PU Temp</span>
          </div>
          <div className="font-mono-tabular font-bold">
            <span className={brakeWarn ? 'text-[#FF2E4C]' : 'text-[#CBD5E1]'}>{brakeTemp}°C</span>
            <span className="text-[#8E9BAE] mx-1">/</span>
            <span className={puWarn ? 'text-[#FF2E4C]' : 'text-[#00D26A]'}>
              {puTemp}°C{puWarn ? ' DERATE' : ''}
            </span>
          </div>
        </div>

        <div className="border-l border-[#232B3A] pl-2.5">
          <div className="text-[10px] text-[#8E9BAE] flex items-center gap-1">
            <Gauge className="h-3 w-3 text-[#00D26A]" aria-hidden="true" />
            <span>Setup Pace Delta</span>
          </div>
          <div
            className={`font-mono-tabular font-bold ${
              setupDelta <= 0 ? 'text-[#00D26A]' : 'text-[#FFB800]'
            }`}
          >
            {setupDelta >= 0 ? `+${setupDelta.toFixed(2)}` : setupDelta.toFixed(2)}s / lap
          </div>
        </div>

        <div className="border-l border-[#232B3A] pl-2.5 min-w-0">
          <div className="text-[10px] text-[#8E9BAE] flex items-center gap-1">
            <Zap className="h-3 w-3 text-[#00E5FF]" aria-hidden="true" />
            <span>ERS State</span>
            <Cpu className="h-3 w-3 text-[#8E9BAE] ml-auto" aria-hidden="true" />
          </div>
          <div className="font-mono-tabular text-[11px] font-semibold text-[#00E5FF] truncate" title={ersReason}>
            {ersReason}
          </div>
        </div>
      </div>
    </section>
  );
};
