"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const subscribeReducedMotion = (onChange: () => void) => {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
};
const getReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const getServerReducedMotion = () => false;

interface SunflowerBouquetProps {
  started: boolean;
}

interface BloomSpec {
  id: number;
  x: number; // normalized [-0.45..0.45]
  y: number; // normalized [-0.45..0.15]
  z: number; // depth for sorting (smaller = further back)
  radius: number;
  tiltX: number; // horizontal foreshortening
  tiltY: number; // vertical foreshortening
  rotOffset: number;
  petalCount: number;
  phase: number;
  stemBend: number;
  bloomDelay: number;
}

interface LeafSpec {
  attachT: number;
  angle: number;
  size: number;
  stemIdx: number;
  depth: number;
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

const GOLDEN_ANGLE = 2.399963229728653;

// Back-to-front depth order so blooms overlap naturally in 3D space.
const BLOOMS: BloomSpec[] = [
  { id: 0, x: -0.17, y: -0.34, z: 0.1, radius: 0.118, tiltX: -0.22, tiltY: -0.15, rotOffset: 0.3, petalCount: 20, phase: 0.6, stemBend: -0.07, bloomDelay: 0.25 },
  { id: 1, x: 0.16, y: -0.33, z: 0.15, radius: 0.115, tiltX: 0.24, tiltY: -0.14, rotOffset: 1.1, petalCount: 20, phase: 1.8, stemBend: 0.08, bloomDelay: 0.32 },
  { id: 2, x: 0.01, y: -0.38, z: 0.22, radius: 0.128, tiltX: 0.02, tiltY: -0.18, rotOffset: 2.0, petalCount: 22, phase: 2.9, stemBend: 0.01, bloomDelay: 0.18 },
  { id: 3, x: -0.25, y: -0.16, z: 0.45, radius: 0.125, tiltX: -0.32, tiltY: 0.05, rotOffset: 0.8, petalCount: 22, phase: 3.7, stemBend: -0.11, bloomDelay: 0.42 },
  { id: 4, x: 0.25, y: -0.15, z: 0.48, radius: 0.126, tiltX: 0.3, tiltY: 0.06, rotOffset: 1.7, petalCount: 22, phase: 4.5, stemBend: 0.11, bloomDelay: 0.48 },
  { id: 5, x: -0.11, y: -0.08, z: 0.72, radius: 0.132, tiltX: -0.14, tiltY: 0.12, rotOffset: 2.5, petalCount: 24, phase: 5.2, stemBend: -0.05, bloomDelay: 0.35 },
  { id: 6, x: 0.06, y: -0.18, z: 1.0, radius: 0.152, tiltX: 0.05, tiltY: 0.04, rotOffset: 0.15, petalCount: 26, phase: 0.1, stemBend: 0.02, bloomDelay: 0.1 },
];

const LEAVES: LeafSpec[] = [
  { attachT: 0.46, angle: -2.35, size: 0.175, stemIdx: 3, depth: 0 },
  { attachT: 0.48, angle: -0.78, size: 0.175, stemIdx: 4, depth: 0 },
  { attachT: 0.68, angle: -2.65, size: 0.155, stemIdx: 0, depth: 0 },
  { attachT: 0.66, angle: -0.5, size: 0.155, stemIdx: 1, depth: 0 },
  { attachT: 0.3, angle: -2.15, size: 0.145, stemIdx: 5, depth: 1 },
  { attachT: 0.32, angle: -0.95, size: 0.145, stemIdx: 6, depth: 1 },
];

// Deterministic pseudo-random helper so petals and pollen never shimmer between frames.
function seeded(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

const POLLEN: PollenMote[] = Array.from({ length: 24 }, (_, i) => ({
  x: (seeded(i * 3 + 1) - 0.5) * 0.92,
  y: seeded(i * 3 + 2) * 1.1 - 0.55,
  size: 1.2 + seeded(i * 3 + 3) * 2.4,
  speed: 0.012 + seeded(i * 7 + 1) * 0.018,
  drift: 0.015 + seeded(i * 7 + 2) * 0.025,
  phase: seeded(i * 7 + 3) * Math.PI * 2,
  alpha: 0.18 + seeded(i * 7 + 4) * 0.42,
}));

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
  const x = uu * u * p0x + 3 * uu * t * p1x + 3 * u * tt * p2x + tt * t * p3x;
  const y = uu * u * p0y + 3 * uu * t * p1y + 3 * u * tt * p2y + tt * t * p3y;
  return [x, y];
}

export default function SunflowerBouquet({ started }: SunflowerBouquetProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotion,
    getServerReducedMotion
  );
  const [pausedOverride, setPausedOverride] = useState<boolean | null>(null);
  const isPaused = pausedOverride ?? prefersReducedMotion;

