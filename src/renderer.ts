import { sampleCircuitSpline } from './engine/physics';
import { Circuit, LiveCarState, TrackFlagState } from './types';

export interface RenderSceneInput {
  circuit: Circuit;
  cars: LiveCarState[];
  flagState: TrackFlagState;
  waterDepthMm: number;
  gripLevel: number;
  renderMode: '3D_BROADCAST' | '2D_TACTICAL';
  cameraTargetCarId: string | null;
  reducedMotion: boolean;
  sessionType: 'RACE' | 'QUALIFYING';
}

export interface CameraState {
  camX: number;
  camY: number;
  camZoom: number;
}

export function renderTrackScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  st: RenderSceneInput,
  camIn: CameraState
): { settled: boolean; cam: CameraState } {
  if (w === 0 || h === 0) return { settled: true, cam: camIn };

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = st.waterDepthMm > 1.2 ? '#09111C' : '#0B0E14';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(35, 43, 58, 0.35)';
  ctx.lineWidth = 1;
  const gridStep = 64;
  for (let gx = 0; gx < w; gx += gridStep) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
    ctx.stroke();
  }
  for (let gy = 0; gy < h; gy += gridStep) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
  }

  let targetX = 500;
  let targetY = 300;
  let targetZoom = 1.0;

  if (st.cameraTargetCarId && st.renderMode === '3D_BROADCAST' && !st.reducedMotion) {
    const targetCar = st.cars.find((c) => c.carId === st.cameraTargetCarId);
    if (targetCar) {
      const pos = sampleCircuitSpline(st.circuit.splinePoints, targetCar.splineProgress);
      targetX = pos.x;
      targetY = pos.y;
      targetZoom = 1.65;
    }
  }

  const damp = st.reducedMotion ? 1 : 0.14;
  let camX = camIn.camX + (targetX - camIn.camX) * damp;
  let camY = camIn.camY + (targetY - camIn.camY) * damp;
  let camZoom = camIn.camZoom + (targetZoom - camIn.camZoom) * damp;
  if (Math.abs(targetX - camX) < 0.05) camX = targetX;
  if (Math.abs(targetY - camY) < 0.05) camY = targetY;
  if (Math.abs(targetZoom - camZoom) < 0.002) camZoom = targetZoom;

  ctx.save();
  const baseScale = Math.min(w / 1040, h / 640);
  ctx.translate(w * 0.5, h * 0.5);
  ctx.scale(baseScale * camZoom, baseScale * camZoom * (st.renderMode === '3D_BROADCAST' ? 0.84 : 1.0));
  if (st.renderMode === '3D_BROADCAST') {
    ctx.transform(1, 0, -0.1, 1, 0, 0);
  }
  ctx.translate(-camX, -camY);

  const samples = 240;
  const pts: { x: number; y: number; angle: number }[] = [];
  for (let i = 0; i < samples; i++) {
    pts.push(sampleCircuitSpline(st.circuit.splinePoints, i / samples));
  }

  const traceLoop = () => {
    ctx.beginPath();
    pts.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
  };

  traceLoop();
  ctx.strokeStyle = st.renderMode === '3D_BROADCAST' ? '#171E2B' : '#141923';
  ctx.lineWidth = 34;
  ctx.lineJoin = 'round';
  ctx.stroke();

  traceLoop();
  ctx.strokeStyle =
    st.flagState === 'YELLOW' || st.flagState === 'VSC' || st.flagState === 'SAFETY_CAR'
      ? 'rgba(255, 184, 0, 0.55)'
      : st.flagState === 'RED_FLAG'
        ? 'rgba(255, 46, 76, 0.7)'
        : '#2B3548';
  ctx.lineWidth = 24;
  ctx.stroke();

  traceLoop();
  ctx.strokeStyle = st.waterDepthMm > 1.0 ? '#1A2433' : '#1E2532';
  ctx.lineWidth = 18;
  ctx.stroke();

  traceLoop();
  const dryAlpha = Math.max(0.15, Math.min(0.85, st.gripLevel - st.waterDepthMm * 0.15));
  ctx.strokeStyle =
    st.waterDepthMm > 0.6 ? `rgba(56, 189, 248, ${dryAlpha * 0.45})` : `rgba(11, 14, 20, ${dryAlpha})`;
  ctx.lineWidth = 6;
  ctx.stroke();

  st.circuit.drsZones.forEach(([start, end]) => {
    ctx.beginPath();
    const startIdx = Math.floor(start * samples);
    const endIdx = end >= start ? Math.floor(end * samples) : Math.floor((end + 1) * samples);
    for (let i = startIdx; i <= endIdx; i++) {
      const p = pts[i % samples];
      if (i === startIdx) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.strokeStyle = '#00E5FF';
    ctx.lineWidth = 3;
    ctx.stroke();
  });

  const sf = pts[0];
  ctx.save();
  ctx.translate(sf.x, sf.y);
  ctx.rotate(sf.angle);
  ctx.fillStyle = '#F4F6F9';
  ctx.fillRect(-3, -12, 6, 24);
  ctx.fillStyle = '#0B0E14';
  ctx.fillRect(-3, -6, 6, 6);
  ctx.fillRect(-3, 6, 6, 6);
  ctx.restore();

  const avgLapSec = st.circuit.baseLapTimeSec + 3.0;
  const pitOffsetProgress = st.circuit.pitLaneLossSec / avgLapSec;
  if (st.sessionType !== 'QUALIFYING') {
    st.cars
      .filter((c) => c.isPlayer && c.status === 'RACING')
      .forEach((pCar) => {
        const ghostProg = (((pCar.splineProgress - pitOffsetProgress) % 1) + 1) % 1;
        const gp = sampleCircuitSpline(st.circuit.splinePoints, ghostProg);
        ctx.save();
        ctx.translate(gp.x, gp.y);
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.strokeStyle = pCar.teamColor;
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#F4F6F9';
        ctx.font = '600 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`PIT ${pCar.driverCode}`, 0, -12);
        ctx.restore();
      });
  }

  const orderedCars = [...st.cars]
    .filter((c) => c.status !== 'DNF')
    .sort((a, b) => (a.isPlayer === b.isPlayer ? b.position - a.position : a.isPlayer ? 1 : -1));

  orderedCars.forEach((car) => {
    const pos = sampleCircuitSpline(st.circuit.splinePoints, car.splineProgress);
    ctx.save();
    ctx.translate(pos.x, pos.y);

    if (car.isPlayer || car.carId === st.cameraTargetCarId) {
      ctx.beginPath();
      ctx.arc(0, 0, car.isPlayer ? 12 : 10, 0, Math.PI * 2);
      ctx.strokeStyle = car.isPlayer ? '#00D26A' : '#00E5FF';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.save();
    ctx.rotate(pos.angle);
    ctx.fillStyle = car.teamColor;
    ctx.fillRect(-9, -4, 18, 8);
    ctx.fillStyle = car.drsActive ? '#00E5FF' : '#F4F6F9';
    ctx.fillRect(-10, -5, 3, 10);
    ctx.fillRect(7, -4.5, 3, 9);
    ctx.restore();

    if (car.isPlayer || car.position <= 3 || car.carId === st.cameraTargetCarId) {
      ctx.fillStyle = 'rgba(11, 14, 20, 0.88)';
      ctx.fillRect(-18, -22, 36, 13);
      ctx.strokeStyle = car.teamColor;
      ctx.lineWidth = 1;
      ctx.strokeRect(-18, -22, 36, 13);
      ctx.fillStyle = '#F4F6F9';
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${car.position} ${car.driverCode}`, 0, -15.5);
    }

    ctx.restore();
  });

  ctx.restore();

  const settled =
    Math.abs(targetX - camX) <= 0.05 &&
    Math.abs(targetY - camY) <= 0.05 &&
    Math.abs(targetZoom - camZoom) <= 0.002;
  return { settled, cam: { camX, camY, camZoom } };
}
