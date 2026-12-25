// santa.js — the easter egg: tap the sun or moon and Santa flies past it
// Everything is drawn in small units facing right, then scaled to the screen.

const DEER       = 4;
const FIRST_DEER = 66;  // units from the sleigh to the nearest reindeer
const DEER_GAP   = 47;
const LEAD_IN_S  = 1.3; // the red pulse starts before Santa arrives
const FADE_S     = 1.6; // and lingers after he has gone
const PULSE_HZ   = 0.9;

const C = {
  coat: '#b5835a', coatDark: '#8d6140', muzzle: '#e2c29c', antler: '#f3e2bf',
  red: '#d3202f', redDark: '#9c1422', gold: '#f6c95a', white: '#ffffff',
  skin: '#f0bd97', sack: '#3f7d56', dark: '#2a1a18',
};

function blob(ctx, color, x, y, rx, ry, rot = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fill();
}

function line(ctx, color, width, points) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.stroke();
}

function glow(ctx, x, y, r, strength) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0,    `rgba(255,40,40,${(0.9 * strength).toFixed(3)})`);
  g.addColorStop(0.35, `rgba(255,30,40,${(0.4 * strength).toFixed(3)})`);
  g.addColorStop(1,    'rgba(255,20,40,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function drawLeg(ctx, x, swing, front, color) {
  const a = Math.sin(swing) * 0.75 + (front ? 0.25 : -0.2);
  const bend = front ? -0.5 - 0.5 * Math.cos(swing) : 0.5 + 0.5 * Math.cos(swing);
  const kx = x + Math.sin(a) * 9, ky = 4 + Math.cos(a) * 9;
  const fx = kx + Math.sin(a + bend) * 9, fy = ky + Math.cos(a + bend) * 9;
  line(ctx, color, 3.2, [[x, 3], [kx, ky], [fx, fy]]);
  blob(ctx, C.dark, fx, fy, 1.9, 1.6);
}

function drawDeer(ctx, stride, rudolph, pulse) {
  drawLeg(ctx, -10, stride + 0.7, false, C.coatDark);
  drawLeg(ctx,  10, stride + 3.6, true,  C.coatDark);

  blob(ctx, C.white, -16, -4, 4, 2.6, -0.7);
  blob(ctx, C.coat, 0, 0, 16, 7.6);
  blob(ctx, C.coat, 10, -2, 7.5, 8);
  line(ctx, C.coat, 8, [[11, -4], [18, -15]]);

  drawLeg(ctx, -11, stride, false, C.coat);
  drawLeg(ctx,  11, stride + 2.9, true, C.coat);

  // Antlers, ear, head
  for (const [dx, color] of [[3, '#cdb98f'], [0, C.antler]]) {
    line(ctx, color, 1.7, [[18 + dx, -20], [14 + dx, -27], [15 + dx, -35]]);
    line(ctx, color, 1.7, [[14 + dx, -27], [8 + dx, -31]]);
    line(ctx, color, 1.7, [[14.5 + dx, -31], [19 + dx, -34]]);
  }
  blob(ctx, C.coatDark, 14, -20, 4.2, 1.9, 0.35);
  blob(ctx, C.coat, 21, -17, 6.6, 4.8, 0.3);
  blob(ctx, C.muzzle, 26, -14.8, 3.9, 3.1, 0.3);
  blob(ctx, C.dark, 21.5, -18.6, 1.1, 1.3);

  // Harness
  line(ctx, C.red, 3, [[10.5, -11], [18.5, -7]]);
  line(ctx, C.red, 2.4, [[-1, -7.4], [-1, 7.4]]);
  blob(ctx, C.gold, 17, -5, 1.9, 1.9);

  if (rudolph) {
    glow(ctx, 29.5, -15.5, 9 + 12 * pulse, 0.45 + 0.55 * pulse);
    blob(ctx, '#ff2a2a', 29.5, -15.5, 3, 3);
    blob(ctx, 'rgba(255,255,255,0.85)', 28.7, -16.5, 0.9, 0.8);
  } else {
    blob(ctx, C.dark, 29.3, -15.5, 1.6, 1.5);
  }
}

