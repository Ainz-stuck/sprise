import test from "node:test";
import assert from "node:assert/strict";
import {
  computeFadeVolume,
  isValidUnlockPin,
  nextPinInput,
  normalizePin,
} from "./keepsake.ts";

test("normalizePin and isValidUnlockPin handle 6-digit and 8-digit dates", () => {
  assert.equal(normalizePin("102524"), "102524");
  assert.equal(normalizePin("10/25/24"), "102524");
  assert.equal(normalizePin("10/25/2024"), "102524");
  assert.equal(normalizePin("10-25-2024"), "102524");
  assert.equal(normalizePin("10252024"), "102524");
  assert.equal(normalizePin("abc"), "");
  assert.equal(isValidUnlockPin("10/25/2024"), true);
  assert.equal(isValidUnlockPin("102524"), true);
  assert.equal(isValidUnlockPin("102523"), false);
});

test("nextPinInput allows immediate retry during wrong-PIN shake", () => {
  assert.equal(nextPinInput("102523", "1025231"), "1");
  assert.equal(nextPinInput("102523", "102523a"), "");
  assert.equal(nextPinInput("102523", "10252"), "10252");
  assert.equal(nextPinInput("102523", "10/25/2024"), "102524");
  assert.equal(nextPinInput("", "10/25/2024"), "102524");
});

test("computeFadeVolume clamps strictly to [0, 1]", () => {
  assert.equal(computeFadeVolume(990, 1000, 2000, 0.65), 0);
  assert.equal(computeFadeVolume(1000, 1000, 2000, 0.65), 0);
  assert.equal(computeFadeVolume(2000, 1000, 2000, 0.65), 0.325);
  assert.equal(computeFadeVolume(5000, 1000, 2000, 0.65), 0.65);
  assert.equal(computeFadeVolume(5000, 1000, 2000, 1.5), 1);
  assert.equal(computeFadeVolume(Number.NaN, 1000, 2000, 0.65), 0);
  assert.equal(computeFadeVolume(2000, 1000, 0, 0.65), 0);
});
