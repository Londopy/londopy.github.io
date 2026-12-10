// A project's band, exactly as the key on /field/ describes it: the name
// seeds the pattern, stars set how many bars, languages how many weights the
// bars come in, every tag past the first cuts a break, and the days since the
// last push set the height (full height and dotted when there is no date).

export function fnv(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const WEIGHTS = [1, 2, 3, 5, 7];

export const barCount = (stars) => 3 + Math.round(Math.log2(1 + stars) * 3);
export const weightCount = (langs) => Math.min(WEIGHTS.length, Math.max(1, langs));
export const heightOf = (days) => (days == null ? 1 : 1 - 0.72 * Math.min(1, Math.sqrt(days / 1000)));

export function bandOf(el) {
  const d = el.dataset;
  const count = (v) => (v ? v.split("|").length : 0);
  return {
    name: d.name,
    stars: Number(d.stars) || 0,
    langs: count(d.langs),
    tags: count(d.tags),
    days: d.days ? Number(d.days) : null,
  };
}

export function pattern({ name, stars, langs, tags, days }) {
  const r = rng(fnv(name));
  const n = barCount(stars);
  const weights = WEIGHTS.slice(0, weightCount(langs));
  const bars = Array.from({ length: n }, (_, k) => ({
    x: (k + 0.1 + r() * 0.8) / n,
    w: weights[Math.floor(r() * weights.length)],
  }));
  const cuts = Array.from({ length: Math.max(0, tags - 1) }, (_, k) => (k + 1 + (r() - 0.5) * 0.5) / tags);
  return { bars, cuts, dotted: days == null, h: heightOf(days) };
}

// m of the bars, spread across the band with their own jitter, so a band too
// narrow for all of them thins out instead of filling in
function fewer(bars, m) {
  const n = bars.length;
  if (n <= m) return bars;
  return Array.from({ length: m }, (_, j) => {
    const i = Math.floor(((j + 0.5) * n) / m);
    return { ...bars[i], x: (j + bars[i].x * n - i) / m };
  });
}

// x, y, w, h in device pixels. scale thickens the bars on large drawings,
// thin draws them as 1px hairlines (only as many as fit with a gap between)
// and cuts: false leaves out the tag breaks
export function drawBand(c, pat, x, y, w, h, dpr, fg, bg, { scale = 1, thin = false, cuts = true } = {}) {
  const inner = w * 0.8;
  const x0 = x + w * 0.1;
  const k = dpr * Math.min(scale, w / (32 * dpr));
  const top = Math.round(y + h * (1 - pat.h));
  const bottom = Math.round(y + h);
  const on = Math.max(1, Math.round(dpr));
  let last = -Infinity;
  c.fillStyle = fg;
  for (const bar of thin ? fewer(pat.bars, Math.floor(inner / 2)) : pat.bars) {
    const bw = thin ? 1 : Math.max(1, Math.round(bar.w * k));
    const bx = Math.min(Math.round(x + w) - bw, Math.max(Math.round(x), Math.round(x0 + bar.x * inner - bw / 2)));
    // two hairlines side by side read as one heavier bar
    if (thin && bx - last < 2) continue;
    last = bx;
    if (pat.dotted) for (let yy = bottom - on; yy >= top; yy -= on * 3) c.fillRect(bx, yy, bw, on);
    else c.fillRect(bx, top, bw, bottom - top);
  }
  if (!cuts) return;
  c.fillStyle = bg;
  const g = Math.max(1, Math.round(2 * dpr));
  for (const cut of pat.cuts) c.fillRect(Math.floor(x), Math.round(top + (bottom - top) * cut), Math.ceil(w), g);
}
