import React, { useEffect, useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Cpu, Layers, Lock, Package, Rocket, Wrench, Zap } from 'lucide-react';
import {
  AeroPartType,
  CareerState,
  ConceptPhilosophy,
  PowertrainComponentType,
} from '../types/game';
import {
  getFocusProfileKey,
  getPartWearWarnings,
  getProgressionUnlocks,
  previewPowertrainChangePenalty,
} from '../engine/economy';
import { ConfirmModal } from './ConfirmModal';

interface CarsRnDViewProps {
  career: CareerState;
  onStartProject: (params: {
    partType: AeroPartType;
    mode: 'DESIGN' | 'RESEARCH' | 'MANUFACTURE';
    pace: 'NORMAL' | 'INTENSE' | 'RUSHED';
    engineersAssigned: number;
    windTunnelHours: number;
    cfdUnits: number;
    weightReductionKg: number;
    focusProfile: {
      lowSpeed: number;
      mediumSpeed: number;
      highSpeed: number;
      topSpeed: number;
      cooling: number;
      tyrePreservation: number;
    };
    unitsToProduce: number;
  }) => string | null;
  onFitPart: (partId: string, carSlot: 1 | 2) => void;
  onOrderAdvanceSpares?: (partType: AeroPartType, units?: number) => string | null;
  onOrderEmergencySpare?: (partType: AeroPartType, carSlot?: 1 | 2) => string | null;
  onFitPowertrainUnit: (carSlot: 1 | 2, type: PowertrainComponentType, unitId: string) => void;
  onUnlockF1Transition?: () => string | null;
  onSetF1TransitionChoice?: (powertrainId: string, concept: ConceptPhilosophy) => void;
}

const PART_TYPES: { id: AeroPartType; label: string }[] = [
  { id: 'CHASSIS', label: 'Chassis' },
  { id: 'FRONT_WING', label: 'Front Wing' },
  { id: 'REAR_WING', label: 'Rear Wing' },
  { id: 'SIDEPODS', label: 'Sidepods' },
  { id: 'UNDERFLOOR', label: 'Underfloor' },
  { id: 'SUSPENSION', label: 'Suspension' },
];

const CONCEPT_OPTIONS: { id: ConceptPhilosophy; label: string; summary: string }[] = [
  { id: 'DOWNWASH_COANDA', label: 'Downwash Coanda', summary: 'Balanced all-around downforce & tyre life' },
  { id: 'OUTWASH_HIGH_RAKE', label: 'Outwash High-Rake', summary: 'Aggressive corner rotation & wet-weather bite' },
  { id: 'LOW_DRAG_ZERO_POD', label: 'Low-Drag Zero-Pod', summary: 'Maximum straight-line speed & DRS efficiency' },
];

