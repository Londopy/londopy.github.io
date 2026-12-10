// The guidebook's one numbering of the projects, used by every page that shows
// a route number: the featured projects are routes 1 to 6 on the Front Face,
// then every other project sector by sector, in projects.json order.

import { getSnapshot, languagesOf, pipOf } from "../../lib/api.js";

export const COLORS = ["red", "blue", "yellow", "green", "orange", "ink"];
// what each line colour is called in words
/** @type {Record<string, string>} */
export const COLOR_NAMES = { red: "red", blue: "blue", yellow: "yellow", green: "green", orange: "orange", ink: "black" };

/** @typedef {Awaited<ReturnType<typeof getGuide>>} Guide */
/** @typedef {Guide["routes"][number]} Route */
/** @typedef {Guide["sectors"][number]} Sector */

let cache = null;

export async function getGuide() {
  if (cache) return cache;
  const s = await getSnapshot();
  const sectors = s.clusters.map((c, i) => ({ ...c, index: i, routes: [] }));
  const sectorOf = new Map(sectors.map((c) => [c.id, c]));
  const order = [
    ...s.projects.filter((p) => p.featured),
    ...sectors.flatMap((c) => s.projects.filter((p) => p.cluster === c.id && !p.featured)),
  ];
  const routes = order.map((p, i) => ({
    n: i + 1,
    p,
    name: p.name,
    href: `/projects/${p.name}/`,
    color: COLORS[i % COLORS.length],
    headline: Boolean(p.featured),
    sector: sectorOf.get(p.cluster),
    langs: languagesOf(p),
    tags: p.tags ?? [],
    pip: pipOf(p),
  }));
  for (const r of routes) r.sector.routes.push(r);
  cache = { s, routes, sectors, headline: routes.filter((r) => r.headline) };
  return cache;
}

export const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
export const fmtDate = (iso) => (iso ? day.format(new Date(iso)) : null);

// "FA 10 May 2026. Last push 3 Oct 2026." with whichever dates are known
export function datesOf(r) {
  const fa = fmtDate(r.p.created);
  const pushed = fmtDate(r.p.pushed);
  const parts = [fa && `FA ${fa}`, pushed && `Last push ${pushed}`].filter(Boolean);
  return parts.length ? `${parts.join(". ")}.` : "";
}

// "Front Face, route 4, in Fall Factor Crag" or "Route 12, in Compiler Cliffs"
export const whereOf = (r) => `${r.headline ? "Front Face, route" : "Route"} ${r.n}, in ${r.sector.crag}`;

// the tagline's first sentence, for short entries like those on the Front Face
export const firstSentence = (s) => s.split(/(?<=\.) /)[0];

// languages with how many routes use each, most used first
export function langCounts(routes) {
  const counts = new Map();
  for (const r of routes) for (const l of r.langs) counts.set(l, (counts.get(l) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

export function tagCounts(routes) {
  const counts = new Map();
  for (const r of routes) for (const t of r.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts].sort((a, b) => a[0].localeCompare(b[0]));
}

const medalName = (m) => m[0].toUpperCase() + m.slice(1);

// "3rd place (Bronze), Software Development track, Reverie Hacks 2026"
export const awardText = (a) =>
  `${a.place} (${medalName(a.medal)})${a.track ? `, ${a.track} track` : ""}, ${a.event}`;

// every outbound link of a route, labelled by where it goes
export function linksOf(p) {
  const out = [{ label: "repo", url: p.repo }];
  if (p.demo) {
    const label = p.demo.includes("pypi.org") ? "PyPI" : p.demo.includes("itch.io") ? "itch.io" : "demo";
    out.push({ label, url: p.demo });
  }
  if (p.docsUrl) out.push({ label: "docs", url: p.docsUrl });
  for (const l of p.links ?? []) out.push({ label: l.label, url: l.url });
  return out;
}

// the lookups the palette needs on the client: route name -> [number, colour,
// crag], and a sector's path (as the search index has it) -> its crag
export const paletteIndex = (routes, sectors) => ({
  routes: Object.fromEntries(routes.map((r) => [r.name, [r.n, r.color, r.sector.crag]])),
  sectors: Object.fromEntries(sectors.map((s) => [`/#${s.id}`, s.crag])),
});
