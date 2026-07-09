import { loadPressCount, savePressCount } from './storage.js';

export class InputManager {
  constructor(button) {
    this.button = button;
    this.pressCount = loadPressCount();
    this.holdDuration = 0;
    this.isHolding = false;
    this.holdStart = 0;
    /** @type {number[]} */
    this.pressTimestamps = [];
    this.bpm = 0;
    this.tempoFactor = 0;
    this.comboStreak = 0;
    this._onPress = null;
    this._onRelease = null;
    this._holdRaf = null;
  }

  /**
   * @param {(holdMs: number, tempoFactor: number) => void} onPress
   * @param {(holdMs: number) => void} [onRelease]
   */
  init(onPress, onRelease) {
    this._onPress = onPress;
    this._onRelease = onRelease;

    const start = (e) => {
      e.preventDefault();
      this._beginHold();
    };
    const end = (e) => {
      e.preventDefault();
      this._endHold();
    };

    this.button.addEventListener('mousedown', start);
    this.button.addEventListener('mouseup', end);
    this.button.addEventListener('mouseleave', end);
    this.button.addEventListener('touchstart', start, { passive: false });
    this.button.addEventListener('touchend', end);
    this.button.addEventListener('touchcancel', end);
  }

  _beginHold() {
    if (this.isHolding) return;
    this.isHolding = true;
    this.holdStart = performance.now();
    this.button.classList.add('pressed');
    this._registerPress();
    this._trackHold();
  }

  _endHold() {
    if (!this.isHolding) return;
    this.isHolding = false;
    this.holdDuration = performance.now() - this.holdStart;
    this.button.classList.remove('pressed');
    if (this._holdRaf) cancelAnimationFrame(this._holdRaf);
    this._onRelease?.(this.holdDuration);
  }

  _registerPress() {
    const now = performance.now();
    const prev = this.pressTimestamps[this.pressTimestamps.length - 1];
    const gap = prev !== undefined ? now - prev : Infinity;

    if (gap < 400) {
      this.comboStreak++;
    } else {
      this.comboStreak = 1;
    }

    this.pressCount++;
    savePressCount(this.pressCount);
    this.pressTimestamps.push(now);
    const window = 3000;
    this.pressTimestamps = this.pressTimestamps.filter((t) => now - t < window);

    if (this.pressTimestamps.length >= 2) {
      const intervals = [];
      for (let i = 1; i < this.pressTimestamps.length; i++) {
        intervals.push(this.pressTimestamps[i] - this.pressTimestamps[i - 1]);
      }
      const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
      this.bpm = Math.round(60000 / avgInterval);
      this.tempoFactor = Math.min(1, Math.max(0, (this.bpm - 40) / 160));
    } else {
      this.bpm = 0;
      this.tempoFactor = 0;
    }

    this._onPress?.(0, this.tempoFactor);
  }

  _trackHold() {
    const tick = () => {
      if (!this.isHolding) return;
      this.holdDuration = performance.now() - this.holdStart;
      this._holdRaf = requestAnimationFrame(tick);
    };
    this._holdRaf = requestAnimationFrame(tick);
  }
}
