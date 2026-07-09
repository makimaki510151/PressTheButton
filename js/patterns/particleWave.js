/**
 * パターンC: パーティクル・ウェーブ
 */
export class ParticleWave {
  constructor() {
    /** @type {{ x: number, y: number, vx: number, vy: number, life: number, maxLife: number, size: number, shape: number, rotation: number }[]} */
    this.particles = [];
    this.rippleRadius = 0;
    this.rippleAlpha = 0;
    this._cx = 0;
    this._cy = 0;
  }

  /**
   * @param {number} cx
   * @param {number} cy
   * @param {number} holdMs
   * @param {number} tempoFactor
   */
  trigger(cx, cy, holdMs, tempoFactor) {
    this._cx = cx;
    this._cy = cy;
    this.rippleRadius = 0;
    this.rippleAlpha = 0.6 + tempoFactor * 0.3;

    const count = 12 + Math.floor(tempoFactor * 20);
    const speed = (3 + holdMs * 0.01) * (1 + tempoFactor * 2);
    const sizeBase = (1 - tempoFactor) * 8 + 3;

    for (let i = 0; i < count; i++) {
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

  /**
   * @param {number} dt
   * @param {number} tempoFactor
   */
  update(dt, tempoFactor) {
    if (this.rippleAlpha > 0) {
      this.rippleRadius += (80 + tempoFactor * 120) * dt;
      this.rippleAlpha -= dt * 0.8;
    }

    const interact = tempoFactor > 0.4;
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

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {import('../core/palette.js').Palette} palette
   * @param {number} tempoFactor
   */
  draw(ctx, palette, tempoFactor) {
    if (this.rippleAlpha > 0) {
      ctx.save();
      ctx.globalAlpha = this.rippleAlpha;
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 2;
      if (tempoFactor > 0.6) {
        ctx.shadowColor = palette.glow;
        ctx.shadowBlur = 20;
      }
      ctx.beginPath();
      ctx.arc(this._cx, this._cy, this.rippleRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const colors = [palette.primary, palette.secondary, palette.accent];
    const glow = tempoFactor > 0.6;

    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = p.life * 0.8;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);

      const color = colors[p.shape % colors.length];
      ctx.fillStyle = color;
      if (glow) {
        ctx.shadowColor = palette.glow;
        ctx.shadowBlur = 12;
      }

      const s = p.size * p.life;
      switch (p.shape) {
        case 0:
          ctx.fillRect(-s / 2, -s / 2, s, s);
          break;
        case 1: {
          ctx.beginPath();
          ctx.moveTo(0, -s);
          ctx.lineTo(s * 0.866, s * 0.5);
          ctx.lineTo(-s * 0.866, s * 0.5);
          ctx.closePath();
          ctx.fill();
          break;
        }
        default: {
          ctx.lineWidth = s * 0.3;
          ctx.strokeStyle = color;
          ctx.beginPath();
          ctx.moveTo(-s, 0);
          ctx.lineTo(s, 0);
          ctx.moveTo(0, -s);
          ctx.lineTo(0, s);
          ctx.stroke();
          break;
        }
      }
      ctx.restore();
    }
  }
}
