// Build-time topo drawings as SVG markup: the main wall, one small crag per
// sector, the same crag drawn large for its route pages, and the area map.
// Every stroke is seeded, so each build draws the same picture.

import { plural } from "./routes.js";
import { along } from "./along.js";

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(s) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

const f1 = (v) => Math.round(v * 10) / 10;
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const path = (cls, d) => `<path class="${cls}" d="${d}"/>`;

function curve(pts) {
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    d +=
      `C${f1(p1[0] + (p2[0] - p0[0]) / 6)} ${f1(p1[1] + (p2[1] - p0[1]) / 6)} ` +
      `${f1(p2[0] - (p3[0] - p1[0]) / 6)} ${f1(p2[1] - (p3[1] - p1[1]) / 6)} ${f1(p2[0])} ${f1(p2[1])}`;
  }
  return d;
}

// Resample a polyline and push each point sideways by a little drifting
// noise, so an authored outline reads as inked by hand.
function wobble(pts, amp, step, rnd) {
  const out = [pts[0]];
  let drift = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[i + 1];
    const len = Math.hypot(x2 - x1, y2 - y1);
    const n = Math.max(1, Math.round(len / step));
    const nx = -(y2 - y1) / len;
    const ny = (x2 - x1) / len;
    for (let k = 1; k <= n; k++) {
      drift = drift * 0.5 + (rnd() - 0.5) * amp;
      const o = i === pts.length - 2 && k === n ? 0 : drift;
      out.push([x1 + ((x2 - x1) * k) / n + nx * o, y1 + ((y2 - y1) * k) / n + ny * o]);
    }
  }
  return out;
}

// Parallel strokes across a polygon, each trimmed by a random amount at both
// ends so the shading looks drawn rather than filled.
function hatch(poly, gap, rnd) {
  const ang = 1.05;
  const dx = Math.cos(ang);
  const dy = -Math.sin(ang);
  const nx = -dy;
  const ny = dx;
  const proj = poly.map(([x, y]) => x * nx + y * ny);
  const hi = Math.max(...proj);
  let d = "";
  for (let c = Math.min(...proj) + gap * (0.3 + rnd() * 0.5); c < hi; c += gap * (0.8 + rnd() * 0.4)) {
    const hits = [];
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length];
      const pa = a[0] * nx + a[1] * ny - c;
      const pb = b[0] * nx + b[1] * ny - c;
      if (pa < 0 !== pb < 0) {
        const t = pa / (pa - pb);
        hits.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    });
    hits.sort((p, q) => p[0] * dx + p[1] * dy - (q[0] * dx + q[1] * dy));
    for (let i = 0; i + 1 < hits.length; i += 2) {
      const [a, b] = [hits[i], hits[i + 1]];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const s = len * rnd() * 0.12 + rnd() * 1.5;
      const e = len * rnd() * 0.18 + rnd() * 1.5;
      if (len - s - e < 3) continue;
      const ux = (b[0] - a[0]) / len;
      const uy = (b[1] - a[1]) / len;
      d += `M${f1(a[0] + ux * s)} ${f1(a[1] + uy * s)}L${f1(b[0] - ux * e)} ${f1(b[1] - uy * e)}`;
    }
  }
  return d;
}

// one route line: a wide invisible hit stroke, the dark case, the coloured
// line, and a dot at the start (main wall) or at the top (sector crags)
function routeGroup(r, key, pts, markTop, cur = false) {
  const d = curve(pts);
  const [mx, my] = markTop ? pts[pts.length - 1] : pts[0];
  const m = `M${f1(mx)} ${f1(my)}h0`;
  return (
    `<g class="rt c-${r.color}${cur ? " is-cur" : ""}" data-hot="${key}:${r.n}">` +
    path("hit", d) + path("cs", d) + path("ln", d) + path("ec", m) + path("ed", m) +
    "</g>"
  );
}

