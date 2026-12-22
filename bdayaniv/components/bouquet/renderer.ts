import { computeBouquetMetrics } from "@/lib/keepsake";
import {
  createButterflies,
  drawButterfly,
  drawTapPollen,
  type Butterfly,
  type PerchTarget,
  type TapPollen,
} from "@/components/bouquet/butterflies";

interface BloomSpec {
  id: number;
  x: number;
  y: number;
  z: number;
  radius: number;
  tiltX: number;
  tiltY: number;
  rotOffset: number;
  petalCount: number;
  phase: number;
  stemBend: number;
  bloomDelay: number;
}

interface BudSpec {
  x: number;
  y: number;
  angle: number;
  size: number;
  phase: number;
  stemBend: number;
  delay: number;
}

interface LeafSpec {
  attachT: number;
  angle: number;
  size: number;
  stemIdx: number;
  depth: 0 | 1;
}

interface EucalyptusSpec {
  baseX: number;
  baseY: number;
  tipX: number;
  tipY: number;
  ctrlX: number;
  ctrlY: number;
  pairs: number;
  leafSize: number;
}

interface BabysBreathSpec {
  baseX: number;
  baseY: number;
  tipX: number;
  tipY: number;
  spread: number;
  seed: number;
  depth: 0 | 1;
}

interface PollenMote {
  x: number;
  y: number;
  size: number;
  speed: number;
  drift: number;
  phase: number;
  alpha: number;
}

interface BokehOrb {
  x: number;
  y: number;
  radius: number;
  speed: number;
  drift: number;
  phase: number;
  alpha: number;
}

interface SparkleStar {
  x: number;
  y: number;
  size: number;
  rate: number;
  phase: number;
  tilt: number;
}

interface DriftingPetal {
  startX: number;
  driftAmp: number;
  speed: number;
  phase: number;
  size: number;
  spinRate: number;
  tumbleRate: number;
}

const GOLDEN_ANGLE = 2.399963229728653;

// 9 lush sunflowers arranged in a realistic asymmetric florist dome (back-to-front depth order)
const BLOOMS: BloomSpec[] = [
  { id: 0, x: -0.18, y: -0.32, z: 0.14, radius: 0.088, tiltX: -0.34, tiltY: -0.22, rotOffset: 0.3, petalCount: 22, phase: 0.5, stemBend: -0.07, bloomDelay: 0.22 },
  { id: 1, x: 0.02, y: -0.35, z: 0.18, radius: 0.095, tiltX: 0.05, tiltY: -0.24, rotOffset: 1.9, petalCount: 24, phase: 1.6, stemBend: 0.02, bloomDelay: 0.15 },
  { id: 2, x: 0.19, y: -0.31, z: 0.22, radius: 0.088, tiltX: 0.36, tiltY: -0.2, rotOffset: 1.1, petalCount: 22, phase: 2.7, stemBend: 0.08, bloomDelay: 0.28 },
  { id: 3, x: -0.25, y: -0.15, z: 0.42, radius: 0.098, tiltX: -0.38, tiltY: 0.04, rotOffset: 0.7, petalCount: 24, phase: 3.4, stemBend: -0.1, bloomDelay: 0.36 },
  { id: 4, x: 0.26, y: -0.14, z: 0.45, radius: 0.096, tiltX: 0.38, tiltY: 0.06, rotOffset: 2.3, petalCount: 24, phase: 4.3, stemBend: 0.1, bloomDelay: 0.42 },
  { id: 5, x: -0.09, y: -0.22, z: 0.56, radius: 0.104, tiltX: -0.16, tiltY: -0.06, rotOffset: 1.5, petalCount: 25, phase: 5.1, stemBend: -0.04, bloomDelay: 0.25 },
  { id: 6, x: -0.14, y: -0.02, z: 0.76, radius: 0.102, tiltX: -0.22, tiltY: 0.16, rotOffset: 2.8, petalCount: 24, phase: 0.9, stemBend: -0.06, bloomDelay: 0.45 },
  { id: 7, x: 0.16, y: -0.01, z: 0.8, radius: 0.102, tiltX: 0.24, tiltY: 0.16, rotOffset: 0.5, petalCount: 24, phase: 2.1, stemBend: 0.06, bloomDelay: 0.48 },
  { id: 8, x: 0.02, y: -0.11, z: 1.0, radius: 0.122, tiltX: 0.04, tiltY: 0.04, rotOffset: 0.15, petalCount: 28, phase: 0.1, stemBend: 0.01, bloomDelay: 0.08 },
];

const BUDS: BudSpec[] = [
  { x: -0.32, y: -0.26, angle: -0.62, size: 0.056, phase: 1.4, stemBend: -0.12, delay: 0.52 },
  { x: 0.33, y: -0.22, angle: 0.68, size: 0.054, phase: 3.9, stemBend: 0.13, delay: 0.56 },
];

const LEAVES: LeafSpec[] = [
  { attachT: 0.55, angle: -2.42, size: 0.155, stemIdx: 3, depth: 0 },
  { attachT: 0.56, angle: -0.72, size: 0.155, stemIdx: 4, depth: 0 },
  { attachT: 0.68, angle: -2.72, size: 0.14, stemIdx: 0, depth: 0 },
  { attachT: 0.66, angle: -0.45, size: 0.14, stemIdx: 2, depth: 0 },
  { attachT: 0.44, angle: -2.05, size: 0.135, stemIdx: 6, depth: 1 },
  { attachT: 0.46, angle: -1.08, size: 0.135, stemIdx: 7, depth: 1 },
];

const EUCALYPTUS: EucalyptusSpec[] = [
  { baseX: -0.05, baseY: 0.08, ctrlX: -0.26, ctrlY: -0.1, tipX: -0.38, tipY: -0.35, pairs: 6, leafSize: 0.036 },
  { baseX: 0.05, baseY: 0.08, ctrlX: 0.27, ctrlY: -0.09, tipX: 0.39, tipY: -0.34, pairs: 6, leafSize: 0.036 },
  { baseX: -0.02, baseY: 0.04, ctrlX: -0.16, ctrlY: -0.25, tipX: -0.24, tipY: -0.43, pairs: 5, leafSize: 0.032 },
  { baseX: 0.03, baseY: 0.04, ctrlX: 0.18, ctrlY: -0.24, tipX: 0.27, tipY: -0.42, pairs: 5, leafSize: 0.032 },
];

const BABYS_BREATH: BabysBreathSpec[] = [
  { baseX: -0.12, baseY: -0.06, tipX: -0.31, tipY: -0.37, spread: 0.075, seed: 11, depth: 0 },
  { baseX: 0.13, baseY: -0.06, tipX: 0.32, tipY: -0.36, spread: 0.075, seed: 23, depth: 0 },
  { baseX: 0.0, baseY: -0.12, tipX: -0.08, tipY: -0.43, spread: 0.065, seed: 37, depth: 0 },
  { baseX: 0.02, baseY: -0.12, tipX: 0.12, tipY: -0.42, spread: 0.065, seed: 53, depth: 0 },
  { baseX: -0.08, baseY: 0.02, tipX: -0.25, tipY: -0.03, spread: 0.055, seed: 71, depth: 1 },
  { baseX: 0.09, baseY: 0.02, tipX: 0.26, tipY: -0.02, spread: 0.055, seed: 89, depth: 1 },
];

