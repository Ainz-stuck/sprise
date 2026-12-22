// Romantic keepsake lock date: October 25, 2024 (MMDDYY)
const UNLOCK_PIN = "102524";

export function normalizePin(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  // Accept 8-digit MMDDYYYY dates (e.g. pasted "10/25/2024") as MMDDYY.
  const compact =
    digits.length === 8 ? digits.slice(0, 4) + digits.slice(6, 8) : digits;
  return compact.slice(0, 6);
}

export function isValidUnlockPin(raw: string): boolean {
  return normalizePin(raw) === UNLOCK_PIN;
}

export function nextPinInput(currentPin: string, rawValue: string): string {
  // Let the user start retyping immediately during the brief wrong-PIN shake.
  if (
    currentPin.length === 6 &&
    rawValue.length > 6 &&
    rawValue.startsWith(currentPin)
  ) {
    return normalizePin(rawValue.slice(currentPin.length));
  }
  return normalizePin(rawValue);
}

export function computeFadeVolume(
  now: number,
  start: number,
  durationMs: number,
  targetVolume: number
): number {
  if (!Number.isFinite(now) || !Number.isFinite(start) || durationMs <= 0) {
    return 0;
  }
  const progress = Math.max(0, Math.min(1, (now - start) / durationMs));
  return Math.max(0, Math.min(1, progress * targetVolume));
}

export function computeBouquetDpr(width: number, devicePixelRatio: number): number {
  const safeDpr =
    Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1;
  // Preserve native mobile DPR up to 3x so 3x phone screens avoid fractional GPU upscaling.
  return Math.min(safeDpr, width < 640 ? 3 : 2);
}

export function computeBouquetMetrics(
  width: number,
  height: number,
  cardMode = false
): { unit: number; cx: number; cy: number } {
  if (cardMode) {
    const unit = Math.min(width * 0.96, height * 0.84);
    return { unit, cx: width * 0.5, cy: height * 0.475 };
  }
  const mobile = width < 640;
  const unit = Math.min(width * (mobile ? 1.02 : 0.92), height * (mobile ? 0.94 : 0.92));
  return { unit, cx: width * 0.5, cy: height * 0.52 };
}

export interface GifencApi {
  GIFEncoder: () => {
    writeFrame: (
      index: Uint8Array,
      width: number,
      height: number,
      opts?: { palette?: number[][]; delay?: number; repeat?: number }
    ) => void;
    finish: () => void;
    bytes: () => Uint8Array;
  };
  quantize: (
    rgba: Uint8ClampedArray | Uint8Array,
    maxColors: number,
    opts?: { format?: "rgb565" | "rgb444" | "rgba4444" }
  ) => number[][];
  applyPalette: (
    rgba: Uint8ClampedArray | Uint8Array,
    palette: number[][],
    format?: "rgb565" | "rgb444" | "rgba4444"
  ) => Uint8Array;
}

export function resolveGifenc(mod: unknown): GifencApi {
  const m = mod as Partial<GifencApi> & { default?: Partial<GifencApi> };
  // In gifenc.esm.js, default is the GIFEncoder function itself, while named exports live on mod.
  const api = typeof m?.GIFEncoder === "function" ? m : m?.default;
  if (
    !api ||
    typeof api.GIFEncoder !== "function" ||
    typeof api.quantize !== "function" ||
    typeof api.applyPalette !== "function"
  ) {
    throw new Error("GIF encoder module failed to load.");
  }
  return api as GifencApi;
}