const CRAG = {
  outline: [[30,436],[34,404],[27,368],[38,330],[31,292],[44,256],[40,224],[56,192],[60,162],[74,138],[96,124],[122,114],[146,120],[170,104],[196,98],[222,102],[244,110],[262,106],[280,120],[300,114],[318,98],[342,86],[366,74],[392,68],[418,72],[444,82],[468,92],[492,88],[516,96],[536,106],[556,124],[576,116],[598,100],[624,92],[652,90],[680,98],[706,108],[732,104],[756,114],[780,128],[802,146],[822,170],[836,200],[842,236],[838,270],[850,304],[848,340],[860,372],[864,404],[870,436]],
  ground: [[0,441],[70,438],[150,441],[230,437],[310,441],[390,437],[470,441],[550,437],[630,441],[710,437],[790,441],[900,438]],
  path: [[0,474],[90,468],[180,471],[270,466],[360,471],[450,467],[540,472],[630,467],[720,471],[810,466],[900,470]],
  features: [
    [[48,210],[80,206],[112,203],[150,201],[186,198],[220,194],[250,190],[262,194]],
    [[256,300],[290,296],[324,300],[360,296],[394,300],[424,298]],
    [[478,436],[474,404],[480,372],[472,340],[476,306],[470,274],[474,242],[468,210],[474,182],[470,160],[500,146],[528,134],[552,126]],
    [[612,436],[616,400],[610,366],[620,330],[616,296],[626,262],[622,228],[632,196],[630,166],[640,136],[652,92]],
    [[560,162],[596,156],[630,160],[664,154],[700,158],[736,152]],
  ],
  cracks: [
    [[118,436],[121,410],[116,384],[124,356],[119,330],[127,300],[122,272],[128,246],[124,238]],
    [[208,436],[212,412],[206,388],[214,362],[210,336],[218,310],[214,286],[220,262],[216,240]],
    [[150,190],[154,170],[150,150],[156,132],[152,124]],
    [[214,186],[208,166],[214,146],[210,124],[214,106]],
    [[318,436],[322,410],[316,384],[326,356],[320,330],[326,304]],
    [[340,296],[348,270],[344,244],[356,218],[352,190],[364,164],[362,138],[372,112],[378,84]],
    [[404,256],[410,232],[406,208],[414,186],[410,162],[418,140]],
    [[540,436],[544,410],[538,386],[546,360],[540,336],[548,310],[544,286],[550,262],[546,236],[552,212],[548,190]],
    [[580,300],[592,284],[588,264],[598,246]],
    [[706,436],[704,416],[710,398],[706,384]],
    [[792,424],[788,398],[794,372],[789,350],[796,330]],
    [[700,262],[712,250],[708,236]],
    [[812,252],[806,232],[812,212]],
    [[372,96],[398,90],[424,98],[446,108]],
    [[90,320],[104,317],[114,321]],
    [[250,380],[262,376],[276,380]],
    [[662,380],[676,376],[690,380]],
    [[578,222],[594,218],[606,222]],
  ],
  shade: [
    [[[48,210],[80,206],[112,203],[150,201],[186,198],[220,194],[250,190],[262,194],[240,212],[204,226],[166,236],[128,232],[90,240],[50,238]], 4],
    [[[478,436],[474,404],[480,372],[472,340],[476,306],[470,274],[474,242],[468,210],[474,182],[470,160],[482,168],[490,200],[494,240],[488,280],[498,320],[492,360],[500,400],[494,436]], 5.5],
    [[[612,436],[616,400],[610,366],[620,330],[616,296],[626,262],[622,228],[632,196],[630,166],[640,136],[652,92],[658,110],[660,150],[648,200],[656,250],[646,300],[658,350],[648,400],[656,436]], 8],
    [[[256,300],[290,296],[324,300],[360,296],[394,300],[424,298],[404,306],[370,312],[330,313],[292,308],[262,303]], 3.8],
    [[[560,162],[596,156],[630,160],[664,154],[700,158],[736,152],[712,160],[676,166],[640,168],[600,166],[566,166]], 4],
    [[[30,436],[34,404],[27,368],[38,330],[31,292],[44,256],[40,224],[56,192],[60,162],[74,138],[80,148],[72,180],[62,214],[66,250],[50,290],[58,330],[46,370],[54,404],[48,436]], 7],
    [[[822,170],[836,200],[842,236],[838,270],[850,304],[848,340],[860,372],[864,404],[870,436],[850,436],[846,400],[834,360],[838,320],[826,280],[828,240],[816,206],[808,184]], 7],
  ],
  boulders: [
    [[52,452],[58,445],[72,443],[84,448],[86,456],[74,460],[60,459]],
    [[262,456],[268,449],[282,448],[290,454],[286,460],[270,461]],
    [[574,452],[582,444],[600,443],[612,450],[608,459],[588,461]],
    [[846,452],[854,446],[868,446],[876,452],[870,459],[854,459]],
  ],
  tufts: [[234,106],[508,92],[694,102]],
  pockets: [[690,330],[726,300],[716,196],[812,290],[784,226]],
  // left to right, one per headline route
  routes: [
    [[142,436],[141,412],[136,386],[138,360],[134,334],[139,306],[137,280],[140,256],[150,240],[164,222],[172,204],[174,182],[170,160],[176,138],[184,114],[190,90]],
    [[250,436],[252,410],[248,384],[254,358],[252,334],[258,312],[262,292],[266,270],[264,246],[270,222],[274,200],[272,178],[278,156],[282,134],[286,116],[290,102]],
    [[332,436],[334,412],[330,386],[338,360],[334,334],[340,312],[352,298],[360,276],[362,252],[370,228],[370,204],[378,180],[380,156],[386,130],[390,104],[392,78],[392,58]],
    [[460,436],[458,410],[462,384],[456,356],[460,328],[455,300],[459,272],[455,244],[458,218],[462,194],[476,176],[498,160],[522,146],[542,132],[556,118],[564,104]],
    [[672,436],[675,410],[670,384],[677,356],[673,330],[680,304],[676,278],[683,252],[679,226],[686,200],[683,176],[689,150],[686,124],[690,104],[692,90]],
    [[746,436],[742,410],[748,384],[742,356],[750,328],[745,300],[752,272],[748,244],[756,216],[752,190],[760,164],[766,138],[772,114]],
  ],
};

