/**
 * パターンB: 万華鏡トライアングル
 * 放射対称 + 鏡像反射で万華鏡的なポリゴンを描画
 */
export class TriangleMesh {
  constructor() {
    /** @type {{ angle: number, radius: number, angleVel: number, radiusVel: number }[]} */
    this.wedgePoints = [];
    this.folds = 6;
    this.rotation = 0;
    this.spinSpeed = 0;
    this.pulse = 0;
    this.hueShift = 0;
    this.active = false;
    this.fadeAlpha = 0;
    this._cx = 0;
    this._cy = 0;
    this._holding = false;
    this._decayRate = 0.12;
    this._maxR = 200;
  }

  /**
   * @param {number} cx
   * @param {number} cy
   * @param {number} w
   * @param {number} h
   * @param {number} holdMs
   * @param {number} tempoFactor
   */
  trigger(cx, cy, w, h, holdMs, tempoFactor) {
    this._cx = cx;
    this._cy = cy;
    this._maxR = Math.min(w, h) * (0.32 + (1 - tempoFactor) * 0.12);
    const newFolds = tempoFactor > 0.65 ? 8 : tempoFactor > 0.3 ? 6 : 5;
    if (this.wedgePoints.length > 0 && this.folds !== newFolds) {
      this.wedgePoints = [];
    }
    this.folds = newFolds;

    if (this.wedgePoints.length === 0) {
      this._initWedgePoints(tempoFactor);
    }

    const wedgeAngle = (Math.PI * 2) / this.folds;
    const moveAngle = (0.04 + holdMs * 0.00015) * (0.4 + tempoFactor);
    const moveRadius = this._maxR * moveAngle * 0.6;

    for (const p of this.wedgePoints) {
      if (p.radius < 1) continue;
      p.angleVel += (Math.random() - 0.5) * moveAngle;
      p.radiusVel += (Math.random() - 0.5) * moveRadius;
    }

    this.spinSpeed += (0.4 + tempoFactor * 1.2) * (1 + holdMs * 0.002);
    this.pulse = 1;
    this.hueShift += 0.04 + tempoFactor * 0.07;
    this.active = true;
    this.fadeAlpha = Math.min(1, this.fadeAlpha + 0.35);
    this._decayRate = 0.1 + tempoFactor * 0.08;
  }

  /** @param {number} tempoFactor */
  _initWedgePoints(tempoFactor) {
    const wedgeAngle = (Math.PI * 2) / this.folds;
    const count = 4 + Math.floor(tempoFactor * 3);
    this.wedgePoints = [{ angle: 0, radius: 0, angleVel: 0, radiusVel: 0 }];

    for (let i = 0; i < count; i++) {
      const t = (i + 1) / (count + 1);
      this.wedgePoints.push({
        angle: wedgeAngle * t * 0.92 + (Math.random() - 0.5) * wedgeAngle * 0.08,
        radius: this._maxR * (0.25 + t * 0.65 + Math.random() * 0.1),
        angleVel: 0,
        radiusVel: 0,
      });
    }
  }

  /**
   * @param {number} dt
   * @param {number} w
   * @param {number} h
   * @param {number} tempoFactor
   */
  update(dt, w, h, tempoFactor) {
    if (!this.active && this.fadeAlpha <= 0) return;

    this._maxR = Math.min(w, h) * (0.32 + (1 - tempoFactor) * 0.12);
    const wedgeAngle = (Math.PI * 2) / this.folds;

    const holdSpin = this._holding ? 0.6 + tempoFactor * 2.5 : 0;
    this.rotation += (this.spinSpeed + holdSpin) * dt;
    this.spinSpeed *= 0.96;
    this.pulse *= 0.92;

    if (this._holding) {
      this.hueShift += dt * (0.15 + tempoFactor * 0.4);
      for (const p of this.wedgePoints) {
        if (p.radius < 1) continue;
        p.angleVel += Math.sin(performance.now() * 0.003 + p.radius) * dt * 0.02;
        p.radiusVel += Math.cos(performance.now() * 0.002 + p.angle * 3) * dt * this._maxR * 0.008;
      }
    }

    for (const p of this.wedgePoints) {
      p.angle += p.angleVel;
      p.radius += p.radiusVel;
      p.angleVel *= 0.88;
      p.radiusVel *= 0.88;
      p.angle = Math.max(0.01, Math.min(wedgeAngle - 0.01, p.angle));
      p.radius = Math.max(0, Math.min(this._maxR, p.radius));
    }

    if (!this._holding) {
      this.fadeAlpha -= dt * this._decayRate;
      if (this.fadeAlpha <= 0) {
        this.fadeAlpha = 0;
        this.wedgePoints = [];
        this.active = false;
        this.rotation = 0;
        this.spinSpeed = 0;
      }
    }
  }

