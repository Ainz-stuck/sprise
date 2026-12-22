"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { computeBouquetDpr } from "@/lib/keepsake";
import {
  clearButterflyWingCache,
  inviteButterflyTo,
  nudgeNearPointer,
  parkButterfliesOnPerches,
  stepButterflies,
} from "@/components/bouquet/butterflies";
import { createBouquetRenderer } from "@/components/bouquet/renderer";
import {
  deliverKeepsakeFile,
  exportBouquetGif,
  exportBouquetPng,
} from "@/components/bouquet/exporter";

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
  recipient: string;
}

type SaveState =
  | { kind: "idle" }
  | { kind: "png" }
  | { kind: "gif"; percent: number }
  | { kind: "ready"; blob: Blob; filename: string; format: "PNG" | "GIF" }
  | { kind: "saved" }
  | { kind: "error" };

export default function SunflowerBouquet({ started, recipient }: SunflowerBouquetProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const saveButtonRef = useRef<HTMLButtonElement>(null);
  const savePopoverRef = useRef<HTMLDivElement>(null);
  const savePopoverId = useId();

  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotion,
    getServerReducedMotion
  );
  const [pausedOverride, setPausedOverride] = useState<boolean | null>(null);
  const [saveState, setSaveState] = useState<SaveState>({ kind: "idle" });
  const [fallbackOpen, setFallbackOpen] = useState(false);
  const isPaused = pausedOverride ?? prefersReducedMotion;

  const startedRef = useRef(started);
  const pausedRef = useRef(isPaused);
  const reducedMotionRef = useRef(prefersReducedMotion);
  const elapsedRef = useRef(prefersReducedMotion ? 4.4 : 0);
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerCurrentRef = useRef({ x: 0, y: 0 });
  const syncLoopRef = useRef<(() => void) | null>(null);
  const parkButterfliesRef = useRef<(() => void) | null>(null);
  const statusTimerRef = useRef<number | null>(null);

  useEffect(() => {
    startedRef.current = started;
    pausedRef.current = isPaused;
    syncLoopRef.current?.();
  }, [started, isPaused]);

  useEffect(() => {
    reducedMotionRef.current = prefersReducedMotion;
    if (prefersReducedMotion) {
      elapsedRef.current = Math.max(elapsedRef.current, 4.4);
      parkButterfliesRef.current?.();
    }
    syncLoopRef.current?.();
  }, [prefersReducedMotion]);

  useEffect(() => {
    return () => {
      if (statusTimerRef.current !== null) {
        window.clearTimeout(statusTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const renderer = createBouquetRenderer(reducedMotionRef.current);
    let isVisible = true;
    let downPos: { x: number; y: number } | null = null;

    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const onPointerMove = (e: PointerEvent) => {
      if (!finePointer) return;
      const rect = container.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const nx = (px / Math.max(1, rect.width) - 0.5) * 2;
      const ny = (py / Math.max(1, rect.height) - 0.5) * 2;
      pointerTargetRef.current = {
        x: Math.max(-1, Math.min(1, nx)),
        y: Math.max(-1, Math.min(1, ny)),
      };
      if (startedRef.current && !pausedRef.current) {
        const { unit, cx, cy } = renderer.getMetrics();
        nudgeNearPointer(
          renderer.butterflies,
          renderer.livePerches,
          (px - cx) / Math.max(1, unit),
          (py - cy) / Math.max(1, unit)
        );
      }
    };

    const onPointerLeave = () => {
      pointerTargetRef.current = { x: 0, y: 0 };
    };

    const onPointerDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest("button, [popover]")) return;
      downPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!downPos) return;
      const moved = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      downPos = null;
      // Only treat short stationary presses as taps so mobile swipes to scroll never misfire.
      if (moved >= 10 || !startedRef.current || pausedRef.current) return;
      const rect = container.getBoundingClientRect();
      const { unit, cx, cy } = renderer.getMetrics();
      const bx = (e.clientX - rect.left - cx) / Math.max(1, unit);
      const by = (e.clientY - rect.top - cy) / Math.max(1, unit);
      inviteButterflyTo(
        renderer.butterflies,
        renderer.tapPollen,
        renderer.livePerches,
        bx,
        by,
        elapsedRef.current
      );
    };

    const onPointerCancel = () => {
      downPos = null;
    };

    container.addEventListener("pointermove", onPointerMove, { passive: true });
    container.addEventListener("pointerleave", onPointerLeave, { passive: true });
    container.addEventListener("pointerdown", onPointerDown, { passive: true });
    container.addEventListener("pointerup", onPointerUp, { passive: true });
    container.addEventListener("pointercancel", onPointerCancel, { passive: true });

    const renderCurrentFrame = () => {
      pointerCurrentRef.current.x +=
        (pointerTargetRef.current.x - pointerCurrentRef.current.x) * 0.06;
      pointerCurrentRef.current.y +=
        (pointerTargetRef.current.y - pointerCurrentRef.current.y) * 0.06;

      renderer.drawFrame(ctx, {
        elapsed: elapsedRef.current,
        isActive: startedRef.current || reducedMotionRef.current,
        isStaticButterflies: reducedMotionRef.current && pausedRef.current,
        pointerX: pointerCurrentRef.current.x,
        pointerY: pointerCurrentRef.current.y,
      });
    };

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const nextW = rect.width;
      const nextH = rect.height;
      if (nextW < 2 || nextH < 2) return;
      const nextDpr = computeBouquetDpr(nextW, window.devicePixelRatio || 1);
      const pixelW = Math.max(1, Math.round(nextW * nextDpr));
      const pixelH = Math.max(1, Math.round(nextH * nextDpr));
      if (
        !renderer.resize(nextW, nextH, nextDpr, false) &&
        canvas.width === pixelW &&
        canvas.height === pixelH
      ) {
        return;
      }
      canvas.width = pixelW;
      canvas.height = pixelH;
    };

    resize();
    const ro = new ResizeObserver(() => {
      resize();
      renderCurrentFrame();
    });
    ro.observe(container);

    let rafId: number | null = null;
    let lastNow: number | null = null;

    const shouldRun = () =>
      startedRef.current && !pausedRef.current && isVisible && !document.hidden;

    const loop = (now: number) => {
      if (!shouldRun()) {
        rafId = null;
        return;
      }
      const dt = lastNow === null ? 0 : Math.max(0, Math.min(0.05, (now - lastNow) / 1000));
      lastNow = now;
      elapsedRef.current += dt;
      stepButterflies(
        renderer.butterflies,
        renderer.tapPollen,
        renderer.livePerches,
        dt,
        elapsedRef.current
      );
      renderCurrentFrame();
      rafId = requestAnimationFrame(loop);
    };

    const syncLoop = () => {
      if (shouldRun()) {
        if (rafId === null) {
          lastNow = null;
          rafId = requestAnimationFrame(loop);
        }
      } else {
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        lastNow = null;
        renderCurrentFrame();
      }
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry?.isIntersecting ?? true;
        syncLoop();
      },
      { threshold: 0.01 }
    );
    io.observe(container);

    const onVisibilityChange = () => syncLoop();
    document.addEventListener("visibilitychange", onVisibilityChange);

    parkButterfliesRef.current = () =>
      parkButterfliesOnPerches(renderer.butterflies, renderer.livePerches);
    syncLoopRef.current = syncLoop;
    syncLoop();

    return () => {
      parkButterfliesRef.current = null;
      syncLoopRef.current = null;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
      }
      renderer.dispose();
      clearButterflyWingCache();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      container.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerleave", onPointerLeave);
      container.removeEventListener("pointerdown", onPointerDown);
      container.removeEventListener("pointerup", onPointerUp);
      container.removeEventListener("pointercancel", onPointerCancel);
    };
  }, []);

  const clearStatusTimer = () => {
    if (statusTimerRef.current !== null) {
      window.clearTimeout(statusTimerRef.current);
      statusTimerRef.current = null;
    }
  };

  const flashStatus = (next: SaveState) => {
    clearStatusTimer();
    setSaveState(next);
    statusTimerRef.current = window.setTimeout(() => {
      setSaveState({ kind: "idle" });
      statusTimerRef.current = null;
    }, 2200);
  };

  const positionSavePopoverFallback = () => {
    const btn = saveButtonRef.current;
    const pop = savePopoverRef.current;
    if (!btn || !pop) return;
    const rect = btn.getBoundingClientRect();
    pop.style.top = `${Math.round(rect.bottom + 8)}px`;
    pop.style.left = `${Math.max(12, Math.round(rect.right - pop.offsetWidth))}px`;
  };

  const closeSavePopover = () => {
    setFallbackOpen(false);
    const el = savePopoverRef.current;
    if (el && "hidePopover" in el && el.matches(":popover-open")) {
      el.hidePopover();
    }
  };

  const slug = recipient.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "keepsake";
  const isBusy = saveState.kind === "png" || saveState.kind === "gif";

  const finishDelivery = async (
    blob: Blob,
    filename: string,
    format: "PNG" | "GIF",
    fallbackOnNotAllowed = false
  ) => {
    const outcome = await deliverKeepsakeFile(
      blob,
      filename,
      `For ${recipient}`,
      fallbackOnNotAllowed
    );
    if (outcome === "needs-gesture") {
      setSaveState({ kind: "ready", blob, filename, format });
    } else if (outcome === "cancelled") {
      setSaveState({ kind: "idle" });
    } else {
      flashStatus({ kind: "saved" });
    }
  };

  const handleSavePng = async () => {
    if (isBusy) return;
    clearStatusTimer();
    closeSavePopover();
    setSaveState({ kind: "png" });
    try {
      const blob = await exportBouquetPng(recipient);
      await finishDelivery(blob, `for-${slug}-bouquet.png`, "PNG");
    } catch {
      flashStatus({ kind: "error" });
    }
  };

  const handleSaveGif = async () => {
    if (isBusy) return;
    clearStatusTimer();
    closeSavePopover();
    setSaveState({ kind: "gif", percent: 0 });
    try {
      const blob = await exportBouquetGif(recipient, (percent) => {
        setSaveState({ kind: "gif", percent });
      });
      await finishDelivery(blob, `for-${slug}-bouquet.gif`, "GIF");
    } catch {
      flashStatus({ kind: "error" });
    }
  };

  const handleShareReady = async () => {
    if (saveState.kind !== "ready") return;
    clearStatusTimer();
    const { blob, filename, format } = saveState;
    try {
      await finishDelivery(blob, filename, format, true);
    } catch {
      flashStatus({ kind: "error" });
    }
  };

  const handleSaveTriggerClick = () => {
    if ("popover" in HTMLElement.prototype) return;
    const next = !fallbackOpen;
    setFallbackOpen(next);
    if (next) {
      requestAnimationFrame(positionSavePopoverFallback);
    }
  };

  const handlePopoverToggle = (e: React.ToggleEvent<HTMLDivElement>) => {
    if (e.newState !== "open" || CSS.supports("position-area: block-end")) return;
    positionSavePopoverFallback();
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full h-[62svh] min-h-[410px] max-h-[590px] lg:h-full lg:max-h-none overflow-hidden bg-[#0E130F]"
    >
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="An animated wrapped florist bouquet of nine golden sunflowers, two buds, eucalyptus, and baby's breath tied with a champagne satin bow, surrounded by twilight bokeh, twinkling gold sparkles, drifting petals, and Monarch and Cream Swallowtail butterflies"
        className="block w-full h-full cursor-pointer"
      />

      {/* Soft twilight garden vignette + hairline gold corner frame echoing the cotton letterpress border */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 50%, transparent 56%, rgba(6, 9, 7, 0.52) 100%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-3 sm:inset-5 rounded-[4px] border border-[#F4BA3B]/14"
      >
        <span className="absolute -top-px -left-px h-3.5 w-3.5 border-t border-l border-[#F4BA3B]/45" />
        <span className="absolute -top-px -right-px h-3.5 w-3.5 border-t border-r border-[#F4BA3B]/45" />
        <span className="absolute -bottom-px -left-px h-3.5 w-3.5 border-b border-l border-[#F4BA3B]/45" />
        <span className="absolute -bottom-px -right-px h-3.5 w-3.5 border-b border-r border-[#F4BA3B]/45" />
      </div>

      {started && (
        <>
          <button
            type="button"
            onClick={() => setPausedOverride(!isPaused)}
            className="pressable hover-subtle absolute top-[max(1.25rem,env(safe-area-inset-top))] left-5 sm:top-7 sm:left-7 z-10 inline-flex items-center gap-2 rounded-full border border-[#2C3026] bg-[#171B15]/85 px-3.5 py-2 lg:py-1.5 text-xs font-medium text-[#A9A292] backdrop-blur-sm"
          >
            <span
              aria-hidden="true"
              className="inline-block h-1.5 w-1.5 rounded-full bg-[#F4BA3B]"
            />
            {isPaused ? "Play motion" : "Pause motion"}
          </button>

          {saveState.kind === "ready" ? (
            <button
              type="button"
              onClick={handleShareReady}
              className="pressable absolute top-[max(1.25rem,env(safe-area-inset-top))] right-5 sm:top-7 sm:right-7 z-10 inline-flex items-center gap-1.5 rounded-full border border-[#F4BA3B]/55 bg-[#1F241B]/95 px-3.5 py-2 lg:py-1.5 text-xs font-medium text-[#FFF2D4] backdrop-blur-sm"
            >
              Tap to save {saveState.format}
            </button>
          ) : (
            <>
              <button
                ref={saveButtonRef}
                type="button"
                disabled={isBusy}
                popoverTarget={savePopoverId}
                onClick={handleSaveTriggerClick}
                aria-label="Save bouquet as PNG or GIF"
                className="pressable hover-subtle absolute top-[max(1.25rem,env(safe-area-inset-top))] right-5 sm:top-7 sm:right-7 z-10 inline-flex items-center gap-1.5 rounded-full border border-[#2C3026] bg-[#171B15]/85 px-3.5 py-2 lg:py-1.5 text-xs font-medium text-[#A9A292] backdrop-blur-sm disabled:opacity-75"
              >
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M8 2.5v7.5m0 0l-3-3m3 3l3-3M3 12.5h10" />
                </svg>
                {saveState.kind === "png"
                  ? "Saving PNG…"
                  : saveState.kind === "gif"
                    ? `Saving GIF ${saveState.percent}%`
                    : saveState.kind === "saved"
                      ? "Saved"
                      : saveState.kind === "error"
                        ? "Try again"
                        : "Save"}
              </button>

              <div
                ref={savePopoverRef}
                id={savePopoverId}
                popover="auto"
                data-open={fallbackOpen ? "true" : undefined}
                onToggle={handlePopoverToggle}
                className="save-popover z-30 rounded-xl border border-[#2C3026] bg-[#171B15]/96 p-1.5 text-[#F3ECE0] shadow-[0_18px_44px_rgba(0,0,0,0.6)] backdrop-blur-md"
              >
                <div className="flex min-w-[168px] flex-col gap-1">
                  <button
                    type="button"
                    onClick={handleSavePng}
                    className="pressable hover-subtle flex w-full items-center justify-between gap-3 rounded-lg border border-transparent px-3 py-2 text-left text-xs text-[#F3ECE0]"
                  >
                    <span>Save PNG</span>
                    <span className="text-[10px] text-[#A9A292]">HD card</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveGif}
                    className="pressable hover-subtle flex w-full items-center justify-between gap-3 rounded-lg border border-transparent px-3 py-2 text-left text-xs text-[#F3ECE0]"
                  >
                    <span>Save GIF</span>
                    <span className="text-[10px] text-[#A9A292]">3s loop</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
