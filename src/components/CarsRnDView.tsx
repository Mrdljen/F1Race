import React, { useEffect, useState } from 'react';
import {
  getFocusProfileKey,
  getPartWearWarnings,
  getProgressionUnlocks,
  previewPowertrainChangePenalty,
} from '../engine/economy';
import {
  AeroPartType,
  CareerState,
  ConceptPhilosophy,
  PowertrainComponentType,
  PrivateTestFocusArea,
  PrivateTestIntensity,
} from '../types';
import { CarsPrivateTestPanel } from './CarsPrivateTestPanel';
import { F2SpecGarageView } from './cars/F2SpecGarageView';
import { F1TransitionDeck, GarageWarehouseGrid, PowertrainPoolGrid } from './cars/GaragePowertrainPanels';
import { RnDWorkbenchPanel } from './cars/RnDWorkbenchPanel';
import { ExpertiseAtrStrip } from './cars/CarsSummaryPanels';
import { CAR_PART_TYPES, SpareLogisticsPanel } from './cars/SpareLogisticsPanel';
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
    focusProfile: { lowSpeed: number; mediumSpeed: number; highSpeed: number; topSpeed: number; cooling: number; tyrePreservation: number };
    unitsToProduce: number;
  }) => string | null;
  onFitPart: (partId: string, carSlot: 1 | 2) => void;
  onOrderAdvanceSpares?: (partType: AeroPartType, units?: number) => string | null;
  onOrderEmergencySpare?: (partType: AeroPartType, carSlot?: 1 | 2) => string | null;
  onFitPowertrainUnit: (carSlot: 1 | 2, type: PowertrainComponentType, unitId: string) => void;
  onUnlockF1Transition?: () => string | null;
  onSetF1TransitionChoice?: (powertrainId: string, concept: ConceptPhilosophy) => void;
  onRunPrivateTest?: (params: { driverId: string; focusArea: PrivateTestFocusArea; intensity: PrivateTestIntensity; circuitId?: string }) => string | null;
  onConvertEngineeringPoints?: (params: { projectId?: string; partType?: AeroPartType }) => string | null;
}

