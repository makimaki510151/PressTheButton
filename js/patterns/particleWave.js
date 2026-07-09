import { getPerf, applyGlow, clearGlow } from '../core/performance.js';

export class ParticleWave {
  constructor() {
    /** @type {{ x: number, y: number, vx: number, vy: number, life: number, maxLife: number, size: number, shape: number, rotation: number }[]} */
    this.particles = [];
    this.rippleRadius = 0;
    this.rippleAlpha = 0;
    this._cx = 0;
    this._cy = 0;
  }

  get active() {
    return this.particles.length > 0 || this.rippleAlpha > 0;
  }

  trigger(cx, cy, holdMs, tempoFactor) {
    const perf = getPerf();
    this._cx = cx;
    this._cy = cy;
    this.rippleRadius = 0;
    this.rippleAlpha = 0.6 + tempoFactor * 0.3;

    const count = Math.min(
      perf.particleBurst,
      8 + Math.floor(tempoFactor * (perf.particleBurst - 8)),
    );
    const speed = (3 + holdMs * 0.01) * (1 + tempoFactor * 2);
    const sizeBase = (1 - tempoFactor) * 8 + 3;

    for (let i = 0; i < count; i++) {
      if (this.particles.length >= perf.particleCap) {
        this.particles.shift();
      }
      const angle = (Math.PI * 2 / count) * i + (Math.random() - 0.5) * 0.5;
      const spd = speed * (0.7 + Math.random() * 0.6);
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: 1,
        maxLife: 1.5 + Math.random() * 1.5,
        size: sizeBase + Math.random() * sizeBase,
        shape: Math.floor(Math.random() * 3),
        rotation: Math.random() * Math.PI * 2,
      });
    }
  }

  update(dt, tempoFactor) {
    if (!this.active) return;

    if (this.rippleAlpha > 0) {
      this.rippleRadius += (80 + tempoFactor * 120) * dt;
      this.rippleAlpha -= dt * 0.8;
    }

    const perf = getPerf();
    const interact = perf.particleInteract && tempoFactor > 0.4;
    const repulse = tempoFactor > 0.7;

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt * 60;
      p.y += p.vy * dt * 60;
      p.rotation += dt * 3;
      p.life -= dt / p.maxLife;

      if (interact) {
        for (let j = i - 1; j >= 0; j--) {
          const o = this.particles[j];
          const dx = p.x - o.x;
          const dy = p.y - o.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 30 && dist > 0.1) {
            const force = (30 - dist) * 0.02 * (repulse ? 1 : -0.5);
            const nx = dx / dist;
            const ny = dy / dist;
            p.vx += nx * force;
            p.vy += ny * force;
            o.vx -= nx * force;
            o.vy -= ny * force;
          }
        }
      }

      p.vx *= 0.98;
      p.vy *= 0.98;

      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  draw(ctx, palette, tempoFactor) {
    if (!this.active) return;

    const colors = [palette.primary, palette.secondary, palette.accent];

    if (this.rippleAlpha > 0) {
      ctx.save();
      ctx.globalAlpha = this.rippleAlpha;
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 2;
      applyGlow(ctx, palette, tempoFactor, 0.6);
      ctx.beginPath();
      ctx.arc(this._cx, this._cy, this.rippleRadius, 0, Math.PI * 2);
      ctx.stroke();
      clearGlow(ctx);
      ctx.restore();
    }

    for (const p of this.particles) {
      const alpha = p.life * 0.8;
      if (alpha < 0.02) continue;

      const color = colors[p.shape % colors.length];
      const s = p.size * p.life;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;

      if (p.shape === 0) {
        ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
      } else if (p.shape === 1) {
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - s);
        ctx.lineTo(p.x + s * 0.866, p.y + s * 0.5);
        ctx.lineTo(p.x - s * 0.866, p.y + s * 0.5);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.strokeStyle = color;
        ctx.lineWidth = s * 0.3;
        ctx.beginPath();
        ctx.moveTo(p.x - s, p.y);
        ctx.lineTo(p.x + s, p.y);
        ctx.moveTo(p.x, p.y - s);
        ctx.lineTo(p.x, p.y + s);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }
}