function drawSleigh(ctx, wave) {
  // Sack of presents
  blob(ctx, C.sack, -17, -17, 12, 13, -0.2);
  line(ctx, C.gold, 2.4, [[-20, -29], [-12, -29]]);
  blob(ctx, C.sack, -16, -32, 5, 3.4);

  // Santa, waving
  const a = -0.55 + Math.sin(wave) * 0.35;
  blob(ctx, C.red, 4, -13, 10.5, 12);
  line(ctx, C.red, 6, [[-1, -18], [-1 + Math.sin(a) * 11, -18 - Math.cos(a) * 11]]);
  blob(ctx, C.white, -1 + Math.sin(a) * 14, -18 - Math.cos(a) * 14, 3.2, 3.2);
  line(ctx, C.red, 5.5, [[8, -16], [17, -13]]);
  blob(ctx, C.white, 18.5, -13, 2.8, 2.8);

  blob(ctx, C.skin, 6, -28, 6.6, 6.6);
  blob(ctx, C.white, 7.5, -22.5, 7, 6.4);
  blob(ctx, C.skin, 12, -27.5, 2, 1.8);
  blob(ctx, C.dark, 8.6, -29.6, 1, 1.2);
  line(ctx, C.white, 2.6, [[7, -25.6], [12.5, -24.8]]);
  ctx.fillStyle = C.red;
  ctx.beginPath();
  ctx.moveTo(-1.5, -31);
  ctx.quadraticCurveTo(0, -43, -9, -41);
  ctx.quadraticCurveTo(6, -48, 12.5, -32.5);
  ctx.closePath();
  ctx.fill();
  line(ctx, C.white, 4, [[-1.5, -31.5], [12, -33]]);
  blob(ctx, C.white, -9.5, -40, 3.2, 3.2);

  // Sleigh
  ctx.fillStyle = C.red;
  ctx.strokeStyle = C.gold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-31, -20);
  ctx.bezierCurveTo(-24, -20, -26, -7, -12, -7);
  ctx.bezierCurveTo(4, -7, 12, -4, 17, -9);
  ctx.bezierCurveTo(21, -15, 30, -16, 31, -8);
  ctx.bezierCurveTo(31, 3, 22, 9, 10, 9);
  ctx.lineTo(-16, 9);
  ctx.bezierCurveTo(-29, 8, -31, -6, -31, -20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  line(ctx, C.redDark, 1.6, [[-22, 1], [22, 1]]);

  // Runners
  line(ctx, C.gold, 2, [[-14, 9], [-14, 15]]);
  line(ctx, C.gold, 2, [[10, 9], [10, 15]]);
  ctx.strokeStyle = C.gold;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-28, 15);
  ctx.lineTo(24, 15);
  ctx.bezierCurveTo(36, 15, 40, 4, 33, 2);
  ctx.stroke();
}

export class SantaFlight {
  // onTrail(x, y) is called for each sparkle dropped behind the sleigh.
  constructor(calm, onTrail) {
    this.calm    = calm; // reduced motion: Santa fades in and out without flying
    this.onTrail = onTrail;
    this.age     = null;
  }

  get active() { return this.age !== null; }

  start(orb, w, h) {
    if (this.active) return;
    this.age   = 0;
    this.shed  = 0;
    this.scale = w < 600 ? 1 : 1.5;
    this.team  = (FIRST_DEER + DEER_GAP * (DEER - 1) + 40) * this.scale;
    this.w     = w;
    // Climb left to right, passing in front of the sun or moon when it is high
    // enough. A low one would drag him through the instructions.
    this.crossX = orb.x;
    this.crossY = Math.max(h * 0.2, Math.min(h * 0.5, orb.y + 6 * this.scale));
    this.slope  = -Math.min(0.2, (h * 0.12) / (w * 0.5));
    this.flight = this.calm ? 5 : Math.max(6, Math.min(10, (w + this.team + 60) / 125));
    this.length = LEAD_IN_S + this.flight + FADE_S;
  }

  _y(x) {
    const bob = this.calm ? 0 : Math.sin(x / (70 * this.scale) - this.age * 1.4) * 4 * this.scale;
    return this.crossY + (x - this.crossX) * this.slope + bob;
  }

  get pulse() { return this.calm ? 0.6 : 0.5 - 0.5 * Math.cos(this.age * Math.PI * 2 * PULSE_HZ); }

  // Red light over the sun or moon. Drawn behind the snow.
  drawPulse(ctx, orb) {
    if (!this.active || !orb) return;
    const fade  = Math.min(1, this.age / 0.4, (this.length - this.age) / FADE_S);
    const level = Math.max(0, fade) * (0.25 + 0.75 * this.pulse);
    glow(ctx, orb.x, orb.y, orb.r * (4 + 2.5 * this.pulse), level);
    blob(ctx, `rgba(255,36,40,${(0.9 * level).toFixed(3)})`, orb.x, orb.y, orb.r, orb.r);
  }

  draw(ctx, dt) {
    if (!this.active) return;
    this.age += dt;
    if (this.age >= this.length) { this.age = null; return; }
    const k = (this.age - LEAD_IN_S) / this.flight;
    if (k <= 0 || k >= 1) return;

    const s = this.scale;
    const start = -this.team, end = this.w + 45 * s;
    const x0 = this.calm ? (this.w - this.team) / 2 + 30 * s : start + (end - start) * k;
    const stride = this.calm ? 0.6 : this.age * 9;
    const tilt   = Math.atan(this.slope);
    const place  = (x, paint) => {
      ctx.save();
      ctx.translate(x, this._y(x));
      ctx.rotate(tilt);
      ctx.scale(s, s);
      paint();
      ctx.restore();
    };

    ctx.save();
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.globalAlpha = this.calm ? Math.max(0, Math.min(1, k * 5, (1 - k) * 5)) : 1;

    // Reins, from Santa's hand past each collar
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 1.3 * s;
    ctx.beginPath();
    ctx.moveTo(x0 + 18 * s, this._y(x0 + 18 * s) - 13 * s);
    for (let i = 0; i < DEER; i++) {
      const x = x0 + (FIRST_DEER + i * DEER_GAP + 14) * s;
      ctx.lineTo(x, this._y(x) - 8 * s);
    }
    ctx.stroke();

    place(x0, () => drawSleigh(ctx, this.calm ? 0 : this.age * 7));
    for (let i = 0; i < DEER; i++) {
      place(x0 + (FIRST_DEER + i * DEER_GAP) * s,
        () => drawDeer(ctx, stride - i * 0.9, i === DEER - 1, this.pulse));
    }
    ctx.restore();

    if (this.calm) return;
    this.shed += dt * 22;
    while (this.shed >= 1) {
      this.shed--;
      this.onTrail(x0 - 34 * s, this._y(x0 - 34 * s) + 8 * s);
    }
  }
}