export const CarsRnDView: React.FC<CarsRnDViewProps> = ({
  career,
  onStartProject,
  onFitPart,
  onOrderAdvanceSpares,
  onOrderEmergencySpare,
  onFitPowertrainUnit,
  onUnlockF1Transition,
  onSetF1TransitionChoice,
}) => {
  const team = career.teams.find((t) => t.id === career.playerTeamId)!;
  const ptSupplier = career.powertrains.find((p) => p.id === team.powertrainId);
  const unlocks = getProgressionUnlocks(career);
  const wearWarnings = getPartWearWarnings(team);
  const f1Suppliers = career.powertrains.filter((p) => p.id !== 'pt_mecachrome');

  const [tab, setTab] = useState<'RND' | 'GARAGE' | 'POWERTRAIN'>(
    unlocks.canAccessF1RnD ? 'RND' : 'GARAGE'
  );
  const [partType, setPartType] = useState<AeroPartType>('FRONT_WING');
  const [mode, setMode] = useState<'DESIGN' | 'RESEARCH' | 'MANUFACTURE'>(
    unlocks.stage === 'F2_F1_TRANSITION' ? 'RESEARCH' : 'DESIGN'
  );
  const [pace, setPace] = useState<'NORMAL' | 'INTENSE' | 'RUSHED'>('NORMAL');
  const [engineersAssigned, setEngineersAssigned] = useState(3);
  const [windTunnelHours, setWindTunnelHours] = useState(20);
  const [cfdUnits, setCfdUnits] = useState(80);
  const [weightReductionKg, setWeightReductionKg] = useState(0.5);
  const [unitsToProduce, setUnitsToProduce] = useState(2);
  const [focusProfile, setFocusProfile] = useState({
    lowSpeed: 65,
    mediumSpeed: 55,
    highSpeed: 50,
    topSpeed: 45,
    cooling: 40,
    tyrePreservation: 55,
  });
  const [justLaunchedKey, setJustLaunchedKey] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [transitionMsg, setTransitionMsg] = useState<string | null>(null);

  const [pendingPtConfirm, setPendingPtConfirm] = useState<{
    carSlot: 1 | 2;
    type: PowertrainComponentType;
    unitId: string;
    reason: string;
    gridDropPlaces: number;
  } | null>(null);

  useEffect(() => {
    if (!unlocks.canAccessF1RnD && tab !== 'GARAGE') {
      setTab('GARAGE');
    } else if (!unlocks.canAccessPowertrainPool && tab === 'POWERTRAIN') {
      setTab('RND');
    }
    if (unlocks.stage === 'F2_F1_TRANSITION') {
      setMode((prev) => (prev === 'DESIGN' ? 'RESEARCH' : prev));
    }
  }, [unlocks.canAccessF1RnD, unlocks.canAccessPowertrainPool, unlocks.stage, tab]);

  const effectiveWindTunnelHours =
    mode === 'MANUFACTURE' ? 0 : Math.min(windTunnelHours, team.atrPool.windTunnelHoursRemaining);
  const effectiveCfdUnits =
    mode === 'MANUFACTURE' ? 0 : Math.min(cfdUnits, team.atrPool.cfdUnitsRemaining);

  const profileKey = getFocusProfileKey(focusProfile);
  const currentProjectKey = `${mode}:${partType}:${profileKey}`;
  const hasDiminishingPenalty =
    mode === 'DESIGN' && team.lastDesignProfileByPart[partType] === profileKey;
  const showDiminishingWarning = hasDiminishingPenalty && justLaunchedKey !== currentProjectKey;

  const baseScale = team.tier === 'GP2' ? 0.45 : 1.0;
  const estimatedCost = Math.round(
    (mode === 'MANUFACTURE' ? 480_000 * unitsToProduce : Math.round(1_150_000 * baseScale)) *
      (pace === 'INTENSE' ? 1.5 : pace === 'RUSHED' ? 2.0 : 1.0) +
      effectiveWindTunnelHours * (team.tier === 'GP2' ? 8_000 : 18_000) +
      effectiveCfdUnits * (team.tier === 'GP2' ? 1_600 : 3_500)
  );

  const handleLaunchProject = () => {
    const err = onStartProject({
      partType,
      mode,
      pace,
      engineersAssigned,
      windTunnelHours: effectiveWindTunnelHours,
      cfdUnits: effectiveCfdUnits,
      weightReductionKg,
      focusProfile,
      unitsToProduce,
    });
    setErrorMsg(err);
    if (!err) {
      const partLabel = PART_TYPES.find((p) => p.id === partType)?.label ?? partType;
      setJustLaunchedKey(currentProjectKey);
      setSuccessMsg(
        mode === 'MANUFACTURE'
          ? `Manufacturing order queued: ${unitsToProduce}x ${partLabel} warehouse spares.`
          : mode === 'RESEARCH' && unlocks.isF2
            ? `Next-Season F1 Research queued for ${partLabel}. Expertise carries directly onto your Season 2 F1 chassis!`
            : `${mode === 'DESIGN' ? 'Design' : 'Research'} project queued for ${partLabel}. Track progress in the Active Projects Queue.`
      );
    } else {
      setSuccessMsg(null);
    }
  };

  const handleShiftFocusProfile = () => {
    setJustLaunchedKey(null);
    setFocusProfile((prev) => ({
      ...prev,
      lowSpeed: prev.lowSpeed >= 80 ? prev.lowSpeed - 10 : prev.lowSpeed + 10,
      topSpeed: prev.topSpeed <= 30 ? prev.topSpeed + 10 : prev.topSpeed - 5,
    }));
  };

  const handleRequestPowertrainSwap = (
    carSlot: 1 | 2,
    type: PowertrainComponentType,
    unitId: string
  ) => {
    const preview = previewPowertrainChangePenalty(team, carSlot, type, unitId);
    if (preview.triggersPenalty) {
      setPendingPtConfirm({
        carSlot,
        type,
        unitId,
        reason: preview.reason,
        gridDropPlaces: preview.gridDropPlaces,
      });
    } else {
      onFitPowertrainUnit(carSlot, type, unitId);
    }
  };

  const handleEarlyTransitionBid = () => {
    if (!onUnlockF1Transition) return;
    const err = onUnlockF1Transition();
    if (err) {
      setTransitionMsg(err);
    } else {
      setTransitionMsg(null);
      setMode('RESEARCH');
      setTab('RND');
    }
  };

  const [spareFeedback, setSpareFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const warehouseParts = team.partsInventory.filter((p) => p.fittedToCar === null);
  const advanceBatchCostUsd = (unlocks.isF2 ? 210_000 : 480_000) * 2;
  const emergencyCostUsd = unlocks.isF2 ? 460_000 : 1_050_000;

  const triggerAdvanceOrder = (pt: AeroPartType) => {
    if (!onOrderAdvanceSpares) return;
    const err = onOrderAdvanceSpares(pt, 2);
    setSpareFeedback(
      err
        ? { ok: false, msg: err }
        : {
            ok: true,
            msg: `Advance Order Placed: 2x ${pt.replace('_', ' ')} spares arriving in ${unlocks.isF2 ? '8' : '10'} days (Continue stops on arrival).`,
          }
    );
  };

  const triggerEmergencyOrder = (pt: AeroPartType, fitSlot?: 1 | 2) => {
    if (!onOrderEmergencySpare) return;
    const err = onOrderEmergencySpare(pt, fitSlot);
    setSpareFeedback(
      err
        ? { ok: false, msg: err }
        : {
            ok: true,
            msg: fitSlot
              ? `Emergency Rush Complete: Fresh ${pt.replace('_', ' ')} flown in and fitted immediately to Car ${fitSlot}!`
              : `Emergency Rush Complete: Fresh ${pt.replace('_', ' ')} delivered directly into Warehouse.`,
          }
    );
  };

  const renderSpareLogisticsPanel = () => (
    <section className="border border-[#232B3A] bg-[#141923] p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#232B3A] pb-3">
        <div className="flex items-center gap-2">
          <Package className="h-4 w-4 text-[#FFB800]" aria-hidden="true" />
          <h2 className="font-display text-xl font-semibold">Spare Logistics: Advance vs Trackside Rush</h2>
        </div>
        <span className="text-xs text-[#8E9BAE]">
          Advance (2x): ${(advanceBatchCostUsd / 1_000_000).toFixed(2)}M · {unlocks.isF2 ? '8d' : '10d'} · Rush (1x Instant): ${(emergencyCostUsd / 1_000_000).toFixed(2)}M
        </span>
      </div>

      {spareFeedback && (
        <div
          className={`border p-3 text-xs ${
            spareFeedback.ok ? 'border-[#00D26A] bg-[#00D26A]/10 text-[#00D26A]' : 'border-[#FF2E4C] bg-[#FF2E4C]/10 text-[#FF2E4C]'
          }`}
        >
          {spareFeedback.msg}
        </div>
      )}

      {wearWarnings.length > 0 && (
        <div className="border border-[#FFB800]/60 bg-[#FFB800]/10 p-3 text-xs text-[#FFB800] flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            {wearWarnings.length} fitted component warning(s): parts below 25% carry severe mid-race structural failure risk. Order Advance Spares early to avoid 2.2x Trackside Emergency prices!
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
        {PART_TYPES.map((pt) => {
          const stockCount = warehouseParts.filter((s) => s.partType === pt.id && s.conditionPct >= 50).length;
          const fittedList = team.partsInventory.filter((s) => s.partType === pt.id && s.fittedToCar !== null);
          const minCond = fittedList.length > 0 ? Math.min(...fittedList.map((f) => f.conditionPct)) : 100;
          const queuedSpares = team.activeProjects.filter((pr) => pr.partType === pt.id && pr.mode === 'MANUFACTURE').length;

          return (
            <div key={pt.id} className="border border-[#232B3A] bg-[#0B0E14] p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#F4F6F9]">{pt.label}</span>
                <span className={`font-mono-tabular font-bold ${stockCount === 0 ? 'text-[#FFB800]' : 'text-[#00D26A]'}`}>
                  {stockCount} Spare{stockCount === 1 ? '' : 's'}
                </span>
              </div>
              <div className="text-[11px] text-[#8E9BAE] flex justify-between">
                <span>
                  Lowest fitted:{' '}
                  <strong className={minCond <= 32 ? 'text-[#FF2E4C]' : minCond <= 45 ? 'text-[#FFB800]' : 'text-[#CBD5E1]'}>
                    {minCond}%
                  </strong>
                </span>
                {queuedSpares > 0 && <span className="text-[#00E5FF]">In Transit ({queuedSpares})</span>}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => triggerAdvanceOrder(pt.id)}
                  className="min-h-[32px] border border-[#00E5FF]/60 bg-[#141923] px-2 py-1 text-[11px] font-semibold text-[#00E5FF] hover:bg-[#00E5FF] hover:text-[#0B0E14]"
                >
                  Advance (2x)
                </button>
                <button
                  type="button"
                  onClick={() => triggerEmergencyOrder(pt.id)}
                  className="min-h-[32px] border border-[#FFB800]/60 bg-[#141923] px-2 py-1 text-[11px] font-semibold text-[#FFB800] hover:bg-[#FFB800] hover:text-[#0B0E14] flex items-center justify-center gap-1"
                >
                  <Zap className="h-3 w-3" aria-hidden="true" />
                  <span>Rush Now</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );

  const renderTrackStatsCard = () => (
    <section className="border border-[#232B3A] bg-[#141923] p-5">
      <h2 className="font-display text-xl font-semibold border-b border-[#232B3A] pb-3">
        {unlocks.isF2 ? 'Spec F2 Chassis Telemetry (10 Metrics)' : '10 Track Performance Ratings'}
      </h2>
      <div className="mt-3 space-y-2.5">
        {(
          [
            ['Top Speed', team.carStats.topSpeed],
            ['Acceleration', team.carStats.acceleration],
            ['DRS Effectiveness', team.carStats.drsEffectiveness],
            ['Low-Speed Cornering (<110 km/h)', team.carStats.lowSpeedCornering],
            ['Medium-Speed Cornering', team.carStats.mediumSpeedCornering],
            ['High-Speed Cornering (>190 km/h)', team.carStats.highSpeedCornering],
            ['Dirty Air Tolerance', team.carStats.dirtyAirTolerance],
            ['Tyre Preservation', team.carStats.tyrePreservation],
            ['Engine Cooling', team.carStats.engineCooling],
            ['Brake Cooling', team.carStats.brakeCooling],
          ] as const
        ).map(([label, val]) => (
          <div key={label} className="text-xs">
            <div className="flex justify-between mb-1">
              <span className="text-[#CBD5E1]">{label}</span>
              <span className="font-mono-tabular font-semibold text-[#F4F6F9]">{val}/100</span>
            </div>
            <div className="h-1.5 bg-[#0B0E14]">
              <div className="h-full bg-[#00E5FF]" style={{ width: `${Math.min(100, val)}%` }} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );

  // STAGES 1–2: Reduced Spec Formula 2 Garage View
  if (!unlocks.canAccessF1RnD) {
    const canSubmitLateBid = career.currentRoundIndex >= 5 && !career.f1TransitionUnlocked;

    return (
      <div className="mx-auto max-w-6xl p-4 sm:p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#232B3A] pb-4">
          <div>
            <h1 className="font-display text-3xl font-bold">Spec Formula 2 Garage</h1>
            <p className="text-xs text-[#8E9BAE] mt-1">
              Dallara F2 Chassis · Engine: {ptSupplier?.name} · Streamlined Spec Rules (No Cost Cap or ATR Limits)
            </p>
          </div>
          <span className="border border-[#00E5FF]/40 bg-[#00E5FF]/10 px-3 py-1.5 text-xs font-semibold text-[#00E5FF]">
            {unlocks.stageLabel}
          </span>
        </div>

        {/* Guided F1 Transition Roadmap Banner */}
        <section className="border border-[#FFB800]/50 bg-[#141923] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <div className="flex items-center gap-2 text-xs font-bold text-[#FFB800]">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>6-Slider Aero R&amp;D &amp; F1 Transition Window Unlocks at Round 6</span>
            </div>
            <p className="text-xs text-[#CBD5E1] leading-relaxed">
              Early F2 rounds use standardized spec Dallara parts so you can focus on Friday setup confidence, driver mentality, and race strategy without overwhelming sliders or Cost Cap penalties. Reach <strong>Round 6 in the F2 Top 3</strong> (currently Round {career.currentRoundIndex + 1}/{career.calendar.length}) to unlock F1 Powertrain selection, Aero Campus upgrades, and Next-Season F1 Research!
            </p>
            {transitionMsg && (
              <div className="text-xs text-[#FF2E4C] font-semibold pt-1">{transitionMsg}</div>
            )}
          </div>

          {canSubmitLateBid && onUnlockF1Transition && (
            <button
              type="button"
              onClick={handleEarlyTransitionBid}
              className="min-h-[42px] bg-[#FFB800] px-4 py-2 text-xs font-bold text-[#0B0E14] hover:bg-[#FFC933] whitespace-nowrap shrink-0"
            >
              Submit F1 Entry Bond ($1.50M) to Open F1 R&amp;D Now
            </button>
          )}
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-6">
            <section className="border border-[#232B3A] bg-[#141923] p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-[#232B3A] pb-3">
                <div className="flex items-center gap-2">
                  <Wrench className="h-4 w-4 text-[#00E5FF]" aria-hidden="true" />
                  <h2 className="font-display text-xl font-semibold">Fitted F2 Car Parts (Car 1 &amp; Car 2)</h2>
                </div>
                <span className="text-xs text-[#8E9BAE]">Spec Parity · Replace Worn Parts Below 45%</span>
              </div>
              <div className="divide-y divide-[#232B3A]">
                {team.partsInventory
                  .filter((p) => p.fittedToCar !== null)
                  .map((p) => {
                    const spareForPart = warehouseParts.find((s) => s.partType === p.partType && s.conditionPct >= 50);
                    return (
                      <div key={p.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                        <div>
                          <div className="font-semibold text-[#F4F6F9]">
                            Car {p.fittedToCar} · {p.specName}
                          </div>
                          <div className="text-[#8E9BAE]">
                            {p.partType.replace('_', ' ')} · Used {p.racesUsed}/{p.minLifespanRaces} races · Spec Rating {p.actualRating}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {p.conditionPct <= 45 && spareForPart && (
                            <button
                              type="button"
                              onClick={() => onFitPart(spareForPart.id, p.fittedToCar as 1 | 2)}
                              className="min-h-[30px] border border-[#00D26A] bg-[#0B0E14] px-2.5 py-1 text-[11px] font-semibold text-[#00D26A] hover:bg-[#00D26A] hover:text-[#0B0E14]"
                            >
                              Fit Spare ({spareForPart.conditionPct}%)
                            </button>
                          )}
                          {p.conditionPct <= 45 && !spareForPart && onOrderEmergencySpare && (
                            <button
                              type="button"
                              onClick={() => triggerEmergencyOrder(p.partType, p.fittedToCar as 1 | 2)}
                              className="min-h-[30px] border border-[#FFB800] bg-[#0B0E14] px-2.5 py-1 text-[11px] font-semibold text-[#FFB800] hover:bg-[#FFB800] hover:text-[#0B0E14]"
                            >
                              Rush Fit (${(emergencyCostUsd / 1_000_000).toFixed(2)}M)
                            </button>
                          )}
                          <span
                            className={`font-mono-tabular font-bold w-10 text-right ${
                              p.conditionPct <= 32 ? 'text-[#FF2E4C]' : p.conditionPct <= 45 ? 'text-[#FFB800]' : 'text-[#00D26A]'
                            }`}
                          >
                            {p.conditionPct}%
                          </span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </section>

            {renderSpareLogisticsPanel()}
          </div>

          <div className="lg:col-span-5 space-y-6">
            {renderTrackStatsCard()}
            {team.activeProjects.length > 0 && (
              <section className="border border-[#232B3A] bg-[#141923] p-5 space-y-2.5 text-xs">
                <h2 className="font-display text-lg font-semibold border-b border-[#232B3A] pb-2">Incoming Spare Shipments</h2>
                {team.activeProjects.map((proj) => (
                  <div key={proj.id} className="border border-[#232B3A] bg-[#0B0E14] p-2.5 flex justify-between">
                    <span className="font-semibold text-[#F4F6F9]">{proj.unitsToProduce}x {proj.specName}</span>
                    <span className="font-mono-tabular text-[#00E5FF]">{proj.daysRemaining}d left</span>
                  </div>
                ))}
              </section>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6 space-y-6">
      {/* Header & Section Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#232B3A] pb-4">
        <div>
          <h1 className="font-display text-3xl font-bold">
            {unlocks.stage === 'F2_F1_TRANSITION'
              ? 'F1 Transition R&D & Spec F2 Garage'
              : 'Cars, Aero R&D & Powertrain'}
          </h1>
          <p className="text-xs text-[#8E9BAE] mt-1">
            Concept: {team.conceptPhilosophy.replace(/_/g, ' ')} · Supplier: {ptSupplier?.name} · ATR Resets{' '}
            {team.atrPool.nextResetDateLabel}
          </p>
        </div>
        <div className="flex items-center gap-1 bg-[#141923] p-1 border border-[#232B3A]">
          {(
            [
              { id: 'RND', label: unlocks.stage === 'F2_F1_TRANSITION' ? 'Next-Gen F1 R&D' : 'Design & Research', show: true },
              { id: 'GARAGE', label: 'Warehouse & Fitment', show: true },
              { id: 'POWERTRAIN', label: 'Powertrain Pool', show: unlocks.canAccessPowertrainPool },
            ] as const
          )
            .filter((t) => t.show)
            .map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  tab === t.id ? 'bg-[#00E5FF] text-[#0B0E14]' : 'text-[#8E9BAE] hover:text-[#F4F6F9]'
                }`}
              >
                {t.label}
              </button>
            ))}
        </div>
      </div>

      {/* Stage 3 Late-F2 F1 Transition Control Deck */}
      {unlocks.stage === 'F2_F1_TRANSITION' && career.f1PrepBonus && (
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
                onChange={(e) =>
                  onSetF1TransitionChoice?.(e.target.value, career.f1PrepBonus!.selectedConcept)
                }
                className="mt-1 w-full border border-[#232B3A] bg-[#0B0E14] px-3 py-2 text-sm text-[#F4F6F9]"
              >
                {f1Suppliers.map((sup) => (
                  <option key={sup.id} value={sup.id}>
                    {sup.name} · Power {sup.power} · Eff {sup.fuelEfficiency} · $
                    {(sup.annualFeeUsd / 1_000_000).toFixed(1)}M/yr
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-[#8E9BAE]">Select Season-2 Formula 1 Aero Philosophy</span>
              <select
                value={career.f1PrepBonus.selectedConcept}
                onChange={(e) =>
                  onSetF1TransitionChoice?.(
                    career.f1PrepBonus!.selectedPowertrainId,
                    e.target.value as ConceptPhilosophy
                  )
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
            {PART_TYPES.map((p) => {
              const boost = career.f1PrepBonus?.expertiseBoost[p.id] ?? 0;
              return (
                <div key={p.id} className="border border-[#232B3A] bg-[#0B0E14] p-2.5">
                  <div className="text-[11px] text-[#8E9BAE]">{p.label} F1 Boost</div>
                  <div className="font-mono-tabular font-bold text-[#00E5FF]">+{boost.toFixed(1)} pts</div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Open Part Expertise & ATR Pool Banner */}
      <section className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        {PART_TYPES.map((p) => (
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

      {tab === 'RND' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Engineering Workbench */}
          <section className="lg:col-span-7 border border-[#232B3A] bg-[#141923] p-5 space-y-5">
            <div className="flex items-center justify-between border-b border-[#232B3A] pb-3">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-[#00E5FF]" aria-hidden="true" />
                <h2 className="font-display text-xl font-semibold">Engineering Workbench</h2>
              </div>
              {team.aeroFreezeDaysRemaining > 0 && (
                <span className="text-xs font-semibold text-[#FF2E4C]">
                  Aero Freeze: {team.aeroFreezeDaysRemaining}d remaining
                </span>
              )}
            </div>

            {errorMsg && (
              <div className="border border-[#FF2E4C] bg-[#FF2E4C]/10 p-3 text-xs text-[#FF2E4C] flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && !errorMsg && (
              <div className="border border-[#00D26A] bg-[#00D26A]/10 p-3 text-xs text-[#00D26A] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{successMsg}</span>
                </span>
                {hasDiminishingPenalty && (
                  <button
                    type="button"
                    onClick={handleShiftFocusProfile}
                    className="min-h-[32px] shrink-0 border border-[#00D26A] bg-[#0B0E14] px-3 py-1 text-[11px] font-semibold text-[#00D26A] hover:bg-[#00D26A] hover:text-[#0B0E14] whitespace-nowrap"
                  >
                    Adjust Sliders for Next Spec
                  </button>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="block">
                <span className="text-xs text-[#8E9BAE]">Component</span>
                <select
                  value={partType}
                  onChange={(e) => {
                    setPartType(e.target.value as AeroPartType);
                    setJustLaunchedKey(null);
                  }}
                  className="mt-1 w-full border border-[#232B3A] bg-[#0B0E14] px-3 py-2 text-sm text-[#F4F6F9]"
                >
                  {PART_TYPES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-xs text-[#8E9BAE]">Project Mode</span>
                <select
                  value={mode}
                  onChange={(e) => {
                    setMode(e.target.value as 'DESIGN' | 'RESEARCH' | 'MANUFACTURE');
                    setJustLaunchedKey(null);
                  }}
                  className="mt-1 w-full border border-[#232B3A] bg-[#0B0E14] px-3 py-2 text-sm text-[#F4F6F9]"
                >
                  {unlocks.isF2 ? (
                    <>
                      <option value="RESEARCH">Research (Next-Season F1 Car)</option>
                      <option value="DESIGN">Design (Current F2 Spec)</option>
                      <option value="MANUFACTURE">Manufacture F2 Spares</option>
                    </>
                  ) : (
                    <>
                      <option value="DESIGN">Design (Current Season)</option>
                      <option value="RESEARCH">Research (Next Season Base)</option>
                      <option value="MANUFACTURE">Manufacture Warehouse Spares</option>
                    </>
                  )}
                </select>
              </label>

              <label className="block">
                <span className="text-xs text-[#8E9BAE]">Urgency / Pace</span>
                <select
                  value={pace}
                  onChange={(e) => setPace(e.target.value as 'NORMAL' | 'INTENSE' | 'RUSHED')}
                  className="mt-1 w-full border border-[#232B3A] bg-[#0B0E14] px-3 py-2 text-sm text-[#F4F6F9]"
                >
                  <option value="NORMAL">Normal (1.0x Cost · Standard)</option>
                  <option value="INTENSE">Intense (1.5x Cost · 1.5x Expertise)</option>
                  <option value="RUSHED">Rushed (2.0x Cost · Fastest)</option>
                </select>
              </label>
            </div>

            {mode !== 'MANUFACTURE' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-[#232B3A] pt-4">
                  <label className="block text-xs">
                    <span className="flex justify-between text-[#8E9BAE]">
                      <span>Engineers</span>
                      <span className="font-mono-tabular text-[#F4F6F9]">{engineersAssigned}</span>
                    </span>
                    <input
                      type="range"
                      min={1}
                      max={6}
                      value={engineersAssigned}
                      onChange={(e) => setEngineersAssigned(Number(e.target.value))}
                      className="mt-2 w-full accent-[#00E5FF]"
                    />
                  </label>
                  <label className="block text-xs">
                    <span className="flex justify-between text-[#8E9BAE]">
                      <span>Wind Tunnel Hrs</span>
                      <span className="font-mono-tabular text-[#F4F6F9]">{effectiveWindTunnelHours}h</span>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={Math.min(60, team.atrPool.windTunnelHoursRemaining)}
                      value={effectiveWindTunnelHours}
                      onChange={(e) => setWindTunnelHours(Number(e.target.value))}
                      className="mt-2 w-full accent-[#00E5FF]"
                    />
                  </label>
                  <label className="block text-xs">
                    <span className="flex justify-between text-[#8E9BAE]">
                      <span>CFD Allocation</span>
                      <span className="font-mono-tabular text-[#F4F6F9]">{effectiveCfdUnits} MAUh</span>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={Math.min(250, team.atrPool.cfdUnitsRemaining)}
                      step={10}
                      value={effectiveCfdUnits}
                      onChange={(e) => setCfdUnits(Number(e.target.value))}
                      className="mt-2 w-full accent-[#00E5FF]"
                    />
                  </label>
                </div>

                {/* Weight Stripping vs Lifespan Trade-Off + Focus Sliders */}
                <div className="space-y-3 border-t border-[#232B3A] pt-4">
                  <label className="block text-xs">
                    <span className="flex justify-between text-[#8E9BAE]">
                      <span>Weight Reduction (Saves ~0.03s/lap/kg, Reduces Lifespan)</span>
                      <span className="font-mono-tabular text-[#FFB800]">
                        -{weightReductionKg.toFixed(1)} kg ({Math.max(3, 6.5 - weightReductionKg * 1.8).toFixed(1)} races lifespan)
                      </span>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={1.5}
                      step={0.1}
                      value={weightReductionKg}
                      onChange={(e) => setWeightReductionKg(Number(e.target.value))}
                      className="mt-2 w-full accent-[#FFB800]"
                    />
                  </label>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
                    {(
                      [
                        { key: 'lowSpeed', label: 'Low-Speed DF' },
                        { key: 'mediumSpeed', label: 'Medium-Speed DF' },
                        { key: 'highSpeed', label: 'High-Speed DF' },
                        { key: 'topSpeed', label: 'Drag Reduction' },
                        { key: 'cooling', label: 'Cooling Airflow' },
                        { key: 'tyrePreservation', label: 'Tyre Preservation' },
                      ] as const
                    ).map((s) => {
                      const val = focusProfile[s.key];
                      const delta = (val - 50) / 10;
                      const badge =
                        val >= 60
                          ? { text: `+${delta.toFixed(1)}`, cls: 'text-[#00D26A]' }
                          : val <= 40
                            ? { text: `${delta.toFixed(1)}`, cls: 'text-[#FFB800]' }
                            : { text: '0.0', cls: 'text-[#8E9BAE]' };
                      return (
                        <label key={s.key} className="block text-xs">
                          <span className="flex justify-between text-[#8E9BAE]">
                            <span>{s.label}</span>
                            <span className="font-mono-tabular text-[#F4F6F9]">
                              {val}{' '}
                              <span className={`text-[10px] ${badge.cls}`}>({badge.text})</span>
                            </span>
                          </span>
                          <input
                            type="range"
                            min={20}
                            max={90}
                            step={5}
                            value={val}
                            onChange={(e) => {
                              setJustLaunchedKey(null);
                              setFocusProfile({ ...focusProfile, [s.key]: Number(e.target.value) });
                            }}
                            className="mt-1 w-full accent-[#00D26A]"
                          />
                        </label>
                      );
                    })}
                  </div>
                </div>

                {showDiminishingWarning && (
                  <div className="border border-[#FFB800] bg-[#FFB800]/10 p-3 text-xs text-[#FFB800] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <span>
                      Anti-Meta Notice: Repeating the exact same 6 Focus Slider values on consecutive{' '}
                      {partType.replace('_', ' ')} designs applies -25% efficiency. Shift any slider above to restore 100% yield.
                    </span>
                    <button
                      type="button"
                      onClick={handleShiftFocusProfile}
                      className="min-h-[34px] shrink-0 border border-[#FFB800] bg-[#0B0E14] px-3 py-1 font-semibold text-[#FFB800] hover:bg-[#FFB800] hover:text-[#0B0E14] whitespace-nowrap"
                    >
                      Vary Focus Sliders
                    </button>
                  </div>
                )}
              </>
            )}

            {mode === 'MANUFACTURE' && (
              <div className="border-t border-[#232B3A] pt-4 space-y-2">
                <label className="block text-xs">
                  <span className="flex justify-between text-[#8E9BAE]">
                    <span>Physical Units to Manufacture (Stored in Warehouse, Excluded from Cost Cap until fitted)</span>
                    <span className="font-mono-tabular text-[#F4F6F9]">{unitsToProduce} units</span>
                  </span>
                  <input
                    type="range"
                    min={1}
                    max={6}
                    value={unitsToProduce}
                    onChange={(e) => setUnitsToProduce(Number(e.target.value))}
                    className="mt-2 w-full accent-[#00D26A]"
                  />
                </label>
              </div>
            )}

            {/* Pre-Commit Financial & Cost Cap Forecast */}
            <div className="border-t border-[#232B3A] pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="text-xs space-y-0.5">
                <div className="text-[#8E9BAE]">
                  Cash Cost:{' '}
                  <strong className="font-mono-tabular text-[#F4F6F9]">
                    ${(estimatedCost / 1_000_000).toFixed(2)}M
                  </strong>{' '}
                  · Cost Cap Impact:{' '}
                  <strong className="font-mono-tabular text-[#00D26A]">
                    {unlocks.isF2
                      ? '$0.00M (F2 Transition — Cap Exempt)'
                      : mode === 'MANUFACTURE'
                        ? '$0.00M (Warehouse Exempt)'
                        : `+$${(estimatedCost / 1_000_000).toFixed(2)}M`}
                  </strong>
                </div>
                <div className="text-[#8E9BAE]">
                  {mode === 'RESEARCH' && unlocks.isF2
                    ? 'Completes in 10–16 days and permanently boosts your Season 2 F1 rookie chassis.'
                    : 'Correlation variance revealed on track during FP1 based on Wind Tunnel & CFD condition.'}
                </div>
              </div>
              <button
                type="button"
                onClick={handleLaunchProject}
                className="min-h-[44px] bg-[#00D26A] px-5 py-2.5 text-sm font-bold text-[#0B0E14] hover:bg-[#00E575] whitespace-nowrap shrink-0"
              >
                Start {mode === 'DESIGN' ? 'Design' : mode === 'RESEARCH' ? 'Research' : 'Manufacturing'}
              </button>
            </div>
          </section>

          {/* Right: 10 Track Performance Stats + Active Queue */}
          <div className="lg:col-span-5 space-y-6">
            {renderTrackStatsCard()}

            {/* Active Engineering & Manufacturing Queue */}
            <section className="border border-[#232B3A] bg-[#141923] p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-[#232B3A] pb-3">
                <h2 className="font-display text-xl font-semibold">Active Projects Queue</h2>
                <span className="font-mono-tabular text-xs text-[#8E9BAE]">
                  {team.activeProjects.length} Active
                </span>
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
                          {proj.mode === 'MANUFACTURE'
                            ? `${proj.unitsToProduce} spares`
                            : `+${proj.projectedGain} proj gain`}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {tab === 'GARAGE' && (
        <div className="space-y-6">
          {renderSpareLogisticsPanel()}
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
                          <div className="font-semibold text-[#F4F6F9]">
                            Car {p.fittedToCar} · {p.specName}
                          </div>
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
                          <span
                            className={`font-mono-tabular font-bold w-10 text-right ${
                              p.conditionPct <= 32 ? 'text-[#FF2E4C]' : p.conditionPct <= 45 ? 'text-[#FFB800]' : 'text-[#00D26A]'
                            }`}
                          >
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
                    {unlocks.isF2 ? 'Warehouse Spares' : 'Warehouse Spares (Cap Exempt)'}
                  </h2>
                </div>
                {!unlocks.isF2 && (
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
                          {!unlocks.isF2 && ` · Fitting adds $${(p.manufactureCostUsd / 1_000_000).toFixed(2)}M to Cap`}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onFitPart(p.id, 1)}
                          className="min-h-[34px] border border-[#232B3A] bg-[#0B0E14] px-2.5 py-1 font-semibold hover:border-[#00E5FF]"
                        >
                          Fit Car 1
                        </button>
                        <button
                          type="button"
                          onClick={() => onFitPart(p.id, 2)}
                          className="min-h-[34px] border border-[#232B3A] bg-[#0B0E14] px-2.5 py-1 font-semibold hover:border-[#00E5FF]"
                        >
                          Fit Car 2
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {tab === 'POWERTRAIN' && unlocks.canAccessPowertrainPool && (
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
                      <button
                        type="button"
                        onClick={() => handleRequestPowertrainSwap(carSlot, group.type, `EXTRA_${group.type}_${Date.now()}`)}
                        className="text-[#FFB800] hover:underline font-medium"
                      >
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
                            onClick={() => handleRequestPowertrainSwap(carSlot, group.type, u.id)}
                            className={`min-h-[44px] border p-2 text-left text-xs transition-colors ${
                              isFitted
                                ? 'border-[#00D26A] bg-[#00D26A]/10 text-[#F4F6F9]'
                                : 'border-[#232B3A] bg-[#0B0E14] text-[#8E9BAE] hover:border-[#00E5FF]'
                            }`}
                          >
                            <div className="font-semibold">
                              #{u.unitNumber} {isFitted ? '· Fitted' : ''}
                            </div>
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
      )}

      <ConfirmModal
        open={pendingPtConfirm !== null}
        title="Grid Drop & Cost Cap Warning"
        severity="CRITICAL"
        summary={pendingPtConfirm?.reason ?? ''}
        consequences={[
          { label: 'Target Car', value: `Car ${pendingPtConfirm?.carSlot ?? 1}` },
          { label: 'Grid Penalty', value: `+${pendingPtConfirm?.gridDropPlaces ?? 10} Places`, tone: 'danger' },
          { label: 'Cost Cap Deduction', value: '+$0.95M', tone: 'warn' },
        ]}
        confirmLabel="Confirm & Take Grid Penalty"
        onConfirm={() => {
          if (pendingPtConfirm) {
            onFitPowertrainUnit(pendingPtConfirm.carSlot, pendingPtConfirm.type, pendingPtConfirm.unitId);
            setPendingPtConfirm(null);
          }
        }}
        onCancel={() => setPendingPtConfirm(null)}
      />
    </div>
  );
};
