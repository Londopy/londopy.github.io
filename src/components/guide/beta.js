// A route's beta: the steps of the climb, ground to top. The start is the
// first ascent (the repo's creation) with the tagline's first sentence; the
// moves are releases, or tags when there are none; the crux and a second crux
// are `beta` in projects.json if it's there, else the first paragraph of a
// write-up section; the top out is the latest release, else the last push,
// with how to try it. Nothing is made up: a route with no history and no
// write-up is a start and a top out.

import { projectDocs } from "../../data/projectDocs.js";
import { historyOf } from "../../lib/releases.js";
import { htmlToText } from "../../lib/text.js";
import { firstSentence } from "./routes.js";

const MOVES = 5;

// the write-up sections a crux comes from, best first
const CRUX_FROM = [["why it's hard"], ["how it works", "how it's built"], ["how it's tested", "status"]];

const plain = (html) => htmlToText(html).replace(/\s+/g, " ").trim();
const key = (heading) => heading.replace(/[\u2018\u2019]/g, "'").toLowerCase();

// a section's first paragraph, or first list item when it opens with a list,
// minus a last sentence that only introduces a list ("The stack:")
function lead(body) {
  const [, , html] = body.match(/<(p|li)>([\s\S]*?)<\/\1>/);
  return plain(html).replace(/(?<=[.!?]) [^.!?]*:$/, "").replace(/:$/, ".");
}

// [{ text, from }], from naming the write-up section (null when set by hand)
function cruxesOf(p) {
  if (p.beta) return [p.beta.crux, p.beta.crux2].filter(Boolean).map((text) => ({ text, from: null }));
  const html = projectDocs[p.name];
  if (!html) return [];
  const sections = html
    .split("<h2>")
    .slice(1)
    .map((part) => {
      const [head, body] = part.split("</h2>");
      return { head: plain(head), body };
    })
    .filter((s) => /<(p|li)>/.test(s.body));
  return CRUX_FROM.flatMap((heads) => sections.filter((s) => heads.includes(key(s.head))))
    .slice(0, 2)
    .map((s) => ({ text: lead(s.body), from: s.head }));
}

// 0 for a new major version (x.0.0), 1 for a minor one, 2 for a patch or a
// tag that isn't a version
function rank(tag) {
  const m = tag.match(/(\d+)\.(\d+)(?:\.(\d+))?/);
  if (!m) return 2;
  return Number(m[3] ?? 0) ? 2 : Number(m[2]) ? 1 : 0;
}

// n items spread evenly through a list
const spread = (list, n) => Array.from({ length: n }, (_, i) => list[Math.round(((i + 0.5) * list.length) / n - 0.5)]);

// up to MOVES of the releases before the latest, oldest first: the first one,
// then new major versions, then minor ones, then patches
function pick(earlier) {
  if (earlier.length <= MOVES) return earlier;
  const [first, ...rest] = earlier;
  const out = [first];
  for (const r of [0, 1, 2]) {
    const pool = rest.filter((x) => rank(x.tag) === r);
    out.push(...spread(pool, Math.min(pool.length, MOVES - out.length)));
  }
  return out.sort((a, b) => earlier.indexOf(a) - earlier.indexOf(b));
}

// what a release's name says beyond its tag and the project's own name:
// "Nexium v1.5.0 - Everest: Base Camp" on v1.5.0 says "Everest: Base Camp";
// "Latest Release" and "statusmith v0.4.0" say nothing
function extra(name, tag, project) {
  const at = name.indexOf(tag.replace(/^v/i, ""));
  const rest = (at >= 0 ? name.slice(at) : name)
    .replace(new RegExp(project.replace(/[-_ ]+/g, "[-_ ]+"), "i"), "")
    .replace(/\bv\d+(\.\d+)*\b|\b\d+(\.\d+)+\b/gi, "")
    .replace(/\s*[\u2013\u2014]\s*/g, ", ")
    .replace(/^[\s,:.-]+|[\s,:.-]+$/g, "");
  return /[a-z]/i.test(rest) && !/^((latest|initial) )?release$/i.test(rest) ? rest : "";
}

const release = (r, project) => ({ tag: r.tag, name: extra(r.name, r.tag, project), url: r.url, date: r.date });

/**
 * @param {import("./routes.js").Route} r
 */
export async function betaOf(r) {
  const p = r.p;
  const history = await historyOf(p.repo);
  const list = history?.list ?? [];
  const latest = list.at(-1);
  const moves = pick(list.slice(0, -1));
  const cruxes = cruxesOf(p);
  const steps = [
    { kind: "start", date: p.created, text: firstSentence(p.tagline) },
    ...moves.map((m) => ({ kind: "move", ...release(m, p.name) })),
    ...cruxes.map((c, i) => ({ kind: i ? "crux2" : "crux", text: c.text })),
    {
      kind: "top",
      ...(latest ? release(latest, p.name) : { date: p.pushed }),
      cmd: r.pip ? `pip install ${r.pip}` : null,
      demo: !r.pip && p.demo ? p.demo : null,
    },
  ];
  return {
    steps,
    // null when GitHub couldn't be asked during the build
    history: history && { kind: history.kind, total: history.total, shown: moves.length + (latest ? 1 : 0) },
    cruxFrom: cruxes.map((c) => c.from),
  };
}
