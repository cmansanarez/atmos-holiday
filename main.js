// main.js — Atmos Holiday
import { readGreeting } from './greeting.js';
import { layoutMessage } from './message.js';
import { LightStrand } from './lights.js';
import { SignatureStar } from './sparkle.js';
import { SantaFlight } from './santa.js';

// Evening times are set for a December sunset at 4:45 pm (the original used 6:42 pm).
// ─── Sky palette ───────────────────────────────────────────────────────────────
const SKY_KEYFRAMES = [
  { h:  0.0, top:[  0,  2, 14], mid:[  1,  4, 22], hor:[  2,  6, 32], glow:0,    glowC:[255,140, 60], cShadow:[ 20, 25, 55], cLight:[ 45, 55, 90], aMult:0.25 },
  { h:  4.5, top:[  4,  8, 40], mid:[ 12, 18, 62], hor:[ 28, 22, 75], glow:0,    glowC:[200,120, 80], cShadow:[ 40, 45, 90], cLight:[ 80, 90,140], aMult:0.40 },
  { h:  5.5, top:[ 10, 24, 80], mid:[ 38, 60,140], hor:[105, 72,128], glow:0,    glowC:[255,160, 80], cShadow:[140,120,165], cLight:[210,190,230], aMult:0.65 },
  { h:  6.5, top:[ 22, 58,135], mid:[215,115, 60], hor:[255,190, 80], glow:0.30, glowC:[255,225,120], cShadow:[205,145,105], cLight:[255,235,200], aMult:0.90 },
  { h:  7.5, top:[ 26, 88,168], mid:[132,198,248], hor:[255,218,168], glow:0.18, glowC:[255,242,185], cShadow:[200,218,242], cLight:[255,255,255], aMult:1.00 },
  { h: 10.0, top:[ 28,100,190], mid:[120,195,248], hor:[188,225,255], glow:0.12, glowC:[255,252,215], cShadow:[200,218,242], cLight:[255,255,255], aMult:1.00 },
  { h: 14.05, top:[ 28,100,190], mid:[120,195,248], hor:[188,225,255], glow:0.12, glowC:[255,252,215], cShadow:[200,218,242], cLight:[255,255,255], aMult:1.00 },
  { h: 15.55, top:[ 22, 68,158], mid:[168,132,195], hor:[255,188,128], glow:0.22, glowC:[255,200,100], cShadow:[205,165,145], cLight:[255,242,222], aMult:1.00 },
  { h: 16.55, top:[ 15, 30, 98], mid:[188, 68, 68], hor:[255,148, 68], glow:0.34, glowC:[255,162, 62], cShadow:[205,125, 85], cLight:[255,205,165], aMult:0.90 },
  { h: 17.55, top:[  8, 14, 55], mid:[ 65, 25, 75], hor:[128, 55, 85], glow:0,    glowC:[255,120, 80], cShadow:[ 95, 75,118], cLight:[162,132,175], aMult:0.55 },
  { h: 18.55, top:[  3,  5, 32], mid:[ 10, 10, 44], hor:[ 20, 15, 54], glow:0,    glowC:[255,100, 60], cShadow:[ 45, 48, 88], cLight:[ 78, 82,132], aMult:0.30 },
  { h: 19.55, top:[  0,  2, 14], mid:[  1,  4, 22], hor:[  2,  6, 32], glow:0,    glowC:[255,140, 60], cShadow:[ 20, 25, 55], cLight:[ 45, 55, 90], aMult:0.25 },
  { h: 24.0, top:[  0,  2, 14], mid:[  1,  4, 22], hor:[  2,  6, 32], glow:0,    glowC:[255,140, 60], cShadow:[ 20, 25, 55], cLight:[ 45, 55, 90], aMult:0.25 },
];

function getSkyColors(date) {
  const h = date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;
  let i = SKY_KEYFRAMES.length - 2;
  for (let k = 0; k < SKY_KEYFRAMES.length - 1; k++) {
    if (h < SKY_KEYFRAMES[k + 1].h) { i = k; break; }
  }
  const a = SKY_KEYFRAMES[i], b = SKY_KEYFRAMES[i + 1];
  const t = (h - a.h) / (b.h - a.h);
  const lerpC = (ca, cb, t) => ca.map((v, j) => Math.round(lerp(v, cb[j], t)));
  return {
    top:     lerpC(a.top,     b.top,     t),
    mid:     lerpC(a.mid,     b.mid,     t),
    hor:     lerpC(a.hor,     b.hor,     t),
    glow:    lerp(a.glow,     b.glow,    t),
    glowC:   lerpC(a.glowC,   b.glowC,   t),
    cShadow: lerpC(a.cShadow, b.cShadow, t),
    cLight:  lerpC(a.cLight,  b.cLight,  t),
    aMult:   lerp(a.aMult,    b.aMult,   t),
    hour: h,
  };
}

// Sun disc arcs east → west. Returns null below horizon.
function getSunPosition(hour, w, h) {
  const riseH = 6.3, setH = 16.75;
  if (hour < riseH || hour > setH) return null;
  const t    = (hour - riseH) / (setH - riseH);
  const elev = Math.sin(t * Math.PI);
  return {
    x:    w * (0.05 + 0.90 * t),
    y:    h * (1.0 - elev * 0.80),
    r:    Math.min(w, h) * (0.30 + 0.25 * (1 - elev)),
    elev,
  };
}

// Moon rises just before sunset, sets ~7 am, arcing right → left (opposite the sun).
function getMoonPosition(hour, w, h) {
  const riseH = 16.25, setH = 7.0;
  const arcLen = 24 - riseH + setH; // 14.75 h arc
  let t;
  if      (hour >= riseH) t = (hour - riseH) / arcLen;
  else if (hour <= setH)  t = (24 - riseH + hour) / arcLen;
  else                    return null;
  const elev = Math.sin(t * Math.PI);
  return {
    x:    w * (0.95 - 0.90 * t),
    y:    h * (1.0  - elev * 0.78),
    elev,
  };
}

