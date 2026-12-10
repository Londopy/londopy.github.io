// Link previews (Open Graph images, 1200 by 630) in the guide's own look: a
// route's crag drawn as on its page with its line picked out, beside its
// name, where it is and its first ascent; and for every other page the Front
// Face beside London C.'s name. Drawn as SVG and rendered to PNG by resvg,
// which reads only TTF and OTF fonts, so the guide's WOFFs are unpacked first.

import { Resvg } from "@resvg/resvg-js";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { escapeHtml } from "../../lib/ansi.js";
import { sfntFromWoff } from "../../lib/woff.js";
import { getGuide, fmtDate, plural, whereOf } from "./routes.js";
import { crag, wall, WALL_VIEW } from "./topo.js";

const W = 1200;
const H = 630;
const M = 64;
// the running head's rule; the text hangs from it
const RULE = 86;
const PAPER = "#f7f7f4";
const INK = "#1a1a1a";
const INK_2 = "#4f5257";
// line, number fill and number colours, as guide.css has them in light mode
const COLORS = {
  red: { line: "#d7262d", fill: "#d7262d", on: "#fff" },
  blue: { line: "#1f5fbf", fill: "#1f5fbf", on: "#fff" },
  yellow: { line: "#f2b705", fill: "#f2b705", on: INK },
  green: { line: "#2e8b57", fill: "#237a4b", on: "#fff" },
  orange: { line: "#e8710a", fill: "#e8710a", on: INK },
  ink: { line: INK, fill: INK, on: PAPER, case: PAPER },
};
// stroke widths in card pixels: guide.css's, a little heavier so they hold
// up in a preview shown small
const ROCK = { o: 2.8, o2: 1.3, f: 2, k: 1.4, h: 1.1, g: 2.3, b: 1.5, p: 1.5 };

const FONTS = [
  "@fontsource/barlow-condensed/files/barlow-condensed-latin-600-normal.woff",
  "@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal.woff",
  "@fontsource/atkinson-hyperlegible/files/atkinson-hyperlegible-latin-400-normal.woff",
];

let options = null;

// resvg's options, with the fonts unpacked into a temp folder once a build
function opts() {
  if (options) return options;
  const require = createRequire(import.meta.url);
  const dir = mkdtempSync(join(tmpdir(), "londo-og-"));
  process.once("exit", () => rmSync(dir, { recursive: true, force: true }));
  const fontFiles = FONTS.map((font, i) => {
    const file = join(dir, `${i}.ttf`);
    writeFileSync(file, sfntFromWoff(readFileSync(require.resolve(font))));
    return file;
  });
  options = {
    fitTo: { mode: "width", value: W },
    font: { fontFiles, loadSystemFonts: false, defaultFontFamily: "Atkinson Hyperlegible" },
  };
  return options;
}

const f1 = (v) => Math.round(v * 10) / 10;
const display = (size, weight, fill = INK) =>
  `font-family="Barlow Condensed" font-weight="${weight}" font-size="${f1(size)}" fill="${fill}"`;
const body = (size, fill = INK) => `font-family="Atkinson Hyperlegible" font-size="${size}" fill="${fill}"`;
const text = (x, y, s, attrs) => `<text x="${f1(x)}" y="${f1(y)}" ${attrs}>${escapeHtml(s)}</text>`;