function seeded(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

const POLLEN: PollenMote[] = Array.from({ length: 22 }, (_, i) => ({
  x: (seeded(i * 3 + 1) - 0.5) * 0.9,
  y: seeded(i * 3 + 2) * 1.05 - 0.52,
  size: 1.1 + seeded(i * 3 + 3) * 2.2,
  speed: 0.011 + seeded(i * 7 + 1) * 0.016,
  drift: 0.014 + seeded(i * 7 + 2) * 0.022,
  phase: seeded(i * 7 + 3) * Math.PI * 2,
  alpha: 0.16 + seeded(i * 7 + 4) * 0.36,
}));

const BOKEH_ORBS: BokehOrb[] = Array.from({ length: 8 }, (_, i) => ({
  x: (seeded(i * 11 + 2) - 0.5) * 0.88,
  y: seeded(i * 11 + 5) * 0.96 - 0.48,
  radius: 0.032 + seeded(i * 11 + 8) * 0.048,
  speed: 0.005 + seeded(i * 13 + 3) * 0.007,
  drift: 0.012 + seeded(i * 13 + 6) * 0.018,
  phase: seeded(i * 13 + 9) * Math.PI * 2,
  alpha: 0.06 + seeded(i * 13 + 12) * 0.075,
}));

const SPARKLES: SparkleStar[] = [
  { x: -0.34, y: -0.39, size: 7.5, rate: 0.52, phase: 0.3, tilt: 0.15 },
  { x: 0.33, y: -0.37, size: 7.0, rate: 0.61, phase: 1.7, tilt: -0.2 },
  { x: -0.05, y: -0.45, size: 8.5, rate: 0.44, phase: 2.8, tilt: 0.08 },
  { x: 0.18, y: -0.43, size: 6.2, rate: 0.68, phase: 4.1, tilt: -0.1 },
  { x: -0.41, y: -0.18, size: 6.5, rate: 0.56, phase: 5.0, tilt: 0.25 },
  { x: 0.41, y: -0.14, size: 6.8, rate: 0.49, phase: 0.9, tilt: -0.18 },
  { x: -0.22, y: -0.27, size: 5.4, rate: 0.72, phase: 3.3, tilt: 0.12 },
  { x: 0.22, y: -0.24, size: 5.8, rate: 0.64, phase: 2.1, tilt: -0.12 },
  { x: 0.07, y: -0.22, size: 6.0, rate: 0.58, phase: 4.6, tilt: 0.05 },
  { x: -0.28, y: 0.05, size: 5.6, rate: 0.47, phase: 1.2, tilt: 0.2 },
  { x: 0.29, y: 0.06, size: 5.5, rate: 0.53, phase: 3.9, tilt: -0.22 },
  { x: -0.16, y: 0.16, size: 4.8, rate: 0.66, phase: 5.6, tilt: 0.1 },
  { x: 0.19, y: 0.18, size: 5.0, rate: 0.51, phase: 2.5, tilt: -0.14 },
  { x: 0.01, y: -0.02, size: 5.2, rate: 0.7, phase: 0.7, tilt: 0.0 },
];

const DRIFTING_PETALS: DriftingPetal[] = [
  { startX: -0.24, driftAmp: 0.085, speed: 0.036, phase: 0.15, size: 0.028, spinRate: 0.55, tumbleRate: 1.3 },
  { startX: 0.16, driftAmp: 0.095, speed: 0.031, phase: 0.52, size: 0.025, spinRate: -0.48, tumbleRate: 1.1 },
  { startX: -0.02, driftAmp: 0.075, speed: 0.028, phase: 0.84, size: 0.023, spinRate: 0.62, tumbleRate: 1.45 },
];

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

function easeOutQuart(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 4);
}

function cubicBezierPoint(
  p0x: number,
  p0y: number,
  p1x: number,
  p1y: number,
  p2x: number,
  p2y: number,
  p3x: number,
  p3y: number,
  t: number
): [number, number] {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  return [
    uu * u * p0x + 3 * uu * t * p1x + 3 * u * tt * p2x + tt * t * p3x,
    uu * u * p0y + 3 * uu * t * p1y + 3 * u * tt * p2y + tt * t * p3y,
  ];
}

function quadBezierPoint(
  p0x: number,
  p0y: number,
  p1x: number,
  p1y: number,
  p2x: number,
  p2y: number,
  t: number
): [number, number] {
  const u = 1 - t;
  return [
    u * u * p0x + 2 * u * t * p1x + t * t * p2x,
    u * u * p0y + 2 * u * t * p1y + t * t * p2y,
  ];
}

function makeRadialSprite(
  size: number,
  stops: Array<[number, string]>
): HTMLCanvasElement {
  const off = document.createElement("canvas");
  off.width = size;
  off.height = size;
  const sctx = off.getContext("2d");
  if (sctx) {
    const r = size / 2;
    const g = sctx.createRadialGradient(r, r, r * 0.05, r, r, r);
    for (const [offset, color] of stops) {
      g.addColorStop(offset, color);
    }
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, size, size);
  }
  return off;
}

export interface DrawFrameOptions {
  elapsed: number;
  isActive: boolean;
  isStaticButterflies: boolean;
  pointerX?: number;
  pointerY?: number;
  clear?: boolean;
}

export interface BouquetRenderer {
  livePerches: PerchTarget[];
  butterflies: Butterfly[];
  tapPollen: TapPollen[];
  getMetrics: () => { unit: number; cx: number; cy: number };
  resize: (width: number, height: number, dpr: number, cardMode?: boolean) => boolean;
  drawFrame: (ctx: CanvasRenderingContext2D, opts: DrawFrameOptions) => void;
  dispose: () => void;
}

