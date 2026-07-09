import { AudioEngine } from './core/audio.js';
import { InputManager } from './core/input.js';
import { getPalette, lerpPalette, applyPaletteToUI } from './core/palette.js';
import { SlotRotation } from './patterns/slotRotation.js';
import { TriangleMesh } from './patterns/triangleMesh.js';
import { ParticleWave } from './patterns/particleWave.js';

const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('canvas'));
const ctx = canvas.getContext('2d');
const button = /** @type {HTMLButtonElement} */ (document.getElementById('main-button'));
const pressCountEl = document.getElementById('press-count');
const bpmDisplayEl = document.getElementById('bpm-display');
const hintEl = document.getElementById('hint');

const audio = new AudioEngine();
const input = new InputManager(button);
const slotRotation = new SlotRotation();
const triangleMesh = new TriangleMesh();
const particleWave = new ParticleWave();

const PATTERNS = ['slot', 'triangle', 'particle'];
let patternIndex = 0;
let currentPalette = getPalette(input.pressCount);
let targetPalette = currentPalette;
let paletteBlend = 1;
let lastTime = performance.now();
let trailAlpha = 0;

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function getCenter() {
  return { cx: window.innerWidth / 2, cy: window.innerHeight / 2 };
}

function nextPattern() {
  const mode = Math.random();
  if (mode < 0.4) {
    patternIndex = (patternIndex + 1) % PATTERNS.length;
    return PATTERNS[patternIndex];
  }
  return PATTERNS[Math.floor(Math.random() * PATTERNS.length)];
}

function handlePress(holdMs, tempoFactor) {
  audio.init().then(() => {
    audio.playPress(holdMs, tempoFactor);
  });

  const { cx, cy } = getCenter();
  const w = window.innerWidth;
  const h = window.innerHeight;
  const pattern = nextPattern();

  switch (pattern) {
    case 'slot':
      slotRotation.trigger(cx, cy, holdMs, tempoFactor);
      break;
    case 'triangle':
      triangleMesh.trigger(cx, cy, w, h, holdMs, tempoFactor);
      break;
    case 'particle':
      particleWave.trigger(cx, cy, holdMs, tempoFactor);
      break;
  }

  if (tempoFactor > 0.6) {
    button.classList.add('neon');
  } else {
    button.classList.remove('neon');
  }

  trailAlpha = Math.min(1, trailAlpha + 0.05 + tempoFactor * 0.1);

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
  triangleMesh.setHolding(false);
  if (holdMs > 200) {
    const { cx, cy } = getCenter();
    slotRotation.trigger(cx, cy, holdMs, input.tempoFactor);
  }
}

function updateCounter() {
  pressCountEl.textContent = String(input.pressCount).padStart(4, '0');
  bpmDisplayEl.textContent = input.bpm > 0 ? `${input.bpm} BPM` : '--- BPM';
}

function drawBackground(palette, tempoFactor) {
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);

  if (trailAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = trailAlpha * 0.3;
    const { cx, cy } = getCenter();
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(window.innerWidth, window.innerHeight) * 0.5);
    grad.addColorStop(0, palette.trail);
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
    ctx.restore();
    trailAlpha *= 0.995;
  }
}

function animate(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  if (paletteBlend < 1) {
    paletteBlend = Math.min(1, paletteBlend + dt * 0.5);
  }
  const palette = paletteBlend < 1
    ? lerpPalette(currentPalette, targetPalette, paletteBlend)
    : targetPalette;

  applyPaletteToUI(document.documentElement, palette);

  const tempoFactor = input.tempoFactor;
  triangleMesh.setHolding(input.isHolding);

  slotRotation.update(dt, palette);
  triangleMesh.update(dt, window.innerWidth, window.innerHeight, tempoFactor);
  particleWave.update(dt, tempoFactor);

  drawBackground(palette, tempoFactor);

  triangleMesh.draw(ctx, palette, tempoFactor);
  slotRotation.draw(ctx, palette, tempoFactor);
  particleWave.draw(ctx, palette, tempoFactor);

  requestAnimationFrame(animate);
}

resize();
window.addEventListener('resize', resize);

input.init(handlePress, handleRelease);
updateCounter();
applyPaletteToUI(document.documentElement, targetPalette);

document.body.addEventListener('click', () => audio.init(), { once: true });

requestAnimationFrame(animate);
