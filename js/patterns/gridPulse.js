import { getPerf, applyGlow, clearGlow } from '../core/performance.js';

export class GridPulse {
  constructor() {
    /** @type {{ x: number, y: number, size: number, maxSize: number, delay: number, alpha: number, shape: number }[]} */
    this.cells = [];
    this.active = false;
    this.fadeAlpha = 0;
    this._startTime = 0;
  }

  trigger(cx, cy, w, h, holdMs, tempoFactor) {
    const perf = getPerf();
    this.cells = [];
    const spacing = perf.gridSpacing + (1 - tempoFactor) * 12;
    const cols = Math.ceil(w / spacing / 2);
    const rows = Math.ceil(h / spacing / 2);
    const maxDist = Math.hypot(w, h) * 0.5;

    outer:
    for (let row = -rows; row <= rows; row += perf.gridStep) {
      for (let col = -cols; col <= cols; col += perf.gridStep) {
        if (this.cells.length >= perf.gridMaxCells) break outer;

        const dist = Math.hypot(col * spacing, row * spacing);
        if (dist > maxDist) continue;

        this.cells.push({
          x: cx + col * spacing,
          y: cy + row * spacing,
          size: 0,
          maxSize: spacing * (0.3 + tempoFactor * 0.4),
          delay: dist * (0.003 - tempoFactor * 0.0015),
          alpha: 0,
          shape: (Math.abs(col) + Math.abs(row)) % 3,
        });
      }
    }
    this.active = true;
    this.fadeAlpha = 1;
    this._startTime = performance.now();
  }

  update(dt) {
    if (!this.active) return;
    const elapsed = (performance.now() - this._startTime) / 1000;
    let anyVisible = false;

    for (const cell of this.cells) {
      if (elapsed < cell.delay) continue;
      const t = elapsed - cell.delay;
      const growDur = 0.25;
      if (t < growDur) {
        cell.size = cell.maxSize * (t / growDur);
        cell.alpha = t / growDur;
        anyVisible = true;
      } else if (t < growDur + 0.6) {
        cell.alpha = 1 - (t - growDur) / 0.6;
        anyVisible = true;
      }
    }

    if (!anyVisible && elapsed > 1.5) {
      this.fadeAlpha -= dt * 0.5;
      if (this.fadeAlpha <= 0) {
        this.active = false;
        this.fadeAlpha = 0;
        this.cells = [];
      }
    }
  }

  draw(ctx, palette) {
    if (!this.active && this.fadeAlpha <= 0) return;

    const colors = [palette.primary, palette.secondary, palette.accent];
    const fade = this.fadeAlpha * 0.7;

    for (const cell of this.cells) {
      if (cell.alpha <= 0) continue;
      const s = cell.size;
      const color = colors[cell.shape % colors.length];
      ctx.globalAlpha = cell.alpha * fade;
      ctx.fillStyle = color;

      if (cell.shape === 0) {
        ctx.fillRect(cell.x - s / 2, cell.y - s / 2, s, s);
      } else if (cell.shape === 1) {
        ctx.beginPath();
        ctx.arc(cell.x, cell.y, s / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const h = s * 0.707;
        ctx.fillRect(cell.x - h / 2, cell.y - h / 2, h, h);
      }
    }
    ctx.globalAlpha = 1;
  }
}
