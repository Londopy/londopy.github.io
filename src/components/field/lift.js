// The black bars over a few words of each page (redact.js puts them in, the
// field layout numbers them). Each bar becomes a button that lifts it, the
// words decoding out of scrambled glyphs, and the page remembers which bars
// are up. The lift switches lift or restore every bar on the page.

const KEY = "field-lifted";
// all in Martian Mono, so a decoding word keeps its width
const GLYPHS = "#%&@$/\\|=+<>?{}[]01";
const DECODE_MS = 520;
const still = matchMedia("(prefers-reduced-motion: reduce)");
const touch = matchMedia("(pointer: coarse)");
const page = location.pathname;

function stored() {
  try {
    const all = JSON.parse(localStorage.getItem(KEY));
    // null when nothing is stored yet; anything but a plain object is junk
    return all?.constructor === Object ? all : {};
  } catch {
    // blocked or unreadable storage: nothing lifted yet
    return {};
  }
}

function store(up) {
  const all = stored();
  if (up.size) all[page] = [...up].sort((a, b) => a - b);
  else delete all[page];
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // storage blocked or full: lifted for this page view only
  }
}

// The real words sit in a visually hidden copy while the glyphs settle, so a
// screen reader landing on the word never hears the scramble.
function decode(el, text) {
  const real = Object.assign(document.createElement("span"), { className: "vh", textContent: text });
  const shown = document.createElement("span");
  shown.setAttribute("aria-hidden", "true");
  el.replaceChildren(real, shown);
  const chars = [...text];
  // each letter settles at its own moment, roughly left to right
  const at = chars.map((_, i) => 0.3 + (0.7 * (i + Math.random())) / chars.length);
  const t0 = performance.now();
  const frame = (t) => {
    const p = Math.min(1, (t - t0) / DECODE_MS);
    shown.textContent = chars
      .map((c, i) => (c === " " || p >= at[i] ? c : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]))
      .join("");
    if (p < 1) requestAnimationFrame(frame);
    else el.textContent = text;
  };
  frame(t0);
}

// The "lifted" event carries the words, or how many bars there are when
// they all go up at once.
const lifted = (detail) => document.dispatchEvent(new CustomEvent("lifted", { detail }));

// count: the banner's "N of M lifted"; switches: the lift all buttons;
// say(text): a live announcement
export function initBars({ count, switches, say }) {
  const texts = new Map();
  const saved = stored()[page];
  const up = new Set(Array.isArray(saved) ? saved.filter(Number.isInteger) : []);

  function bar(i) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "rd";
    b.dataset.i = i;
    b.setAttribute("aria-label", `redacted ${i + 1} of ${texts.size}, lift`);
    b.textContent = texts.get(i);
    return b;
  }

  function lift(b) {
    const i = Number(b.dataset.i);
    const s = document.createElement("span");
    s.className = "rd up";
    s.dataset.i = i;
    s.textContent = texts.get(i);
    const focused = document.activeElement === b;
    b.replaceWith(s);
    // the keyboard keeps its place on the lifted words
    if (focused) {
      s.tabIndex = -1;
      s.focus({ preventScroll: true });
    }
    if (!still.matches) decode(s, texts.get(i));
    up.add(i);
  }

  function sync() {
    const m = texts.size;
    if (!m) count.textContent = "no redactions";
    else if (up.size) count.textContent = `${up.size} of ${m} lifted`;
    else {
      // until one is lifted the count says how, and on a narrow screen it drops "lifted" to fit
      const word = Object.assign(document.createElement("span"), { className: "ban-x", textContent: " lifted" });
      count.replaceChildren(`0 of ${m}`, word, `, ${touch.matches ? "tap" : "click"} a bar`);
    }
    count.classList.add("on");
    for (const s of switches) {
      s.hidden = !m;
      s.textContent = up.size < m ? "lift all" : "restore all";
    }
  }

  const found = [...document.querySelectorAll(".rd")];
  for (const el of found) texts.set(Number(el.dataset.i), el.textContent);
  for (const el of found) {
    const i = Number(el.dataset.i);
    if (up.has(i)) el.classList.add("up");
    else el.replaceWith(bar(i));
  }
  for (const i of up) if (!texts.has(i)) up.delete(i);

  document.addEventListener("click", (e) => {
    const b = e.target.closest("button.rd");
    if (!b) return;
    lift(b);
    store(up);
    sync();
    const text = texts.get(Number(b.dataset.i));
    say(text);
    lifted(text);
  });

  function all() {
    const down = [...document.querySelectorAll("button.rd")];
    if (down.length) {
      down.forEach(lift);
      say(`all ${texts.size} lifted`);
      lifted(texts.size);
    } else {
      for (const s of document.querySelectorAll(".rd.up")) s.replaceWith(bar(Number(s.dataset.i)));
      up.clear();
      say(`all ${texts.size} restored`);
    }
    store(up);
    sync();
  }
  for (const s of switches) s.addEventListener("click", all);
  sync();
}
