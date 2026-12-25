// lights.js — strings of holiday lights hung between taps

const COLORS = {
  multi: [[255, 92, 72], [255, 190, 70], [92, 214, 122], [92, 168, 255], [255, 128, 200]],
  warm:  [[255, 214, 140]],
};
const MAX_ANCHORS  = 16;
const BULB_SPACING = 27;
const MAX_PER_SPAN = 26;
const SPRITE       = 64;

function bulbSprite([r, g, b]) {
  const c = document.createElement('canvas');
  c.width = c.height = SPRITE;
  const ctx = c.getContext('2d'), m = SPRITE / 2;
  const grad = ctx.createRadialGradient(m, m, 0, m, m, m);
  grad.addColorStop(0,    'rgba(255,255,255,1)');
  grad.addColorStop(0.10, `rgba(${r},${g},${b},1)`);
  grad.addColorStop(0.20, `rgba(${r},${g},${b},0.90)`);
  grad.addColorStop(0.28, `rgba(${r},${g},${b},0.38)`);
  grad.addColorStop(0.60, `rgba(${r},${g},${b},0.10)`);
  grad.addColorStop(1,    `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, SPRITE, SPRITE);
  return c;
}

export class LightStrand {
  constructor(w, h, calm) {
    this.w = w; this.h = h;
    this.calm    = calm; // reduced motion: steady light, no twinkle
    this.anchors = [];
    this.spans   = [];
    this.palette = 'multi';
    this.sprites = Object.fromEntries(
      Object.entries(COLORS).map(([name, list]) => [name, list.map(bulbSprite)]));
  }

  get empty() { return this.anchors.length === 0; }

  resize(w, h) {
    for (const a of this.anchors) { a.x *= w / this.w; a.y *= h / this.h; }
    this.w = w; this.h = h;
    const born = this.spans.map(s => s.bulbs[0].born);
    this.spans = this.anchors.slice(1).map((a, i) => this._span(this.anchors[i], a, born[i], i));
  }

  add(x, y, now) {
    this.anchors.push({ x, y, born: now, phase: Math.random() * 6.28 });
    const n = this.anchors.length;
    if (n > 1) this.spans.push(this._span(this.anchors[n - 2], this.anchors[n - 1], now, n));
    if (n > MAX_ANCHORS) { this.anchors.shift(); this.spans.shift(); }
  }

  clear() { this.anchors = []; this.spans = []; }

  // A sagging wire between two hooks, with bulbs spaced along it.
  _span(a, b, born, seed) {
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + (12 + Math.abs(b.x - a.x) * 0.16) * 2 };
    const n   = Math.max(1, Math.min(MAX_PER_SPAN, Math.round(len / BULB_SPACING)));
    const bulbs = Array.from({ length: n }, (_, i) => {
      const t = (i + 0.5) / n, u = 1 - t;
      return {
        x: u * u * a.x + 2 * u * t * mid.x + t * t * b.x,
        y: u * u * a.y + 2 * u * t * mid.y + t * t * b.y + 5,
        born: born + i * 0.05, // lights run along the wire as they come on
        phase: Math.random() * 6.28,
        rate:  0.8 + Math.random() * 1.8,
        tint:  i + seed,
      };
    });
    return { a, b, mid, bulbs };
  }

  draw(ctx, now, night) {
    if (this.empty) return;
    ctx.globalAlpha = 1;
    ctx.lineWidth   = 1.4;
    ctx.strokeStyle = night > 0.5 ? 'rgba(120,140,170,0.55)' : 'rgba(24,52,48,0.65)';
    ctx.beginPath();
    for (const { a, b, mid } of this.spans) {
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(mid.x, mid.y, b.x, b.y);
    }
    ctx.stroke();

    const sprites = this.sprites[this.palette];
    const r = 17 + 11 * night;
    const bulb = (x, y, born, phase, rate, tint) => {
      const on = Math.max(0, Math.min(1, (now - born) / 0.3));
      const twinkle = this.calm ? 0.92 : 0.74 + 0.26 * Math.sin(now * rate * 2 + phase);
      ctx.globalAlpha = on * twinkle;
      ctx.drawImage(sprites[tint % sprites.length], x - r, y - r, r * 2, r * 2);
    };
    for (const { bulbs } of this.spans) {
      for (const b of bulbs) bulb(b.x, b.y, b.born, b.phase, b.rate, b.tint);
    }
    // A lone first tap still lights up, so it is clear something started.
    if (this.anchors.length === 1) {
      const a = this.anchors[0];
      bulb(a.x, a.y, a.born, a.phase, 1.2, 1);
    }
    ctx.globalAlpha = 1;
  }
}