export const WALL_VIEW = { x: 0, y: 30, w: 900, h: 450 };

// the main wall: { svg } markup for the given headline routes (left to right)
// and each route's top, where its number sits
export function wall(routes) {
  const rnd = rng(1912);
  let rock =
    path("o", curve(wobble(CRAG.outline, 2, 9, rnd))) +
    path("o2", curve(wobble(CRAG.outline, 2.6, 13, rnd))) +
    path("g", curve(wobble(CRAG.ground, 1.4, 16, rnd))) +
    path("p", curve(CRAG.path));
  for (const f of CRAG.features) rock += path("f", curve(wobble(f, 1.3, 8, rnd)));
  for (const k of CRAG.cracks) rock += path("k", curve(wobble(k, 1.6, 6, rnd)));
  for (const [poly, gap] of CRAG.shade) rock += path("h", hatch(poly, gap, rnd));
  for (const b of CRAG.boulders) rock += path("b", curve(wobble([...b, b[0]], 0.8, 6, rnd)));
  for (const [x, y] of CRAG.tufts) rock += path("k", `M${x - 4} ${y}l-3 -7M${x} ${y - 1}v-9M${x + 4} ${y}l3 -7`);
  for (const [x, y] of CRAG.pockets) rock += path("k", `M${x - 2.5} ${y}a2.5 1.8 0 1 0 5 0a2.5 1.8 0 1 0 -5 0`);
  const lines = routes.map((r, i) => routeGroup(r, "wall", CRAG.routes[i], false)).join("");
  return {
    svg: `<g class="rock">${rock}</g><g>${lines}</g>`,
    tops: routes.map((r, i) => CRAG.routes[i][CRAG.routes[i].length - 1]),
  };
}

