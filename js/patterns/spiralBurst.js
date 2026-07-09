import { getPerf, applyGlow, clearGlow } from '../core/performance.js';

export class SpiralBurst {
  constructor() {
    /** @type {{ angle: number, length: number, maxLength: number, speed: number, width: number, hue: number, curl: number }[]} */
    this.arms = [];
    this.active = false;
    this.fadeAlpha = 0;
    this._cx = 0;
    this._cy = 0;
    this.rotation = 0;
  }

  trigger(cx, cy, holdMs, tempoFactor) {
    const perf = getPerf();
    this._cx = cx;
    this._cy = cy;
    this.rotation = Math.random() * Math.PI * 2;
    const count = Math.min(perf.spiralArms, 3 + Math.floor(tempoFactor * 5));
    this.arms = [];

    for (let i = 0; i < count; i++) {
      this.arms.push({
        angle: (Math.PI * 2 / count) * i,
        length: 0,
        maxLength: 80 + (1 - tempoFactor) * 120 + holdMs * 0.1,
        speed: (4 + tempoFactor * 8) * (0.8 + Math.random() * 0.4),
        width: 1 + (1 - tempoFactor) * 2,
        hue: i / count,
        curl: 0.3 + tempoFactor * 0.8,
      });
    }
    this.active = true;
    this.fadeAlpha = 1;
    this._steps = perf.spiralSteps;
  }

  update(dt, tempoFactor) {
    if (!this.active) return;
    this.rotation += dt * (0.5 + tempoFactor * 2);

    let allDone = true;
    for (const arm of this.arms) {
      if (arm.length < arm.maxLength) {
        arm.length += arm.speed * dt * 60;
        allDone = false;
      }
    }

    if (allDone) {
      this.fadeAlpha -= dt * (0.4 + tempoFactor * 0.3);
      if (this.fadeAlpha <= 0) {
        this.active = false;
        this.fadeAlpha = 0;
      }
    }
  }

  draw(ctx, palette, tempoFactor) {
    if (!this.active && this.fadeAlpha <= 0) return;

    ctx.save();
    ctx.globalAlpha = this.fadeAlpha;
    ctx.translate(this._cx, this._cy);
    ctx.rotate(this.rotation);
    ctx.translate(-this._cx, -this._cy);

    const colors = [palette.primary, palette.secondary, palette.accent];
    const steps = this._steps;

    for (const arm of this.arms) {
      const color = colors[Math.floor(arm.hue * colors.length) % colors.length];
      ctx.strokeStyle = color;
      ctx.lineWidth = arm.width;
      applyGlow(ctx, palette, tempoFactor);
      ctx.beginPath();
      ctx.moveTo(this._cx, this._cy);
      for (let s = 1; s <= steps; s++) {
        const t = (s / steps) * (arm.length / arm.maxLength);
        const r = arm.length * t;
        const a = arm.angle + t * arm.curl * Math.PI;
        ctx.lineTo(this._cx + Math.cos(a) * r, this._cy + Math.sin(a) * r);
      }
      ctx.stroke();
      clearGlow(ctx);
    }
    ctx.restore();
  }
}
