import { getPerf, applyGlow, clearGlow } from '../core/performance.js';

export class OrbitTrails {
  constructor() {
    /** @type {{ angle: number, radius: number, speed: number, trail: {x:number,y:number}[], size: number, colorIdx: number, wobble: number }[]} */
    this.orbiters = [];
    this.active = false;
    this.fadeAlpha = 0;
    this._cx = 0;
    this._cy = 0;
    this._trailMax = 30;
  }

  trigger(cx, cy, holdMs, tempoFactor) {
    const perf = getPerf();
    this._cx = cx;
    this._cy = cy;
    this._trailMax = perf.orbitTrail;
    const count = Math.min(perf.orbitCount, 2 + Math.floor(tempoFactor * 6));

    for (let i = 0; i < count; i++) {
      this.orbiters.push({
        angle: (Math.PI * 2 / count) * i + Math.random() * 0.5,
        radius: 40 + i * (20 + tempoFactor * 15) + holdMs * 0.05,
        speed: (1 + tempoFactor * 3) * (i % 2 === 0 ? 1 : -1) * (1 + Math.random() * 0.3),
        trail: [],
        size: 2 + tempoFactor * 3,
        colorIdx: i % 3,
        wobble: 0.1 + Math.random() * 0.2,
      });
    }
    this.active = true;
    this.fadeAlpha = 1;
    this._life = 2.5 + tempoFactor;
    this._elapsed = 0;
  }

  update(dt, tempoFactor) {
    if (!this.active) return;
    this._elapsed += dt;

    for (const o of this.orbiters) {
      o.angle += o.speed * dt;
      o.radius += Math.sin(o.angle * 3) * o.wobble * dt * 30;
      const x = this._cx + Math.cos(o.angle) * o.radius;
      const y = this._cy + Math.sin(o.angle) * o.radius;
      o.trail.push({ x, y });
      if (o.trail.length > this._trailMax) {
        o.trail.shift();
      }
    }

    if (this._elapsed > this._life) {
      this.fadeAlpha -= dt * 0.6;
      if (this.fadeAlpha <= 0) {
        this.active = false;
        this.fadeAlpha = 0;
        this.orbiters = [];
      }
    }
  }

  draw(ctx, palette, tempoFactor) {
    if (this.orbiters.length === 0) return;

    const colors = [palette.primary, palette.secondary, palette.accent];

    for (const o of this.orbiters) {
      if (o.trail.length < 2) continue;

      ctx.beginPath();
      ctx.moveTo(o.trail[0].x, o.trail[0].y);
      for (let i = 1; i < o.trail.length; i++) {
        ctx.lineTo(o.trail[i].x, o.trail[i].y);
      }
      ctx.strokeStyle = colors[o.colorIdx];
      ctx.lineWidth = o.size * 0.5;
      ctx.globalAlpha = this.fadeAlpha * 0.5;
      applyGlow(ctx, palette, tempoFactor);
      ctx.stroke();
      clearGlow(ctx);

      const last = o.trail[o.trail.length - 1];
      ctx.globalAlpha = this.fadeAlpha * 0.9;
      ctx.fillStyle = colors[o.colorIdx];
      ctx.beginPath();
      ctx.arc(last.x, last.y, o.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
