// The project index's behaviour, for either theme. The theme renders; this
// keeps the state, mirrors it in ?lang=&tag=&sort=, and calls
// onChange(state, { visibleCount, total, jump }) on start and after every
// change. `jump` is a cluster id to scroll to once re-rendered (else null),
// so a cluster's element should have that id, as #<cluster-id> links expect.
//
// Items are the project elements, with data-name, data-cluster, data-langs
// and data-tags (pipe-separated), data-stars and data-pushed; "domain" order
// keeps clusters in the order they first appear. Controls work anywhere on
// the page: [data-filter-lang], [data-filter-tag],
// [data-sort="domain|stars|updated|az"], [data-filter-clear],
// [data-jump-cluster], and [data-copy] (see wireCopy).

const SORTS = ["domain", "stars", "updated", "az"];

const listOf = (el, key) => (el.dataset[key] || "").split("|").filter(Boolean);
const valuesOf = (items, key) => [...new Set(items.flatMap((el) => listOf(el, key)))];
const num = (v) => parseFloat(v) || 0;

// the option equal to `value` ignoring case, or null
function pick(value, options) {
  const v = String(value ?? "").toLowerCase();
  return options.find((o) => o.toLowerCase() === v) ?? null;
}

export function createCatalog({ items, onChange }) {
  items = [...items];
  const langs = valuesOf(items, "langs");
  const tags = valuesOf(items, "tags");
  const clusters = valuesOf(items, "cluster");
  const query = new URLSearchParams(location.search);
  const state = {
    lang: pick(query.get("lang"), langs),
    tag: pick(query.get("tag"), tags),
    sort: pick(query.get("sort"), SORTS) ?? "domain",
  };

  const matches = (el) =>
    (!state.lang || listOf(el, "langs").includes(state.lang)) &&
    (!state.tag || listOf(el, "tags").includes(state.tag));

  function compare(a, b) {
    const x = a.dataset;
    const y = b.dataset;
    if (state.sort === "stars") return num(y.stars) - num(x.stars) || x.name.localeCompare(y.name);
    if (state.sort === "updated") return (y.pushed || "").localeCompare(x.pushed || "");
    if (state.sort === "az") return x.name.toLowerCase().localeCompare(y.name.toLowerCase());
    return clusters.indexOf(x.cluster) - clusters.indexOf(y.cluster);
  }

  // by name, so a project shown twice (featured and in its domain) counts once
  const count = (els) => new Set(els.map((el) => el.dataset.name)).size;

  function notify(jump) {
    onChange({ ...state }, { visibleCount: count(items.filter(matches)), total: count(items), jump });
  }

  // only a jump keeps a hash, so a reload doesn't undo the sort or filter
  function commit(jump = null) {
    const params = new URLSearchParams(location.search);
    const values = { lang: state.lang, tag: state.tag, sort: state.sort === "domain" ? null : state.sort };
    for (const [key, value] of Object.entries(values)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    const search = params.toString();
    history.replaceState(history.state, "", location.pathname + (search ? `?${search}` : "") + (jump ? `#${jump}` : ""));
    notify(jump);
  }

  // picking the active value again clears it
  function toggle(key, value, options) {
    const v = pick(value, options);
    if (!v) return;
    state[key] = state[key] === v ? null : v;
    commit();
  }

  function setSort(mode) {
    const m = pick(mode, SORTS);
    if (!m) return;
    state.sort = m;
    commit();
  }

  function clear() {
    state.lang = null;
    state.tag = null;
    commit();
  }

  function jumpToCluster(id) {
    const cluster = pick(id, clusters);
    if (!cluster) return null;
    state.sort = "domain";
    if (!items.some((el) => el.dataset.cluster === cluster && matches(el))) {
      state.lang = null;
      state.tag = null;
    }
    commit(cluster);
    return cluster;
  }

  const setLang = (v) => toggle("lang", v, langs);
  const setTag = (v) => toggle("tag", v, tags);

  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-filter-lang],[data-filter-tag],[data-sort],[data-filter-clear],[data-jump-cluster]");
    // a modified click on a link still opens it in a new tab or window
    if (!el || (el.closest("a[href]") && (e.ctrlKey || e.metaKey || e.shiftKey))) return;
    e.preventDefault();
    const d = el.dataset;
    if (d.filterLang !== undefined) setLang(d.filterLang);
    else if (d.filterTag !== undefined) setTag(d.filterTag);
    else if (d.sort !== undefined) setSort(d.sort);
    else if (d.jumpCluster !== undefined) jumpToCluster(d.jumpCluster);
    else clear();
  });
  addEventListener("hashchange", () => jumpToCluster(location.hash.slice(1)));
  wireCopy();

  // in a microtask, so onChange can already use the returned catalog; a
  // #<cluster-id> in the URL is a deep link and wins over ?sort=
  queueMicrotask(() => {
    if (!jumpToCluster(location.hash.slice(1))) notify(null);
  });

  return {
    get state() {
      return { ...state };
    },
    setLang,
    setTag,
    setSort,
    clear,
    matches,
    sorted: (elements) => [...elements].sort(compare),
    jumpToCluster,
  };
}

let copyWired = false;

// [data-copy] buttons copy their value. Success adds the "copied" class for
// 1.4 s and fires "copied"; without clipboard access the shown text is
// selected for a manual copy and the element fires "copy-failed" (both
// bubble). createCatalog calls this; pages without a catalog call it alone.
export function wireCopy() {
  if (copyWired) return;
  copyWired = true;
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-copy]");
    if (el) copy(el);
  });
}

function copy(el) {
  const text = el.dataset.copy || "";
  (navigator.clipboard?.writeText(text) ?? Promise.reject()).then(
    () => {
      el.classList.add("copied");
      setTimeout(() => el.classList.remove("copied"), 1400);
      el.dispatchEvent(new CustomEvent("copied", { bubbles: true }));
    },
    () => {
      const shown = [...el.querySelectorAll("*")].find((n) => n.textContent.trim() === text);
      getSelection().selectAllChildren(shown ?? el);
      el.dispatchEvent(new CustomEvent("copy-failed", { bubbles: true, detail: { text } }));
    }
  );
}
