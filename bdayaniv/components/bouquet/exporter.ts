import { resolveGifenc } from "@/lib/keepsake";
import { stepButterflies } from "@/components/bouquet/butterflies";
import { createBouquetRenderer } from "@/components/bouquet/renderer";

const PNG_WIDTH = 1440;
const PNG_HEIGHT = 1800;

const GIF_WIDTH = 540;
const GIF_HEIGHT = 675;
const GIF_FPS = 15;
const GIF_FRAMES = 45;
const GIF_DELAY_MS = Math.round(1000 / GIF_FPS);

function getDisplayFontFamily(): string {
  if (typeof window === "undefined") return "Georgia, serif";
  const resolved = getComputedStyle(document.documentElement)
    .getPropertyValue("--font-display")
    .trim();
  return resolved ? `${resolved}, Georgia, serif` : "Georgia, serif";
}

function drawKeepsakeCardOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  recipient: string,
  displayFont: string
) {
  // Soft twilight vignette matching the live bouquet frame
  const vig = ctx.createRadialGradient(
    width * 0.5,
    height * 0.5,
    width * 0.34,
    width * 0.5,
    height * 0.5,
    Math.hypot(width, height) * 0.55
  );
  vig.addColorStop(0, "rgba(6, 9, 7, 0)");
  vig.addColorStop(1, "rgba(6, 9, 7, 0.52)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, height);

  // Delicate hairline gold border with crisp corner ticks
  const inset = Math.round(width * 0.038);
  const frameW = width - inset * 2;
  const frameH = height - inset * 2;
  const tick = Math.round(width * 0.026);
  const lineW = Math.max(1, width / 600);

  ctx.save();
  ctx.strokeStyle = "rgba(244, 186, 59, 0.2)";
  ctx.lineWidth = lineW;
  ctx.strokeRect(inset, inset, frameW, frameH);

  ctx.strokeStyle = "rgba(244, 186, 59, 0.55)";
  ctx.lineWidth = lineW * 1.15;
  ctx.beginPath();
  // Top-left
  ctx.moveTo(inset, inset + tick);
  ctx.lineTo(inset, inset);
  ctx.lineTo(inset + tick, inset);
  // Top-right
  ctx.moveTo(width - inset - tick, inset);
  ctx.lineTo(width - inset, inset);
  ctx.lineTo(width - inset, inset + tick);
  // Bottom-left
  ctx.moveTo(inset, height - inset - tick);
  ctx.lineTo(inset, height - inset);
  ctx.lineTo(inset + tick, height - inset);
  // Bottom-right
  ctx.moveTo(width - inset - tick, height - inset);
  ctx.lineTo(width - inset, height - inset);
  ctx.lineTo(width - inset, height - inset - tick);
  ctx.stroke();

  // Quiet engraved keepsake footer
  const caption = `For ${recipient}`;
  const fontSize = Math.round(width * 0.032);
  const footerY = Math.round(height * 0.908);
  ctx.font = `400 ${fontSize}px ${displayFont}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(243, 236, 224, 0.88)";
  ctx.fillText(caption, width * 0.5, footerY);

  const textW = ctx.measureText(caption).width;
  const ruleGap = Math.round(width * 0.022);
  const ruleLen = Math.round(width * 0.055);
  ctx.strokeStyle = "rgba(244, 186, 59, 0.34)";
  ctx.lineWidth = lineW;
  ctx.beginPath();
  ctx.moveTo(width * 0.5 - textW * 0.5 - ruleGap - ruleLen, footerY);
  ctx.lineTo(width * 0.5 - textW * 0.5 - ruleGap, footerY);
  ctx.moveTo(width * 0.5 + textW * 0.5 + ruleGap, footerY);
  ctx.lineTo(width * 0.5 + textW * 0.5 + ruleGap + ruleLen, footerY);
  ctx.stroke();
  ctx.restore();
}

function warmUpRendererButterflies(
  renderer: ReturnType<typeof createBouquetRenderer>,
  startElapsed: number,
  durationSec: number
) {
  const steps = Math.max(1, Math.round(durationSec * 30));
  const dt = durationSec / steps;
  let t = startElapsed - durationSec;
  for (let i = 0; i < steps; i++) {
    t += dt;
    stepButterflies(renderer.butterflies, renderer.tapPollen, renderer.livePerches, dt, t);
  }
}

export async function exportBouquetPng(recipient: string): Promise<Blob> {
  await document.fonts?.ready;
  const displayFont = getDisplayFontFamily();

  const canvas = document.createElement("canvas");
  canvas.width = PNG_WIDTH;
  canvas.height = PNG_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to initialize 2D canvas for PNG export.");

  const renderer = createBouquetRenderer(false);
  try {
    renderer.resize(PNG_WIDTH, PNG_HEIGHT, 1, true);
    const elapsed = 4.8;
    warmUpRendererButterflies(renderer, elapsed, 2.2);

    ctx.fillStyle = "#0E130F";
    ctx.fillRect(0, 0, PNG_WIDTH, PNG_HEIGHT);
    renderer.drawFrame(ctx, {
      elapsed,
      isActive: true,
      isStaticButterflies: false,
      clear: false,
    });
    drawKeepsakeCardOverlay(ctx, PNG_WIDTH, PNG_HEIGHT, recipient, displayFont);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((result) => resolve(result), "image/png")
    );
    if (!blob) throw new Error("Failed to encode PNG keepsake.");
    return blob;
  } finally {
    renderer.dispose();
  }
}

export async function exportBouquetGif(
  recipient: string,
  onProgress?: (percent: number) => void
): Promise<Blob> {
  await document.fonts?.ready;
  const displayFont = getDisplayFontFamily();
  const { GIFEncoder, quantize, applyPalette } = resolveGifenc(await import("gifenc"));

  const canvas = document.createElement("canvas");
  canvas.width = GIF_WIDTH;
  canvas.height = GIF_HEIGHT;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Unable to initialize 2D canvas for GIF export.");

  const renderer = createBouquetRenderer(false);
  try {
    renderer.resize(GIF_WIDTH, GIF_HEIGHT, 1, true);
    let elapsed = 4.6;
    warmUpRendererButterflies(renderer, elapsed, 2.0);

    const gif = GIFEncoder();
    const dt = 1 / GIF_FPS;

    // Pre-bake the static vignette, gold corner frame, and footer once for all 45 frames.
    const overlayCanvas = document.createElement("canvas");
    overlayCanvas.width = GIF_WIDTH;
    overlayCanvas.height = GIF_HEIGHT;
    const overlayCtx = overlayCanvas.getContext("2d");
    if (overlayCtx) {
      drawKeepsakeCardOverlay(overlayCtx, GIF_WIDTH, GIF_HEIGHT, recipient, displayFont);
    }

    let globalPalette: number[][] | null = null;

    for (let i = 0; i < GIF_FRAMES; i++) {
      if (i > 0) {
        elapsed += dt;
        stepButterflies(renderer.butterflies, renderer.tapPollen, renderer.livePerches, dt, elapsed);
      }

      ctx.fillStyle = "#0E130F";
      ctx.fillRect(0, 0, GIF_WIDTH, GIF_HEIGHT);
      renderer.drawFrame(ctx, {
        elapsed,
        isActive: true,
        isStaticButterflies: false,
        clear: false,
      });
      if (overlayCtx) {
        ctx.drawImage(overlayCanvas, 0, 0);
      } else {
        drawKeepsakeCardOverlay(ctx, GIF_WIDTH, GIF_HEIGHT, recipient, displayFont);
      }

      const { data } = ctx.getImageData(0, 0, GIF_WIDTH, GIF_HEIGHT);
      if (globalPalette === null) {
        globalPalette = quantize(data, 256, { format: "rgb565" });
      }
      const index = applyPalette(data, globalPalette, "rgb565");
      gif.writeFrame(
        index,
        GIF_WIDTH,
        GIF_HEIGHT,
        i === 0
          ? { palette: globalPalette, delay: GIF_DELAY_MS, repeat: 0 }
          : { delay: GIF_DELAY_MS }
      );

      onProgress?.(Math.round(((i + 1) / GIF_FRAMES) * 100));

      // Yield briefly every 3 frames so mobile browsers keep painting the progress label.
      if (i % 3 === 2) {
        await new Promise((resolve) => window.setTimeout(resolve, 0));
      }
    }

    gif.finish();
    const bytes = new Uint8Array(gif.bytes());
    return new Blob([bytes], { type: "image/gif" });
  } finally {
    renderer.dispose();
  }
}

export type DeliverResult = "shared" | "downloaded" | "cancelled" | "needs-gesture";

export async function deliverKeepsakeFile(
  blob: Blob,
  filename: string,
  title: string,
  fallbackOnNotAllowed = false
): Promise<DeliverResult> {
  const isTouchDevice = !window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const file = new File([blob], filename, { type: blob.type });

  if (
    isTouchDevice &&
    typeof navigator.share === "function" &&
    typeof navigator.canShare === "function" &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({ files: [file], title });
      return "shared";
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return "cancelled";
      }
      if (
        err instanceof DOMException &&
        err.name === "NotAllowedError" &&
        !fallbackOnNotAllowed
      ) {
        // iOS Safari can expire transient activation after async export; prompt one tap.
        return "needs-gesture";
      }
    }
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
  return "downloaded";
}