const SHAPES = [
  [[8,84],[10,62],[15,40],[27,23],[48,15],[70,17],[90,29],[104,48],[110,66],[112,84]],
  [[24,84],[26,60],[30,35],[38,15],[52,9],[66,11],[78,25],[86,46],[92,66],[96,84]],
  [[6,84],[8,56],[12,31],[22,23],[44,19],[66,23],[86,17],[104,23],[110,50],[114,84]],
  [[4,84],[18,63],[34,43],[52,27],[70,17],[88,19],[100,35],[110,58],[116,84]],
  [[16,84],[14,66],[22,49],[40,37],[62,33],[82,39],[98,53],[104,70],[102,84]],
];

// a sector's outline in glyph units, ground at y 84, nudged by its own seed
function outlineOf(sector, rnd) {
  return SHAPES[sector.index % SHAPES.length].map(([x, y]) => [
    x + (rnd() - 0.5) * 5,
    y === 84 ? 84 : y + (rnd() - 0.5) * 7,
  ]);
}

// the y values where an open polyline crosses x
function crossings(pts, x) {
  const ys = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[i + 1];
    if (x1 !== x2 && (x - x1) * (x - x2) <= 0) ys.push(y1 + ((y2 - y1) * (x - x1)) / (x2 - x1));
  }
  return ys;
}

// a sector's small crag (viewBox 0 0 120 90) with one line per route in it;
// route number `cur`, if given, is drawn as the one being described
export function glyph(sector, cur = 0) {
  const rnd = rng(hash(sector.id));
  const out = outlineOf(sector, rnd);
  const topAt = (x) => Math.min(84, ...crossings(out, x));
  const xs = out.map((p) => p[0]);
  const lo = Math.min(...xs) + 12;
  const hi = Math.max(...xs) - 12;
  const ly = 46 + rnd() * 14;
  const lx = lo - 4 + rnd() * 12;
  const lw = 20 + rnd() * 16;
  const cx = lo + (hi - lo) * rnd();
  const rock =
    path("o", curve(wobble(out, 1.4, 6, rnd))) +
    path("g", curve(wobble([[2, 84.5], [118, 84.5]], 1, 10, rnd))) +
    path("f", curve(wobble([[lx, ly], [lx + lw, ly - 2]], 1, 5, rnd))) +
    path("h", hatch([[lx, ly], [lx + lw, ly - 2], [lx + lw - 2, ly + 6], [lx + 2, ly + 7]], 2.4, rnd)) +
    path("k", curve(wobble([[cx, 84], [cx + 3, 70], [cx - 2, 58]], 1.2, 4, rnd)));
  const n = sector.routes.length;
  const lines = sector.routes
    .map((r, i) => {
      const x = lo + ((hi - lo) * (i + 0.5)) / n;
      const top = topAt(x) + 6;
      const pts = [[x, 84]];
      for (let k = 1; k < 4; k++) pts.push([x + (rnd() - 0.5) * 6, 84 + ((top - 84) * k) / 4]);
      pts.push([x + (rnd() - 0.5) * 4, top]);
      return routeGroup(r, sector.id, pts, true, r.n === cur);
    })
    .join("");
  return `<g class="rock">${rock}</g><g>${lines}</g>`;
}

const CRAG_W = 600;
const CRAG_G = 740;
const CRAG_TOP = 90;
// the rise between two points of a route line
const PITCH = 22;

// a route line from the ground at x0 to the crag's top, drifting within its lane
function climb(x0, lane, h, topAt, rnd) {
  const lean = (rnd() - 0.5) * lane * 0.6;
  const pts = [[x0, CRAG_G]];
  let wig = 0;
  for (let y = CRAG_G - PITCH; ; y -= PITCH) {
    wig = wig * 0.6 + (rnd() - 0.5) * Math.min(14, lane * 0.25);
    const x = x0 + (lean * (CRAG_G - y)) / h + wig;
    const end = topAt(x) + 14;
    if (y < end + 2) {
      if (pts.length > 1 && pts[pts.length - 1][1] - end < 10) pts.pop();
      pts.push([x, end]);
      return pts;
    }
    pts.push([x, y]);
  }
}

