// ペンタトニック音階インデックス (C D E G A)
/** @type {number[][]} */
export const MELODY_MOTIFS = [
  [0, 2, 4, 3, 2, 1, 0],
  [0, 1, 2, 4, 2, 1, 0],
  [4, 3, 2, 0, 2, 3, 4],
  [0, 2, 0, 4, 3, 4, 2],
  [2, 4, 3, 1, 3, 4, 2],
  [0, 0, 2, 4, 4, 2, 0],
  [1, 3, 4, 3, 1, 0, 2],
  [4, 2, 0, 1, 2, 4, 3],
];

/** @type {number[][]} */
export const ARPEGGIO_MOTIFS = [
  [0, 2, 4, 2],
  [0, 1, 2, 4],
  [2, 4, 3, 1],
  [0, 2, 4, 0],
];

/** @type {number[][]} */
export const BASS_PATTERNS = [
  [0, -1, 2, -1],
  [0, 0, 2, 4],
  [2, -1, 0, -1],
  [4, 2, 0, 2],
];

/**
 * @param {number} pressCount
 * @returns {number}
 */
export function getMotifIndex(pressCount) {
  return Math.floor(pressCount / 16) % MELODY_MOTIFS.length;
}

/**
 * @param {number} pressCount
 * @returns {number}
 */
export function getPhaseIndex(pressCount) {
  return Math.floor(pressCount / 30) % 4;
}
