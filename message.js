// message.js — turns the greeting into points for snowflakes to settle on

const FONT = size => `600 ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
const LINE = 1.12;

function wrap(ctx, words, maxW) {
  const lines = [];
  for (const word of words) {
    const joined = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
    if (lines.length && ctx.measureText(joined).width <= maxW) lines[lines.length - 1] = joined;
    else lines.push(word);
  }
  return lines;
}

// Largest type that fits the space, wrapping between words.
function fitText(ctx, text, maxW, maxH) {
  const words = text.split(' ');
  for (let size = 130; ; size -= 2) {
    ctx.font = FONT(size);
    const lines = wrap(ctx, words, maxW);
    const fits  = lines.length * size * LINE <= maxH
      && lines.every(l => ctx.measureText(l).width <= maxW);
    if (fits || size <= 12) return { size, lines };
  }
}

// Returns up to maxPoints evenly spread points inside the letters, in random
// order, plus their spacing, the top and bottom of the text block, and the lettering.
export function layoutMessage(text, w, h, maxPoints) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const { size, lines } = fitText(ctx, text, Math.min(w * 0.88, 1100), h * 0.45);

  const blockH = lines.length * size * LINE;
  const top    = h * 0.41 - blockH / 2;
  ctx.font = FONT(size);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  lines.forEach((l, i) => ctx.fillText(l, w / 2, top + (i + 0.5) * size * LINE));

  const { data } = ctx.getImageData(0, 0, w, h);
  const inside = [];
  for (let i = 0; i < w * h; i++) if (data[i * 4 + 3] > 128) inside.push(i);
  for (let i = inside.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [inside[i], inside[j]] = [inside[j], inside[i]];
  }

  let gap = Math.max(1.5, Math.sqrt(inside.length / maxPoints) * 0.8);
  let points = scatterPoints(inside, w, gap);
  while (points.length > maxPoints) {
    gap *= 1.05;
    points = scatterPoints(inside, w, gap);
  }
  return { points, gap, top, bottom: top + blockH, mask: canvas };
}

// Keeps candidates that are at least `gap` from every point kept so far.
function scatterPoints(candidates, w, gap) {
  const cells = new Map(), cols = Math.ceil(w / gap) + 4, points = [];
  for (const i of candidates) {
    const x = i % w, y = Math.floor(i / w);
    const cx = Math.floor(x / gap), cy = Math.floor(y / gap);
    let clear = true;
    for (let dy = -1; dy <= 1 && clear; dy++) {
      for (let dx = -1; dx <= 1 && clear; dx++) {
        const near = cells.get((cy + dy) * cols + cx + dx + 1);
        if (near && near.some(p => (p.x - x) ** 2 + (p.y - y) ** 2 < gap * gap)) clear = false;
      }
    }
    if (!clear) continue;
    const p = { x, y }, key = cy * cols + cx + 1;
    if (cells.has(key)) cells.get(key).push(p); else cells.set(key, [p]);
    points.push(p);
  }
  return points;
}
