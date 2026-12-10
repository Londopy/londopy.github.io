import { escapeHtml } from "../../lib/ansi.js";

// Black bars over chosen words and phrases of a page. A page lists what it
// hides and every place one of them turns up in the text passed through here
// gets a bar, except inside links, code, bold, italics, headings and dates,
// which always show. A project page hides the names in its own text (namesIn).

const CLEAR = new Set(["a", "code", "pre", "kbd", "strong", "b", "em", "h1", "h2", "h3", "h4", "time"]);
// the most bars namesIn puts on a page
const MAX = 8;
// acronyms, units, bearings, days and names too common to be worth hiding
const STOCK = new Set(
  [
    "api cli gui tui ui ci json yaml xml pdf url http https html css sdk ide os ip tcp udp dns usb cpu gpu ram rgb",
    "qr gc ai id ca gps 3d mb gb kb ml ms hz ne nw se sw readme github windows linux macos",
    "monday tuesday wednesday thursday friday saturday sunday january february march april may june july",
    "august september october november december",
  ]
    .join(" ")
    .split(" ")
);
// small words a name can have inside it (Keep a Changelog)
const SMALL = /^(?:a|of|for|the)$/;

// fn(text, clear) for each run of text between tags, clear when it sits inside
// one of the tags above; what fn returns goes back in its place
function eachText(html, fn) {
  let depth = 0;
  return String(html)
    .split(/(<[^>]*>)/)
    .map((part, i) => {
      if (i % 2 === 0) return fn(part, depth > 0);
      const tag = part.match(/^<(\/?)([a-z][a-z0-9]*)/i);
      if (tag && CLEAR.has(tag[2].toLowerCase())) depth += tag[1] ? -1 : 1;
      return part;
    })
    .join("");
}

function pattern(hide) {
  const alts = [...hide]
    .sort((a, b) => b.length - a.length)
    .map((w) => escapeHtml(w).replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+"));
  return new RegExp(`(?<![\\w-])(?:${alts.join("|")})(?![\\w-])`, "g");
}

// hide: the words and phrases to bar, written as they read on the page
export function redactHtml(html, hide = []) {
  if (!hide.length) return String(html);
  // punctuation touching a bar goes in a wrapper with it, so no line starts on a lone comma
  const re = new RegExp(`(["'(\\u201c\\u2018]*)(${pattern(hide).source})([,.;:!?)"'\\u201d\\u2019\\u2026]*)`, "g");
  return eachText(html, (text, clear) =>
    clear
      ? text
      : text.replace(re, (_, pre, m, post) => {
          const bar = `<span class="rd">${m.replace(/\s+/g, " ")}</span>`;
          return pre || post ? `<span class="rd-w">${pre}${bar}${post}</span>` : bar;
        })
  );
}

export const redact = (text, hide) => redactHtml(escapeHtml(text), hide);

const SHAPE = /^[\p{L}\d]+(?:[-_.][\p{L}\d]+)*$/u;
// a capital or digit inside the word (PyO3, RK4, XIoT), or a capital at the
// start of one in mid-sentence (Zeek, Winlink)
const isName = (w, mid) =>
  w.length > 1 && SHAPE.test(w) && /\p{L}/u.test(w) && (/\p{Lu}/u.test(w.slice(1)) || /\d/.test(w) || (mid && /^\p{Lu}/u.test(w)));
const isNumber = (w) => /^\d+(?:\.\d+)*$/.test(w);
const norm = (s) => s.normalize("NFD").toLowerCase().replace(/[^a-z0-9]/g, "");
// in STOCK, or the plural of one (CAs)
const stock = (n) => STOCK.has(n) || STOCK.has(n.replace(/s$/, ""));
const count = (re, text) => text.match(re)?.length ?? 0;
// a word in any case, hyphenated into another or not
const anywhere = (w) => new RegExp(`(?<!\\w)${w.replace(/\./g, "\\.")}(?!\\w)`, "gi");

// runs of names in a stretch of plain text, each with any number after it
// (TLS 1.3) and the odd small word inside; a capital just inside a quote
// starts a name too ("Kick Them Out")
function phrases(text) {
  const out = [];
  let cur = null;
  let small = null;
  let mid = false;
  const close = () => {
    if (cur) out.push(cur.join(" "));
    cur = small = null;
  };
  for (const token of text.replace(/\//g, " / ").split(/\s+/)) {
    if (!token) continue;
    const [, pre, w, post] = token.match(/^(["'(]*)(.*?)([,.;:!?)"']*)$/);
    if (cur && !pre && !post && !small && SMALL.test(w)) small = w;
    else if (cur && !pre && (isName(w, true) || (!small && isNumber(w)))) {
      if (small) cur.push(small);
      cur.push(w);
      small = null;
    } else {
      close();
      if (isName(w, (mid && !pre) || pre.includes('"'))) cur = [w];
    }
    if (post) close();
    mid = !/[.!?:]/.test(post);
  }
  close();
  return out;
}

// The names in a project page's text (htmls), spread over it, for its bars.
// shown: what the page shows outside that text (its name, languages, tags
// and so on), as a bar over any of those would hide nothing.
export function namesIn(htmls, shown) {
  const seen = shown.map((s) => ({ all: norm(s), words: s.split(/[^\p{L}\d]+/u).map(norm) }));
  let plain = "";
  let clear = "";
  const found = [];
  for (const html of htmls)
    eachText(html, (text, inClear) => {
      if (inClear) clear += ` ${text}`;
      else {
        plain += ` ${text}`;
        found.push(...phrases(text));
      }
      return text;
    });
  const both = `${plain} ${clear}`;
  // shown already: a word of something shown, or most of it (allstarlink,
  // AllStar), or all of it as a plural (kiwisdr, KiwiSDRs)
  const known = (n) =>
    seen.some(
      ({ all, words }) =>
        words.includes(n) || (n.length > 3 && all.includes(n)) || (all.length > 2 && n.startsWith(all) && n.length - all.length < 2)
    );
  // the words of a name that a bar would hide: not stock, not shown, and not
  // a number (TLS 1.3 hides nothing where TLS shows)
  const telling = (p) => p.split(" ").filter((w) => !isNumber(w) && !SMALL.test(w) && !stock(norm(w)) && !known(norm(w)));
  const names = [...new Set(found)]
    .filter((p) => telling(p).length && !known(norm(p)))
    .map((p) => ({ p, n: count(pattern([p]), plain) }))
    // only where those words turn up nowhere but under its bars: not in another
    // case (gateway, Gateway), in a link, code or bold, or in a longer name
    .filter(({ p, n }) => telling(p).every((w) => count(anywhere(w), both) === n));
  const picks = [];
  let bars = 0;
  const step = Math.max(1, names.length / MAX);
  for (let k = 0; k < names.length; k += step) {
    const { p, n } = names[Math.floor(k)];
    if (bars + n <= MAX) {
      picks.push(p);
      bars += n;
    }
  }
  return picks;
}
