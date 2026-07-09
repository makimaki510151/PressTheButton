const STORAGE_KEY = 'pressTheButton_pressCount';

/**
 * @returns {number}
 */
export function loadPressCount() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const n = parseInt(raw ?? '', 10);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  } catch {
    return 0;
  }
}

/**
 * @param {number} count
 */
export function savePressCount(count) {
  try {
    localStorage.setItem(STORAGE_KEY, String(Math.max(0, Math.floor(count))));
  } catch {
    // private browsing 等で保存できない場合は無視
  }
}