  setHolding(holding) {
    this._holding = holding;
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {import('../core/palette.js').Palette} palette
   * @param {number} tempoFactor
   */
  draw(ctx, palette, tempoFactor) {
    if (this.wedgePoints.length < 2 || this.fadeAlpha <= 0) return;

    const glow = tempoFactor > 0.55;
    const scale = 1 + this.pulse * 0.06 * (1 - tempoFactor * 0.5);

    ctx.save();
    ctx.translate(this._cx, this._cy);
    ctx.scale(scale, scale);
    ctx.translate(-this._cx, -this._cy);

    for (let f = 0; f < this.folds; f++) {
      this._drawWedge(ctx, f, palette, tempoFactor, glow);
    }

    this._drawCenterGlow(ctx, palette, tempoFactor, glow);
    ctx.restore();
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} foldIndex
   * @param {import('../core/palette.js').Palette} palette
   * @param {number} tempoFactor
   * @param {boolean} glow
   */
  _drawWedge(ctx, foldIndex, palette, tempoFactor, glow) {
    const wedgeAngle = (Math.PI * 2) / this.folds;
    const baseAngle = this.rotation + foldIndex * wedgeAngle;
    const mirror = foldIndex % 2 === 1;

    const pts = this.wedgePoints.map((p) => {
      let a = p.angle;
      if (mirror) a = wedgeAngle - a;
      const worldAngle = baseAngle + a;
      return {
        x: this._cx + Math.cos(worldAngle) * p.radius,
        y: this._cy + Math.sin(worldAngle) * p.radius,
        radius: p.radius,
        angle: worldAngle,
      };
    });

    const center = { x: this._cx, y: this._cy };

    ctx.save();
    if (glow) {
      ctx.globalCompositeOperation = 'lighter';
    }
    ctx.globalAlpha = this.fadeAlpha * (glow ? 0.55 : 0.75);

    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      this._fillTriangle(ctx, center, a, b, palette, i, foldIndex, tempoFactor, glow);
    }

    if (pts.length > 3) {
      for (let i = 1; i < pts.length - 2; i++) {
        this._fillTriangle(ctx, pts[i], pts[i + 1], pts[i + 2], palette, i + 10, foldIndex, tempoFactor, false);
      }
    }

    ctx.globalAlpha = this.fadeAlpha * 0.35;
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 0.6 + (1 - tempoFactor) * 0.4;
    if (glow) {
      ctx.shadowColor = palette.glow;
      ctx.shadowBlur = 8;
    }
    for (let i = 1; i < pts.length; i++) {
      ctx.beginPath();
      ctx.moveTo(center.x, center.y);
      ctx.lineTo(pts[i].x, pts[i].y);
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.moveTo(pts[1].x, pts[1].y);
    for (let i = 2; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.stroke();

    ctx.restore();
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {{ x: number, y: number }} a
   * @param {{ x: number, y: number, radius?: number, angle?: number }} b
   * @param {{ x: number, y: number, radius?: number, angle?: number }} c
   * @param {import('../core/palette.js').Palette} palette
   * @param {number} seed
   * @param {number} foldIndex
   * @param {number} tempoFactor
   * @param {boolean} glow
   */
  _fillTriangle(ctx, a, b, c, palette, seed, foldIndex, tempoFactor, glow) {
    const mx = (a.x + b.x + c.x) / 3;
    const my = (a.y + b.y + c.y) / 3;
    const dist = Math.hypot(mx - this._cx, my - this._cy);
    const t = (dist / this._maxR + this.hueShift + seed * 0.07 + foldIndex * 0.04) % 1;

    const grad = ctx.createRadialGradient(this._cx, this._cy, 0, mx, my, dist * 0.8 + 30);
    grad.addColorStop(0, this._shiftColor(palette.accent, t, 0.6));
    grad.addColorStop(0.45, this._shiftColor(palette.primary, t + 0.2, 0.8));
    grad.addColorStop(1, this._shiftColor(palette.secondary, t + 0.5, 0.35));

    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
    ctx.closePath();
    ctx.fillStyle = grad;
    if (glow) {
      ctx.shadowColor = palette.glow;
      ctx.shadowBlur = 12 + tempoFactor * 10;
    }
    ctx.fill();
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {import('../core/palette.js').Palette} palette
   * @param {number} tempoFactor
   * @param {boolean} glow
   */
  _drawCenterGlow(ctx, palette, tempoFactor, glow) {
    ctx.save();
    ctx.globalAlpha = this.fadeAlpha * (0.2 + this.pulse * 0.15);
    const r = 12 + tempoFactor * 8 + this.pulse * 10;
    const grad = ctx.createRadialGradient(this._cx, this._cy, 0, this._cx, this._cy, r);
    grad.addColorStop(0, palette.accent);
    grad.addColorStop(0.5, this._shiftColor(palette.primary, this.hueShift, 0.5));
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    if (glow) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.shadowColor = palette.glow;
      ctx.shadowBlur = 25;
    }
    ctx.beginPath();
    ctx.arc(this._cx, this._cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /**
   * @param {string} color
   * @param {number} shift
   * @param {number} alpha
   */
  _shiftColor(color, shift, alpha = 1) {
    let r, g, b;
    if (color.startsWith('rgba')) {
      const m = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      if (!m) return color;
      r = +m[1]; g = +m[2]; b = +m[3];
    } else {
      r = parseInt(color.slice(1, 3), 16);
      g = parseInt(color.slice(3, 5), 16);
      b = parseInt(color.slice(5, 7), 16);
    }
    const angle = shift * Math.PI * 2;
    const nr = Math.min(255, Math.max(0, r + Math.sin(angle) * 50));
    const ng = Math.min(255, Math.max(0, g + Math.sin(angle + 2.1) * 50));
    const nb = Math.min(255, Math.max(0, b + Math.sin(angle + 4.2) * 50));
    return `rgba(${nr | 0},${ng | 0},${nb | 0},${alpha})`;
  }
}
