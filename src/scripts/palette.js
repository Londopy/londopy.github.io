// The command palette's behaviour, for either theme. The theme supplies the
// markup (root starts hidden), renderItem(item, { active, hits }) returning
// the element for one result, and optionally onStatus({ loading, query, count })
// for its loading, empty and count text. This owns the search, selection,
// keys, focus and the combobox/listbox wiring. `hits` are the indices of
// [...item.title] that matched, for highlighting; item.path already carries
// the prefix. It opens on "/", Ctrl/Cmd-K and any [data-palette-open] click,
// and [data-palette-close] inside root closes it.

import { PAGES } from "../data/pages.js";

const ORDER = { page: 0, project: 1, domain: 2, post: 3 };
const BOOST = { page: 0.6, project: 0.5, domain: 0.2, post: 0.1 };

// one lowercase character per code point, accents dropped, so "resume" finds the page
const fold = (s) => [...s].map((c) => c.normalize("NFD")[0].toLowerCase());

const typing = (t) => t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);

// subsequence match on the title: consecutive and word-start hits score higher
function fuzzy(q, text) {
  const t = fold(text);
  const hits = [];
  let score = 0;
  let from = 0;
  for (const ch of q) {
    const i = t.indexOf(ch, from);
    if (i < 0) return null;
    score += i === hits[hits.length - 1] + 1 ? 3 : 1;
    if (i === 0 || " -_./:".includes(t[i - 1])) score += 2;
    hits.push(i);
    from = i + 1;
  }
  // letters strewn across a long title ("rope" in "Pre-hospital ... medicine")
  // aren't a match anyone meant
  if (hits[hits.length - 1] - hits[0] > q.length * 3 + 2) return null;
  const joined = t.join("");
  const qs = q.join("");
  if (joined.startsWith(qs)) score += 6;
  else if (joined.includes(qs)) score += 3;
  return { score: score - hits[0] * 0.05 - (t.length - q.length) * 0.01, hits };
}

function rank(items, query) {
  const q = fold(query.trim());
  if (!q.length) {
    return [...items].sort((a, b) => ORDER[a.kind] - ORDER[b.kind]).map((item) => ({ item, hits: [] }));
  }
  const qs = q.join("");
  const out = [];
  for (const item of items) {
    const t = fuzzy(q, item.title);
    let score = t ? t.score * 2 : -Infinity;
    for (const k of item.keywords) {
      const kf = fold(k).join("");
      if (kf.startsWith(qs)) score = Math.max(score, 8 + qs.length);
      else if (qs.length > 2 && kf.includes(qs)) score = Math.max(score, 4 + qs.length);
    }
    if (score === -Infinity && qs.length > 2 && fold(item.subtitle).join("").includes(qs)) score = 1 + qs.length * 0.5;
    if (score > -Infinity) out.push({ item, score: score + BOOST[item.kind], hits: t ? t.hits : [] });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, 40);
}

export function createPalette({ root, input, list, renderItem, onStatus, prefix = "", keywords = () => [] }) {
  let items = [];
  let loading = null;
  let results = [];
  let active = 0;
  let opener = null;

  list.id ||= "palette-list";
  list.setAttribute("role", "listbox");
  input.setAttribute("role", "combobox");
  input.setAttribute("aria-controls", list.id);
  input.setAttribute("aria-autocomplete", "list");
  input.setAttribute("aria-expanded", "false");

  // there's no blog or API under a theme's prefix
  const local = (path) => (prefix && !/^\/(blog|api)\//.test(path) ? prefix + path : path);

  function load() {
    loading ??= fetch("/api/v1/search.json", { signal: AbortSignal.timeout(8000) })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((j) => j.data)
      // without the index, the main pages still work
      .catch(() => PAGES.map((p) => ({ kind: "page", ...p })))
      .then((all) => {
        items = all.map((item) => ({ ...item, keywords: [...(item.keywords ?? []), ...keywords(item)], path: local(item.path) }));
      });
    return loading;
  }

  function render() {
    list.replaceChildren(
      ...results.map((r, i) => {
        const el = renderItem(r.item, { active: i === active, hits: r.hits });
        el.id = `${list.id}-${i}`;
        el.setAttribute("role", "option");
        el.setAttribute("aria-selected", String(i === active));
        return el;
      })
    );
    if (results.length) input.setAttribute("aria-activedescendant", `${list.id}-${active}`);
    else input.removeAttribute("aria-activedescendant");
  }

  function update() {
    results = rank(items, input.value);
    active = 0;
    render();
    list.scrollTop = 0;
    onStatus?.({ loading: false, query: input.value.trim(), count: results.length });
  }

  function move(delta) {
    if (!results.length) return;
    active = (active + delta + results.length) % results.length;
    render();
    list.children[active].scrollIntoView({ block: "nearest" });
  }

  // a new tab keeps the palette open, to open a few in a row
  function go(item, newTab) {
    if (newTab) {
      window.open(item.path, "_blank", "noopener");
      return;
    }
    close(false);
    location.href = item.path;
  }

  function open() {
    if (!root.hidden) return;
    opener = document.activeElement;
    root.hidden = false;
    input.setAttribute("aria-expanded", "true");
    input.value = "";
    input.focus();
    results = [];
    render();
    onStatus?.({ loading: true, query: "", count: 0 });
    load().then(() => {
      if (!root.hidden) update();
    });
  }

  function close(restoreFocus = true) {
    if (root.hidden) return;
    root.hidden = true;
    input.setAttribute("aria-expanded", "false");
    if (restoreFocus) opener?.focus();
  }

  const optionAt = (e) => [...list.children].indexOf(e.target.closest('[role="option"]'));

  input.addEventListener("input", update);
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      move(e.key === "ArrowDown" ? 1 : -1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (results[active]) go(results[active].item, e.ctrlKey || e.metaKey);
    }
  });

  list.addEventListener("mousemove", (e) => {
    const i = optionAt(e);
    if (i >= 0 && i !== active) {
      active = i;
      render();
    }
  });

  list.addEventListener("click", (e) => {
    const i = optionAt(e);
    if (i < 0) return;
    e.preventDefault();
    go(results[i].item, e.ctrlKey || e.metaKey);
  });

  root.addEventListener("click", (e) => {
    if (e.target.closest("[data-palette-close]")) close();
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest("[data-palette-open]")) return;
    e.preventDefault();
    open();
  });

  // capture phase, so while the palette is open the page never sees its Esc
  document.addEventListener(
    "keydown",
    (e) => {
      if ((e.key === "k" || e.key === "K") && (e.ctrlKey || e.metaKey) && !e.altKey) {
        e.preventDefault();
        if (root.hidden) open();
        else close();
      } else if (root.hidden) {
        if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey && !typing(e.target)) {
          e.preventDefault();
          open();
        }
      } else if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        close();
      } else if (e.key === "Tab") {
        // focus stays in the palette
        e.preventDefault();
        input.focus();
      }
    },
    true
  );

  return { open, close };
}
