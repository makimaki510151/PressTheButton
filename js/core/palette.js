/** @typedef {{ bg: string, primary: string, secondary: string, accent: string, glow: string, btnBase: string, btnHighlight: string, btnGlow: string, trail: string }} Palette */

/** @type {Palette[]} */
export const PALETTES = [
  {
    name: 'monotone',
    bg: '#0a0a0f',
    primary: '#c8c8d0',
    secondary: '#686878',
    accent: '#f0f0f8',
    glow: 'rgba(200, 200, 220, 0.4)',
    btnBase: '#8888aa',
    btnHighlight: '#e8e8f0',
    btnGlow: 'rgba(180, 180, 220, 0.4)',
    trail: 'rgba(160, 160, 180, 0.15)',
  },
  {
    name: 'pastel',
    bg: '#1a1520',
    primary: '#f0b4d4',
    secondary: '#a8d8f0',
    accent: '#f8e8b0',
    glow: 'rgba(240, 180, 212, 0.5)',
    btnBase: '#d890b8',
    btnHighlight: '#fce0f0',
    btnGlow: 'rgba(240, 180, 212, 0.5)',
    trail: 'rgba(200, 160, 200, 0.2)',
  },
  {
    name: 'cyber',
    bg: '#050510',
    primary: '#00ffcc',
    secondary: '#ff00aa',
    accent: '#00aaff',
    glow: 'rgba(0, 255, 204, 0.6)',
    btnBase: '#008866',
    btnHighlight: '#00ffcc',
    btnGlow: 'rgba(0, 255, 204, 0.7)',
    trail: 'rgba(0, 255, 200, 0.25)',
  },
  {
    name: 'sepia',
    bg: '#1a1408',
    primary: '#d4a860',
    secondary: '#8a6840',
    accent: '#f0d8a0',
    glow: 'rgba(212, 168, 96, 0.5)',
    btnBase: '#a07840',
    btnHighlight: '#f0d090',
    btnGlow: 'rgba(212, 168, 96, 0.5)',
    trail: 'rgba(180, 140, 80, 0.2)',
  },
];

const MILESTONES = [0, 50, 100, 150];

/**
 * @param {number} pressCount
 * @returns {Palette}
 */
export function getPalette(pressCount) {
  let idx = 0;
  for (let i = MILESTONES.length - 1; i >= 0; i--) {
    if (pressCount >= MILESTONES[i]) {
      idx = i % PALETTES.length;
      break;
    }
  }
  return PALETTES[idx];
}

/**
 * @param {Palette} from
 * @param {Palette} to
 * @param {number} t 0-1
 * @returns {Palette}
 */
export function lerpPalette(from, to, t) {
  const lerp = (a, b) => {
    const ca = parseColor(a);
    const cb = parseColor(b);
    const r = Math.round(ca[0] + (cb[0] - ca[0]) * t);
    const g = Math.round(ca[1] + (cb[1] - ca[1]) * t);
    const b2 = Math.round(ca[2] + (cb[2] - ca[2]) * t);
    const alpha = ca[3] + (cb[3] - ca[3]) * t;
    return alpha < 1 ? `rgba(${r},${g},${b2},${alpha.toFixed(3)})` : `rgb(${r},${g},${b2})`;
  };
  return {
    name: t < 0.5 ? from.name : to.name,
    bg: lerp(from.bg, to.bg),
    primary: lerp(from.primary, to.primary),
    secondary: lerp(from.secondary, to.secondary),
    accent: lerp(from.accent, to.accent),
    glow: lerp(from.glow, to.glow),
    btnBase: lerp(from.btnBase, to.btnBase),
    btnHighlight: lerp(from.btnHighlight, to.btnHighlight),
    btnGlow: lerp(from.btnGlow, to.btnGlow),
    trail: lerp(from.trail, to.trail),
  };
}

/** @param {string} color */
function parseColor(color) {
  if (color.startsWith('#')) {
    const hex = color.slice(1);
    const full = hex.length === 3
      ? hex.split('').map((c) => c + c).join('')
      : hex;
    return [
      parseInt(full.slice(0, 2), 16),
      parseInt(full.slice(2, 4), 16),
      parseInt(full.slice(4, 6), 16),
      1,
    ];
  }
  const m = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (m) return [+m[1], +m[2], +m[3], m[4] !== undefined ? +m[4] : 1];
  return [128, 128, 128, 1];
}

/**
 * @param {HTMLElement} root
 * @param {Palette} palette
 */
export function applyPaletteToUI(root, palette) {
  root.style.setProperty('--btn-base', palette.btnBase);
  root.style.setProperty('--btn-highlight', palette.btnHighlight);
  root.style.setProperty('--btn-glow', palette.btnGlow);
}