export const CarsRnDView: React.FC<CarsRnDViewProps> = ({
  career, onStartProject, onFitPart, onOrderAdvanceSpares, onOrderEmergencySpare,
  onFitPowertrainUnit, onUnlockF1Transition, onSetF1TransitionChoice, onRunPrivateTest, onConvertEngineeringPoints,
}) => {
  const team = career.teams.find((t) => t.id === career.playerTeamId)!;
  const ptSupplier = career.powertrains.find((p) => p.id === team.powertrainId);
  const unlocks = getProgressionUnlocks(career);
  const wearWarnings = getPartWearWarnings(team);
  const f1Suppliers = career.powertrains.filter((p) => p.id !== 'pt_mecachrome');
  const warehouseParts = team.partsInventory.filter((p) => p.fittedToCar === null);

  const [tab, setTab] = useState<'RND' | 'GARAGE' | 'POWERTRAIN'>(unlocks.canAccessF1RnD ? 'RND' : 'GARAGE');
  const [partType, setPartType] = useState<AeroPartType>('FRONT_WING');
  const [mode, setMode] = useState<'DESIGN' | 'RESEARCH' | 'MANUFACTURE'>(unlocks.stage === 'F2_F1_TRANSITION' ? 'RESEARCH' : 'DESIGN');
  const [pace, setPace] = useState<'NORMAL' | 'INTENSE' | 'RUSHED'>('NORMAL');
  const [engineersAssigned, setEngineersAssigned] = useState(3);
  const [windTunnelHours, setWindTunnelHours] = useState(20);
  const [cfdUnits, setCfdUnits] = useState(80);
  const [weightReductionKg, setWeightReductionKg] = useState(0.5);
  const [unitsToProduce, setUnitsToProduce] = useState(2);
  const [focusProfile, setFocusProfile] = useState({ lowSpeed: 65, mediumSpeed: 55, highSpeed: 50, topSpeed: 45, cooling: 40, tyrePreservation: 55 });
  const [justLaunchedKey, setJustLaunchedKey] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [transitionMsg, setTransitionMsg] = useState<string | null>(null);
  const [spareFeedback, setSpareFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [pendingPtConfirm, setPendingPtConfirm] = useState<{ carSlot: 1 | 2; type: PowertrainComponentType; unitId: string; reason: string; gridDropPlaces: number } | null>(null);

  useEffect(() => {
    if (!unlocks.canAccessF1RnD && tab !== 'GARAGE') setTab('GARAGE');
    else if (!unlocks.canAccessPowertrainPool && tab === 'POWERTRAIN') setTab('RND');
    if (unlocks.stage === 'F2_F1_TRANSITION') setMode((prev) => (prev === 'DESIGN' ? 'RESEARCH' : prev));
  }, [unlocks.canAccessF1RnD, unlocks.canAccessPowertrainPool, unlocks.stage, tab]);

  const effectiveWT = mode === 'MANUFACTURE' ? 0 : Math.min(windTunnelHours, team.atrPool.windTunnelHoursRemaining);
  const effectiveCfd = mode === 'MANUFACTURE' ? 0 : Math.min(cfdUnits, team.atrPool.cfdUnitsRemaining);
  const profileKey = getFocusProfileKey(focusProfile);
  const currentProjectKey = `${mode}:${partType}:${profileKey}`;
  const hasDiminishingPenalty = mode === 'DESIGN' && team.lastDesignProfileByPart[partType] === profileKey;
  const showDiminishingWarning = hasDiminishingPenalty && justLaunchedKey !== currentProjectKey;

  const baseScale = team.tier === 'GP2' ? 0.45 : 1.0;
  const estimatedCost = Math.round(
    (mode === 'MANUFACTURE' ? 480_000 * unitsToProduce : Math.round(1_150_000 * baseScale)) *
      (pace === 'INTENSE' ? 1.5 : pace === 'RUSHED' ? 2.0 : 1.0) +
      effectiveWT * (team.tier === 'GP2' ? 8_000 : 18_000) +
      effectiveCfd * (team.tier === 'GP2' ? 1_600 : 3_500)
  );

  const handleLaunchProject = () => {
    const err = onStartProject({
      partType, mode, pace, engineersAssigned, windTunnelHours: effectiveWT,
      cfdUnits: effectiveCfd, weightReductionKg, focusProfile, unitsToProduce,
    });
    setErrorMsg(err);
    if (!err) {
      const partLabel = CAR_PART_TYPES.find((p) => p.id === partType)?.label ?? partType;
      setJustLaunchedKey(currentProjectKey);
      setSuccessMsg(
        mode === 'MANUFACTURE'
          ? `Manufacturing order queued: ${unitsToProduce}x ${partLabel} warehouse spares.`
          : mode === 'RESEARCH' && unlocks.isF2
            ? `Next-Season F1 Research queued for ${partLabel}. Expertise carries directly onto your Season 2 F1 chassis!`
            : `${mode === 'DESIGN' ? 'Design' : 'Research'} project queued for ${partLabel}. Track progress in the Active Projects Queue.`
      );
    } else setSuccessMsg(null);
  };

  const handleShiftFocusProfile = () => {
    setJustLaunchedKey(null);
    setFocusProfile((prev) => ({
      ...prev,
      lowSpeed: prev.lowSpeed >= 80 ? prev.lowSpeed - 10 : prev.lowSpeed + 10,
      topSpeed: prev.topSpeed <= 30 ? prev.topSpeed + 10 : prev.topSpeed - 5,
    }));
  };

  const triggerAdvanceOrder = (pt: AeroPartType) => {
    if (!onOrderAdvanceSpares) return;
    const err = onOrderAdvanceSpares(pt, 2);
    setSpareFeedback(err ? { ok: false, msg: err } : {
      ok: true,
      msg: `Advance Order Placed: 2x ${pt.replace('_', ' ')} spares arriving in ${unlocks.isF2 ? '8' : '10'} days (Continue stops on arrival).`,
    });
  };

  const triggerEmergencyOrder = (pt: AeroPartType, fitSlot?: 1 | 2) => {
    if (!onOrderEmergencySpare) return;
    const err = onOrderEmergencySpare(pt, fitSlot);
    setSpareFeedback(err ? { ok: false, msg: err } : {
      ok: true,
      msg: fitSlot
        ? `Emergency Rush Complete: Fresh ${pt.replace('_', ' ')} flown in and fitted immediately to Car ${fitSlot}!`
        : `Emergency Rush Complete: Fresh ${pt.replace('_', ' ')} delivered directly into Warehouse.`,
    });
  };

  if (!unlocks.canAccessF1RnD) {
    return (
      <F2SpecGarageView
        career={career} team={team} ptSupplier={ptSupplier} unlocks={unlocks}
        warehouseParts={warehouseParts} wearWarnings={wearWarnings}
        spareFeedback={spareFeedback} transitionMsg={transitionMsg}
        onFitPart={onFitPart} onAdvanceOrder={triggerAdvanceOrder} onEmergencyOrder={triggerEmergencyOrder}
        onEarlyTransitionBid={() => {
          const err = onUnlockF1Transition?.() ?? null;
          if (err) setTransitionMsg(err);
          else { setTransitionMsg(null); setMode('RESEARCH'); setTab('RND'); }
        }}
        onRunPrivateTest={onRunPrivateTest}
        onConvertEngineeringPoints={onConvertEngineeringPoints}
      />
    );
  }

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#232B3A] pb-4">
        <div>
          <h1 className="font-display text-3xl font-bold">
            {unlocks.stage === 'F2_F1_TRANSITION' ? 'F1 Transition R&D & Spec F2 Garage' : 'Cars, Aero R&D & Powertrain'}
          </h1>
          <p className="text-xs text-[#8E9BAE] mt-1">
            Concept: {team.conceptPhilosophy.replace(/_/g, ' ')} · Supplier: {ptSupplier?.name} · ATR Resets {team.atrPool.nextResetDateLabel}
          </p>
        </div>
        <div className="flex items-center gap-1 bg-[#141923] p-1 border border-[#232B3A]">
          {(
            [
              { id: 'RND', label: unlocks.stage === 'F2_F1_TRANSITION' ? 'Next-Gen F1 R&D' : 'Design & Research', show: true },
              { id: 'GARAGE', label: 'Warehouse & Fitment', show: true },
              { id: 'POWERTRAIN', label: 'Powertrain Pool', show: unlocks.canAccessPowertrainPool },
            ] as const
          ).filter((t) => t.show).map((t) => (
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

      {unlocks.stage === 'F2_F1_TRANSITION' && (
        <F1TransitionDeck career={career} f1Suppliers={f1Suppliers} onSetF1TransitionChoice={onSetF1TransitionChoice} />
      )}

      <ExpertiseAtrStrip team={team} />

      {tab === 'RND' && (
        <div className="space-y-6">
          <RnDWorkbenchPanel
            team={team} isF2={unlocks.isF2} partType={partType} mode={mode} pace={pace}
            engineersAssigned={engineersAssigned} effectiveWindTunnelHours={effectiveWT} effectiveCfdUnits={effectiveCfd}
            weightReductionKg={weightReductionKg} unitsToProduce={unitsToProduce} focusProfile={focusProfile}
            estimatedCost={estimatedCost} hasDiminishingPenalty={hasDiminishingPenalty}
            showDiminishingWarning={showDiminishingWarning} errorMsg={errorMsg} successMsg={successMsg}
            onChangePartType={(pt) => { setPartType(pt); setJustLaunchedKey(null); }}
            onChangeMode={(m) => { setMode(m); setJustLaunchedKey(null); }}
            onChangePace={setPace} onChangeEngineers={setEngineersAssigned}
            onChangeWindTunnel={setWindTunnelHours} onChangeCfd={setCfdUnits}
            onChangeWeight={setWeightReductionKg} onChangeUnits={setUnitsToProduce}
            onChangeFocus={(f) => { setJustLaunchedKey(null); setFocusProfile(f); }}
            onShiftFocus={handleShiftFocusProfile} onLaunchProject={handleLaunchProject}
          />
          <CarsPrivateTestPanel career={career} onRunPrivateTest={onRunPrivateTest} onConvertEngineeringPoints={onConvertEngineeringPoints} />
        </div>
      )}

      {tab === 'GARAGE' && (
        <div className="space-y-6">
          <SpareLogisticsPanel
            team={team} warehouseParts={warehouseParts} wearWarnings={wearWarnings} isF2={unlocks.isF2}
            spareFeedback={spareFeedback} onAdvanceOrder={triggerAdvanceOrder} onEmergencyOrder={triggerEmergencyOrder}
          />
          <GarageWarehouseGrid team={team} warehouseParts={warehouseParts} isF2={unlocks.isF2} onFitPart={onFitPart} />
          <CarsPrivateTestPanel career={career} onRunPrivateTest={onRunPrivateTest} onConvertEngineeringPoints={onConvertEngineeringPoints} />
        </div>
      )}

      {tab === 'POWERTRAIN' && unlocks.canAccessPowertrainPool && (
        <PowertrainPoolGrid
          team={team}
          onRequestSwap={(carSlot, type, unitId) => {
            const preview = previewPowertrainChangePenalty(team, carSlot, type, unitId);
            if (preview.triggersPenalty) {
              setPendingPtConfirm({ carSlot, type, unitId, reason: preview.reason, gridDropPlaces: preview.gridDropPlaces });
            } else onFitPowertrainUnit(carSlot, type, unitId);
          }}
        />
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
