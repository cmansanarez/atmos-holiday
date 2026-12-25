// sparkle.js — a shooting star that crosses the signature and leaves sparkles

const SWEEP_S = 1.5;
const SPRITE  = 48;

function sparkleSprite() {
  const c = document.createElement('canvas');
  c.width = c.height = SPRITE;
  const ctx = c.getContext('2d'), m = SPRITE / 2;
  const glow = ctx.createRadialGradient(m, m, 0, m, m, m);
  glow.addColorStop(0,   'rgba(255,226,150,0.75)');
  glow.addColorStop(0.4, 'rgba(255,214,130,0.22)');
  glow.addColorStop(1,   'rgba(255,214,130,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, SPRITE, SPRITE);
  ctx.fillStyle = '#fffaf0';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) { // four-pointed star
    const r = i % 2 ? m * 0.13 : m * 0.92, a = i * Math.PI / 4;
    ctx.lineTo(m + Math.cos(a) * r, m + Math.sin(a) * r);
  }
  ctx.fill();
  return c;
}

export class SignatureStar {
  constructor(calm) {
    this.calm     = calm; // reduced motion: sparkles only, nothing sweeps
    this.sprite   = sparkleSprite();
    this.sparkles = [];
    this.box      = null;
  }

  // box: the signature text, in canvas pixels
  start(box) {
    this.box = box;
    this.age = 0;
    this.shed = 0;
    if (!this.calm) return;
    for (let i = 0; i < 12; i++) {
      this.drop(box.left + Math.random() * box.width, box.top + box.height / 2, Math.random() * 1.5);
    }
    this.box = null;
  }

  stop() { this.box = null; }

  _at(k) {
    const { left, width, top, height } = this.box, pad = 50;
    return {
      x: left - pad + (width + pad * 2) * k,
      y: top + height / 2 - Math.sin(k * Math.PI) * 5 + (k - 0.5) * 8,
    };
  }

  // Also used for the trail behind Santa's sleigh.
  drop(x, y, delay = 0) {
    this.sparkles.push({
      x: x + (Math.random() - 0.5) * 10,
      y: y + (Math.random() - 0.5) * 34,
      size: 5 + Math.random() * 8,
      age: -delay,
      life: 0.9 + Math.random() * 1.3,
      fall: this.calm ? 0 : 5 + Math.random() * 9,
    });
  }

  draw(ctx, dt) {
    if (this.box) {
      this.age += dt;
      const k = this.age / SWEEP_S;
      if (k >= 1) this.box = null;
      else this._drawStar(ctx, k, dt);
    }
    this.sparkles = this.sparkles.filter(s => (s.age += dt) < s.life);
    for (const s of this.sparkles) {
      if (s.age < 0) continue;
      const k = s.age / s.life, r = s.size * Math.sin(Math.PI * Math.sqrt(k));
      ctx.globalAlpha = 1 - k * k;
      ctx.drawImage(this.sprite, s.x - r, s.y + s.fall * s.age - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;
  }

  _drawStar(ctx, k, dt) {
    const head = this._at(k), tail = this._at(Math.max(0, k - 0.3));
    const grad = ctx.createLinearGradient(head.x, head.y, tail.x, tail.y);
    grad.addColorStop(0,   'rgba(255,252,240,1)');
    grad.addColorStop(0.3, 'rgba(255,226,150,0.6)');
    grad.addColorStop(1,   'rgba(255,226,150,0)');
    ctx.globalAlpha = Math.min(1, k * 8, (1 - k) * 8);
    ctx.strokeStyle = grad;
    ctx.lineWidth   = 3;
    ctx.lineCap     = 'round';
    ctx.beginPath();
    ctx.moveTo(head.x, head.y);
    for (let i = 1; i <= 8; i++) {
      const p = this._at(Math.max(0, k - 0.3 * i / 8));
      ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    ctx.drawImage(this.sprite, head.x - 17, head.y - 17, 34, 34);

    this.shed += dt * 32;
    while (this.shed >= 1) { this.shed--; this.drop(head.x, head.y); }
  }
}