// A sector's crag drawn large for its route pages: the glyph's outline at
// size, inked like the main wall, one line per route, and `steps` numbered
// markers on route `cur` from the ground to the top. Returns the markup, the
// box around the whole drawing, the face's left and right edges, and that
// route's line and its markers' places along it (0 at the ground, 1 at the
// top) for the camera to follow.
export function crag(sector, cur, steps) {
  const sx = (x) => 30 + ((x - 4) / 112) * (CRAG_W - 60);
  const sy = (y) => CRAG_G - ((84 - y) / 75) * (CRAG_G - CRAG_TOP);
  const shape = outlineOf(sector, rng(hash(sector.id))).map(([x, y]) => [sx(x), sy(y)]);
  const rnd = rng(hash(`${sector.id} crag`));
  const out = wobble(shape, 16, 38, rnd);
  const top = Math.min(...out.map((p) => p[1]));
  const h = CRAG_G - top;
  const topAt = (x) => Math.min(CRAG_G, ...crossings(out, x));
  // the face's outer edges at height y
  const span = (y) => {
    const xs = crossings(out.map(([x, v]) => [v, x]), y);
    return [Math.min(...xs), Math.max(...xs)];
  };
  const base = span(CRAG_G - 24);

  const ground = [];
  for (let x = 0; x <= CRAG_W; x += 75) ground.push([x, CRAG_G + 1 + (rnd() - 0.5) * 4]);
  const trail = [];
  for (let x = 0; x <= CRAG_W; x += 100) trail.push([x, CRAG_G + 34 + (rnd() - 0.5) * 6]);
  let rock =
    path("o", curve(wobble(out, 2, 9, rnd))) +
    path("o2", curve(wobble(out, 2.6, 13, rnd))) +
    path("g", curve(wobble(ground, 1.4, 16, rnd))) +
    path("p", curve(trail));

  // shade down both sides of the face, as on the main wall
  for (const side of [-1, 1]) {
    const band = [];
    for (const p of side < 0 ? out : [...out].reverse()) {
      if (p[1] < CRAG_G - h * 0.7) break;
      band.push(p);
    }
    const inner = band.map(([x, y]) => [x - side * (22 + rnd() * 8), y]).reverse();
    rock += path("h", hatch([...band, ...inner], 7, rnd));
  }

  // ledges, each with the shadow under its lip
  for (const f of [0.3, 0.52, 0.72]) {
    const y = CRAG_G - (f + (rnd() - 0.5) * 0.08) * h;
    const [l, r] = span(y);
    if (r - l < 140) continue;
    const len = (r - l) * (0.3 + rnd() * 0.25);
    const x0 = l + 24 + rnd() * (r - l - 48 - len);
    const dy = (rnd() - 0.5) * 16;
    rock += path("f", curve(wobble([[x0, y], [x0 + len / 2, y + dy / 2 - 3], [x0 + len, y + dy]], 1.3, 8, rnd)));
    rock += path("h", hatch([[x0 + 4, y + 2], [x0 + len, y + dy + 2], [x0 + len - 10, y + dy + 16 + rnd() * 6], [x0 + 10, y + 14 + rnd() * 6]], 4, rnd));
  }

  // a corner low on each side, shaded on its outer wall
  for (const side of [-1, 1]) {
    const x = base[0] + (base[1] - base[0]) * (side < 0 ? 0.2 + rnd() * 0.15 : 0.66 + rnd() * 0.15);
    const stop = Math.max(CRAG_G - h * (0.45 + rnd() * 0.3), topAt(x) + 40);
    const pts = [];
    for (let y = CRAG_G; y > stop; y -= 30) pts.push([x + (rnd() - 0.5) * 8, y]);
    if (pts.length < 3) continue;
    const w = 14 + rnd() * 10;
    rock += path("f", curve(wobble(pts, 1.3, 8, rnd)));
    rock += path("h", hatch([...pts, ...[...pts].reverse().map(([px, py]) => [px + side * w, py])], 5.5, rnd));
  }

  for (let k = 0; k < 7; k++) {
    const x = base[0] + 30 + rnd() * (base[1] - base[0] - 60);
    const y0 = rnd() < 0.6 ? CRAG_G : CRAG_G - h * (0.2 + rnd() * 0.5);
    const stop = Math.max(y0 - 60 - rnd() * 150, topAt(x) + 24);
    const pts = [];
    for (let y = y0; y > stop; y -= 24) pts.push([x + (rnd() - 0.5) * 10, y]);
    if (pts.length > 1) rock += path("k", curve(wobble(pts, 1.6, 6, rnd)));
  }
  for (let k = 0; k < 6; k++) {
    const y = top + 50 + rnd() * (h - 110);
    const [l, r] = span(y);
    const x = l + 30 + rnd() * Math.max(0, r - l - 60);
    rock += path("k", `M${f1(x - 3)} ${f1(y)}a3 2.2 0 1 0 6 0a3 2.2 0 1 0 -6 0`);
  }
  const high = out.filter(([, y]) => y < top + h * 0.15);
  for (let k = 0; k < 3; k++) {
    const [x, y] = high[Math.floor(rnd() * high.length)];
    rock += path("k", `M${f1(x - 4)} ${f1(y)}l-3 -7M${f1(x)} ${f1(y - 1)}v-9M${f1(x + 4)} ${f1(y)}l3 -7`);
  }
  for (let k = 0; k < 4; k++) {
    const cx = 20 + ((k + 0.2 + rnd() * 0.6) / 4) * (CRAG_W - 40);
    const cy = CRAG_G + 13 + rnd() * 5;
    const rx = 10 + rnd() * 8;
    const ry = 6 + rnd() * 3;
    const b = [[cx - rx, cy + 2], [cx - rx * 0.6, cy - ry], [cx + rx * 0.3, cy - ry - 1], [cx + rx, cy - 1], [cx + rx * 0.7, cy + ry * 0.7], [cx - rx * 0.4, cy + ry * 0.8]];
    rock += path("b", curve(wobble([...b, b[0]], 0.8, 6, rnd)));
  }

  const lo = base[0] + 46;
  const lane = (base[1] - 46 - lo) / sector.routes.length;
  let line = [];
  const lines = sector.routes
    .map((r, i) => {
      const pts = climb(lo + lane * (i + 0.5), lane, h, topAt, rnd);
      if (r.n === cur) line = pts;
      return routeGroup(r, sector.id, pts, false, r.n === cur);
    })
    .join("");

  const pts = line.map((p) => p.map(f1));
  const markers = Array.from({ length: steps }, (_, i) => {
    const [x, y] = along(pts, i / (steps - 1)).map(f1);
    return `<g class="mk" data-x="${x}" data-y="${y}" transform="translate(${x} ${y})"><circle r="11"/><text dy=".35em">${i + 1}</text></g>`;
  }).join("");
  const color = sector.routes.find((r) => r.n === cur).color;

  return {
    svg: `<g class="rock">${rock}</g><g>${lines}</g><g class="mks c-${color}">${markers}</g>`,
    box: [0, f1(top - 46), CRAG_W, f1(h + 96)],
    face: [f1(Math.min(...out.map((p) => p[0]))), f1(Math.max(...out.map((p) => p[0])))],
    line: pts,
  };
}


