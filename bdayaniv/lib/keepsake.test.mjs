import test from "node:test";
import assert from "node:assert/strict";
import {
  computeBouquetDpr,
  computeBouquetMetrics,
  computeFadeVolume,
  isValidUnlockPin,
  nextPinInput,
  normalizePin,
  resolveGifenc,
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

test("computeBouquetDpr and computeBouquetMetrics optimize mobile HD and 4:5 export framing", () => {
  assert.equal(computeBouquetDpr(390, 3), 3);
  assert.equal(computeBouquetDpr(390, 4), 3);
  assert.equal(computeBouquetDpr(1280, 3), 2);
  assert.equal(computeBouquetDpr(390, 1.5), 1.5);
  assert.equal(computeBouquetDpr(390, Number.NaN), 1);

  const mobile = computeBouquetMetrics(390, 480);
  assert.equal(Math.round(mobile.unit), Math.round(390 * 1.02));
  assert.equal(mobile.cx, 195);
  assert.equal(mobile.cy, 480 * 0.52);

  const card = computeBouquetMetrics(1440, 1800, true);
  assert.equal(Math.round(card.unit), Math.round(1440 * 0.96));
  assert.equal(card.cx, 720);
  assert.equal(card.cy, 1800 * 0.475);
});

test("resolveGifenc loads valid GIF89a encoder from both CJS and ESM gifenc builds", async () => {
  const cjsMod = await import("gifenc");
  const esmMod = await import("../node_modules/gifenc/dist/gifenc.esm.js");

  for (const mod of [cjsMod, esmMod]) {
    const { GIFEncoder, quantize, applyPalette } = resolveGifenc(mod);
    const rgba = new Uint8Array(4 * 4 * 4);
    for (let i = 0; i < rgba.length; i += 4) {
      rgba[i] = 244;
      rgba[i + 1] = 186;
      rgba[i + 2] = 59;
      rgba[i + 3] = 255;
    }
    const gif = GIFEncoder();
    const palette = quantize(rgba, 256, { format: "rgb565" });
    const index = applyPalette(rgba, palette, "rgb565");
    gif.writeFrame(index, 4, 4, { palette, delay: 67, repeat: 0 });
    gif.finish();
    assert.equal(Buffer.from(gif.bytes().slice(0, 6)).toString("ascii"), "GIF89a");
  }
});
