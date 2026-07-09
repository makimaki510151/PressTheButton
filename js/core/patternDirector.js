import { getPhaseIndex } from './melodies.js';
import { getPerf } from './performance.js';

/** @type {Record<number, string[]>} */
const PHASE_PATTERNS = {
  0: ['triangle', 'slot', 'orbit'],
  1: ['particle', 'spiral', 'triangle'],
  2: ['grid', 'particle', 'spiral', 'slot'],
  3: ['orbit', 'grid', 'triangle', 'spiral', 'particle'],
};

/**
 * @param {number} pressCount
 * @param {number} tempoFactor
 * @param {number} comboStreak
 * @returns {string[]}
 */
export function selectPatterns(pressCount, tempoFactor, comboStreak) {
  const perf = getPerf();
  const phase = getPhaseIndex(pressCount);
  const pool = PHASE_PATTERNS[phase];
  const selected = [];

  const primary = pool[pressCount % pool.length];
  selected.push(primary);

  if (tempoFactor > 0.3 && perf.maxLayers >= 2) {
    const secondary = pool[(pressCount + 2) % pool.length];
    if (secondary !== primary) selected.push(secondary);
  }

  if (tempoFactor > 0.6 && perf.maxLayers >= 3) {
    const tertiary = pool[(pressCount + 4) % pool.length];
    if (!selected.includes(tertiary)) selected.push(tertiary);
  }

  if (perf.maxLayers >= 4 && comboStreak >= 12 && comboStreak % 4 === 0) {
    const bonus = pool[(pressCount + comboStreak) % pool.length];
    if (!selected.includes(bonus)) selected.push(bonus);
  }

  if (perf.maxLayers >= 4 && tempoFactor > 0.8 && comboStreak > 8) {
    const extra = pool[(pressCount * 3 + 1) % pool.length];
    if (!selected.includes(extra)) selected.push(extra);
  }

  return selected.slice(0, perf.maxLayers);
}
