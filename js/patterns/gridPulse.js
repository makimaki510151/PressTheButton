import { getPerf } from '../core/performance.js';

export class GridPulse {
  constructor() {
    /** @type {{ cells: { x: number, y: number, size: number, maxSize: number, delay: number, alpha: number, shape: number }[], startTime: number, fadeAlpha: number }[]} */
    this.waves = [];
    this.active = false;
  }

  trigger(cx, cy, w, h, holdMs, tempoFactor) {
    const perf = getPerf();
    const spacing = perf.gridSpacing + (1 - tempoFactor) * 12;
    const cols = Math.ceil(w / spacing / 2);
    const rows = Math.ceil(h / spacing / 2);
    const maxDist = Math.hypot(w, h);
    /** @type {{ x: number, y: number, maxSize: number, delay: number, alpha: number, shape: number, dist: number }[]} */
    const candidates = [];
    for (let row = -rows; row <= rows; row += perf.gridStep) {
      for (let col = -cols; col <= cols; col += perf.gridStep) {
        const dist = Math.hypot(col * spacing, row * spacing);
        if (dist > maxDist) continue;
        candidates.push({
          x: cx + col * spacing,
          y: cy + row * spacing,
          maxSize: spacing * (0.3 + tempoFactor * 0.4),
          delay: dist * (0.0014 - tempoFactor * 0.0005),
          alpha: 0,
          shape: (Math.abs(col) + Math.abs(row)) % 3,
          dist,
        });
      }
    }
    candidates.sort((a, b) => a.dist - b.dist);
    const cells = candidates.slice(0, perf.gridMaxCells).map((c) => ({
      x: c.x,
      y: c.y,
      size: 0,
      maxSize: c.maxSize,
      delay: c.delay,
      alpha: c.alpha,
      shape: c.shape,
    }));

    this.waves.push({
      cells,
      startTime: performance.now(),
      fadeAlpha: 1,
    });
    const maxWaves = perf.maxLayers >= 3 ? 3 : 2;
    while (this.waves.length > maxWaves) this.waves.shift();

    this.active = true;
  }

  update(dt) {
    if (!this.active) return;
    const now = performance.now();
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const wave = this.waves[i];
      const elapsed = (now - wave.startTime) / 1000;
      let anyVisible = false;

      for (const cell of wave.cells) {
        if (elapsed < cell.delay) continue;
        const t = elapsed - cell.delay;
        const growDur = 0.12;
        if (t < growDur) {
          cell.size = cell.maxSize * (t / growDur);
          cell.alpha = t / growDur;
          anyVisible = true;
        } else if (t < growDur + 0.22) {
          cell.alpha = 1 - (t - growDur) / 0.22;
          anyVisible = true;
        } else {
          cell.alpha = 0;
        }
      }

      if (!anyVisible && elapsed > 0.6) {
        wave.fadeAlpha -= dt * 2.0;
        if (wave.fadeAlpha <= 0) {
          this.waves.splice(i, 1);
        }
      }
    }
    this.active = this.waves.length > 0;
  }

  draw(ctx, palette) {
    if (!this.active) return;

    const colors = [palette.primary, palette.secondary, palette.accent];

    for (const wave of this.waves) {
      const fade = wave.fadeAlpha * 0.7;
      for (const cell of wave.cells) {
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
    }
    ctx.globalAlpha = 1;
  }
}
