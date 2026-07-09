/**
 * パターンA: スロット・ローテーション
 */
import { getPerf, applyGlow, clearGlow } from '../core/performance.js';

export class SlotRotation {
  constructor() {
    /** @type {{ radius: number, segments: number, angle: number, speed: number, targetAngle: number, stopping: boolean, stopDelay: number, sides: number }[]} */
    this.rings = [];
    this.active = false;
    this.fadeAlpha = 0;
  }

  /**
   * @param {number} cx
   * @param {number} cy
   * @param {number} holdMs
   * @param {number} tempoFactor
   */
  trigger(cx, cy, holdMs, tempoFactor) {
    const perf = getPerf();
    const count = Math.min(perf.slotRings, 3 + Math.floor(tempoFactor * 3));
    this.rings = [];
    const baseRadius = 60 + (1 - tempoFactor) * 40;

    for (let i = 0; i < count; i++) {
      const radius = baseRadius + i * (35 + tempoFactor * 15);
      const segments = Math.min(perf.slotSegments, 6 + i * 2);
      const speed = (8 + tempoFactor * 20 + holdMs * 0.02) * (i % 2 === 0 ? 1 : -1);
      const targetAngle = (Math.PI * 2 / segments) * Math.floor(Math.random() * segments);
      this.rings.push({
        radius,
        segments,
        angle: Math.random() * Math.PI * 2,
        speed,
        targetAngle,
        stopping: false,
        stopDelay: i * (80 + tempoFactor * 40),
        sides: 3 + (i % 4),
        cx,
        cy,
      });
    }
    this.active = true;
    this.fadeAlpha = 1;
    this._startTime = performance.now();
  }

  /**
   * @param {number} dt
   * @param {import('../core/palette.js').Palette} palette
   */
  update(dt, palette) {
    if (!this.active) return;
    const elapsed = performance.now() - this._startTime;

    for (const ring of this.rings) {
      if (elapsed < ring.stopDelay) {
        ring.angle += ring.speed * dt;
      } else if (!ring.stopping) {
        ring.stopping = true;
        ring._snapStart = ring.angle;
        ring._snapTime = 0;
      } else {
        ring._snapTime += dt;
        const snapDur = 0.3;
        const t = Math.min(1, ring._snapTime / snapDur);
        const ease = 1 - Math.pow(1 - t, 3);
        const diff = ring.targetAngle - (ring._snapStart % (Math.PI * 2 / ring.segments));
        ring.angle = ring._snapStart + diff * ease;
      }
    }

    if (elapsed > 2000) {
      this.fadeAlpha -= dt * 0.3;
      if (this.fadeAlpha <= 0) {
        this.active = false;
        this.fadeAlpha = 0;
      }
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {import('../core/palette.js').Palette} palette
   * @param {number} tempoFactor
   */
  draw(ctx, palette, tempoFactor) {
    if (!this.active && this.fadeAlpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = this.fadeAlpha;

    const colors = [palette.primary, palette.secondary, palette.accent];

    for (let ri = 0; ri < this.rings.length; ri++) {
      const ring = this.rings[ri];
      const color = colors[ri % colors.length];

      ctx.save();
      ctx.translate(ring.cx, ring.cy);
      ctx.rotate(ring.angle);

      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5 + (1 - tempoFactor) * 1.5;
      applyGlow(ctx, palette, tempoFactor, 0.6);
      ctx.beginPath();

      for (let s = 0; s < ring.segments; s++) {
        const a = (Math.PI * 2 / ring.segments) * s;
        const px = Math.cos(a) * ring.radius;
        const py = Math.sin(a) * ring.radius;
        this._drawShape(ctx, px, py, 8 + (1 - tempoFactor) * 6, ring.sides);
      }

      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, ring.radius, 0, Math.PI * 2);
      ctx.stroke();
      clearGlow(ctx);
      ctx.restore();
    }
    ctx.restore();
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x
   * @param {number} y
   * @param {number} size
   * @param {number} sides
   */
  _drawShape(ctx, x, y, size, sides) {
    if (sides <= 4) {
      ctx.rect(x - size / 2, y - size / 2, size, size);
      return;
    }
    ctx.moveTo(x + size * Math.cos(0), y + size * Math.sin(0));
    for (let i = 1; i <= sides; i++) {
      const a = (Math.PI * 2 / sides) * i;
      ctx.lineTo(x + size * Math.cos(a), y + size * Math.sin(a));
    }
  }
}
