import { fnv, rng } from "./band.js";
import { escapeHtml } from "../../lib/ansi.js";
import data from "../../data/projects.json";

// Black bars over a few words of body text, picked paragraph by paragraph from
// a hash of its text, so every build bars the same ones. Only plain lowercase
// words qualify, which rules out names, handles, numbers and contact details;
// text inside links, code, bold and headings is never touched.

const NAMES = new Set(data.projects.map((p) => p.name.toLowerCase()));
// a bar over one of these reads as a typo, not a redaction
const SMALL = new Set("their there these those where which while about after other every would could".split(" "));
const CLEAR = new Set(["a", "code", "pre", "kbd", "strong", "b", "em", "h1", "h2", "h3", "h4", "time"]);
const WORD = /^([("]?)([a-z]{5,})([,.;:!?)"]*)$/;

function bars(html, min) {
  const parts = html.split(/(<[^>]*>)/);
  const r = rng(fnv(parts.filter((_, i) => i % 2 === 0).join("").replace(/\s+/g, " ").trim()));
  const spots = [];
  let depth = 0;
  parts.forEach((part, i) => {
    if (i % 2) {
      const tag = part.match(/^<(\/?)([a-z][a-z0-9]*)/i);
      if (tag && CLEAR.has(tag[2].toLowerCase())) depth += tag[1] ? -1 : 1;
      return;
    }
    if (depth) return;
    const words = part.split(/(\s+)/);
    words.forEach((w, j) => {
      const m = j % 2 ? null : w.match(WORD);
      if (m && !SMALL.has(m[2]) && !NAMES.has(m[2])) spots.push({ i, j, pre: m[1], word: m[2], post: m[3] });
    });
    parts[i] = words;
  });

  // one bar to a stretch of the text, so they spread out instead of bunching
  const n = Math.min(3, spots.length, Math.max(min, Math.floor(spots.length / 16 + r() * 0.8)));
  const picks = [];
  for (let s = 0; s < n; s++) {
    const k = Math.floor(((s + r()) * spots.length) / n);
    if (!picks.length || k >= picks[picks.length - 1] + 3) picks.push(k);
  }
  for (const k of picks) {
    const a = spots[k];
    const b = spots[k + 1];
    const words = parts[a.i];
    // now and then the bar runs on over the next word
    if (b && b.i === a.i && b.j === a.j + 2 && !a.post && !b.pre && r() < 0.4) {
      words[a.j] = `${a.pre}<span class="rd">${a.word} ${b.word}</span>${b.post}`;
      words[a.j + 1] = words[b.j] = "";
    } else {
      words[a.j] = `${a.pre}<span class="rd">${a.word}</span>${a.post}`;
    }
  }
  return parts.map((p) => (Array.isArray(p) ? p.join("") : p)).join("");
}

// min: at least this many bars in each paragraph, for a line that should show one
export const redactHtml = (html, min = 0) =>
  String(html)
    .split(/(?<=<\/(?:p|li)>)/)
    .map((block) => bars(block, min))
    .join("");

export const redact = (text, min = 0) => redactHtml(escapeHtml(text), min);
