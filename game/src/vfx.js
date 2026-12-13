// Combat visual effects engine: floating damage numbers, slash arcs, Aegis ripples,
// pollen motes, Solar Bloom sunbursts, and subtle hit-shake physics.

export class VfxEngine {
  constructor() {
    this.floaters = [];
    this.slashes = [];
    this.rings = [];
    this.particles = [];
    this.banners = [];
    this.shakeTime = 0;
    this.shakePower = 0;
    this.ambientMotes = [];
    for (let i = 0; i < 36; i += 1) {
      this.ambientMotes.push({
        x: (i * 137.5) % 1,
        y: (i * 73.1) % 1,
        r: 1.2 + (i % 4) * 0.7,
        speed: 0.008 + (i % 5) * 0.003,
        phase: i * 0.9,
      });
    }
  }

  clearCombatVfx() {
    this.floaters = [];
    this.slashes = [];
    this.rings = [];
    this.particles = [];
    this.banners = [];
    this.shakeTime = 0;
  }

  triggerShake(power = 7, duration = 0.22) {
    this.shakePower = Math.max(this.shakePower, power);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  spawnDamageNumber(x, y, text, color = '#ff6b5c', scale = 1.0) {
    if (this.floaters.length >= 6) this.floaters.shift();
    const offsetY = (this.floaters.length % 3) * 24;
    this.floaters.push({
      x: x + (Math.random() - 0.5) * 14,
      y: y - offsetY,
      vx: (Math.random() - 0.5) * 26,
      vy: -88,
      text: String(text),
      color,
      scale,
      life: 1.15,
      maxLife: 1.15,
    });
  }

  spawnSlashArc(x, y, color = '#ffe082', angle = -0.55) {
    this.slashes.push({
      x,
      y,
      color,
      angle,
      life: 0.34,
      maxLife: 0.34,
      radius: 68,
    });
    this.spawnBurst(x, y, color, 14);
  }

  spawnShieldRing(x, y, color = '#61d4e8') {
    this.rings.push({
      x,
      y,
      color,
      life: 0.45,
      maxLife: 0.45,
      maxRadius: 88,
    });
  }

  spawnBanner(text, subtitle = '', color = '#f7cb5e') {
    this.banners = [{
      text,
      subtitle,
      color,
      life: 1.65,
      maxLife: 1.65,
    }];
  }

  spawnBurst(x, y, color = '#f8d26a', count = 16) {
    for (let i = 0; i < count; i += 1) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 65 + Math.random() * 145;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 35,
        r: 2.4 + Math.random() * 3.4,
        color,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
      });
    }
  }

  update(dt) {
    const step = Math.min(0.05, dt);
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - step);
      if (this.shakeTime === 0) this.shakePower = 0;
    }

    for (const m of this.ambientMotes) {
      m.y -= m.speed * step;
      m.x += Math.sin(m.phase + m.y * 8) * 0.004 * step;
      if (m.y < -0.04) m.y = 1.04;
      if (m.x < -0.04) m.x = 1.04;
      if (m.x > 1.04) m.x = -0.04;
    }

    for (let i = this.floaters.length - 1; i >= 0; i -= 1) {
      const f = this.floaters[i];
      f.life -= step;
      f.x += f.vx * step;
      f.y += f.vy * step;
      f.vy += 210 * step;
      if (f.life <= 0) this.floaters.splice(i, 1);
    }

    for (let i = this.slashes.length - 1; i >= 0; i -= 1) {
      this.slashes[i].life -= step;
      if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
    }

    for (let i = this.rings.length - 1; i >= 0; i -= 1) {
      this.rings[i].life -= step;
      if (this.rings[i].life <= 0) this.rings.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.life -= step;
      p.x += p.vx * step;
      p.y += p.vy * step;
      p.vy += 230 * step;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.banners.length - 1; i >= 0; i -= 1) {
      this.banners[i].life -= step;
      if (this.banners[i].life <= 0) this.banners.splice(i, 1);
    }
  }

  getShakeOffset() {
    if (this.shakeTime <= 0) return { x: 0, y: 0 };
    const mag = this.shakePower * (this.shakeTime / 0.22);
    return {
      x: (Math.random() - 0.5) * 2 * mag,
      y: (Math.random() - 0.5) * 2 * mag,
    };
  }

  render(ctx, width, height) {
    // Rings (Aegis & Bloom)
    for (const r of this.rings) {
      const t = 1 - r.life / r.maxLife;
      const rad = 18 + t * r.maxRadius;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 4 * (1 - t) + 1.5;
      ctx.beginPath();
      ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Slashes
    for (const s of this.slashes) {
      const t = 1 - s.life / s.maxLife;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      ctx.globalAlpha = Math.max(0, 1 - t * 0.95);
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 8 * (1 - t) + 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, s.radius * (0.7 + t * 0.45), -0.95, 0.95);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3 * (1 - t) + 1;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius * (0.7 + t * 0.45), -0.75, 0.75);
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating combat numbers
    for (const f of this.floaters) {
      const alpha = Math.min(1, (f.life / f.maxLife) * 1.6);
      const pop = f.life > f.maxLife * 0.82 ? 1.22 : 1.0;
      const size = Math.round(30 * f.scale * pop);
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = `900 ${size}px Georgia, "Times New Roman", serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(10, 18, 20, 0.92)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }

    // Event banners (SOLAR BLOOM! / PHASE II: OVERBLOOM!)
    for (let i = 0; i < this.banners.length; i += 1) {
      const b = this.banners[i];
      const t = 1 - b.life / b.maxLife;
      const alpha = t < 0.14 ? t / 0.14 : t > 0.76 ? (1 - t) / 0.24 : 1;
      const y = height * 0.21 - i * 48 - t * 14;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      const bw = 420;
      const bh = b.subtitle ? 64 : 48;
      const bx = width * 0.5 - bw * 0.5;
      const by = y - bh * 0.5;
      const grad = ctx.createLinearGradient(bx, by, bx + bw, by);
      grad.addColorStop(0, 'rgba(13, 30, 34, 0)');
      grad.addColorStop(0.2, 'rgba(13, 30, 34, 0.92)');
      grad.addColorStop(0.8, 'rgba(13, 30, 34, 0.92)');
      grad.addColorStop(1, 'rgba(13, 30, 34, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(bx, by, bw, bh);

      ctx.strokeStyle = b.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(bx + 42, by);
      ctx.lineTo(bx + bw - 42, by);
      ctx.moveTo(bx + 42, by + bh);
      ctx.lineTo(bx + bw - 42, by + bh);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 22px Georgia, serif';
      ctx.fillStyle = b.color;
      ctx.fillText(b.text, width * 0.5, b.subtitle ? y - 10 : y);
      if (b.subtitle) {
        ctx.font = '600 13px system-ui, -apple-system, sans-serif';
        ctx.fillStyle = '#f2ead9';
        ctx.fillText(b.subtitle, width * 0.5, y + 14);
      }
      ctx.restore();
    }
  }
}
