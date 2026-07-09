import { AudioEngine } from './core/audio.js';
import { InputManager } from './core/input.js';
import { getPalette, lerpPalette, applyPaletteToUI } from './core/palette.js';
import { selectPatterns } from './core/patternDirector.js';
import { getPerf, trackFrame } from './core/performance.js';
import { SlotRotation } from './patterns/slotRotation.js';
import { TriangleMesh } from './patterns/triangleMesh.js';
import { ParticleWave } from './patterns/particleWave.js';
import { SpiralBurst } from './patterns/spiralBurst.js';
import { GridPulse } from './patterns/gridPulse.js';
import { OrbitTrails } from './patterns/orbitTrails.js';

const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('canvas'));
const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });
const button = /** @type {HTMLButtonElement} */ (document.getElementById('main-button'));
const pressCountEl = document.getElementById('press-count');
const bpmDisplayEl = document.getElementById('bpm-display');
const hintEl = document.getElementById('hint');

const audio = new AudioEngine();
const input = new InputManager(button);

const effects = {
  slot: new SlotRotation(),
  triangle: new TriangleMesh(),
  particle: new ParticleWave(),
  spiral: new SpiralBurst(),
  grid: new GridPulse(),
  orbit: new OrbitTrails(),
};

let currentPalette = getPalette(input.pressCount);
let targetPalette = currentPalette;
let paletteBlend = 1;
let lastTime = performance.now();
let trailAlpha = 0;

function resize() {
  const perf = getPerf();
  const dpr = perf.dpr();
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function getCenter() {
  return { cx: window.innerWidth / 2, cy: window.innerHeight / 2 };
}

/**
 * @param {string} name
 * @param {number} cx
 * @param {number} cy
 * @param {number} w
 * @param {number} h
 * @param {number} holdMs
 * @param {number} tempoFactor
 */
function triggerEffect(name, cx, cy, w, h, holdMs, tempoFactor) {
  switch (name) {
    case 'slot':
      effects.slot.trigger(cx, cy, holdMs, tempoFactor);
      break;
    case 'triangle':
      effects.triangle.trigger(cx, cy, w, h, holdMs, tempoFactor);
      break;
    case 'particle':
      effects.particle.trigger(cx, cy, holdMs, tempoFactor);
      break;
    case 'spiral':
      effects.spiral.trigger(cx, cy, holdMs, tempoFactor);
      break;
    case 'grid':
      effects.grid.trigger(cx, cy, w, h, holdMs, tempoFactor);
      break;
    case 'orbit':
      effects.orbit.trigger(cx, cy, holdMs, tempoFactor);
      break;
  }
}

function handlePress(holdMs, tempoFactor) {
  audio.init().then(() => {
    audio.playPress(holdMs, tempoFactor, input.pressCount, input.comboStreak);
  });

  const { cx, cy } = getCenter();
  const w = window.innerWidth;
  const h = window.innerHeight;

  const patterns = selectPatterns(input.pressCount, tempoFactor, input.comboStreak);
  for (const name of patterns) {
    triggerEffect(name, cx, cy, w, h, holdMs, tempoFactor);
  }

  if (tempoFactor > 0.6) {
    button.classList.add('neon');
  } else {
    button.classList.remove('neon');
  }

  trailAlpha = Math.min(1, trailAlpha + 0.05 + tempoFactor * 0.1 + patterns.length * 0.02);

  const newTarget = getPalette(input.pressCount);
  if (newTarget.name !== targetPalette.name) {
    currentPalette = { ...targetPalette };
    targetPalette = newTarget;
    paletteBlend = 0;
  }

  updateCounter();
  hintEl.style.opacity = '0';
}

function handleRelease(holdMs) {
  effects.triangle.setHolding(false);
  if (holdMs > 200) {
    const { cx, cy } = getCenter();
    effects.slot.trigger(cx, cy, holdMs, input.tempoFactor);
    if (input.tempoFactor > 0.4 && getPerf().maxLayers >= 3) {
      effects.spiral.trigger(cx, cy, holdMs, input.tempoFactor);
    }
  }
}

function updateCounter() {
  pressCountEl.textContent = String(input.pressCount).padStart(4, '0');
  const combo = input.comboStreak > 3 ? ` x${input.comboStreak}` : '';
  bpmDisplayEl.textContent = input.bpm > 0
    ? `${input.bpm} BPM${combo}`
    : '--- BPM';
}

function drawBackground(palette, tempoFactor) {
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);

  if (trailAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = trailAlpha * (0.25 + tempoFactor * 0.15);
    const { cx, cy } = getCenter();
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(window.innerWidth, window.innerHeight) * 0.5);
    grad.addColorStop(0, palette.trail);
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
    ctx.restore();
    trailAlpha *= 0.994;
  }
}

function animate(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  trackFrame(dt);

  if (paletteBlend < 1) {
    paletteBlend = Math.min(1, paletteBlend + dt * 0.5);
  }
  const palette = paletteBlend < 1
    ? lerpPalette(currentPalette, targetPalette, paletteBlend)
    : targetPalette;

  applyPaletteToUI(document.documentElement, palette);

  const tempoFactor = input.tempoFactor;
  effects.triangle.setHolding(input.isHolding);

  const w = window.innerWidth;
  const h = window.innerHeight;

  if (effects.slot.active) effects.slot.update(dt, palette);
  if (effects.triangle.active || effects.triangle.fadeAlpha > 0) {
    effects.triangle.update(dt, w, h, tempoFactor);
  }
  if (effects.particle.active) effects.particle.update(dt, tempoFactor);
  if (effects.spiral.active) effects.spiral.update(dt, tempoFactor);
  if (effects.grid.active) effects.grid.update(dt);
  if (effects.orbit.active) effects.orbit.update(dt, tempoFactor);

  drawBackground(palette, tempoFactor);

  if (effects.grid.active) effects.grid.draw(ctx, palette);
  if (effects.triangle.fadeAlpha > 0) effects.triangle.draw(ctx, palette, tempoFactor);
  if (effects.slot.active) effects.slot.draw(ctx, palette, tempoFactor);
  if (effects.spiral.active) effects.spiral.draw(ctx, palette, tempoFactor);
  if (effects.orbit.active) effects.orbit.draw(ctx, palette, tempoFactor);
  if (effects.particle.active) effects.particle.draw(ctx, palette, tempoFactor);

  requestAnimationFrame(animate);
}

resize();
window.addEventListener('resize', resize);

input.init(handlePress, handleRelease);
updateCounter();
applyPaletteToUI(document.documentElement, targetPalette);

document.body.addEventListener('click', () => audio.init(), { once: true });

requestAnimationFrame(animate);