// a title in at most two lines of about `max` characters, balanced, never
// leaving "&" at the end of the first line
function wrap(title, max) {
  if (title.length <= max) return [title];
  const words = title.split(" ");
  let best = null;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(" ");
    const b = words.slice(i).join(" ");
    const cost = Math.max(a.length, b.length) + (a.endsWith("&") ? 6 : 0);
    if (!best || cost < best.cost) best = { cost, lines: [a, b] };
  }
  return best.lines;
}

const MAP_W = 380;
const MAP_TOP = 54;
// the least drop from one crag to the next, which is across the trail
const MAP_STEP = 28;
const LINE = 17;

// The area map: a trail from the road past one cliff per sector, each cliff
// as long as its route count and labelled, each a link to its sector.
export function areaMap(sectors) {
  const rnd = rng(hash("area map"));
  const names = sectors.map((s) => wrap(s.crag, 21));
  const ys = [];
  // bottom of the name and count hanging under a crag's cliff
  const labelEnd = (i) => ys[i] + 24 + names[i].length * LINE;
  // a crag goes as high as it can while its cliff, which can tilt up to 9
  // above it, stays 10 clear of the label of the last crag on its side
  for (let i = 0; i < sectors.length; i++) {
    const y = i ? ys[i - 1] + MAP_STEP : MAP_TOP;
    ys.push(i > 1 ? Math.max(y, labelEnd(i - 2) + 19) : y);
  }
  const h = Math.max(...sectors.map((_, i) => labelEnd(i))) + 14;
  const tx = (i) => 190 + 10 * Math.sin(i * 1.35 + 0.5);

  let land = "";
  for (let k = 0; k < 6; k++) {
    const y0 = MAP_TOP + 4 + (k * (h - MAP_TOP - 24)) / 5;
    const pts = [];
    for (let x = -20; x <= MAP_W + 20; x += 50) pts.push([x, y0 + Math.sin(x / 80 + k * 1.7) * 16]);
    land += path("ct", curve(wobble(pts, 1.4, 16, rnd)));
  }
  land += path("rd", curve(wobble([[0, 8], [MAP_W, 15]], 0.8, 24, rnd)));
  land += path("rd", curve(wobble([[0, 15], [MAP_W, 22]], 0.8, 24, rnd)));
  const start = [tx(0) - 46, 19];
  land += `<rect class="pk" x="${f1(start[0] - 30)}" y="${f1(start[1] + 6)}" width="17" height="17"/>`;
  land += `<text class="pk-t" x="${f1(start[0] - 21.5)}" y="${f1(start[1] + 19.5)}" text-anchor="middle">P</text>`;
  const trail = [start, [tx(0) - 20, MAP_TOP - 24], ...sectors.map((_, i) => [tx(i), ys[i]])];
  land += path("tr", curve(wobble(trail, 2.4, 12, rnd)));

  const crags = sectors
    .map((s, i) => {
      const side = i % 2 ? 1 : -1;
      const anchor = side > 0 ? "start" : "end";
      const x0 = tx(i);
      const y0 = ys[i];
      const len = 14 + s.routes.length * 8;
      const cx0 = x0 + side * 20;
      const cy = y0 - 4;
      const tilt = (rnd() - 0.5) * 8;
      const cliff = wobble([[cx0, cy], [cx0 + side * len, cy + tilt]], 1, 6, rnd);
      let ticks = "";
      for (let k = 1; k < cliff.length; k++) {
        const [x, y] = cliff[k];
        ticks += `M${f1(x)} ${f1(y + 1.5)}l${f1(side * -1.2)} 5.5`;
      }
      const lx = cx0;
      const tspans = names[i]
        .map((t, k) => `<tspan x="${f1(lx)}" dy="${k ? LINE : 0}">${esc(t)}</tspan>`)
        .join("");
      const nameY = cy + 25;
      const countY = nameY + names[i].length * LINE;
      const widest = Math.max(len, ...names[i].map((t) => t.length * 7.4));
      const boxX = side > 0 ? cx0 - 6 : cx0 - widest - 4;
      return (
        `<a class="am-s" href="#${s.id}" data-jump-cluster="${s.id}" data-sector="${s.id}">` +
        `<rect class="am-hit" x="${f1(boxX)}" y="${f1(cy - 10)}" width="${f1(widest + 10)}" height="${f1(countY - cy + 16)}"/>` +
        path("am-spur", `M${f1(x0)} ${f1(y0)}L${f1(cx0)} ${f1(cy)}`) +
        path("am-cliff", curve(cliff)) +
        path("am-tick", ticks) +
        `<text class="am-name" x="${f1(lx)}" y="${f1(nameY)}" text-anchor="${anchor}">${tspans}</text>` +
        `<text class="am-n" x="${f1(lx)}" y="${f1(countY)}" text-anchor="${anchor}" data-count="${s.routes.length}">${plural(s.routes.length, "route")}</text>` +
        "</a>"
      );
    })
    .join("");

  return { svg: `<g class="land" aria-hidden="true">${land}</g>${crags}`, width: MAP_W, height: f1(h) };
}