// Lunar phase 0–1 (0 / 1 = new moon, 0.5 = full moon).
// Reference new moon: 2000-01-06 18:14 UTC.
function getMoonPhase(date) {
  const REF_MS   = 947182440000;
  const CYCLE_MS = 29.53059 * 86400 * 1000;
  return ((date.getTime() - REF_MS) % CYCLE_MS + CYCLE_MS) % CYCLE_MS / CYCLE_MS;
}

// ─── Perlin noise ──────────────────────────────────────────────────────────────
class Perlin {
  constructor(seed = Math.random()) {
    this.p = new Uint8Array(512);
    const perm = new Uint8Array(256);
    for (let i = 0; i < 256; i++) perm[i] = i;
    let s = seed * 1e9;
    const rand = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [perm[i], perm[j]] = [perm[j], perm[i]];
    }
    for (let i = 0; i < 512; i++) this.p[i] = perm[i & 255];
  }
  fade(t) { return t * t * t * (t * (t * 6 - 15) + 10); }
  lerp(a, b, t) { return a + t * (b - a); }
  grad(hash, x, y) {
    const h = hash & 7;
    const u = h < 4 ? x : y;
    const v = h < 4 ? y : x;
    return ((h & 1) ? -u : u) + ((h & 2) ? -v : v);
  }
  noise2D(x, y) {
    const X = Math.floor(x) & 255, Y = Math.floor(y) & 255;
    const xf = x - Math.floor(x),   yf = y - Math.floor(y);
    const u  = this.fade(xf),        v  = this.fade(yf);
    const aa = this.p[this.p[X] + Y],     ab = this.p[this.p[X] + Y + 1];
    const ba = this.p[this.p[X + 1] + Y], bb = this.p[this.p[X + 1] + Y + 1];
    const x1 = this.lerp(this.grad(aa, xf, yf),     this.grad(ba, xf - 1, yf),     u);
    const x2 = this.lerp(this.grad(ab, xf, yf - 1), this.grad(bb, xf - 1, yf - 1), u);
    return (this.lerp(x1, x2, v) + 1) * 0.5;
  }
}

// ─── Settings ──────────────────────────────────────────────────────────────────
const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Preview only: ?hour=17.5 pins the sky to a time of day. Without it the sky
// always follows the viewer's own clock.
const PREVIEW_HOUR = (() => {
  const raw = new URLSearchParams(location.search).get('hour');
  const h = parseFloat(raw);
  return h >= 0 && h < 24 ? h : null;
})();

// Preview only: ?day=25 pretends it is that day in December.
const PREVIEW_DAY = (() => {
  const n = parseInt(new URLSearchParams(location.search).get('day'), 10);
  return n >= 1 && n <= 31 ? n : null;
})();

function skyDate() {
  const d = new Date();
  if (PREVIEW_DAY !== null) d.setMonth(11, PREVIEW_DAY);
  if (PREVIEW_HOUR !== null) {
    d.setHours(Math.floor(PREVIEW_HOUR), Math.floor((PREVIEW_HOUR % 1) * 60), 0, 0);
  }
  return d;
}

// The original site never clears the canvas. It fades it by TRAIL each frame, so
// translucent layers build up. Snow needs a clean frame or it smears, so this
// gives the opacity a layer of alpha `a` would have built up to.
const TRAIL = 10 / 255;
function settled(a) { return a <= 0 ? 0 : a / (a + TRAIL - a * TRAIL); }

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width  = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}

// ─── Snowflakes ────────────────────────────────────────────────────────────────
const FLAKE_TONES  = 4;
const FLAKE_SPRITE = 32;

// Snow is white, tinted by the hue of the light on the clouds at this hour:
// warm at dusk, blue at night. Brightness is normalised so night snow still shows.
function getSnowTones(sky) {
  const tint = c => { const m = Math.max(...c, 1); return c.map(v => v / m * 255); };
  const lit = tint(sky.cLight), shade = tint(sky.cShadow);
  return Array.from({ length: FLAKE_TONES }, (_, i) => {
    const k = i / (FLAKE_TONES - 1);
    return lit.map((v, j) => Math.round(lerp(lerp(shade[j], v, k), 255, 0.45 + 0.30 * k)));
  });
}

