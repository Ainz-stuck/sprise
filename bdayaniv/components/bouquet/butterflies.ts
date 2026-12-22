export type ButterflySpecies = "monarch" | "swallowtail";

export interface PerchTarget {
  id: number;
  x: number;
  y: number;
  z: number;
  radius: number;
}

export interface Butterfly {
  id: number;
  species: ButterflySpecies;
  size: number;
  state: "flying" | "perched";
  // Current normalized coordinates relative to bouquet center (cx, cy) and unit
  x: number;
  y: number;
  z: number;
  angle: number;
  flapPhase: number;
  flapRate: number;
  // Active quadratic Bezier flight segment
  startX: number;
  startY: number;
  startZ: number;
  ctrlX: number;
  ctrlY: number;
  endX: number;
  endY: number;
  endZ: number;
  flightT: number;
  flightDuration: number;
  targetPerchId: number | null;
  perchOffsetX: number;
  perchOffsetY: number;
  shouldPerch: boolean;
  perchTimer: number;
  perchDuration: number;
  entryDelay: number;
}

export interface TapPollen {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
}

const MAX_TAP_POLLEN = 36;

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function easeInOutSine(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return -(Math.cos(Math.PI * c) - 1) / 2;
}

function angleLerp(from: number, to: number, alpha: number): number {
  let diff = ((to - from + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return from + diff * alpha;
}

function pickNextFlight(
  b: Butterfly,
  perches: PerchTarget[],
  avoidPerchId: number | null,
  explicitTarget?: { x: number; y: number; z: number; perchId: number | null; shouldPerch: boolean }
) {
  b.state = "flying";
  b.startX = b.x;
  b.startY = b.y;
  b.startZ = b.z;
  b.flightT = 0;

  if (explicitTarget) {
    b.endX = explicitTarget.x;
    b.endY = explicitTarget.y;
    b.endZ = explicitTarget.z;
    b.targetPerchId = explicitTarget.perchId;
    b.shouldPerch = explicitTarget.shouldPerch;
    const p = explicitTarget.perchId !== null ? perches.find((pt) => pt.id === explicitTarget.perchId) : null;
    b.perchOffsetX = p ? b.endX - p.x : 0;
    b.perchOffsetY = p ? b.endY - p.y : 0;
  } else {
    const wantsPerch = Math.random() < 0.48 && perches.length > 0;
    if (wantsPerch) {
      const candidates = perches.filter((p) => p.id !== avoidPerchId);
      const chosen = candidates[Math.floor(Math.random() * candidates.length)] ?? perches[0];
      const rimAngle = rand(-Math.PI * 0.85, -Math.PI * 0.15);
      b.perchOffsetX = Math.cos(rimAngle) * chosen.radius * 0.65;
      b.perchOffsetY = Math.sin(rimAngle) * chosen.radius * 0.55;
      b.endX = chosen.x + b.perchOffsetX;
      b.endY = chosen.y + b.perchOffsetY;
      b.endZ = Math.min(1.12, chosen.z + 0.14);
      b.targetPerchId = chosen.id;
      b.shouldPerch = true;
    } else {
      // Wide graceful loop weaving across back/mid/front depth around the blooms
      b.endX = rand(-0.42, 0.42);
      b.endY = rand(-0.42, 0.08);
      b.endZ = Math.random() < 0.38 ? rand(0.28, 0.56) : rand(0.74, 1.12);
      b.targetPerchId = null;
      b.perchOffsetX = 0;
      b.perchOffsetY = 0;
      b.shouldPerch = false;
    }
  }

  const dx = b.endX - b.startX;
  const dy = b.endY - b.startY;
  const dist = Math.hypot(dx, dy);
  const perpX = -dy / Math.max(0.05, dist);
  const perpY = dx / Math.max(0.05, dist);
  const arcSign = Math.random() < 0.5 ? -1 : 1;
  const arcMag = Math.min(0.26, Math.max(0.09, dist * rand(0.32, 0.62)));

  b.ctrlX = (b.startX + b.endX) * 0.5 + perpX * arcSign * arcMag;
  b.ctrlY = (b.startY + b.endY) * 0.5 + perpY * arcSign * arcMag - rand(0.02, 0.08);
  b.flightDuration = Math.max(1.8, Math.min(4.6, 1.6 + dist * 4.4));
}

export function createButterflies(perches: PerchTarget[], reducedMotion: boolean): Butterfly[] {
  const specs: Array<{
    species: ButterflySpecies;
    size: number;
    entryX: number;
    entryY: number;
    entryZ: number;
    delay: number;
    restIdx: number;
  }> = [
    { species: "monarch", size: 0.044, entryX: -0.58, entryY: -0.34, entryZ: 0.95, delay: 1.9, restIdx: 8 },
    { species: "swallowtail", size: 0.042, entryX: 0.58, entryY: -0.28, entryZ: 0.88, delay: 2.35, restIdx: 3 },
    { species: "monarch", size: 0.036, entryX: -0.52, entryY: 0.08, entryZ: 0.48, delay: 2.8, restIdx: 5 },
    { species: "swallowtail", size: 0.035, entryX: 0.54, entryY: -0.44, entryZ: 0.52, delay: 3.15, restIdx: 1 },
  ];

  return specs.map((s, idx) => {
    const restPerch = perches[s.restIdx % Math.max(1, perches.length)];
    const resting = reducedMotion && idx < 3 && restPerch;
    const restOffX = idx === 1 ? -0.03 : 0.035;
    const restOffY = restPerch ? -restPerch.radius * 0.45 : 0;
    const bx = resting ? restPerch.x + restOffX : s.entryX;
    const by = resting ? restPerch.y + restOffY : s.entryY;
    const bz = resting ? restPerch.z + 0.14 : s.entryZ;

    const b: Butterfly = {
      id: idx,
      species: s.species,
      size: s.size,
      state: resting ? "perched" : "flying",
      x: bx,
      y: by,
      z: bz,
      angle: idx % 2 === 0 ? -0.45 : 0.55,
      flapPhase: idx * 1.4 + 0.35,
      flapRate: 10.5 + idx * 0.9,
      startX: bx,
      startY: by,
      startZ: bz,
      ctrlX: 0,
      ctrlY: -0.2,
      endX: restPerch ? restPerch.x : 0,
      endY: restPerch ? restPerch.y : -0.15,
      endZ: bz,
      flightT: 0,
      flightDuration: 3.2,
      targetPerchId: restPerch ? restPerch.id : null,
      perchOffsetX: resting ? restOffX : 0,
      perchOffsetY: resting ? restOffY : 0,
      shouldPerch: idx < 2,
      perchTimer: 0,
      perchDuration: 4.5,
      entryDelay: s.delay,
    };

    if (!resting && restPerch) {
      pickNextFlight(b, perches, null, {
        x: restPerch.x + (idx % 2 === 0 ? 0.03 : -0.04),
        y: restPerch.y - restPerch.radius * 0.42,
        z: idx < 2 ? Math.min(1.1, restPerch.z + 0.14) : 0.52,
        perchId: restPerch.id,
        shouldPerch: idx < 2,
      });
    }
    return b;
  });
}

export function parkButterfliesOnPerches(butterflies: Butterfly[], perches: PerchTarget[]) {
  const restIndices = [8, 3, 5];
  butterflies.forEach((b, idx) => {
    if (idx >= restIndices.length || perches.length === 0) return;
    const p = perches[restIndices[idx] % perches.length];
    b.state = "perched";
    b.targetPerchId = p.id;
    b.perchOffsetX = idx === 1 ? -0.03 : 0.035;
    b.perchOffsetY = -p.radius * 0.45;
    b.x = p.x + b.perchOffsetX;
    b.y = p.y + b.perchOffsetY;
    b.z = Math.min(1.12, p.z + 0.14);
    b.angle = idx % 2 === 0 ? -0.45 : 0.55;
    b.perchTimer = 0;
  });
}

export function stepButterflies(
  butterflies: Butterfly[],
  tapPollen: TapPollen[],
  perches: PerchTarget[],
  dt: number,
  elapsed: number
) {
  for (const b of butterflies) {
    if (elapsed < b.entryDelay) continue;

    if (b.state === "perched") {
      b.perchTimer += dt;
      // Stay anchored to the exact landing petal while swaying with the bloom.
      const p = perches.find((pt) => pt.id === b.targetPerchId);
      if (p) {
        b.x = p.x + b.perchOffsetX;
        b.y = p.y + b.perchOffsetY;
      }
      // Calm resting wing pulse
      b.flapPhase += dt * 1.75;
      if (b.perchTimer >= b.perchDuration) {
        pickNextFlight(b, perches, b.targetPerchId);
      }
      continue;
    }

    b.flightT += dt / b.flightDuration;
    if (b.flightT >= 1) {
      b.x = b.endX;
      b.y = b.endY;
      b.z = b.endZ;
      if (b.shouldPerch) {
        b.state = "perched";
        b.perchTimer = 0;
        b.perchDuration = rand(3.2, 5.8);
      } else {
        pickNextFlight(b, perches, b.targetPerchId);
      }
      continue;
    }

    const u = easeInOutSine(b.flightT);
    const inv = 1 - u;
    const nextX = inv * inv * b.startX + 2 * inv * u * b.ctrlX + u * u * b.endX;
    const nextY = inv * inv * b.startY + 2 * inv * u * b.ctrlY + u * u * b.endY;
    const nextZ = b.startZ + (b.endZ - b.startZ) * u;

    const vx = nextX - b.x;
    const vy = nextY - b.y;
    const speed = Math.hypot(vx, vy) / Math.max(0.001, dt);

    // Beat faster while climbing or accelerating, glide gently while coasting down
    const climbBoost = vy < 0 ? 3.2 : -1.2;
    const glideFactor = b.flightT > 0.45 && b.flightT < 0.65 && vy > 0 ? 0.45 : 1;
    b.flapPhase += dt * Math.max(5.5, (b.flapRate + climbBoost + speed * 8) * glideFactor);

    // Gentle upward lift bob synced with wing downstroke
    const bob = Math.sin(b.flapPhase) * 0.0045;
    b.x = nextX;
    b.y = nextY + bob;
    b.z = nextZ;

    if (Math.hypot(vx, vy) > 0.0001) {
      const targetAngle = Math.atan2(vy, vx) + Math.PI * 0.5;
      b.angle = angleLerp(b.angle, targetAngle, Math.min(1, dt * 7.5));
    }
  }

  // Advance tap-triggered pollen wisps (compact in place to keep GC flat)
  for (let i = tapPollen.length - 1; i >= 0; i--) {
    const p = tapPollen[i];
    p.life += dt;
    if (p.life >= p.maxLife) {
      tapPollen.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.96;
    p.vy -= 0.028 * dt;
  }
}

export function nudgeNearPointer(
  butterflies: Butterfly[],
  perches: PerchTarget[],
  nx: number,
  ny: number
) {
  for (const b of butterflies) {
    if (b.state !== "perched") continue;
    if (Math.hypot(b.x - nx, b.y - ny) < 0.11) {
      pickNextFlight(b, perches, b.targetPerchId);
    }
  }
}

export function inviteButterflyTo(
  butterflies: Butterfly[],
  tapPollen: TapPollen[],
  perches: PerchTarget[],
  nx: number,
  ny: number,
  elapsed: number
) {
  // Spawn a subtle bounded golden pollen wisp at the tapped bloom
  for (let i = 0; i < 9; i++) {
    if (tapPollen.length >= MAX_TAP_POLLEN) tapPollen.shift();
    const a = rand(0, Math.PI * 2);
    const spd = rand(0.03, 0.095);
    tapPollen.push({
      x: nx + rand(-0.015, 0.015),
      y: ny + rand(-0.015, 0.015),
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd - 0.03,
      size: rand(1.4, 2.9),
      life: 0,
      maxLife: rand(0.95, 1.65),
    });
  }

  // Pick nearest active butterfly to glide toward the tapped point (or nearest bloom)
  let closest: Butterfly | null = null;
  let bestDist = Infinity;
  for (const b of butterflies) {
    if (elapsed < b.entryDelay) continue;
    const d = Math.hypot(b.x - nx, b.y - ny);
    if (d < bestDist) {
      bestDist = d;
      closest = b;
    }
  }
  if (!closest) return;

  let nearestPerch: PerchTarget | null = null;
  let perchDist = Infinity;
  for (const p of perches) {
    const d = Math.hypot(p.x - nx, p.y - ny);
    if (d < perchDist && d < p.radius * 1.3) {
      perchDist = d;
      nearestPerch = p;
    }
  }

  pickNextFlight(closest, perches, null, {
    x: nearestPerch ? nearestPerch.x + rand(-0.03, 0.03) : Math.max(-0.42, Math.min(0.42, nx)),
    y: nearestPerch ? nearestPerch.y - nearestPerch.radius * 0.4 : Math.max(-0.42, Math.min(0.25, ny)),
    z: nearestPerch ? Math.min(1.12, nearestPerch.z + 0.14) : 0.94,
    perchId: nearestPerch ? nearestPerch.id : null,
    shouldPerch: Boolean(nearestPerch),
  });
}

// Pre-rendered wing-pair sprites (Monarch/Swallowtail x up/downstroke) avoid 16 gradient allocations per frame.
const WING_SPRITE_BASE = 72;
const WING_LEFT_PAD = 0.08;
const WING_TOP_PAD = 1.02;
const WING_WIDTH_MUL = 1.26;
const WING_HEIGHT_MUL = 2.1;

const wingSpriteCache = new Map<string, HTMLCanvasElement>();

export function clearButterflyWingCache() {
  wingSpriteCache.clear();
}

function getWingSprite(species: ButterflySpecies, isUpstroke: boolean): HTMLCanvasElement | null {
  const key = `${species}-${isUpstroke ? "up" : "down"}`;
  const existing = wingSpriteCache.get(key);
  if (existing) return existing;

  const s = WING_SPRITE_BASE;
  const off = document.createElement("canvas");
  off.width = Math.ceil(s * WING_WIDTH_MUL * 2);
  off.height = Math.ceil(s * WING_HEIGHT_MUL * 2);
  const wctx = off.getContext("2d");
  if (!wctx) return null;

  wctx.scale(2, 2);
  wctx.translate(s * WING_LEFT_PAD, s * WING_TOP_PAD);

  if (species === "monarch") {
    const fwGrad = wctx.createRadialGradient(s * 0.32, -s * 0.26, s * 0.08, s * 0.45, -s * 0.25, s * 0.95);
    if (isUpstroke) {
      fwGrad.addColorStop(0, "#D98A36");
      fwGrad.addColorStop(0.68, "#BD681C");
      fwGrad.addColorStop(1, "#2A180C");
    } else {
      fwGrad.addColorStop(0, "#FFD166");
      fwGrad.addColorStop(0.45, "#F29422");
      fwGrad.addColorStop(0.84, "#C75410");
      fwGrad.addColorStop(1, "#1D1008");
    }

    wctx.beginPath();
    wctx.moveTo(0, -s * 0.08);
    wctx.bezierCurveTo(s * 0.28, -s * 0.66, s * 0.88, -s * 0.88, s * 1.04, -s * 0.44);
    wctx.bezierCurveTo(s * 1.08, -s * 0.14, s * 0.72, s * 0.08, s * 0.06, s * 0.08);
    wctx.closePath();
    wctx.fillStyle = fwGrad;
    wctx.fill();
    wctx.strokeStyle = "#1B0F07";
    wctx.lineWidth = Math.max(1, s * 0.075);
    wctx.stroke();

    const hwGrad = wctx.createRadialGradient(s * 0.26, s * 0.26, s * 0.05, s * 0.34, s * 0.32, s * 0.72);
    hwGrad.addColorStop(0, isUpstroke ? "#D68E3E" : "#F8B63E");
    hwGrad.addColorStop(0.75, isUpstroke ? "#B5621A" : "#D66414");
    hwGrad.addColorStop(1, "#1C1008");

    wctx.beginPath();
    wctx.moveTo(0, s * 0.06);
    wctx.bezierCurveTo(s * 0.68, s * 0.06, s * 0.82, s * 0.56, s * 0.44, s * 0.76);
    wctx.bezierCurveTo(s * 0.18, s * 0.82, s * 0.02, s * 0.52, 0, s * 0.28);
    wctx.closePath();
    wctx.fillStyle = hwGrad;
    wctx.fill();
    wctx.strokeStyle = "#1B0F07";
    wctx.lineWidth = Math.max(0.9, s * 0.07);
    wctx.stroke();

    wctx.strokeStyle = "rgba(28, 16, 8, 0.78)";
    wctx.lineWidth = Math.max(0.6, s * 0.028);
    wctx.beginPath();
    wctx.moveTo(s * 0.08, -s * 0.05);
    wctx.quadraticCurveTo(s * 0.5, -s * 0.32, s * 0.9, -s * 0.4);
    wctx.moveTo(s * 0.08, -s * 0.02);
    wctx.quadraticCurveTo(s * 0.52, -s * 0.14, s * 0.92, -s * 0.16);
    wctx.moveTo(s * 0.06, s * 0.14);
    wctx.quadraticCurveTo(s * 0.38, s * 0.28, s * 0.54, s * 0.56);
    wctx.moveTo(s * 0.04, s * 0.22);
    wctx.quadraticCurveTo(s * 0.22, s * 0.44, s * 0.32, s * 0.68);
    wctx.stroke();

    wctx.fillStyle = "rgba(255, 244, 214, 0.9)";
    const dots: Array<[number, number]> = [
      [0.92, -0.44],
      [0.95, -0.32],
      [0.88, -0.2],
      [0.54, 0.6],
      [0.41, 0.69],
    ];
    for (const [dx, dy] of dots) {
      wctx.beginPath();
      wctx.arc(s * dx, s * dy, Math.max(0.7, s * 0.032), 0, Math.PI * 2);
      wctx.fill();
    }
  } else {
    const fwGrad = wctx.createRadialGradient(s * 0.3, -s * 0.24, s * 0.06, s * 0.48, -s * 0.25, s * 0.98);
    fwGrad.addColorStop(0, isUpstroke ? "#E4D4B4" : "#FFF8E7");
    fwGrad.addColorStop(0.65, isUpstroke ? "#CFB583" : "#F4DA95");
    fwGrad.addColorStop(1, "#3B2816");

    wctx.beginPath();
    wctx.moveTo(0, -s * 0.06);
    wctx.bezierCurveTo(s * 0.34, -s * 0.68, s * 0.92, -s * 0.92, s * 1.06, -s * 0.46);
    wctx.bezierCurveTo(s * 1.04, -s * 0.12, s * 0.66, s * 0.1, s * 0.04, s * 0.08);
    wctx.closePath();
    wctx.fillStyle = fwGrad;
    wctx.fill();
    wctx.strokeStyle = "#2E1F11";
    wctx.lineWidth = Math.max(0.9, s * 0.06);
    wctx.stroke();

    const hwGrad = wctx.createRadialGradient(s * 0.25, s * 0.25, s * 0.05, s * 0.34, s * 0.35, s * 0.78);
    hwGrad.addColorStop(0, isUpstroke ? "#DEC99E" : "#FCF2DA");
    hwGrad.addColorStop(0.75, isUpstroke ? "#C7A66E" : "#EBC773");
    hwGrad.addColorStop(1, "#382514");

    wctx.beginPath();
    wctx.moveTo(0, s * 0.06);
    wctx.bezierCurveTo(s * 0.64, s * 0.08, s * 0.78, s * 0.52, s * 0.46, s * 0.72);
    wctx.lineTo(s * 0.52, s * 0.98);
    wctx.lineTo(s * 0.38, s * 0.78);
    wctx.bezierCurveTo(s * 0.18, s * 0.78, s * 0.02, s * 0.5, 0, s * 0.26);
    wctx.closePath();
    wctx.fillStyle = hwGrad;
    wctx.fill();
    wctx.strokeStyle = "#2E1F11";
    wctx.lineWidth = Math.max(0.8, s * 0.055);
    wctx.stroke();

    wctx.strokeStyle = "rgba(42, 29, 18, 0.72)";
    wctx.lineWidth = Math.max(0.7, s * 0.04);
    wctx.beginPath();
    wctx.moveTo(s * 0.36, -s * 0.46);
    wctx.lineTo(s * 0.28, -s * 0.12);
    wctx.moveTo(s * 0.62, -s * 0.6);
    wctx.lineTo(s * 0.5, -s * 0.14);
    wctx.stroke();

    wctx.fillStyle = "rgba(218, 128, 38, 0.85)";
    wctx.beginPath();
    wctx.arc(s * 0.34, s * 0.58, Math.max(1, s * 0.065), 0, Math.PI * 2);
    wctx.fill();
  }

  wingSpriteCache.set(key, off);
  return off;
}

export function drawButterfly(
  ctx: CanvasRenderingContext2D,
  b: Butterfly,
  cx: number,
  cy: number,
  unit: number,
  elapsed: number,
  reducedMotion: boolean
) {
  if (!reducedMotion && elapsed < b.entryDelay) return;
  if (reducedMotion && b.state !== "perched") return;

  const px = cx + b.x * unit;
  const py = cy + b.y * unit;
  const depthScale = 0.78 + b.z * 0.3;
  const s = b.size * unit * depthScale;

  const flapRaw =
    b.state === "perched"
      ? reducedMotion
        ? 0.74
        : 0.34 + 0.56 * (0.5 + 0.5 * Math.sin(b.flapPhase))
      : Math.cos(b.flapPhase);
  const wingSpread = 0.16 + 0.84 * Math.abs(flapRaw);
  const isUpstroke = flapRaw < 0;

  ctx.save();
  ctx.translate(px, py);

  if (b.state === "perched" || b.z > 0.68) {
    ctx.save();
    ctx.translate(s * 0.14, s * 0.24);
    ctx.rotate(b.angle);
    ctx.scale(wingSpread, 1);
    ctx.fillStyle = b.state === "perched" ? "rgba(12, 8, 4, 0.32)" : "rgba(12, 8, 4, 0.14)";
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.78, s * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.rotate(b.angle);

  const sprite = getWingSprite(b.species, isUpstroke);
  if (sprite) {
    for (const side of [-1, 1] as const) {
      ctx.save();
      ctx.scale(side * wingSpread, 1);
      ctx.drawImage(
        sprite,
        -s * WING_LEFT_PAD,
        -s * WING_TOP_PAD,
        s * WING_WIDTH_MUL,
        s * WING_HEIGHT_MUL
      );
      ctx.restore();
    }
  }

  // Fuzzy dark espresso thorax + tapered abdomen
  ctx.fillStyle = "#1E1209";
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.04, s * 0.075, s * 0.18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, s * 0.22, s * 0.055, s * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Delicate curved clubbed antennae
  ctx.strokeStyle = "rgba(32, 20, 10, 0.85)";
  ctx.lineWidth = Math.max(0.6, s * 0.024);
  ctx.beginPath();
  ctx.moveTo(-s * 0.02, -s * 0.18);
  ctx.quadraticCurveTo(-s * 0.16, -s * 0.42, -s * 0.22, -s * 0.48);
  ctx.moveTo(s * 0.02, -s * 0.18);
  ctx.quadraticCurveTo(s * 0.16, -s * 0.42, s * 0.22, -s * 0.48);
  ctx.stroke();

  ctx.restore();
}

export function drawTapPollen(
  ctx: CanvasRenderingContext2D,
  tapPollen: TapPollen[],
  cx: number,
  cy: number,
  unit: number
) {
  for (const p of tapPollen) {
    const progress = p.life / p.maxLife;
    const alpha = Math.sin(progress * Math.PI) * 0.78;
    if (alpha <= 0.02) continue;
    ctx.beginPath();
    ctx.arc(cx + p.x * unit, cy + p.y * unit, p.size * (1 - progress * 0.35), 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 232, 152, ${alpha})`;
    ctx.fill();
  }
}
