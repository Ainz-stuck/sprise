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