export function createBouquetRenderer(initialReducedMotion: boolean): BouquetRenderer {
  let width = 0;
  let height = 0;
  let dpr = 1;
  let cardMode = false;

  const headCache = new Map<number, { canvas: HTMLCanvasElement; size: number }>();
  let backWrapCanvas: HTMLCanvasElement | null = null;
  let frontWrapCanvas: HTMLCanvasElement | null = null;
  let backFoliageCanvas: HTMLCanvasElement | null = null;
  let frontFoliageCanvas: HTMLCanvasElement | null = null;
  let bowBodyCache: { canvas: HTMLCanvasElement; size: number } | null = null;

  // Reusable radial sprites eliminate ~10 gradient allocations per animation frame.
  const bokehSprite = makeRadialSprite(64, [
    [0, "rgba(255, 236, 174, 0.95)"],
    [0.38, "rgba(244, 186, 59, 0.55)"],
    [0.75, "rgba(201, 122, 26, 0.16)"],
    [1, "rgba(201, 122, 26, 0)"],
  ]);
  const haloSprite = makeRadialSprite(128, [
    [0, "rgba(244, 186, 59, 1)"],
    [0.45, "rgba(201, 122, 26, 0.36)"],
    [1, "rgba(14, 19, 15, 0)"],
  ]);
  const sheenSprite = makeRadialSprite(64, [
    [0, "rgba(255, 240, 185, 1)"],
    [0.55, "rgba(255, 240, 185, 0.35)"],
    [1, "rgba(255, 240, 185, 0)"],
  ]);

  const initialPerches: PerchTarget[] = BLOOMS.map((b) => ({
    id: b.id,
    x: b.x,
    y: b.y,
    z: b.z,
    radius: b.radius,
  }));
  const livePerches: PerchTarget[] = initialPerches.map((p) => ({ ...p }));
  const butterflies: Butterfly[] = createButterflies(initialPerches, initialReducedMotion);
  const tapPollen: TapPollen[] = [];

  const getMetrics = () => computeBouquetMetrics(width, height, cardMode);

  const makeLayerCanvas = (
    paint: (lctx: CanvasRenderingContext2D) => void
  ): HTMLCanvasElement | null => {
    const off = document.createElement("canvas");
    off.width = Math.max(1, Math.round(width * dpr));
    off.height = Math.max(1, Math.round(height * dpr));
    const lctx = off.getContext("2d");
    if (!lctx) return null;
    lctx.setTransform(off.width / width, 0, 0, off.height / height, 0, 0);
    lctx.imageSmoothingEnabled = true;
    lctx.imageSmoothingQuality = "high";
    paint(lctx);
    return off;
  };

  const paintBackWrap = (
    target: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    unit: number
  ) => {
    const knotY = cy + unit * 0.2;
    target.save();

    const sheets = [
      {
        pts: [
          [-0.1, 0.22],
          [-0.36, -0.16],
          [-0.27, -0.43],
          [-0.02, -0.35],
          [0.06, 0.22],
        ],
        c0: "#785A3E",
        c1: "#4B3624",
        c2: "#2C1E14",
      },
      {
        pts: [
          [-0.06, 0.22],
          [0.02, -0.35],
          [0.28, -0.42],
          [0.37, -0.15],
          [0.1, 0.22],
        ],
        c0: "#72553B",
        c1: "#473322",
        c2: "#2A1C12",
      },
      {
        pts: [
          [-0.08, 0.2],
          [-0.2, -0.36],
          [0.01, -0.45],
          [0.2, -0.36],
          [0.08, 0.2],
        ],
        c0: "#856547",
        c1: "#58402B",
        c2: "#332418",
      },
    ];

    for (const sh of sheets) {
      const grad = target.createLinearGradient(
        cx - unit * 0.2,
        cy - unit * 0.44,
        cx + unit * 0.12,
        knotY
      );
      grad.addColorStop(0, sh.c0);
      grad.addColorStop(0.58, sh.c1);
      grad.addColorStop(1, sh.c2);

      target.beginPath();
      sh.pts.forEach(([px, py], i) => {
        const x = cx + px * unit;
        const y = cy + py * unit;
        if (i === 0) target.moveTo(x, y);
        else target.lineTo(x, y);
      });
      target.closePath();
      target.fillStyle = grad;
      target.fill();
      target.strokeStyle = "rgba(235, 206, 168, 0.22)";
      target.lineWidth = Math.max(1, unit * 0.0024);
      target.stroke();
    }

    const tissueGrad = target.createRadialGradient(
      cx,
      cy - unit * 0.2,
      unit * 0.06,
      cx,
      cy - unit * 0.12,
      unit * 0.36
    );
    tissueGrad.addColorStop(0, "#E5DBC8");
    tissueGrad.addColorStop(0.55, "#BEB29B");
    tissueGrad.addColorStop(1, "#6E6350");

    target.beginPath();
    target.moveTo(cx - unit * 0.09, knotY);
    target.quadraticCurveTo(cx - unit * 0.29, cy - unit * 0.08, cx - unit * 0.25, cy - unit * 0.32);
    target.quadraticCurveTo(cx - unit * 0.14, cy - unit * 0.4, cx - unit * 0.02, cy - unit * 0.37);
    target.quadraticCurveTo(cx + unit * 0.13, cy - unit * 0.41, cx + unit * 0.25, cy - unit * 0.31);
    target.quadraticCurveTo(cx + unit * 0.29, cy - unit * 0.08, cx + unit * 0.09, knotY);
    target.closePath();
    target.fillStyle = tissueGrad;
    target.globalAlpha = 0.88;
    target.fill();

    target.strokeStyle = "rgba(74, 58, 40, 0.26)";
    target.lineWidth = Math.max(0.8, unit * 0.002);
    for (let p = -3; p <= 3; p++) {
      target.beginPath();
      target.moveTo(cx + p * unit * 0.015, knotY - unit * 0.04);
      target.quadraticCurveTo(
        cx + p * unit * 0.055,
        cy - unit * 0.12,
        cx + p * unit * 0.075,
        cy - unit * 0.33
      );
      target.stroke();
    }
    target.restore();
  };

  const paintFrontWrap = (
    target: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    unit: number
  ) => {
    const knotY = cy + unit * 0.2;
    const skirtBottom = cy + unit * 0.36;
    target.save();

    const skirtGrad = target.createLinearGradient(
      cx - unit * 0.09,
      knotY,
      cx + unit * 0.09,
      skirtBottom
    );
    skirtGrad.addColorStop(0, "#463322");
    skirtGrad.addColorStop(0.5, "#694F37");
    skirtGrad.addColorStop(1, "#3A291B");

    target.beginPath();
    target.moveTo(cx - unit * 0.048, knotY - unit * 0.01);
    target.lineTo(cx - unit * 0.095, skirtBottom);
    target.quadraticCurveTo(cx, skirtBottom + unit * 0.028, cx + unit * 0.095, skirtBottom);
    target.lineTo(cx + unit * 0.048, knotY - unit * 0.01);
    target.closePath();
    target.fillStyle = skirtGrad;
    target.fill();
    target.strokeStyle = "rgba(232, 200, 160, 0.16)";
    target.lineWidth = Math.max(0.9, unit * 0.002);
    target.stroke();

    const leftGrad = target.createLinearGradient(
      cx - unit * 0.24,
      cy + unit * 0.02,
      cx + unit * 0.04,
      knotY
    );
    leftGrad.addColorStop(0, "#8B6A4B");
    leftGrad.addColorStop(0.55, "#654B33");
    leftGrad.addColorStop(1, "#3C2B1D");

    target.beginPath();
    target.moveTo(cx - unit * 0.24, cy - unit * 0.01);
    target.quadraticCurveTo(cx - unit * 0.08, cy + unit * 0.07, cx + unit * 0.045, knotY);
    target.lineTo(cx - unit * 0.055, knotY + unit * 0.015);
    target.quadraticCurveTo(cx - unit * 0.18, cy + unit * 0.11, cx - unit * 0.24, cy - unit * 0.01);
    target.closePath();
    target.fillStyle = leftGrad;
    target.fill();
    target.strokeStyle = "rgba(244, 218, 182, 0.28)";
    target.lineWidth = Math.max(1, unit * 0.0024);
    target.stroke();

    const rightGrad = target.createLinearGradient(
      cx + unit * 0.24,
      cy,
      cx - unit * 0.04,
      knotY
    );
    rightGrad.addColorStop(0, "#947353");
    rightGrad.addColorStop(0.5, "#6E533A");
    rightGrad.addColorStop(1, "#412E1E");

    target.beginPath();
    target.moveTo(cx + unit * 0.24, cy);
    target.quadraticCurveTo(cx + unit * 0.08, cy + unit * 0.085, cx - unit * 0.042, knotY);
    target.lineTo(cx + unit * 0.055, knotY + unit * 0.015);
    target.quadraticCurveTo(cx + unit * 0.18, cy + unit * 0.12, cx + unit * 0.24, cy);
    target.closePath();
    target.fillStyle = rightGrad;
    target.fill();
    target.strokeStyle = "rgba(244, 218, 182, 0.3)";
    target.lineWidth = Math.max(1, unit * 0.0024);
    target.stroke();

    target.beginPath();
    target.moveTo(cx - unit * 0.22, cy - unit * 0.015);
    target.quadraticCurveTo(cx, cy + unit * 0.095, cx + unit * 0.22, cy - unit * 0.005);
    target.strokeStyle = "rgba(232, 222, 202, 0.34)";
    target.lineWidth = Math.max(1.4, unit * 0.0036);
    target.stroke();
    target.restore();
  };

  const paintEucalyptusSprig = (
    target: CanvasRenderingContext2D,
    spec: EucalyptusSpec,
    cx: number,
    cy: number,
    unit: number
  ) => {
    const p0x = cx + spec.baseX * unit;
    const p0y = cy + spec.baseY * unit;
    const p1x = cx + spec.ctrlX * unit;
    const p1y = cy + spec.ctrlY * unit;
    const p2x = cx + spec.tipX * unit;
    const p2y = cy + spec.tipY * unit;

    target.save();
    target.beginPath();
    target.moveTo(p0x, p0y);
    const segs = 12;
    for (let i = 1; i <= segs; i++) {
      const [qx, qy] = quadBezierPoint(p0x, p0y, p1x, p1y, p2x, p2y, i / segs);
      target.lineTo(qx, qy);
    }
    target.strokeStyle = "#486353";
    target.lineWidth = Math.max(1.3, unit * 0.0042);
    target.lineCap = "round";
    target.stroke();

    for (let p = 1; p <= spec.pairs; p++) {
      const u = p / (spec.pairs + 0.5);
      if (u < 0.18) continue;
      const [lx, ly] = quadBezierPoint(p0x, p0y, p1x, p1y, p2x, p2y, u);
      const [nx, ny] = quadBezierPoint(p0x, p0y, p1x, p1y, p2x, p2y, Math.min(1, u + 0.04));
      const tangent = Math.atan2(ny - ly, nx - lx);
      const taper = 1 - (p / spec.pairs) * 0.42;
      const lr = spec.leafSize * unit * taper;

      for (const side of [-1, 1] as const) {
        target.save();
        target.translate(lx, ly);
        target.rotate(tangent + side * 0.92);

        const grad = target.createRadialGradient(
          lr * 0.45,
          -lr * 0.15,
          lr * 0.08,
          lr * 0.5,
          0,
          lr
        );
        grad.addColorStop(0, "#7CA08A");
        grad.addColorStop(0.55, "#557663");
        grad.addColorStop(1, "#334C3E");

        target.beginPath();
        target.ellipse(lr * 0.62, 0, lr * 0.62, lr * 0.48, 0, 0, Math.PI * 2);
        target.fillStyle = grad;
        target.fill();
        target.strokeStyle = "rgba(186, 212, 196, 0.24)";
        target.lineWidth = Math.max(0.6, lr * 0.045);
        target.stroke();
        target.restore();
      }
    }
    target.restore();
  };

  const paintBabysBreath = (
    target: CanvasRenderingContext2D,
    spec: BabysBreathSpec,
    cx: number,
    cy: number,
    unit: number
  ) => {
    const bx = cx + spec.baseX * unit;
    const by = cy + spec.baseY * unit;
    const tx = cx + spec.tipX * unit;
    const ty = cy + spec.tipY * unit;

    target.save();
    target.strokeStyle = "rgba(110, 134, 98, 0.58)";
    target.lineWidth = Math.max(0.8, unit * 0.0022);
    target.beginPath();
    target.moveTo(bx, by);
    target.quadraticCurveTo((bx + tx) * 0.5, (by + ty) * 0.5 - unit * 0.03, tx, ty);
    target.stroke();

    const floretCount = 11;
    for (let i = 0; i < floretCount; i++) {
      const ang = seeded(spec.seed + i * 7) * Math.PI * 2;
      const dist = (0.28 + seeded(spec.seed + i * 13) * 0.72) * spec.spread * unit;
      const fx = tx + Math.cos(ang) * dist;
      const fy = ty + Math.sin(ang) * dist;

      target.beginPath();
      target.moveTo(tx + (bx - tx) * 0.25, ty + (by - ty) * 0.25);
      target.lineTo(fx, fy);
      target.strokeStyle = "rgba(128, 150, 114, 0.4)";
      target.lineWidth = Math.max(0.6, unit * 0.0016);
      target.stroke();

      const fr = Math.max(1.8, unit * (0.0065 + seeded(spec.seed + i * 19) * 0.0045));
      target.fillStyle = "rgba(248, 242, 228, 0.9)";
      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2 + i;
        target.beginPath();
        target.arc(
          fx + Math.cos(pa) * fr * 0.55,
          fy + Math.sin(pa) * fr * 0.55,
          fr * 0.52,
          0,
          Math.PI * 2
        );
        target.fill();
      }
      target.fillStyle = "rgba(234, 194, 108, 0.85)";
      target.beginPath();
      target.arc(fx, fy, fr * 0.32, 0, Math.PI * 2);
      target.fill();
    }
    target.restore();
  };

  const paintSunflowerHead = (
    target: CanvasRenderingContext2D,
    spec: BloomSpec,
    r: number
  ) => {
    const aura = target.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.42);
    aura.addColorStop(0, "rgba(244, 186, 59, 0.17)");
    aura.addColorStop(0.6, "rgba(201, 122, 26, 0.04)");
    aura.addColorStop(1, "rgba(201, 122, 26, 0)");
    target.fillStyle = aura;
    target.beginPath();
    target.arc(0, 0, r * 1.42, 0, Math.PI * 2);
    target.fill();

    if (Math.abs(spec.tiltX) > 0.2 || Math.abs(spec.tiltY) > 0.15) {
      const sepalShiftX = -spec.tiltX * r * 0.28;
      const sepalShiftY = -spec.tiltY * r * 0.28;
      for (let s = 0; s < 10; s++) {
        const sa = (s / 10) * Math.PI * 2 + spec.rotOffset;
        target.save();
        target.translate(sepalShiftX, sepalShiftY);
        target.rotate(sa);
        target.beginPath();
        target.moveTo(r * 0.24, 0);
        target.quadraticCurveTo(r * 0.56, -r * 0.12, r * 0.78, 0);
        target.quadraticCurveTo(r * 0.56, r * 0.12, r * 0.24, 0);
        target.fillStyle = s % 2 === 0 ? "#2A4D24" : "#3C6931";
        target.fill();
        target.restore();
      }
    }

    const layers = [
      { count: spec.petalCount, len: r * 1.05, wid: r * 0.21, offset: 0, base: "#843A06", mid: "#C66D0E", tip: "#EB9F1D" },
      { count: spec.petalCount, len: r * 0.99, wid: r * 0.195, offset: Math.PI / spec.petalCount, base: "#A75209", mid: "#E7991B", tip: "#FFD157" },
      { count: Math.floor(spec.petalCount * 0.85), len: r * 0.88, wid: r * 0.175, offset: 0.42, base: "#C1650C", mid: "#F4B42E", tip: "#FFE385" },
      { count: Math.floor(spec.petalCount * 0.62), len: r * 0.72, wid: r * 0.14, offset: 0.82, base: "#CF7310", mid: "#F9C94A", tip: "#FFF0B3" },
    ];

    const discR = r * 0.42;

    layers.forEach((layer, layerIdx) => {
      for (let i = 0; i < layer.count; i++) {
        const jitter = (seeded(spec.id * 97 + layerIdx * 31 + i) - 0.5) * 0.095;
        const a = (i / layer.count) * Math.PI * 2 + spec.rotOffset + layer.offset + jitter;
        const lenJitter = 0.9 + seeded(spec.id * 53 + layerIdx * 19 + i) * 0.2;
        const pLen = layer.len * lenJitter * 0.93;
        const pWid = layer.wid * (0.86 + seeded(spec.id * 41 + i) * 0.24);
        const curl = (seeded(spec.id * 71 + layerIdx * 17 + i) - 0.5) * pWid * 0.65;

        const dirLight = Math.cos(a) * 0.25 - Math.sin(a) * 0.5;
        const sheen = Math.max(0, dirLight) * 0.24;

        target.save();
        target.rotate(a);

        const pGrad = target.createLinearGradient(discR * 0.65, 0, pLen, 0);
        pGrad.addColorStop(0, layer.base);
        pGrad.addColorStop(0.52, layer.mid);
        pGrad.addColorStop(1, layer.tip);

        target.beginPath();
        target.moveTo(discR * 0.65, 0);
        target.bezierCurveTo(
          discR + (pLen - discR) * 0.26,
          -pWid,
          discR + (pLen - discR) * 0.74,
          -pWid * 0.68 + curl * 0.5,
          pLen,
          curl
        );
        target.bezierCurveTo(
          discR + (pLen - discR) * 0.74,
          pWid * 0.68 + curl * 0.5,
          discR + (pLen - discR) * 0.26,
          pWid,
          discR * 0.65,
          0
        );
        target.closePath();
        target.fillStyle = pGrad;
        target.fill();

        if (sheen > 0.03) {
          target.fillStyle = `rgba(255, 246, 206, ${sheen})`;
          target.fill();
        }

        target.strokeStyle = "rgba(115, 50, 6, 0.16)";
        target.lineWidth = Math.max(0.75, r * 0.011);
        target.beginPath();
        target.moveTo(discR * 0.78, -pWid * 0.12);
        target.quadraticCurveTo(pLen * 0.55, -pWid * 0.16, pLen * 0.86, curl * 0.7);
        target.moveTo(discR * 0.78, pWid * 0.12);
        target.quadraticCurveTo(pLen * 0.55, pWid * 0.16, pLen * 0.86, curl * 0.7);
        target.stroke();
        target.restore();
      }
    });

    const rimShadow = target.createRadialGradient(0, 0, discR * 0.82, 0, 0, discR * 1.18);
    rimShadow.addColorStop(0, "rgba(46, 20, 4, 0.55)");
    rimShadow.addColorStop(1, "rgba(46, 20, 4, 0)");
    target.fillStyle = rimShadow;
    target.beginPath();
    target.arc(0, 0, discR * 1.18, 0, Math.PI * 2);
    target.fill();

    const discGrad = target.createRadialGradient(
      -discR * 0.18,
      -discR * 0.18,
      discR * 0.06,
      0,
      0,
      discR
    );
    discGrad.addColorStop(0, "#1E0F06");
    discGrad.addColorStop(0.45, "#331A0B");
    discGrad.addColorStop(0.78, "#4A2711");
    discGrad.addColorStop(0.94, "#7A4517");
    discGrad.addColorStop(1, "#C47A1E");

    target.beginPath();
    target.arc(0, 0, discR, 0, Math.PI * 2);
    target.fillStyle = discGrad;
    target.fill();

    // Scale floret count to physical disc area so small mobile blooms stay crisp without moire.
    const seedCount = Math.max(72, Math.min(280, Math.round(discR * discR * 0.42)));
    for (let i = 1; i <= seedCount; i++) {
      const frac = i / seedCount;
      const sr = Math.sqrt(frac) * (discR * 0.92);
      const theta = i * GOLDEN_ANGLE + spec.rotOffset;
      const sx = Math.cos(theta) * sr;
      const sy = Math.sin(theta) * sr;
      const dotR = Math.max(1.0, discR * (0.042 + frac * 0.026));

      if (frac > 0.8) {
        target.fillStyle = `rgba(248, 189, 72, ${0.52 + (frac - 0.8) * 1.8})`;
      } else if (frac > 0.62) {
        target.fillStyle = "rgba(176, 102, 32, 0.84)";
      } else if (frac > 0.34) {
        target.fillStyle = "rgba(104, 54, 19, 0.84)";
      } else {
        target.fillStyle = "rgba(58, 28, 11, 0.9)";
      }
      target.beginPath();
      target.arc(sx, sy, dotR, 0, Math.PI * 2);
      target.fill();
    }
  };

  // Pre-bake static ribbon waist band, double silk loops, and knot once per resize.
  const paintBowBody = (target: CanvasRenderingContext2D, s: number) => {
    const bandGrad = target.createLinearGradient(-s * 0.65, 0, s * 0.65, 0);
    bandGrad.addColorStop(0, "#8E5B33");
    bandGrad.addColorStop(0.32, "#E6BC8D");
    bandGrad.addColorStop(0.55, "#FFF0D4");
    bandGrad.addColorStop(0.8, "#C68F5D");
    bandGrad.addColorStop(1, "#7F4F2B");
    target.fillStyle = bandGrad;
    target.beginPath();
    target.roundRect(-s * 0.46, -s * 0.13, s * 0.92, s * 0.25, s * 0.08);
    target.fill();

    const drawLoop = (dir: -1 | 1, scale: number, tilt: number, bright: boolean) => {
      target.save();
      target.rotate(dir * tilt);
      const ls = s * scale;
      const lGrad = target.createLinearGradient(0, -ls * 0.55, dir * ls * 1.15, ls * 0.45);
      lGrad.addColorStop(0, "#915B32");
      lGrad.addColorStop(0.32, bright ? "#F0CCA2" : "#DFB484");
      lGrad.addColorStop(0.62, bright ? "#FFF2D9" : "#F5D9B4");
      lGrad.addColorStop(1, "#AE7747");

      target.beginPath();
      target.moveTo(0, 0);
      target.bezierCurveTo(
        dir * ls * 0.56,
        -ls * 0.7,
        dir * ls * 1.28,
        -ls * 0.3,
        dir * ls * 1.04,
        ls * 0.24
      );
      target.bezierCurveTo(dir * ls * 0.84, ls * 0.62, dir * ls * 0.34, ls * 0.3, 0, ls * 0.07);
      target.closePath();
      target.fillStyle = lGrad;
      target.fill();

      target.beginPath();
      target.moveTo(dir * ls * 0.14, 0);
      target.quadraticCurveTo(dir * ls * 0.56, -ls * 0.14, dir * ls * 0.78, ls * 0.04);
      target.strokeStyle = "rgba(88, 48, 20, 0.36)";
      target.lineWidth = Math.max(1.1, ls * 0.055);
      target.stroke();
      target.restore();
    };

    drawLoop(-1, 1.04, -0.14, false);
    drawLoop(1, 1.04, -0.14, false);
    drawLoop(-1, 0.82, 0.18, true);
    drawLoop(1, 0.82, 0.18, true);

    const knotGrad = target.createRadialGradient(-s * 0.06, -s * 0.06, s * 0.04, 0, 0, s * 0.28);
    knotGrad.addColorStop(0, "#FFF4DD");
    knotGrad.addColorStop(0.55, "#E2B584");
    knotGrad.addColorStop(1, "#945E34");

    target.beginPath();
    target.roundRect(-s * 0.21, -s * 0.16, s * 0.42, s * 0.32, s * 0.11);
    target.fillStyle = knotGrad;
    target.fill();
  };

  const drawLeaf = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    angle: number,
    len: number,
    scale: number,
    lightX: number
  ) => {
    if (scale <= 0.01) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);

    const w = len * 0.54;
    const grad = ctx.createLinearGradient(0, -w * 0.6, len, w * 0.6);
    grad.addColorStop(0, "#193318");
    grad.addColorStop(0.52, lightX > 0 ? "#315B28" : "#294D23");
    grad.addColorStop(1, "#4B7A37");

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(len * 0.18, -w * 1.15, len * 0.68, -w * 0.8, len, 0);
    ctx.bezierCurveTo(len * 0.68, w * 0.8, len * 0.18, w * 1.15, 0, 0);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = "rgba(182, 209, 134, 0.2)";
    ctx.lineWidth = Math.max(0.9, len * 0.016);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(len * 0.04, 0);
    ctx.quadraticCurveTo(len * 0.5, -len * 0.02, len * 0.92, 0);
    ctx.strokeStyle = "rgba(176, 208, 128, 0.3)";
    ctx.lineWidth = Math.max(0.9, len * 0.02);
    ctx.stroke();

    for (let v = 1; v <= 3; v++) {
      const vx = len * v * 0.22;
      const vw = w * (0.48 - v * 0.08);
      ctx.beginPath();
      ctx.moveTo(vx, 0);
      ctx.quadraticCurveTo(vx + len * 0.1, -vw * 0.6, vx + len * 0.2, -vw);
      ctx.moveTo(vx, 0);
      ctx.quadraticCurveTo(vx + len * 0.1, vw * 0.6, vx + len * 0.2, vw);
      ctx.strokeStyle = "rgba(176, 208, 128, 0.15)";
      ctx.lineWidth = Math.max(0.7, len * 0.011);
      ctx.stroke();
    }
    ctx.restore();
  };

  const drawSunflowerBud = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    angle: number,
    size: number,
    progress: number
  ) => {
    if (progress <= 0.01) return;
    const s = size * (0.2 + 0.8 * progress);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.rotate(i * 0.16);
      const pg = ctx.createLinearGradient(0, -s * 0.15, 0, -s * 1.12);
      pg.addColorStop(0, "#B85C0B");
      pg.addColorStop(0.55, "#F2B12C");
      pg.addColorStop(1, "#FFE388");
      ctx.beginPath();
      ctx.moveTo(-s * 0.16, -s * 0.2);
      ctx.quadraticCurveTo(0, -s * 1.25, s * 0.16, -s * 0.2);
      ctx.closePath();
      ctx.fillStyle = pg;
      ctx.fill();
      ctx.restore();
    }

    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.rotate(i * 0.28);
      const sg = ctx.createLinearGradient(0, s * 0.25, 0, -s * 0.72);
      sg.addColorStop(0, "#1E3B1D");
      sg.addColorStop(0.6, "#345E2C");
      sg.addColorStop(1, "#52813C");
      ctx.beginPath();
      ctx.moveTo(0, s * 0.22);
      ctx.bezierCurveTo(-s * 0.26, -s * 0.08, -s * 0.18, -s * 0.46, 0, -s * 0.72);
      ctx.bezierCurveTo(s * 0.18, -s * 0.46, s * 0.26, -s * 0.08, 0, s * 0.22);
      ctx.closePath();
      ctx.fillStyle = sg;
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  };

  const drawSunflowerHead = (
    ctx: CanvasRenderingContext2D,
    spec: BloomSpec,
    hx: number,
    hy: number,
    unit: number,
    bloomProgress: number,
    t: number,
    lightX: number,
    lightY: number,
    duskWarmth: number
  ) => {
    if (bloomProgress <= 0.01) return;
    const fullR = spec.radius * unit;
    const scaleProg = 0.18 + 0.82 * bloomProgress;
    const squashX = 1 - Math.abs(spec.tiltX) * 0.24;
    const squashY = 1 - Math.abs(spec.tiltY) * 0.24;
    const nod = Math.sin(t * 0.9 + spec.phase) * 0.03;
    const unfurlRot = (1 - bloomProgress) * 0.34 * (spec.id % 2 === 0 ? 1 : -1);

    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(spec.tiltX * 0.34 + nod + unfurlRot);
    ctx.scale(squashX * scaleProg, squashY * scaleProg);
    if (bloomProgress < 0.99) {
      ctx.globalAlpha = Math.min(1, bloomProgress * 1.45);
    }

    const cached = headCache.get(spec.id);
    if (cached) {
      ctx.drawImage(cached.canvas, -cached.size / 2, -cached.size / 2, cached.size, cached.size);
      // Reuse pre-baked sheen sprite instead of allocating a radial gradient per bloom per frame.
      const prevAlpha = ctx.globalAlpha;
      const sheenR = fullR * 1.02;
      ctx.globalAlpha = prevAlpha * (0.08 + duskWarmth * 0.05);
      ctx.drawImage(
        sheenSprite,
        lightX * fullR * 0.32 - sheenR,
        lightY * fullR * 0.32 - sheenR,
        sheenR * 2,
        sheenR * 2
      );
      ctx.globalAlpha = prevAlpha;
    }
    ctx.restore();
  };

  const drawSatinBow = (
    ctx: CanvasRenderingContext2D,
    kx: number,
    ky: number,
    unit: number,
    bowProgress: number,
    t: number
  ) => {
    if (bowProgress <= 0.01) return;
    const s = unit * 0.135 * bowProgress;
    const tailSway = Math.sin(t * 1.2) * s * 0.14;

    ctx.save();
    ctx.translate(kx, ky);

    const drawTail = (dir: -1 | 1) => {
      const grad = ctx.createLinearGradient(0, 0, dir * s * 0.85, s * 1.7);
      grad.addColorStop(0, "#A97143");
      grad.addColorStop(0.4, "#ECC59A");
      grad.addColorStop(0.7, "#C8905D");
      grad.addColorStop(1, "#8D5A33");

      ctx.beginPath();
      ctx.moveTo(dir * s * 0.1, s * 0.05);
      ctx.bezierCurveTo(
        dir * s * 0.34 + tailSway * 0.4,
        s * 0.58,
        dir * s * 0.56 + tailSway,
        s * 1.05,
        dir * s * 0.78 + tailSway * 1.25,
        s * 1.54
      );
      ctx.lineTo(dir * s * 0.54 + tailSway * 1.2, s * 1.4);
      ctx.lineTo(dir * s * 0.42 + tailSway * 1.12, s * 1.64);
      ctx.bezierCurveTo(
        dir * s * 0.28 + tailSway * 0.8,
        s * 1.12,
        dir * s * 0.12 + tailSway * 0.3,
        s * 0.64,
        dir * -s * 0.05,
        s * 0.08
      );
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
    };

    drawTail(-1);
    drawTail(1);

    if (bowBodyCache) {
      const drawSize = bowBodyCache.size * bowProgress;
      ctx.drawImage(bowBodyCache.canvas, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
    }
    ctx.restore();
  };

  const rebuildCaches = () => {
    headCache.clear();
    const { unit, cx, cy } = getMetrics();
    if (width < 2 || height < 2) return;

    // Supersample rotated/squashed bloom & bow sprites so petals stay razor-sharp on mobile.
    const spriteScale = cardMode ? 2 : Math.min(4, Math.max(dpr * 1.5, 3));

    for (const spec of BLOOMS) {
      const r = spec.radius * unit;
      const size = Math.ceil(r * 3.1);
      const off = document.createElement("canvas");
      off.width = Math.max(1, Math.round(size * spriteScale));
      off.height = Math.max(1, Math.round(size * spriteScale));
      const offCtx = off.getContext("2d");
      if (offCtx) {
        const sx = off.width / size;
        const sy = off.height / size;
        offCtx.setTransform(sx, 0, 0, sy, off.width / 2, off.height / 2);
        offCtx.imageSmoothingEnabled = true;
        offCtx.imageSmoothingQuality = "high";
        paintSunflowerHead(offCtx, spec, r);
        headCache.set(spec.id, { canvas: off, size });
      }
    }

    const bowS = unit * 0.135;
    const bowSize = Math.ceil(bowS * 2.8);
    const bowOff = document.createElement("canvas");
    bowOff.width = Math.max(1, Math.round(bowSize * spriteScale));
    bowOff.height = Math.max(1, Math.round(bowSize * spriteScale));
    const bowCtx = bowOff.getContext("2d");
    if (bowCtx) {
      const sx = bowOff.width / bowSize;
      const sy = bowOff.height / bowSize;
      bowCtx.setTransform(sx, 0, 0, sy, bowOff.width / 2, bowOff.height / 2);
      bowCtx.imageSmoothingEnabled = true;
      bowCtx.imageSmoothingQuality = "high";
      paintBowBody(bowCtx, bowS);
      bowBodyCache = { canvas: bowOff, size: bowSize };
    }

    backWrapCanvas = makeLayerCanvas((lctx) => paintBackWrap(lctx, cx, cy, unit));
    frontWrapCanvas = makeLayerCanvas((lctx) => paintFrontWrap(lctx, cx, cy, unit));
    backFoliageCanvas = makeLayerCanvas((lctx) => {
      EUCALYPTUS.forEach((sp) => paintEucalyptusSprig(lctx, sp, cx, cy, unit));
      BABYS_BREATH.filter((bb) => bb.depth === 0).forEach((bb) =>
        paintBabysBreath(lctx, bb, cx, cy, unit)
      );
    });
    frontFoliageCanvas = makeLayerCanvas((lctx) => {
      BABYS_BREATH.filter((bb) => bb.depth === 1).forEach((bb) =>
        paintBabysBreath(lctx, bb, cx, cy, unit)
      );
    });
  };

  const resize = (nextW: number, nextH: number, nextDpr: number, nextCardMode = false): boolean => {
    if (
      nextW === width &&
      nextH === height &&
      nextDpr === dpr &&
      nextCardMode === cardMode &&
      headCache.size > 0
    ) {
      return false;
    }
    width = nextW;
    height = nextH;
    dpr = nextDpr;
    cardMode = nextCardMode;
    rebuildCaches();
    return true;
  };

  const drawFrame = (ctx: CanvasRenderingContext2D, opts: DrawFrameOptions) => {
    const {
      elapsed,
      isActive,
      isStaticButterflies,
      pointerX = 0,
      pointerY = 0,
      clear = true,
    } = opts;

    ctx.save();
    // Match the exact backing-store pixel ratio to avoid subpixel stretch/blur on mobile.
    const scaleX = width > 0 ? ctx.canvas.width / width : dpr;
    const scaleY = height > 0 ? ctx.canvas.height / height : dpr;
    ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    if (clear) {
      ctx.clearRect(0, 0, width, height);
    }

    const { unit, cx, cy } = getMetrics();
    const knotX = cx;
    const knotY = cy + unit * 0.2;
    const stemBaseY = cy + unit * 0.42;

    const t = isActive ? elapsed : 0;
    const wrapGrowth = isActive ? easeOutCubic(t / 1.05) : 0;
    const stemGrowth = isActive ? easeOutCubic((t - 0.12) / 1.3) : 0;
    const foliageGrowth = isActive ? easeOutCubic((t - 0.42) / 1.15) : 0;
    const bowGrowth = isActive ? easeOutCubic((t - 1.65) / 1.05) : 0;

    const duskWarmth = 0.5 + 0.5 * Math.sin(t * 0.3);
    const lightX = Math.cos(t * 0.22) * 0.45 + pointerX * 0.45;
    const lightY = -0.55 + Math.sin(t * 0.18) * 0.2 + pointerY * 0.25;

    // Layer 0: Warm twilight candlelight halo sprite + cached drifting bokeh orbs
    const glowX = cx + lightX * unit * 0.08;
    const glowY = cy - unit * 0.14 + lightY * unit * 0.04;
    const haloR = unit * 0.58;
    ctx.save();
    ctx.globalAlpha = isActive ? 0.17 + duskWarmth * 0.05 : 0.08;
    ctx.drawImage(haloSprite, glowX - haloR, glowY - haloR, haloR * 2, haloR * 2);
    ctx.restore();

    if (isActive) {
      const bokehVis = Math.min(1, Math.max(0, (t - 0.3) / 1.4));
      ctx.save();
      for (const orb of BOKEH_ORBS) {
        const yNorm = ((((orb.y - t * orb.speed + 0.48) % 0.96) + 0.96) % 0.96) - 0.48;
        const xNorm = orb.x + Math.sin(t * 0.35 + orb.phase) * orb.drift;
        const pulse = 0.72 + 0.28 * Math.sin(t * 0.55 + orb.phase);
        const r = orb.radius * unit;
        ctx.globalAlpha = orb.alpha * pulse * bokehVis;
        ctx.drawImage(bokehSprite, cx + xNorm * unit - r, cy + yNorm * unit - r, r * 2, r * 2);
      }
      ctx.restore();
    }

    // Layer 1: Pre-baked back kraft paper fan + pleated cream tissue lining
    if (backWrapCanvas && wrapGrowth > 0.01) {
      const ws = 0.86 + 0.14 * wrapGrowth;
      ctx.save();
      ctx.globalAlpha = Math.min(1, wrapGrowth * 1.35);
      ctx.translate(cx, knotY);
      ctx.scale(ws, ws);
      ctx.translate(-cx, -knotY);
      ctx.drawImage(backWrapCanvas, 0, 0, width, height);
      ctx.restore();
    }

    // Layer 2: Pre-baked back eucalyptus & airy baby's breath
    if (backFoliageCanvas && foliageGrowth > 0.01) {
      const fs = 0.55 + 0.45 * foliageGrowth;
      const swayRot = Math.sin(t * 0.92) * 0.018;
      ctx.save();
      ctx.globalAlpha = Math.min(1, foliageGrowth * 1.3);
      ctx.translate(cx, knotY);
      ctx.rotate(swayRot);
      ctx.scale(fs, fs);
      ctx.translate(-cx, -knotY);
      ctx.drawImage(backFoliageCanvas, 0, 0, width, height);
      ctx.restore();
    }

    const computed = BLOOMS.map((b, idx) => {
      const swayAmp = unit * (0.008 + (1 - b.z) * 0.004);
      const sx = Math.sin(t * 1.0 + b.phase) * swayAmp;
      const sy = Math.cos(t * 0.78 + b.phase) * swayAmp * 0.4;
      const fullHeadX = cx + b.x * unit + sx;
      const fullHeadY = cy + b.y * unit + sy;

      livePerches[idx].x = (fullHeadX - cx) / Math.max(1, unit);
      livePerches[idx].y = (fullHeadY - cy) / Math.max(1, unit);

      const baseX = knotX - b.x * unit * 0.22;
      const ctrl1X = knotX + b.stemBend * unit * 0.35;
      const ctrl1Y = knotY - unit * 0.08;
      const ctrl2X = fullHeadX + b.stemBend * unit * 0.5;
      const ctrl2Y = (knotY + fullHeadY) * 0.5;

      const [curHeadX, curHeadY] = cubicBezierPoint(
        baseX,
        stemBaseY,
        ctrl1X,
        ctrl1Y,
        ctrl2X,
        ctrl2Y,
        fullHeadX,
        fullHeadY,
        stemGrowth
      );

      return {
        spec: b,
        baseX,
        ctrl1X,
        ctrl1Y,
        ctrl2X,
        ctrl2Y,
        fullHeadX,
        fullHeadY,
        curHeadX,
        curHeadY,
      };
    });

    LEAVES.filter((l) => l.depth === 0).forEach((leaf) => {
      const st = computed[leaf.stemIdx];
      const [lx, ly] = cubicBezierPoint(
        st.baseX,
        stemBaseY,
        st.ctrl1X,
        st.ctrl1Y,
        st.ctrl2X,
        st.ctrl2Y,
        st.fullHeadX,
        st.fullHeadY,
        leaf.attachT * stemGrowth
      );
      const leafSway = Math.sin(t * 0.95 + leaf.stemIdx) * 0.045;
      drawLeaf(ctx, lx, ly, leaf.angle + leafSway, leaf.size * unit, foliageGrowth, lightX);
    });

    // Shared vertical stem gradient replaces 9 per-stem gradient allocations per frame.
    if (stemGrowth > 0.01) {
      const sharedStemGrad = ctx.createLinearGradient(knotX, stemBaseY, knotX, cy - unit * 0.35);
      sharedStemGrad.addColorStop(0, "#244320");
      sharedStemGrad.addColorStop(0.55, "#325C2A");
      sharedStemGrad.addColorStop(1, "#497737");
      ctx.strokeStyle = sharedStemGrad;
      ctx.lineCap = "round";

      computed.forEach((st) => {
        const steps = 16;
        ctx.beginPath();
        ctx.moveTo(st.baseX, stemBaseY);
        for (let s = 1; s <= steps; s++) {
          const u = (s / steps) * stemGrowth;
          const [px, py] = cubicBezierPoint(
            st.baseX,
            stemBaseY,
            st.ctrl1X,
            st.ctrl1Y,
            st.ctrl2X,
            st.ctrl2Y,
            st.fullHeadX,
            st.fullHeadY,
            u
          );
          ctx.lineTo(px, py);
        }
        ctx.lineWidth = Math.max(2.4, unit * (0.0095 + st.spec.z * 0.003));
        ctx.stroke();
      });
    }

    BUDS.forEach((bud) => {
      const budProg = isActive ? easeOutCubic((t - bud.delay) / 1.2) : 0;
      if (budProg <= 0.01) return;
      const sway = Math.sin(t * 1.1 + bud.phase) * unit * 0.008;
      const p0x = knotX;
      const p0y = knotY - unit * 0.06;
      const p2x = cx + bud.x * unit + sway;
      const p2y = cy + bud.y * unit;
      const p1x = cx + bud.stemBend * unit;
      const p1y = (knotY + p2y) * 0.5;

      const segs = 10;
      ctx.beginPath();
      ctx.moveTo(p0x, p0y);
      for (let s = 1; s <= segs; s++) {
        const [sx, sy] = quadBezierPoint(p0x, p0y, p1x, p1y, p2x, p2y, (s / segs) * budProg);
        ctx.lineTo(sx, sy);
      }
      ctx.strokeStyle = "#315B29";
      ctx.lineWidth = Math.max(2, unit * 0.0075);
      ctx.lineCap = "round";
      ctx.stroke();

      const [curBx, curBy] = quadBezierPoint(p0x, p0y, p1x, p1y, p2x, p2y, budProg);
      drawSunflowerBud(ctx, curBx, curBy, bud.angle + sway * 0.01, bud.size * unit, budProg);
    });

    // Layer 3: Back & mid-tier sunflowers
    computed
      .filter((st) => st.spec.z < 0.62)
      .forEach((st) => {
        const bloomProgress = isActive
          ? easeOutQuart((t - (0.68 + st.spec.bloomDelay)) / 1.4)
          : 0;
        drawSunflowerHead(
          ctx,
          st.spec,
          st.curHeadX,
          st.curHeadY,
          unit,
          bloomProgress,
          t,
          lightX,
          lightY,
          duskWarmth
        );
      });

    // Layer 4: Mid-depth butterflies weaving behind foreground blooms
    if (isActive) {
      butterflies
        .filter((b) => b.z < 0.65)
        .forEach((b) => drawButterfly(ctx, b, cx, cy, unit, t, isStaticButterflies));
    }

    // Layer 5: Foreground heart leaves, baby's breath, and hero sunflowers
    LEAVES.filter((l) => l.depth === 1).forEach((leaf) => {
      const st = computed[leaf.stemIdx];
      const [lx, ly] = cubicBezierPoint(
        st.baseX,
        stemBaseY,
        st.ctrl1X,
        st.ctrl1Y,
        st.ctrl2X,
        st.ctrl2Y,
        st.fullHeadX,
        st.fullHeadY,
        leaf.attachT * stemGrowth
      );
      const leafSway = Math.sin(t * 1.05 + leaf.stemIdx) * 0.045;
      drawLeaf(ctx, lx, ly, leaf.angle + leafSway, leaf.size * unit, foliageGrowth, lightX);
    });

    if (frontFoliageCanvas && foliageGrowth > 0.01) {
      const fs = 0.6 + 0.4 * foliageGrowth;
      ctx.save();
      ctx.globalAlpha = Math.min(1, foliageGrowth * 1.3);
      ctx.translate(cx, knotY);
      ctx.rotate(Math.sin(t * 1.05 + 1.2) * 0.015);
      ctx.scale(fs, fs);
      ctx.translate(-cx, -knotY);
      ctx.drawImage(frontFoliageCanvas, 0, 0, width, height);
      ctx.restore();
    }

    computed
      .filter((st) => st.spec.z >= 0.62)
      .forEach((st) => {
        const bloomProgress = isActive
          ? easeOutQuart((t - (0.68 + st.spec.bloomDelay)) / 1.4)
          : 0;
        drawSunflowerHead(
          ctx,
          st.spec,
          st.curHeadX,
          st.curHeadY,
          unit,
          bloomProgress,
          t,
          lightX,
          lightY,
          duskWarmth
        );
      });

    // Layer 6: Front diagonal kraft wrap collar + satin bow
    if (frontWrapCanvas && wrapGrowth > 0.01) {
      const ws = 0.86 + 0.14 * wrapGrowth;
      ctx.save();
      ctx.globalAlpha = Math.min(1, wrapGrowth * 1.4);
      ctx.translate(cx, knotY);
      ctx.scale(ws, ws);
      ctx.translate(-cx, -knotY);
      ctx.drawImage(frontWrapCanvas, 0, 0, width, height);
      ctx.restore();
    }
    drawSatinBow(ctx, knotX, knotY, unit, bowGrowth, t);

    // Layer 7: Foreground butterflies, tap pollen, ambient pollen, sparkles, drifting petals
    if (isActive) {
      butterflies
        .filter((b) => b.z >= 0.65)
        .forEach((b) => drawButterfly(ctx, b, cx, cy, unit, t, isStaticButterflies));

      drawTapPollen(ctx, tapPollen, cx, cy, unit);

      const moteVisibility = Math.min(1, Math.max(0, (t - 1.15) / 1.35));
      POLLEN.forEach((m) => {
        const yNorm = ((((m.y - t * m.speed + 0.52) % 1.05) + 1.05) % 1.05) - 0.52;
        const xNorm = m.x + Math.sin(t * 0.7 + m.phase) * m.drift;
        const px = cx + xNorm * unit;
        const py = cy + yNorm * unit;
        const twinkle = 0.6 + 0.4 * Math.sin(t * 1.8 + m.phase);
        const alpha = m.alpha * twinkle * moteVisibility;
        if (alpha <= 0.02) return;

        ctx.beginPath();
        ctx.arc(px, py, m.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 224, 130, ${alpha})`;
        ctx.fill();
      });

      const sparkleVis = Math.min(1, Math.max(0, (t - 1.4) / 1.4));
      const activeSparkles = isStaticButterflies ? SPARKLES.slice(0, 6) : SPARKLES;
      for (const sp of activeSparkles) {
        const wave = isStaticButterflies
          ? 0.78
          : Math.pow(0.5 + 0.5 * Math.sin(t * sp.rate * Math.PI * 2 + sp.phase), 2.2);
        const alpha = wave * 0.88 * sparkleVis;
        if (alpha <= 0.04) continue;
        const sx = cx + sp.x * unit;
        const sy = cy + sp.y * unit;
        const sr = sp.size * (0.55 + 0.45 * wave) * (unit / 420);

        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(sp.tilt + (isStaticButterflies ? 0 : Math.sin(t * 0.4 + sp.phase) * 0.14));
        ctx.fillStyle = `rgba(255, 244, 204, ${alpha})`;
        ctx.beginPath();
        ctx.moveTo(0, -sr);
        ctx.quadraticCurveTo(sr * 0.12, -sr * 0.12, sr, 0);
        ctx.quadraticCurveTo(sr * 0.12, sr * 0.12, 0, sr);
        ctx.quadraticCurveTo(-sr * 0.12, sr * 0.12, -sr, 0);
        ctx.quadraticCurveTo(-sr * 0.12, -sr * 0.12, 0, -sr);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = `rgba(244, 186, 59, ${alpha * 0.45})`;
        ctx.beginPath();
        ctx.arc(0, 0, sr * 0.28, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (!isStaticButterflies && t > 2.2) {
        const petalVis = Math.min(1, (t - 2.2) / 1.5);
        for (const dp of DRIFTING_PETALS) {
          const cycle = (t * dp.speed + dp.phase) % 1;
          const edgeFade = Math.sin(cycle * Math.PI);
          const alpha = edgeFade * 0.78 * petalVis;
          if (alpha <= 0.02) continue;
          const px =
            cx + (dp.startX + Math.sin(cycle * Math.PI * 3 + dp.phase * 6) * dp.driftAmp) * unit;
          const py = cy + (-0.42 + cycle * 0.88) * unit;
          const pl = dp.size * unit;
          const tumble = 0.32 + 0.68 * Math.abs(Math.cos(t * dp.tumbleRate + dp.phase * 5));

          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(t * dp.spinRate + dp.phase * 4);
          ctx.scale(1, tumble);
          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.moveTo(-pl * 0.55, 0);
          ctx.bezierCurveTo(-pl * 0.15, -pl * 0.38, pl * 0.32, -pl * 0.28, pl * 0.58, 0);
          ctx.bezierCurveTo(pl * 0.32, pl * 0.28, -pl * 0.15, pl * 0.38, -pl * 0.55, 0);
          ctx.closePath();
          ctx.fillStyle = "#F4BA3B";
          ctx.fill();
          ctx.restore();
        }
      }
    }

    ctx.restore();
  };

  const dispose = () => {
    headCache.clear();
    backWrapCanvas = null;
    frontWrapCanvas = null;
    backFoliageCanvas = null;
    frontFoliageCanvas = null;
    bowBodyCache = null;
  };

  return {
    livePerches,
    butterflies,
    tapPollen,
    getMetrics,
    resize,
    drawFrame,
    dispose,
  };
}
