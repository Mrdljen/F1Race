import React, { useEffect, useRef } from 'react';
import { CameraState, renderTrackScene } from '../renderer';
import { Circuit, LiveCarState, TrackFlagState } from '../types';

interface TrackCanvasProps {
  circuit: Circuit;
  cars: LiveCarState[];
  flagState: TrackFlagState;
  waterDepthMm: number;
  gripLevel: number;
  renderMode: '3D_BROADCAST' | '2D_TACTICAL';
  cameraTargetCarId: string | null;
  reducedMotion: boolean;
  sessionType?: 'RACE' | 'QUALIFYING';
}

export const TrackCanvas: React.FC<TrackCanvasProps> = ({
  circuit,
  cars,
  flagState,
  waterDepthMm,
  gripLevel,
  renderMode,
  cameraTargetCarId,
  reducedMotion,
  sessionType = 'RACE',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    circuit,
    cars,
    flagState,
    waterDepthMm,
    gripLevel,
    renderMode,
    cameraTargetCarId,
    reducedMotion,
    sessionType,
  });
  const drawRef = useRef<() => void>(() => {});

  useEffect(() => {
    stateRef.current = {
      circuit,
      cars,
      flagState,
      waterDepthMm,
      gripLevel,
      renderMode,
      cameraTargetCarId,
      reducedMotion,
      sessionType,
    };
    drawRef.current();
  }, [circuit, cars, flagState, waterDepthMm, gripLevel, renderMode, cameraTargetCarId, reducedMotion, sessionType]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let cam: CameraState = { camX: 500, camY: 300, camZoom: 1 };

    const scheduleDraw = () => {
      if (!rafId) rafId = requestAnimationFrame(draw);
    };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
      scheduleDraw();
    };

    const draw = () => {
      rafId = 0;
      const res = renderTrackScene(ctx, canvas.width, canvas.height, stateRef.current, cam);
      cam = res.cam;
      if (!res.settled) {
        rafId = requestAnimationFrame(draw);
      }
    };

    drawRef.current = scheduleDraw;
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);
    resize();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0B0E14]" data-testid="race-track-canvas-container">
      <canvas ref={canvasRef} className="block h-full w-full" data-testid="race-track-canvas" />
    </div>
  );
};