// how wide a line of Barlow Condensed draws at size 100
function widthOf(s, weight) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="5000" height="200">${text(0, 150, s, display(100, weight))}</svg>`;
  return new Resvg(svg, opts()).getBBox().width;
}

// lines of a size that fill `width`, up to `max`; a line too long for `min`
// breaks where `at` matches, into lines as even as they can be
function fit(s, weight, width, max, min, at) {
  const sized = (lines) => ({ lines, size: Math.min(max, (100 * width) / Math.max(...lines.map((l) => widthOf(l, weight)))) });
  let best = sized([s]);
  if (best.size >= min) return best;
  for (const m of s.matchAll(at)) {
    const two = sized([s.slice(0, m.index + m[0].length).trim(), s.slice(m.index + m[0].length)]);
    if (two.size > best.size) best = two;
  }
  return best;
}

// big enough to read with the card shown 500 pixels wide in a chat
function runningHead(left, right) {
  return (
    text(M, RULE - 22, left, display(40, 600)) +
    text(W - M, RULE - 22, right, `${display(40, 600, INK_2)} text-anchor="end"`) +
    `<path d="M${M} ${RULE}H${W - M}" stroke="${INK}" stroke-width="2"/>`
  );
}

// the baseline for a first line of display type, hung under the running head
const hung = (size) => RULE + 66 + size * 0.72;

// a route number in its colour's circle
function num(x, y, r, n, color) {
  const c = COLORS[color];
  return (
    `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="${c.fill}" stroke="${INK}" stroke-width="${f1(r / 9)}"/>` +
    text(x, y + r * 0.4, String(n), `${display(r * 1.15, 700, c.on)} text-anchor="middle"`)
  );
}

// the topo's look for a drawing shown at scale s, in drawing units
function topoStyle(s) {
  const u = (px) => Math.round((px / s) * 100) / 100;
  let css =
    `.rock path,.rt path{fill:none;stroke-linecap:round;stroke-linejoin:round}` +
    `.rock path{stroke:${INK}}.rock .o2{opacity:.4}.rock .h{opacity:.62}` +
    `.rock .p{stroke:${INK_2};stroke-dasharray:${u(5)} ${u(7)}}` +
    `.rt .hit{stroke:none}.rt .cs{stroke-width:${u(8)}}.rt .ln{stroke-width:${u(4.5)}}` +
    `.rt .ec{stroke-width:${u(13)}}.rt .ed{stroke-width:${u(9)}}` +
    `.has-cur .rt{opacity:.3}.has-cur .rt.is-cur{opacity:1}` +
    `.rt.is-cur .cs{stroke-width:${u(12)}}.rt.is-cur .ln{stroke-width:${u(7)}}`;
  for (const [k, w] of Object.entries(ROCK)) css += `.rock .${k}{stroke-width:${u(w)}}`;
  for (const [name, c] of Object.entries(COLORS)) {
    css += `.c-${name} .ln,.c-${name} .ed{stroke:${c.line}}.c-${name} .cs,.c-${name} .ec{stroke:${c.case ?? INK}}`;
  }
  return `<style>${css}</style>`;
}

// a drawing of box [x, y, w, h] scaled into `area`, standing on its foot
function place(box, area) {
  const [bx, by, bw, bh] = box;
  const s = Math.min(area.w / bw, area.h / bh);
  const tx = area.x + (area.w - bw * s) / 2 - bx * s;
  const ty = area.y + area.h - bh * s - by * s;
  return { s, at: ([x, y]) => [tx + x * s, ty + y * s], transform: `translate(${f1(tx)} ${f1(ty)}) scale(${s.toFixed(4)})` };
}

const card = (style, content) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${style}` +
  `<rect width="${W}" height="${H}" fill="${PAPER}"/>${content}</svg>`;

function routeCard(r) {
  const { svg, box, face, line } = crag(r.sector, r.n, 0);
  // the face alone, with the ground cut where the drawing's room starts, and
  // space above it for the number on the line's top
  const view = place([face[0] - 40, box[1], face[1] - face[0] + 80, box[3]], { x: 696, y: RULE + 34, w: 440, h: 570 - RULE });
  const [topX, topY] = view.at(line.at(-1));

  // the name beside its number, then where the route is and its FA
  const col = 604;
  const name = fit(r.name, 700, col - 92, 116, 60, /[_-]/g);
  const where = fit(whereOf(r), 600, col, 50, 46, / (?=in )/g);
  const fa = fmtDate(r.p.created);
  const lead = name.size * 0.94;
  const step = where.size * 1.1;
  const first = hung(name.size);
  const below = first + (name.lines.length - 1) * lead + 28;

  return card(
    topoStyle(view.s),
    runningHead("London C.", "londo.me") +
      `<clipPath id="room"><rect x="672" y="${RULE}" width="${W - 672}" height="${H - RULE}"/></clipPath>` +
      `<g clip-path="url(#room)"><g class="topo has-cur" transform="${view.transform}">${svg}</g></g>` +
      num(topX, topY, 22, r.n, r.color) +
      num(M + 34, first - name.size * 0.36, 34, r.n, r.color) +
      name.lines.map((l, i) => text(M + 92, first + i * lead, l, display(name.size, 700))).join("") +
      where.lines.map((l, i) => text(M, below + (i + 1) * step, l, display(where.size, 600))).join("") +
      (fa ? text(M, below + where.lines.length * step + 66, `FA ${fa}`, body(42)) : "")
  );
}

function frontCard(routes, sectors, headline) {
  const { svg, tops } = wall(headline);
  const view = place([WALL_VIEW.x, WALL_VIEW.y, WALL_VIEW.w, WALL_VIEW.h], { x: 520, y: 150, w: 616, h: 450 });
  const first = hung(118);
  return card(
    topoStyle(view.s),
    runningHead("Front Face", "londo.me") +
      `<g class="topo" transform="${view.transform}">${svg}</g>` +
      headline.map((r, i) => num(...view.at(tops[i]), 19, r.n, r.color)).join("") +
      text(M - 4, first, "London C.", display(118, 700)) +
      text(M, first + 62, "Londopy", display(46, 600, INK_2)) +
      text(M, first + 146, `${plural(routes.length, "route")} in ${plural(sectors.length, "sector")}.`, body(42))
  );
}

// the preview for a route by name, or for "default", as PNG
export async function preview(slug) {
  const { routes, sectors, headline } = await getGuide();
  const r = routes.find((x) => x.name === slug);
  const svg = r ? routeCard(r) : frontCard(routes, sectors, headline);
  return new Resvg(svg, opts()).render().asPng();
}
