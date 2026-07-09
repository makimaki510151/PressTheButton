/** @typedef {'high' | 'medium' | 'low'} PerfTier */

/** @type {Record<PerfTier, object>} */
const TIERS = {
  high: {
    dpr: () => Math.min(window.devicePixelRatio || 1, 2),
    maxLayers: 4,
    glow: true,
    composite: true,
    shadowBlur: 14,
    particleBurst: 32,
    particleCap: 180,
    particleInteract: true,
    gridSpacing: 28,
    gridStep: 1,
    gridMaxCells: 350,
    orbitCount: 8,
    orbitTrail: 70,
    spiralArms: 8,
    spiralSteps: 18,
    slotRings: 6,
    slotSegments: 10,
    triangleFoldsMax: 8,
    triangleInner: true,
    audioLayers: true,
  },
  medium: {
    dpr: () => 1,
    maxLayers: 2,
    glow: false,
    composite: false,
    shadowBlur: 0,
    particleBurst: 14,
    particleCap: 70,
    particleInteract: false,
    gridSpacing: 48,
    gridStep: 2,
    gridMaxCells: 80,
    orbitCount: 4,
    orbitTrail: 30,
    spiralArms: 5,
    spiralSteps: 10,
    slotRings: 4,
    slotSegments: 8,
    triangleFoldsMax: 6,
    triangleInner: true,
    audioLayers: true,
  },
  low: {
    dpr: () => 1,
    maxLayers: 2,
    glow: false,
    composite: false,
    shadowBlur: 0,
    particleBurst: 8,
    particleCap: 35,
    particleInteract: false,
    gridSpacing: 56,
    gridStep: 3,
    gridMaxCells: 45,
    orbitCount: 3,
    orbitTrail: 18,
    spiralArms: 4,
    spiralSteps: 7,
    slotRings: 3,
    slotSegments: 6,
    triangleFoldsMax: 5,
    triangleInner: false,
    audioLayers: false,
  },
};

/** @type {PerfTier} */
let tier = detectInitialTier();
const frameTimes = [];
let cooldown = 0;

function detectInitialTier() {
  const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)
    || (navigator.maxTouchPoints > 1 && window.innerWidth < 1024);
  if (!mobile) return 'high';

  const mem = navigator.deviceMemory;
  const cores = navigator.hardwareConcurrency;
  const small = window.innerWidth < 400 || window.innerHeight < 700;
  if (small || (mem && mem <= 3) || (cores && cores <= 4)) return 'low';
  return 'medium';
}

export function getPerf() {
  return TIERS[tier];
}

export function getTier() {
  return tier;
}

export function isMobile() {
  return tier !== 'high';
}

/**
 * フレーム落ちを検知して段階的に品質を下げる
 * @param {number} dt
 */
export function trackFrame(dt) {
  frameTimes.push(dt);
  if (frameTimes.length > 45) frameTimes.shift();
  if (cooldown > 0) {
    cooldown -= dt;
    return;
  }
  if (frameTimes.length < 25) return;

  const avg = frameTimes.reduce((a, b) => a + b, 0) / frameTimes.length;
  if (avg > 0.022 && tier !== 'low') {
    tier = tier === 'high' ? 'medium' : 'low';
    cooldown = 4;
    frameTimes.length = 0;
  }
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./palette.js').Palette} palette
 * @param {number} tempoFactor
 * @param {number} [threshold]
 */
export function applyGlow(ctx, palette, tempoFactor, threshold = 0.55) {
  const perf = getPerf();
  if (perf.glow && tempoFactor > threshold) {
    ctx.shadowColor = palette.glow;
    ctx.shadowBlur = perf.shadowBlur;
  }
}

/** @param {CanvasRenderingContext2D} ctx */
export function clearGlow(ctx) {
  ctx.shadowBlur = 0;
  ctx.shadowColor = 'transparent';
}