  const startedRef = useRef(started);
  const pausedRef = useRef(isPaused);
  const reducedMotionRef = useRef(prefersReducedMotion);
  const elapsedRef = useRef(prefersReducedMotion ? 4.2 : 0);
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerCurrentRef = useRef({ x: 0, y: 0 });
  const syncLoopRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    startedRef.current = started;
    pausedRef.current = isPaused;
    syncLoopRef.current?.();
  }, [started, isPaused]);

  useEffect(() => {
    reducedMotionRef.current = prefersReducedMotion;
    if (prefersReducedMotion) {
      elapsedRef.current = Math.max(elapsedRef.current, 4.2);
    }
    syncLoopRef.current?.();
  }, [prefersReducedMotion]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = container.clientWidth;
    let height = container.clientHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const headCache = new Map<number, { canvas: HTMLCanvasElement; size: number }>();

    const resize = () => {
      width = container.clientWidth;
      height = container.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      headCache.clear();
    };

    resize();
    const ro = new ResizeObserver(() => {
      resize();
      drawFrame(elapsedRef.current);
    });
    ro.observe(container);

    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const onPointerMove = (e: PointerEvent) => {
      if (!finePointer) return;
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
      pointerTargetRef.current = {
        x: Math.max(-1, Math.min(1, nx)),
        y: Math.max(-1, Math.min(1, ny)),
      };
    };

    const onPointerLeave = () => {
      pointerTargetRef.current = { x: 0, y: 0 };
    };

    container.addEventListener("pointermove", onPointerMove, { passive: true });
    container.addEventListener("pointerleave", onPointerLeave, { passive: true });

    const drawLeaf = (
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

      const w = len * 0.52;
      const grad = ctx.createLinearGradient(0, -w * 0.6, len, w * 0.6);
      const warmRim = lightX * 0.12;
      grad.addColorStop(0, "#1D371C");
      grad.addColorStop(0.55, warmRim > 0 ? "#355E2B" : "#2D5226");
      grad.addColorStop(1, "#4F7E39");

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(len * 0.2, -w * 1.12, len * 0.68, -w * 0.78, len, 0);
      ctx.bezierCurveTo(len * 0.68, w * 0.78, len * 0.2, w * 1.12, 0, 0);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.strokeStyle = "rgba(182, 209, 134, 0.22)";
      ctx.lineWidth = Math.max(1, len * 0.018);
      ctx.stroke();

      // Central midrib and subtle veins
      ctx.beginPath();
      ctx.moveTo(len * 0.04, 0);
      ctx.quadraticCurveTo(len * 0.5, -len * 0.02, len * 0.92, 0);
      ctx.strokeStyle = "rgba(176, 208, 128, 0.32)";
      ctx.lineWidth = Math.max(1, len * 0.022);
      ctx.stroke();

      for (let v = 1; v <= 3; v++) {
        const vt = v * 0.22;
        const vx = len * vt;
        const vw = w * (0.48 - v * 0.08);
        ctx.beginPath();
        ctx.moveTo(vx, 0);
        ctx.quadraticCurveTo(vx + len * 0.1, -vw * 0.6, vx + len * 0.2, -vw);
        ctx.moveTo(vx, 0);
        ctx.quadraticCurveTo(vx + len * 0.1, vw * 0.6, vx + len * 0.2, vw);
        ctx.strokeStyle = "rgba(176, 208, 128, 0.16)";
        ctx.lineWidth = Math.max(0.8, len * 0.012);
        ctx.stroke();
      }
      ctx.restore();
    };

    const paintSunflowerHead = (
      target: CanvasRenderingContext2D,
      spec: BloomSpec,
      r: number,
      bloomProgress: number,
      lightX: number,
      lightY: number,
      duskWarmth: number
    ) => {
      // Soft warm petal aura behind each bloom
      const aura = target.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.45);
      aura.addColorStop(0, `rgba(244, 186, 59, ${(0.18 + duskWarmth * 0.08) * bloomProgress})`);
      aura.addColorStop(0.6, `rgba(201, 122, 26, ${0.05 * bloomProgress})`);
      aura.addColorStop(1, "rgba(201, 122, 26, 0)");
      target.fillStyle = aura;
      target.beginPath();
      target.arc(0, 0, r * 1.45, 0, Math.PI * 2);
      target.fill();

      // Three staggered petal layers (back amber, mid gold, front luminous highlight)
      const layers = [
        { count: spec.petalCount, len: r * 1.03, wid: r * 0.21, offset: 0, base: "#9E4E0B", mid: "#D47D12", tip: "#F2B12C" },
        { count: spec.petalCount, len: r * 0.96, wid: r * 0.19, offset: Math.PI / spec.petalCount, base: "#BA610C", mid: "#ECA01F", tip: "#FFD76A" },
        { count: Math.floor(spec.petalCount * 0.72), len: r * 0.79, wid: r * 0.16, offset: 0.45, base: "#CE710E", mid: "#F5BA36", tip: "#FFE799" },
      ];

      const discR = r * 0.43;
      const cupFactor = 0.94 - duskWarmth * 0.05;

      layers.forEach((layer, layerIdx) => {
        for (let i = 0; i < layer.count; i++) {
          const jitter = (seeded(spec.id * 97 + layerIdx * 31 + i) - 0.5) * 0.09;
          const a = (i / layer.count) * Math.PI * 2 + spec.rotOffset + layer.offset + jitter;
          const lenJitter = 0.92 + seeded(spec.id * 53 + layerIdx * 19 + i) * 0.16;
          const pLen = layer.len * lenJitter * cupFactor * (0.45 + 0.55 * bloomProgress);
          const pWid = layer.wid * (0.9 + seeded(spec.id * 41 + i) * 0.2);

          // Directional lighting relative to candlelight source
          const dirLight = Math.cos(a) * lightX + Math.sin(a) * lightY;
          const sheen = Math.max(0, dirLight) * 0.22;

          target.save();
          target.rotate(a);

          const pGrad = target.createLinearGradient(discR * 0.68, 0, pLen, 0);
          pGrad.addColorStop(0, layer.base);
          pGrad.addColorStop(0.55, layer.mid);
          pGrad.addColorStop(1, layer.tip);

          target.beginPath();
          target.moveTo(discR * 0.68, 0);
          target.bezierCurveTo(
            discR + (pLen - discR) * 0.28,
            -pWid,
            discR + (pLen - discR) * 0.72,
            -pWid * 0.72,
            pLen,
            0
          );
          target.bezierCurveTo(
            discR + (pLen - discR) * 0.72,
            pWid * 0.72,
            discR + (pLen - discR) * 0.28,
            pWid,
            discR * 0.68,
            0
          );
          target.closePath();
          target.fillStyle = pGrad;
          target.fill();

          if (sheen > 0.03) {
            target.fillStyle = `rgba(255, 244, 198, ${sheen})`;
            target.fill();
          }

          // Subtle central petal vein
          target.beginPath();
          target.moveTo(discR * 0.8, 0);
          target.lineTo(pLen * 0.82, 0);
          target.strokeStyle = "rgba(122, 56, 8, 0.22)";
          target.lineWidth = Math.max(0.7, r * 0.011);
          target.stroke();

          target.restore();
        }
      });

      // Center seed disc base
      const discGrad = target.createRadialGradient(-discR * 0.22, -discR * 0.22, discR * 0.08, 0, 0, discR);
      discGrad.addColorStop(0, "#4B2611");
      discGrad.addColorStop(0.58, "#2C160A");
      discGrad.addColorStop(0.88, "#1E0F07");
      discGrad.addColorStop(1, "#6C3B14");

      target.beginPath();
      target.arc(0, 0, discR, 0, Math.PI * 2);
      target.fillStyle = discGrad;
      target.fill();

      // Golden-angle phyllotaxis seed spiral (137.508 deg)
      const seedCount = Math.floor(110 + spec.radius * 520);
      for (let i = 1; i <= seedCount; i++) {
        const frac = i / seedCount;
        const sr = Math.sqrt(frac) * (discR * 0.92);
        const theta = i * GOLDEN_ANGLE + spec.rotOffset;
        const sx = Math.cos(theta) * sr;
        const sy = Math.sin(theta) * sr;
        const dotR = Math.max(0.9, discR * (0.045 + frac * 0.03));

        if (frac > 0.78) {
          target.fillStyle = `rgba(235, 166, 56, ${0.42 + (frac - 0.78) * 1.4})`;
        } else if (frac > 0.45) {
          target.fillStyle = "rgba(124, 67, 25, 0.78)";
        } else {
          target.fillStyle = "rgba(74, 38, 16, 0.85)";
        }
        target.beginPath();
        target.arc(sx, sy, dotR, 0, Math.PI * 2);
        target.fill();
      }
    };

    const drawSunflowerHead = (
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
      const r = spec.radius * unit * (0.18 + 0.82 * bloomProgress);
      const squashX = 1 - Math.abs(spec.tiltX) * 0.22;
      const squashY = 1 - Math.abs(spec.tiltY) * 0.22;
      const nod = Math.sin(t * 0.9 + spec.phase) * 0.035;

      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(spec.tiltX * 0.35 + nod);
      ctx.scale(squashX, squashY);

      if (bloomProgress >= 0.999) {
        // Cache fully bloomed head to avoid rebuilding ~380 gradients + ~1,200 seeds per frame.
        let cached = headCache.get(spec.id);
        if (!cached) {
          const size = Math.ceil(r * 3.05);
          const off = document.createElement("canvas");
          off.width = Math.max(1, Math.ceil(size * dpr));
          off.height = Math.max(1, Math.ceil(size * dpr));
          const offCtx = off.getContext("2d");
          if (offCtx) {
            offCtx.scale(dpr, dpr);
            offCtx.translate(size / 2, size / 2);
            paintSunflowerHead(offCtx, spec, r, 1, 0.25, -0.5, 0.5);
            cached = { canvas: off, size };
            headCache.set(spec.id, cached);
          }
        }
        if (cached) {
          ctx.drawImage(
            cached.canvas,
            -cached.size / 2,
            -cached.size / 2,
            cached.size,
            cached.size
          );
          // Cheap dynamic candlelight tint over the cached head
          const sheenGrad = ctx.createRadialGradient(
            lightX * r * 0.45,
            lightY * r * 0.45,
            r * 0.05,
            0,
            0,
            r * 1.15
          );
          sheenGrad.addColorStop(0, `rgba(255, 240, 185, ${0.09 + duskWarmth * 0.06})`);
          sheenGrad.addColorStop(1, "rgba(255, 240, 185, 0)");
          ctx.fillStyle = sheenGrad;
          ctx.beginPath();
          ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        paintSunflowerHead(ctx, spec, r, bloomProgress, lightX, lightY, duskWarmth);
      }

      ctx.restore();
    };

    const drawSatinBow = (
      kx: number,
      ky: number,
      unit: number,
      bowProgress: number,
      t: number
    ) => {
      if (bowProgress <= 0.01) return;
      const s = unit * 0.145 * bowProgress;
      const tailSway = Math.sin(t * 1.25) * s * 0.14;

      ctx.save();
      ctx.translate(kx, ky);

      // Ribbon tails swaying behind the knot
      const drawTail = (dir: -1 | 1) => {
        const grad = ctx.createLinearGradient(0, 0, dir * s * 0.9, s * 1.8);
        grad.addColorStop(0, "#B47B4B");
        grad.addColorStop(0.45, "#E6BC8E");
        grad.addColorStop(0.75, "#C78E5A");
        grad.addColorStop(1, "#9B653A");

        ctx.beginPath();
        ctx.moveTo(dir * s * 0.08, s * 0.06);
        ctx.bezierCurveTo(
          dir * s * 0.35 + tailSway * 0.4,
          s * 0.65,
          dir * s * 0.55 + tailSway,
          s * 1.15,
          dir * s * 0.78 + tailSway * 1.2,
          s * 1.62
        );
        ctx.lineTo(dir * s * 0.52 + tailSway * 1.15, s * 1.5);
        ctx.lineTo(dir * s * 0.42 + tailSway * 1.1, s * 1.72);
        ctx.bezierCurveTo(
          dir * s * 0.28 + tailSway * 0.8,
          s * 1.2,
          dir * s * 0.12 + tailSway * 0.3,
          s * 0.7,
          dir * -s * 0.06,
          s * 0.1
        );
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();
      };

      drawTail(-1);
      drawTail(1);

      // Left and right satin bow loops
      const drawLoop = (dir: -1 | 1) => {
        const lGrad = ctx.createLinearGradient(0, -s * 0.55, dir * s * 1.15, s * 0.45);
        lGrad.addColorStop(0, "#9E673B");
        lGrad.addColorStop(0.35, "#E9C398");
        lGrad.addColorStop(0.62, "#FCE5C4");
        lGrad.addColorStop(1, "#BA8250");

        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(
          dir * s * 0.58,
          -s * 0.72,
          dir * s * 1.28,
          -s * 0.32,
          dir * s * 1.05,
          s * 0.24
        );
        ctx.bezierCurveTo(dir * s * 0.85, s * 0.62, dir * s * 0.34, s * 0.32, 0, s * 0.08);
        ctx.closePath();
        ctx.fillStyle = lGrad;
        ctx.fill();

        // Inner satin fold shadow
        ctx.beginPath();
        ctx.moveTo(dir * s * 0.14, 0);
        ctx.quadraticCurveTo(dir * s * 0.58, -s * 0.14, dir * s * 0.78, s * 0.04);
        ctx.strokeStyle = "rgba(92, 52, 22, 0.38)";
        ctx.lineWidth = Math.max(1.2, s * 0.06);
        ctx.stroke();
      };

      drawLoop(-1);
      drawLoop(1);

      // Center satin wrap knot
      const knotGrad = ctx.createRadialGradient(-s * 0.06, -s * 0.06, s * 0.04, 0, 0, s * 0.26);
      knotGrad.addColorStop(0, "#FFF0D6");
      knotGrad.addColorStop(0.55, "#E0B280");
      knotGrad.addColorStop(1, "#9B6438");

      ctx.beginPath();
      ctx.roundRect(-s * 0.21, -s * 0.16, s * 0.42, s * 0.32, s * 0.11);
      ctx.fillStyle = knotGrad;
      ctx.fill();

      ctx.restore();
    };

    const drawFrame = (elapsed: number) => {
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      // Smooth pointer damping for subtle candlelight shift
      pointerCurrentRef.current.x += (pointerTargetRef.current.x - pointerCurrentRef.current.x) * 0.06;
      pointerCurrentRef.current.y += (pointerTargetRef.current.y - pointerCurrentRef.current.y) * 0.06;

      const unit = Math.min(width * 0.92, height * 0.88);
      const cx = width * 0.5;
      const cy = height * 0.56;
      const knotX = cx;
      const knotY = cy + unit * 0.17;
      const stemBaseY = cy + unit * 0.42;

      const isActive = startedRef.current || reducedMotionRef.current;
      const t = isActive ? elapsed : 0;
      const stemGrowth = isActive ? easeOutCubic(t / 1.35) : 0;
      const bowGrowth = isActive ? easeOutCubic((t - 1.7) / 1.1) : 0;

      // Gentle twilight candlelight warmth cycle
      const duskWarmth = 0.5 + 0.5 * Math.sin(t * 0.32);
      const lightX = Math.cos(t * 0.22) * 0.45 + pointerCurrentRef.current.x * 0.45;
      const lightY = -0.55 + Math.sin(t * 0.18) * 0.2 + pointerCurrentRef.current.y * 0.25;

      // Ambient twilight candlelight halo behind bouquet
      const glowX = cx + lightX * unit * 0.09;
      const glowY = cy - unit * 0.15 + lightY * unit * 0.05;
      const halo = ctx.createRadialGradient(glowX, glowY, unit * 0.04, glowX, glowY, unit * 0.56);
      const haloStrength = isActive ? 0.17 + duskWarmth * 0.05 : 0.08;
      halo.addColorStop(0, `rgba(244, 186, 59, ${haloStrength})`);
      halo.addColorStop(0.45, `rgba(201, 122, 26, ${haloStrength * 0.38})`);
      halo.addColorStop(1, "rgba(14, 19, 15, 0)");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, width, height);

      // Compute swayed head positions and cubic stem curves
      const computed = BLOOMS.map((b) => {
        const swayAmp = unit * (0.009 + (1 - b.z) * 0.004);
        const sx = Math.sin(t * 1.05 + b.phase) * swayAmp;
        const sy = Math.cos(t * 0.8 + b.phase) * swayAmp * 0.4;
        const fullHeadX = cx + b.x * unit + sx;
        const fullHeadY = cy + b.y * unit + sy;

        const baseX = knotX - b.x * unit * 0.34;
        const ctrl1X = knotX + b.stemBend * unit * 0.4;
        const ctrl1Y = knotY - unit * 0.1;
        const ctrl2X = fullHeadX + b.stemBend * unit * 0.6;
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

      // Back leaves
      const leafGrowth = isActive ? easeOutCubic((t - 0.55) / 1.1) : 0;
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
        const leafSway = Math.sin(t * 1.0 + leaf.stemIdx) * 0.05;
        drawLeaf(lx, ly, leaf.angle + leafSway, leaf.size * unit, leafGrowth, lightX);
      });

      // Stems gathered tightly through the ribbon knot
      if (stemGrowth > 0.01) {
        computed.forEach((st) => {
          const steps = 18;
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
          const stemGrad = ctx.createLinearGradient(knotX, stemBaseY, st.curHeadX, st.curHeadY);
          stemGrad.addColorStop(0, "#1E3A1C");
          stemGrad.addColorStop(0.55, "#2F5828");
          stemGrad.addColorStop(1, "#457235");
          ctx.strokeStyle = stemGrad;
          ctx.lineWidth = Math.max(2.6, unit * (0.011 + st.spec.z * 0.004));
          ctx.lineCap = "round";
          ctx.stroke();
        });
      }

      // Front leaves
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
        const leafSway = Math.sin(t * 1.1 + leaf.stemIdx) * 0.05;
        drawLeaf(lx, ly, leaf.angle + leafSway, leaf.size * unit, leafGrowth, lightX);
      });

      // Satin bow tied at the stem gathering knot
      drawSatinBow(knotX, knotY, unit, bowGrowth, t);

      // Sunflower heads (back-to-front depth order)
      computed.forEach((st) => {
        const bloomProgress = isActive
          ? easeOutQuart((t - (0.72 + st.spec.bloomDelay)) / 1.45)
          : 0;
        drawSunflowerHead(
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

      // Floating golden pollen motes
      if (isActive) {
        const moteVisibility = Math.min(1, Math.max(0, (t - 1.2) / 1.4));
        POLLEN.forEach((m) => {
          const yNorm = ((m.y - t * m.speed + 0.55) % 1.1 + 1.1) % 1.1 - 0.55;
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
      }

      ctx.restore();
    };

    let rafId: number | null = null;
    let lastNow = performance.now();

    const loop = (now: number) => {
      if (!startedRef.current || pausedRef.current) {
        rafId = null;
        return;
      }
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;
      elapsedRef.current += dt;
      drawFrame(elapsedRef.current);
      rafId = requestAnimationFrame(loop);
    };

    const syncLoop = () => {
      if (startedRef.current && !pausedRef.current) {
        if (rafId === null) {
          lastNow = performance.now();
          rafId = requestAnimationFrame(loop);
        }
      } else {
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        drawFrame(elapsedRef.current);
      }
    };

    syncLoopRef.current = syncLoop;
    syncLoop();

    return () => {
      syncLoopRef.current = null;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
      }
      headCache.clear();
      ro.disconnect();
      container.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerleave", onPointerLeave);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-[54svh] min-h-[340px] lg:h-full overflow-hidden bg-[#0E130F]"
    >
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="An animated twilight bouquet of seven golden sunflowers tied with a champagne satin ribbon"
        className="block w-full h-full"
      />

      {started && (
        <button
          type="button"
          onClick={() => setPausedOverride(!isPaused)}
          className="pressable hover-subtle absolute bottom-4 left-4 z-10 inline-flex items-center gap-2 rounded-full border border-[#2C3026] bg-[#171B15]/85 px-3.5 py-1.5 text-xs font-medium text-[#A9A292] backdrop-blur-sm"
        >
          <span
            aria-hidden="true"
            className="inline-block h-1.5 w-1.5 rounded-full bg-[#F4BA3B]"
          />
          {isPaused ? "Play motion" : "Pause motion"}
        </button>
      )}
    </div>
  );
}