function paintFlakeSprite(canvas, [r, g, b]) {
  const ctx = canvas.getContext('2d'), c = FLAKE_SPRITE / 2;
  ctx.clearRect(0, 0, FLAKE_SPRITE, FLAKE_SPRITE);
  const grad = ctx.createRadialGradient(c, c, 0, c, c, c);
  grad.addColorStop(0,    `rgba(${r},${g},${b},1)`);
  grad.addColorStop(0.35, `rgba(${r},${g},${b},0.85)`);
  grad.addColorStop(0.70, `rgba(${r},${g},${b},0.28)`);
  grad.addColorStop(1,    `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FLAKE_SPRITE, FLAKE_SPRITE);
}

class Snowflake {
  constructor(w, h, perlin) {
    this.w = w; this.h = h; this.perlin = perlin;
    // Squaring favours small, distant flakes, with a few large ones up close.
    this.depth = Math.pow(Math.random(), 1.6);
    const d = this.depth;
    this.size      = lerp(1.3, 4.6, d) * randRange(0.8, 1.2);
    this.alpha     = lerp(0.45, 0.95, d) * randRange(0.8, 1);
    this.fall      = lerp(0.35, 1.20, d) * randRange(0.85, 1.15);
    this.drift     = randRange(0.10, 0.45) * (0.3 + 0.7 * d);
    this.swayAmp   = randRange(3, 11) * (0.4 + 0.6 * d);
    this.swayRate  = randRange(0.5, 1.2);
    this.swayPhase = Math.random() * Math.PI * 2;
    this.tone      = Math.floor(Math.random() * FLAKE_TONES);
    this.noiseX    = Math.random() * 1000;
    this.noiseY    = Math.random() * 1000;
    this.x  = Math.random() * w;
    this.y  = Math.random() * h;
    this.vx = 0;
    this.vy = 0;
    this.fadeIn = 0;
  }

  resize(w, h) {
    this.x *= w / this.w;
    this.y *= h / this.h;
    this.w = w; this.h = h;
  }

  update(dt, mouse, gust, pace) {
    const f = dt * 60;
    const { perlin } = this;

    const nx = (perlin.noise2D(this.noiseX, this.noiseY * 0.3 + 100) - 0.5) * 2;
    const ny = (perlin.noise2D(this.noiseX * 0.3 + 200, this.noiseY) - 0.5) * 2;
    this.noiseX += 0.005  * f;
    this.noiseY += 0.0037 * f;

    this.x += (this.drift + nx * 0.7) * pace * f;
    this.y += (this.fall  + ny * 0.25) * pace * f;
    this.swayPhase += this.swayRate * pace * dt;
    if (this.fadeIn < 1) this.fadeIn = Math.min(1, this.fadeIn + dt / 1.2);

    // Cursor or finger: a gust that carries flakes along and pushes them aside.
    this._push(this.x - mouse.x, this.y - mouse.y, 150, (rx, ry, k) => {
      this.vx += (mouse.vx * 0.6 + rx) * 1.5 * k * f;
      this.vy += (mouse.vy * 0.6 + ry) * 1.5 * k * f;
    });
    if (gust) {
      this._push(this.x - gust.x, this.y - gust.y, gust.r, (rx, ry, k) => {
        this.vx += gust.vx * 0.45 * k * f;
        this.vy += gust.vy * 0.45 * k * f;
      });
    }

    this.x += this.vx * f;
    this.y += this.vy * f;
    const drag = Math.pow(0.90, f), brake = Math.pow(0.75, f);
    this.vx *= Math.abs(this.vx) > 4 ? drag * brake : drag;
    this.vy *= Math.abs(this.vy) > 4 ? drag * brake : drag;

    this._recycle();
  }

  _push(dx, dy, radius, apply) {
    const distSq = dx * dx + dy * dy;
    if (distSq >= radius * radius || distSq < 0.01) return;
    const dist = Math.sqrt(distSq), near = 1 - dist / radius;
    apply(dx / dist, dy / dist, near * near * (0.3 + 0.7 * this.depth));
  }

  _recycle() {
    const m = this.size + this.swayAmp;
    if (this.y > this.h + this.size) {
      this.y  = -this.size - Math.random() * 30;
      this.x  = Math.random() * this.w;
      this.vx = this.vy = 0;
    } else if (this.y < -60) {
      this.y = -60;
    }
    if (this.x > this.w + m)  this.x = -m;
    else if (this.x < -m)     this.x = this.w + m;
  }

  draw(ctx, sprites) {
    const x = this.x + Math.sin(this.swayPhase) * this.swayAmp;
    const s = this.size;
    ctx.globalAlpha = this.alpha * this.fadeIn;
    ctx.drawImage(sprites[this.tone], x - s, this.y - s, s * 2, s * 2);
  }
}

// ─── Message flakes ────────────────────────────────────────────────────────────
// An extra flake that falls once and is gone when it leaves the bottom.
class PassingFlake extends Snowflake {
  _recycle() {
    if (this.y > this.h + this.size) this.gone = true;
    else super._recycle();
  }
}

// Extra flakes that settle into the greeting, and fall as snow when scattered.
class MessageFlake extends PassingFlake {
  constructor(w, h, perlin, target) {
    super(w, h, perlin);
    this.depth = randRange(0.4, 0.9);
    this.alpha = randRange(0.88, 1);
    this.fall  = randRange(0.7, 1.15);
    this.settle(target, randRange(0, REDUCED_MOTION ? 2 : 4));
    this.x = target.x + (REDUCED_MOTION ? 0 : randRange(-70, 70));
    this.y = target.y - (REDUCED_MOTION ? 0 : randRange(60, 260));
  }

  settle(target, delay) {
    this.target = target;
    this.delay  = delay;
    this.goalSize = target.size;
  }

  release() {
    this.target = null;
  }

  update(dt, mouse, gust, pace) {
    if (this.delay > 0) this.delay -= dt;
    this.size += (this.goalSize - this.size) * Math.min(1, dt * 2);
    if (!this.target || this.delay > 0) return super.update(dt, mouse, gust, pace);

    const f = dt * 60;
    if (this.fadeIn < 1) this.fadeIn = Math.min(1, this.fadeIn + dt / 1.2);
    this.swayPhase += this.swayRate * pace * dt;
    // A passing cursor ruffles the letters. Only a tap or swipe breaks them up.
    this._push(this.x - mouse.x, this.y - mouse.y, 110, (rx, ry, k) => {
      this.vx += mouse.vx * 0.12 * k * f;
      this.vy += mouse.vy * 0.12 * k * f;
    });
    this.vx += ((this.target.x - this.x) * 0.0012 - this.vx * 0.07) * f;
    this.vy += ((this.target.y - this.y) * 0.0012 - this.vy * 0.07) * f;
    this.x += this.vx * f;
    this.y += this.vy * f;
    this.swayAmp += (0.5 - this.swayAmp) * Math.min(1, dt * 1.5);
  }
}

// ─── Scene ─────────────────────────────────────────────────────────────────────
const MAX_MESSAGE_FLAKES = 750; // on top of at most 500 falling flakes
// After the card is opened, one thing at a time: the sky line, then the
// greeting, then the instructions. Lights and swipes wait for the instructions,
// so nobody breaks up the greeting before they have read it.
const SKY_LINE_S         = 5;
const FIRST_MESSAGE_S    = 5.5;
const INSTRUCTIONS_S     = 15;
// One closing line invites people back at another time of day: soon after they
// have tried both lights and swiping, or eventually if they have not.
const COME_BACK_AFTER_S  = 10;
const COME_BACK_LATEST_S = 45;
const COME_BACK_SHOWN_S  = 8;
const SIGNATURE_STAR_S   = 5.7; // after the greeting starts forming, once the names show
const REFORM_PAUSE_S     = 6;   // after the last touch
const PUFF_FLAKES        = 14;  // shaken loose by each tap
const MAX_PUFF_FLAKES    = 140;
const SWEEP_PX           = 160; // cursor travel within SWEEP_MS that counts as a swipe
const SWEEP_MS           = 250;
const TAP_SLOP           = 12;  // px a press may wander and still be a tap
const SHOOTING_NIGHTS    = [24, 25, 31]; // December

class SnowScene {
  constructor(canvas, greeting) {
    this.canvas = canvas;
    this.ctx    = canvas.getContext('2d', { alpha: false });
    this.dpr    = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    this.perlin = new Perlin();
    this.pace   = REDUCED_MOTION ? 0.4 : 1;

    this.flakes   = [];
    this._sprites = Array.from({ length: FLAKE_TONES }, () => makeCanvas(FLAKE_SPRITE, FLAKE_SPRITE));
    this._sky     = makeCanvas(1, 1);
    this._stars   = [];

    this.lastT        = null;
    this._rafId       = null;
    this._resizeTimer = null;
    this._lastColorMs = null;

    this._mouse = { x: -9999, y: -9999, vx: 0, vy: 0 };

    // Automated wind sweeps every 20-45 s.
    this._gust         = null;
    this._gustCooldown = randRange(15, 30);

    this._moonPhase = getMoonPhase(new Date());

    // Message state. Times count visible seconds, so a hidden tab pauses them.
    this._text      = greeting.message;
    this._signature = document.querySelector('#signature');
    this._signature.textContent = greeting.signature;
    this._letters   = [];
    this._layout    = null;
    this._formed    = false;
    this._frost     = 0; // 0-1, faint lettering behind the settled flakes
    this._heldFor   = 0; // seconds since the greeting began forming
    this._sweep     = { dist: 0, at: 0, x: 0, y: 0 };
    this._clock     = 0;
    this._formAt    = Infinity;
    this._touching  = false;
    this._openedAt  = Infinity;
    this._playing   = false; // true once lights and swipes are unlocked
    this._tried     = { lights: false, swipe: false };
    this._comeBackAt = Infinity;
    this._comeBack   = document.querySelector('#come-back');

    this._puffs      = [];
    this._sigStar    = new SignatureStar(REDUCED_MOTION);
    this._sigStarAt  = Infinity;
    this._santa      = new SantaFlight(REDUCED_MOTION, (x, y) => this._sigStar.drop(x, y));
    this._orb        = null; // the sun or moon on screen: { x, y, r }
    this._press      = null;
    this._streak     = null;
    this._nextStreak = 4;
    this._lights     = new LightStrand(1, 1, REDUCED_MOTION);
    this._bindLightControls();

    this.resize();
    this._bindPointer();

    window.addEventListener('resize', () => {
      clearTimeout(this._resizeTimer);
      this._resizeTimer = setTimeout(() => this.resize(), 150);
    });
    document.addEventListener('visibilitychange', () => document.hidden ? this.stop() : this.start());
    if (!document.hidden) this.start();
  }

  start() {
    if (this._rafId !== null) return;
    this.lastT = null;
    this._lastColorMs = null;
    this._rafId = requestAnimationFrame(t => this.loop(t));
  }

  stop() {
    cancelAnimationFrame(this._rafId);
    this._rafId = null;
  }

  open() {
    this._formAt = this._clock + FIRST_MESSAGE_S;
    this._openedAt = this._clock;
    this._comeBackAt = this._clock + COME_BACK_LATEST_S;
    const time = skyDate().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    this._skyLine.querySelector('strong').textContent = `It’s ${time} where you are.`;
    this._skyLine.classList.add('shown');
  }

  _bindLightControls() {
    this._skyLine  = document.querySelector('#sky-line');
    this._hintTap   = document.querySelector('#hint-tap');
    this._hintSwipe = document.querySelector('#hint-swipe');
    this._controls = document.querySelector('#controls');
    document.querySelector('#light-color').addEventListener('click', e => {
      const warm = this._lights.palette === 'multi';
      this._lights.palette = warm ? 'warm' : 'multi';
      e.currentTarget.textContent = warm ? 'Color Lights' : 'Warm White';
    });
    document.querySelector('#light-clear').addEventListener('click', () => {
      this._lights.clear();
      this._controls.classList.remove('shown');
    });
  }

  // A tap shakes a little snow loose and, once the instructions are up, hangs a light.
  _tap(x, y) {
    if (this._onOrb(x, y)) {
      if (this._openedAt <= this._clock) this._santa.start(this._orb, this.w, this.h);
      return;
    }
    if (this._playing) {
      this._lights.add(x, y, this._clock);
      this._controls.classList.add('shown');
      this._markTried('lights');
      if (this._lights.anchors.length > 1) this._hintTap.classList.remove('shown');
    }
    const count = REDUCED_MOTION ? 4 : PUFF_FLAKES;
    for (let i = 0; i < count && this._puffs.length < MAX_PUFF_FLAKES; i++) {
      const f = new PassingFlake(this.w, this.h, this.perlin);
      f.x = x + randRange(-8, 8);
      f.y = y + randRange(-8, 8);
      f.vx = randRange(-3, 3) * this.pace;
      f.vy = randRange(-3.5, 1) * this.pace;
      f.fadeIn = 1;
      this._puffs.push(f);
    }
  }

  _layoutLetters() {
    this._layout = layoutMessage(this._text, this.w, this.h, MAX_MESSAGE_FLAKES);
    const { points, gap, bottom } = this._layout;
    for (const p of points) p.size = Math.max(1.5, Math.min(5, gap * 0.62)) * randRange(0.85, 1.2);
    this._signature.style.top = `${Math.round(bottom + 14)}px`;
  }

  _formMessage() {
    if (!this._layout) this._layoutLetters();
    this._formed = true;
    const { points } = this._layout;
    // Flakes still in the air from last time go back first, new ones fill in.
    this._letters.forEach((f, i) => points[i] ? f.settle(points[i], randRange(0, 1.5)) : f.release());
    for (let i = this._letters.length; i < points.length; i++) {
      this._letters.push(new MessageFlake(this.w, this.h, this.perlin, points[i]));
    }
    // A resize lays the message out again, which should not replay the star.
    if (!this._signature.classList.contains('shown')) this._sigStarAt = this._clock + SIGNATURE_STAR_S;
    this._signature.classList.add('shown');
  }

  _scatterMessage(x, y) {
    if (!this._formed) return;
    this._formed = false;
    this._signature.classList.remove('shown');
    this._sigStarAt = Infinity;
    this._sigStar.stop();
    const power = REDUCED_MOTION ? 0.5 : 1;
    for (const f of this._letters) {
      f.release();
      f.swayAmp = randRange(3, 9);
      const dx = f.x - x, dy = f.y - y, dist = Math.hypot(dx, dy) || 1;
      const kick = power * (1 + 6 * Math.exp(-dist / 140)) * randRange(0.5, 1.2);
      f.vx += dx / dist * kick + randRange(-1, 1) * power;
      f.vy += dy / dist * kick + randRange(-1, 1) * power;
    }
  }

  _markTried(what) {
    if (this._tried[what]) return;
    this._tried[what] = true;
    if (this._tried.lights && this._tried.swipe) {
      this._comeBackAt = Math.min(this._comeBackAt, this._clock + COME_BACK_AFTER_S);
    }
  }

  _updateComeBack() {
    if (this._clock < this._comeBackAt) return;
    if (this._comeBack.classList.contains('shown')) { // its time is up
      this._comeBack.classList.remove('shown');
      this._comeBackAt = Infinity;
      return;
    }
    if (this._santa.active) return; // let him pass first
    const { hour } = this._skyColors;
    this._comeBack.textContent =
      hour >= 6.3 && hour < 15   ? 'Come Back Tonight to See the Stars' :
      hour >= 15  && hour < 17.5 ? 'Come Back After Dark to See the Stars' :
                                   'Come Back in the Morning to See the Sun';
    // It takes the place of any instruction they have not tried.
    this._hintTap.classList.remove('shown');
    this._hintSwipe.classList.remove('shown');
    this._comeBack.classList.add('shown');
    this._comeBackAt = this._clock + COME_BACK_SHOWN_S;
  }

  _updateMessage(dt) {
    this._clock += dt;
    const open = this._clock - this._openedAt;
    if (open >= SKY_LINE_S) this._skyLine.classList.remove('shown');
    if (!this._playing && open >= INSTRUCTIONS_S) {
      this._playing = true;
      this._hintTap.classList.add('shown');
      this._hintSwipe.classList.add('shown');
    }
    if (this._playing && this._touching) this._formAt = Math.max(this._formAt, this._clock + REFORM_PAUSE_S * 0.5);
    if (!this._formed && this._clock >= this._formAt) this._formMessage();
    this._letters = this._letters.filter(f => !f.gone);
    if (this._clock >= this._sigStarAt) {
      this._sigStarAt = Infinity;
      const text = document.createRange();
      text.selectNodeContents(this._signature);
      this._sigStar.start(text.getBoundingClientRect());
    }
    this._heldFor = this._formed ? this._heldFor + dt : 0;
    this._frost   = this._formed ? this._frostLevel(this._heldFor) : Math.max(0, this._frost - dt / 0.3);
  }

  // The lettering behind the flakes comes up once they land, long enough to
  // read, then melts back so the words are mostly snow.
  _frostLevel(t) {
    const ease = (from, to) => { const k = Math.max(0, Math.min(1, (t - from) / (to - from))); return k * k * (3 - 2 * k); };
    return ease(3, 6) * (1 - 0.7 * ease(10, 17));
  }

  _drawFrost(ctx) {
    if (this._frost <= 0 || !this._layout) return;
    ctx.globalAlpha = this._frost * 0.34;
    ctx.drawImage(this._layout.mask, 0, 0, this.w, this.h);
    ctx.globalAlpha = 1;
  }

  // Easter egg target: the sun or moon, with room for a fingertip.
  _onOrb(x, y) {
    const o = this._orb;
    return !!o && Math.hypot(x - o.x, y - o.y) < Math.max(32, o.r * 1.6);
  }

  _pressStart(x, y) {
    this._touching = true;
    this._press = { x, y, swiped: false };
  }

  // A swipe breaks the message up. It re-forms after a pause.
  _pressMove(x, y) {
    const p = this._press;
    if (!p || p.swiped || Math.hypot(x - p.x, y - p.y) < TAP_SLOP) return;
    p.swiped = true;
    this._swipe(x, y);
  }

  // With a mouse, a quick sweep across the greeting counts as a swipe, no button
  // needed. Slow movement does not, so aiming for a spot to hang lights is safe.
  _hoverMove(x, y) {
    const s = this._sweep, now = performance.now();
    const inside = this._formed && this._layout
      && y > this._layout.top - 20 && y < this._layout.bottom + 20;
    if (!inside || now - s.at > SWEEP_MS) { s.dist = 0; s.at = now; }
    else s.dist += Math.hypot(x - s.x, y - s.y);
    s.x = x; s.y = y;
    if (s.dist < SWEEP_PX) return;
    s.dist = 0;
    this._swipe(x, y);
  }

  _swipe(x, y) {
    if (!this._playing) return;
    this._markTried('swipe');
    this._hintSwipe.classList.remove('shown');
    if (!this._formed) return;
    this._scatterMessage(x, y);
    this._formAt = this._clock + REFORM_PAUSE_S;
  }

  _pressEnd(cancelled) {
    const p = this._press;
    this._touching = false;
    this._press = null;
    if (p && !p.swiped && !cancelled) this._tap(p.x, p.y);
  }

  _bindPointer() {
    const m = this._mouse;
    const at = e => {
      const r = this.canvas.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    const place = (x, y) => { m.x = x; m.y = y; m.vx = 0; m.vy = 0; };
    const move = (x, y) => {
      this._pressMove(x, y);
      if (m.x < -999) return place(x, y); // first contact has no velocity
      m.vx = m.vx * 0.5 + (x - m.x) * 0.5;
      m.vy = m.vy * 0.5 + (y - m.y) * 0.5;
      m.x = x; m.y = y;
    };
    const park = () => place(-9999, -9999);

    this.canvas.addEventListener('mousemove', e => {
      move(...at(e));
      if (!e.buttons) this._hoverMove(...at(e));
      this.canvas.style.cursor = this._onOrb(...at(e)) ? 'pointer' : '';
    });
    this.canvas.addEventListener('mouseleave', park);
    this.canvas.addEventListener('mousedown', e => { if (e.button === 0) this._pressStart(...at(e)); });
    window.addEventListener('mouseup', () => this._pressEnd(false));
    window.addEventListener('blur', () => this._pressEnd(true));
    this.canvas.addEventListener('touchstart', e => {
      const p = at(e.touches[0]);
      place(...p);
      this._pressStart(...p);
    }, { passive: true });
    this.canvas.addEventListener('touchmove', e => {
      e.preventDefault();
      move(...at(e.touches[0]));
    }, { passive: false });
    this.canvas.addEventListener('touchend', e => {
      e.preventDefault(); // no follow-up mouse events, which would count the tap twice
      park();
      this._pressEnd(false);
    }, { passive: false });
    this.canvas.addEventListener('touchcancel', () => { park(); this._pressEnd(true); });
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const oldW = this.w, oldH = this.h;
    this.w = Math.max(1, Math.floor(rect.width));
    this.h = Math.max(1, Math.floor(rect.height));
    if (this.w === oldW && this.h === oldH) return;

    for (const c of [this.canvas, this._sky]) {
      c.width  = Math.floor(this.w * this.dpr);
      c.height = Math.floor(this.h * this.dpr);
    }
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this._stars = generateStars(this.w, this.h, this.dpr);
    for (const f of this.flakes) f.resize(this.w, this.h);
    this._setFlakeCount();
    for (const f of [...this._letters, ...this._puffs]) f.resize(this.w, this.h);
    this._lights.resize(this.w, this.h);
    this._layout = null;
    if (this._formed) this._formMessage();
    this._refreshSky();
  }

  // Scales with screen area: about 340 on a phone, 500 on a desktop.
  _setFlakeCount() {
    const base  = Math.max(260, Math.min(500, Math.round(this.w * this.h / 900)));
    const count = REDUCED_MOTION ? Math.round(base * 0.35) : base;
    while (this.flakes.length < count) this.flakes.push(new Snowflake(this.w, this.h, this.perlin));
    this.flakes.length = count;
    this.flakes.sort((a, b) => a.depth - b.depth);
  }

  // Redraws the slow layers (sky, sun, moon, haze, flake tint). Runs once a second.
  _refreshSky() {
    const sc = this._skyColors = getSkyColors(skyDate());
    getSnowTones(sc).forEach((tone, i) => paintFlakeSprite(this._sprites[i], tone));

    const { w, h } = this;
    const ctx = this._sky.getContext('2d');
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0,   `rgb(${sc.top.join(',')})`);
    sky.addColorStop(0.5, `rgb(${sc.mid.join(',')})`);
    sky.addColorStop(1.0, `rgb(${sc.hor.join(',')})`);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    const sun = getSunPosition(sc.hour, w, h);
    // Sun and moon sit in front of the haze so they stay visible when low.
    this._orb = null;
    this._drawHaze(ctx);
    if (sun) this._drawSun(ctx, sun);
    this._drawMoon(ctx, !sun);

    document.body.style.background = `rgb(${sc.top.join(',')})`;
  }

  _drawSun(ctx, { x, y, r, elev }) {
    const sc = this._skyColors;
    const glowC = sc.glowC.join(',');
    if (sc.glow > 0) {
      const glow = a => `rgba(${glowC},${(a / (1 + a)).toFixed(3)})`;
      const sun = ctx.createRadialGradient(x, y, 0, x, y, r);
      sun.addColorStop(0,   glow(sc.glow * 0.85));
      sun.addColorStop(0.4, glow(sc.glow * 0.25));
      sun.addColorStop(1.0, glow(0));
      ctx.fillStyle = sun;
      ctx.fillRect(0, 0, this.w, this.h);
    }
    const discR = Math.min(this.w, this.h) * 0.015 * (0.65 + 1.35 * (1 - elev));
    this._orb = { x, y, r: discR };
    const disc  = ctx.createRadialGradient(x, y, 0, x, y, discR);
    disc.addColorStop(0,    `rgba(255,255,${Math.round(180 + 75 * elev)},1)`);
    disc.addColorStop(0.3,  `rgba(${glowC},0.99)`);
    disc.addColorStop(0.8,  `rgba(${glowC},${settled(0.18).toFixed(3)})`);
    disc.addColorStop(0.95, `rgba(${glowC},${settled(0.045).toFixed(3)})`);
    disc.addColorStop(1.0,  `rgba(${glowC},0)`);
    ctx.fillStyle = disc;
    ctx.fillRect(x - discR, y - discR, discR * 2, discR * 2);
  }

  // Horizon haze: the bottom 30% dissolves into the horizon colour.
  _drawHaze(ctx) {
    const { w, h } = this, y0 = h * (1 - HAZE_BAND);
    const [r, g, b] = this._skyColors.hor;
    const grad = ctx.createLinearGradient(0, y0, 0, h);
    for (let i = 0; i <= 8; i++) {
      grad.addColorStop(i / 8, `rgba(${r},${g},${b},${settled(hazeAlpha(i / 8, this._skyColors.aMult)).toFixed(3)})`);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, y0, w, h - y0);
  }

  // Phase-accurate moon with atmospheric halo and terminator curve.
  // sunDown: show it at dusk and dawn too, so the sky always has a sun or moon.
  _drawMoon(ctx, sunDown) {
    const sc        = this._skyColors;
    const nightness = Math.max(getNightness(sc), sunDown ? 0.5 : 0);
    if (nightness < 0.05) return;
    const moonPos = getMoonPosition(sc.hour, this.w, this.h);
    if (!moonPos) return;

    const { x: mx, y: my, elev } = moonPos;
    const moonR = Math.min(this.w, this.h) * 0.022;
    const alpha = settled(nightness * Math.min(1, 0.45 + elev * 0.75));
    this._orb = { x: mx, y: my, r: moonR };

    const phase   = this._moonPhase;
    const waxing  = phase < 0.5;
    const lit     = -Math.cos(phase * Math.PI * 2); // -1 = new, 0 = quarter, 1 = full

    ctx.save();
    ctx.translate(mx, my);

    const haloR = moonR * 3.8;
    const halo  = ctx.createRadialGradient(0, 0, moonR * 0.9, 0, 0, haloR);
    for (let i = 0; i <= 6; i++) {
      halo.addColorStop(i / 6, `rgba(195,212,255,${(settled(alpha * 0.14 * (1 - i / 6)) * 0.4).toFixed(3)})`);
    }
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, haloR, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 0, moonR, 0, Math.PI * 2);
    ctx.clip();

    const disc = ctx.createRadialGradient(-moonR * 0.12, -moonR * 0.18, 0, 0, 0, moonR);
    disc.addColorStop(0,   `rgba(255,255,250,${alpha.toFixed(3)})`);
    disc.addColorStop(0.6, `rgba(222,232,255,${alpha.toFixed(3)})`);
    disc.addColorStop(1.0, `rgba(168,188,230,${(alpha * 0.8).toFixed(3)})`);
    ctx.fillStyle = disc;
    ctx.fillRect(-moonR, -moonR, moonR * 2, moonR * 2);

    // Shadow: a half-circle closed by half an ellipse whose width follows the
    // phase, from full shadow (new) through straight (quarter) to none (full).
    const [sr, sg, sb] = sc.top;
    ctx.beginPath();
    ctx.arc(0, 0, moonR, -Math.PI / 2, Math.PI / 2, waxing); // shadow left when waxing
    ctx.ellipse(0, 0, moonR * Math.abs(lit), moonR, 0, Math.PI / 2, -Math.PI / 2, waxing !== (lit > 0));
    ctx.closePath();
    ctx.fillStyle = `rgba(${sr},${sg},${sb},${(alpha * 0.96).toFixed(3)})`;
    ctx.fill();
    ctx.restore();
  }

  // Advance the automated gust. Days are windier than nights.
  _updateGust(dt) {
    if (REDUCED_MOTION) return;
    if (this._gust) {
      this._gust.x += this._gust.vx * dt * 60;
      if (this._gust.x > this.w + 200) {
        this._gust         = null;
        this._gustCooldown = randRange(20, 45);
      }
      return;
    }
    this._gustCooldown -= dt;
    if (this._gustCooldown > 0) return;
    this._gust = {
      x:  -120,
      y:  randRange(this.h * 0.05, this.h * 0.72),
      vx: randRange(3.5, 7.0) * (0.5 + this._skyColors.aMult),
      vy: randRange(-0.8, 0.8),
      r:  randRange(140, 260),
    };
  }

  // Shooting stars on the holiday nights, after dark. A night runs until 5 am.
  _drawShootingStar(ctx, dt) {
    if (REDUCED_MOTION) return;
    if (!this._streak) {
      if (this._clock < this._nextStreak) return;
      this._nextStreak = this._clock + randRange(6, 14);
      const night = new Date(skyDate().getTime() - 5 * 3600 * 1000);
      if (night.getMonth() !== 11 || !SHOOTING_NIGHTS.includes(night.getDate())) return;
      if (getNightness(this._skyColors) < 0.6) return;
      const dir = Math.random() < 0.5 ? 1 : -1;
      const angle = randRange(0.25, 0.6);
      this._streak = {
        x: this.w * (dir > 0 ? randRange(0.05, 0.45) : randRange(0.55, 0.95)),
        y: this.h * randRange(0.04, 0.24),
        ux: Math.cos(angle) * dir, uy: Math.sin(angle),
        reach: Math.max(260, Math.min(620, this.w * 0.6)),
        age: 0, life: randRange(0.9, 1.3),
      };
    }
    const s = this._streak;
    s.age += dt;
    const k = s.age / s.life;
    if (k >= 1) { this._streak = null; return; }

    const tail  = 110 * Math.sin(Math.PI * Math.min(1, k + 0.15));
    const hx = s.x + s.ux * s.reach * k, hy = s.y + s.uy * s.reach * k;
    const tx = hx - s.ux * tail,         ty = hy - s.uy * tail;
    const alpha = Math.sin(Math.PI * k);
    const grad  = ctx.createLinearGradient(hx, hy, tx, ty);
    grad.addColorStop(0, `rgba(255,255,255,${alpha.toFixed(3)})`);
    grad.addColorStop(1, 'rgba(190,215,255,0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth   = 2.2;
    ctx.lineCap     = 'round';
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(tx, ty);
    ctx.stroke();
  }

  loop(t) {
    if (this.lastT === null) this.lastT = t;
    const dt = Math.min(0.05, (t - this.lastT) / 1000);
    this.lastT = t;

    if (this._lastColorMs === null || t - this._lastColorMs >= 1000) {
      this._refreshSky();
      this._lastColorMs = t;
    }

    const { ctx } = this;
    ctx.globalAlpha = 1;
    ctx.drawImage(this._sky, 0, 0, this.w, this.h);
    drawStars(ctx, this._stars, this._skyColors, t, this.perlin);

    const drag = Math.pow(0.80, dt * 60);
    this._mouse.vx *= drag;
    this._mouse.vy *= drag;
    this._updateGust(dt);
    this._updateMessage(dt);
    this._updateComeBack();

    this._puffs = this._puffs.filter(f => !f.gone);

    this._santa.drawPulse(ctx, this._orb);
    this._drawShootingStar(ctx, dt);
    this._drawFrost(ctx);
    for (const group of [this.flakes, this._puffs, this._letters]) {
      for (const f of group) {
        f.update(dt, this._mouse, this._gust, this.pace);
        f.draw(ctx, this._sprites);
      }
    }
    ctx.globalAlpha = 1;
    this._sigStar.draw(ctx, dt);
    this._lights.draw(ctx, this._clock, getNightness(this._skyColors));
    this._santa.draw(ctx, dt);

    this._rafId = requestAnimationFrame(nt => this.loop(nt));
  }
}

// ─── Utilities ─────────────────────────────────────────────────────────────────
function randRange(a, b) { return a + Math.random() * (b - a); }
function lerp(a, b, t)   { return a + t * (b - a); }

// 0 in daylight, 1 in full night.
function getNightness(sky) {
  return Math.max(0, Math.min(1, 1 - (sky.aMult - 0.25) / 0.40));
}

const HAZE_BAND = 0.30;
function hazeAlpha(k, aMult) { // k: 0 at the top of the band, 1 at the horizon
  const peak = 0.28 + 0.16 * aMult;
  return k < 0.5 ? peak * 0.9 * k : peak * (0.45 + 1.1 * (k - 0.5));
}

// ─── Star field ────────────────────────────────────────────────────────────────
// Each star is drawn once, glow included, then stamped every frame. Blurring 150
// stars per frame is too slow on older phones.
function generateStars(w, h, dpr, count = 150) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    const outerR = Math.random() < 0.15 ? randRange(3.5, 5.5) : randRange(0.8, 2.8);
    const y      = Math.random() * h;
    const band   = Math.max(0, (y / h - (1 - HAZE_BAND)) / HAZE_BAND);
    stars.push({
      ...makeStarSprite(outerR, dpr),
      x: Math.random() * w, y,
      brightness:   Math.pow(Math.random(), 1.4),
      hazeFade:     1 - settled(hazeAlpha(band, 0.25)),
      noiseOff:     Math.random() * 500,
      twinkleSpeed: randRange(0.04, 0.14),
    });
  }
  return stars;
}

function makeStarSprite(outerR, dpr) {
  const numPoints = Math.floor(randRange(3, 6.99));
  const innerR    = outerR * randRange(0.28, 0.46);
  const verts     = [];
  for (let i = 0; i < numPoints; i++) {
    const step = Math.PI * 2 / numPoints;
    const a    = i * step + randRange(-0.18, 0.18);
    const r    = outerR * randRange(0.76, 1.06);
    verts.push([Math.cos(a) * r, Math.sin(a) * r]);
    verts.push([Math.cos((i + 0.5) * step) * innerR, Math.sin((i + 0.5) * step) * innerR]);
  }

  const blur = 6.5 * (outerR / 1.8);        // device pixels
  const half = outerR * 1.1 + blur / dpr + 1; // CSS pixels
  const img  = makeCanvas(half * 2 * dpr, half * 2 * dpr);
  const ctx  = img.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.translate(half, half);
  ctx.shadowBlur  = blur;
  ctx.shadowColor = 'rgba(210,228,255,0.85)';
  ctx.fillStyle   = 'rgb(220,235,255)';
  ctx.beginPath();
  const n = verts.length, last = verts[n - 1];
  ctx.moveTo((last[0] + verts[0][0]) / 2, (last[1] + verts[0][1]) / 2);
  for (let i = 0; i < n; i++) {
    const c = verts[i], d = verts[(i + 1) % n];
    ctx.quadraticCurveTo(c[0], c[1], (c[0] + d[0]) / 2, (c[1] + d[1]) / 2);
  }
  ctx.closePath();
  ctx.fill();
  return { img, half };
}

function drawStars(ctx, stars, sky, t, perlin) {
  const nightness = getNightness(sky);
  if (nightness < 0.01) return;
  for (const s of stars) {
    const pulse = perlin.noise2D(s.noiseOff, t * 0.0003 * s.twinkleSpeed);
    const alpha = settled(nightness * s.brightness * (0.55 + 0.45 * pulse)) * s.hazeFade;
    if (alpha < 0.015) continue;
    ctx.globalAlpha = alpha;
    ctx.drawImage(s.img, s.x - s.half, s.y - s.half, s.half * 2, s.half * 2);
  }
  ctx.globalAlpha = 1;
}

// ─── Boot ──────────────────────────────────────────────────────────────────────
const greeting = readGreeting(location.search);
const intro    = document.querySelector('#intro');
document.title = greeting.message;
document.querySelector('#open-card').textContent = greeting.prompt;

const scene = new SnowScene(document.querySelector('#c'), greeting);

// Welcome video. If media/welcome.mp4 is missing or will not play, the card
// simply opens without it.
const video = document.querySelector('#welcome-video');
document.querySelector('#welcome').textContent = greeting.message;
video.addEventListener('error', () => { video.hidden = true; });
video.addEventListener('loadedmetadata', () => {
  if (video.videoWidth) video.style.aspectRatio = `${video.videoWidth} / ${video.videoHeight}`;
});
video.src = 'media/welcome.mp4';

// The clip is silent, so it may loop by itself. A tap pauses or plays it. Where
// autoplay is blocked (such as Low Power Mode) the cover image shows instead.
const playVideo = () => video.play().catch(() => {});
video.addEventListener('click', () => video.paused ? playVideo() : video.pause());
if (!REDUCED_MOTION) playVideo();

// Music starts with the tap that opens the card, since phones block it before then.
const music       = document.querySelector('#music');
const musicButton = document.querySelector('#music-toggle');
let resumeMusic = false; // playing when the page was hidden
const playMusic = () => music.play().catch(() => {});
// The label follows what is really playing, so it stays right if a phone call
// or the system stops the music.
const labelMusic = () => { musicButton.textContent = music.paused ? 'Play Music' : 'Pause Music'; };
music.volume = 0.7;
music.addEventListener('play', labelMusic);
music.addEventListener('pause', labelMusic);
musicButton.addEventListener('click', () => music.paused ? playMusic() : music.pause());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    resumeMusic = !music.paused;
    music.pause();
  } else if (resumeMusic) playMusic();
});

document.querySelector('#open-card').addEventListener('click', () => {
  video.pause();
  playMusic();
  musicButton.classList.add('shown');
  intro.classList.add('hidden');
  scene.open();
  document.querySelector('#greeting').textContent = `${greeting.message}. ${greeting.signature}.`;
}, { once: true });
