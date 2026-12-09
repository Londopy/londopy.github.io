// The resume's "generate" show, client half: types out the resume.nx program
// from lib/resume-show.js, "runs" it against the live API (real fetches, real
// numbers in the log, the built ones when offline), then hands over to the
// resume. The theme owns every element and all the styling. Progress lives
// on <html data-resume>: "locked" (set by resume-lock.js, inlined before the
// resume, on the first visit of a session), "generating", then "rendering"
// for printMs while the theme's print-in plays, removed when done.
//
// Inside root: [data-resume-go] starts it, [data-resume-skip] skips it (so
// does Esc), [data-resume-idle] shows between runs and [data-resume-run]
// during one, the program types into [data-resume-code] (spans .nx-k|s|n|e|c),
// the log fills [data-resume-log] (spans .pr|ok|warn|spin|dim|caret),
// [data-resume-title] (optional) names the file and [data-resume-live]
// announces start and finish. Outside root, all optional: `again` is unhidden
// and replays it, `status` gets the build time, `heading` (tabindex="-1")
// gets focus at the end, and onDone({ skipped }) runs last.

import { escapeHtml } from "../lib/ansi.js";

const SPIN = "⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏";

// typed against the clock, not the frame rate: the whole program takes this
// long at 30, 60 or 144 Hz, and still finishes in a background tab (timers
// keep running there; animation frames don't)
const TYPE_MS = 1500;

// Nexium, highlighted: comments, strings, keywords, numbers, and .enum
// literals (a dot that doesn't follow a name, so `api.get` isn't one)
const TOKENS = /(\/\/[^\n]*)|("[^"\n]*"?)|\b(import|fn|let|var|for|in|if|try|return|artifact)\b|\b(\d+)\b|((?<![\w)\]])\.[a-z_]+)\b/g;

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

function nx(src) {
  let out = "";
  let last = 0;
  for (const m of src.matchAll(TOKENS)) {
    const cls = m[1] ? "c" : m[2] ? "s" : m[3] ? "k" : m[4] ? "n" : "e";
    out += escapeHtml(src.slice(last, m.index)) + `<span class="nx-${cls}">${escapeHtml(m[0])}</span>`;
    last = m.index + m[0].length;
  }
  return out + escapeHtml(src.slice(last));
}

const getJSON = (url) =>
  fetch(url, { cache: "no-cache", signal: AbortSignal.timeout(2500) }).then((r) =>
    r.ok ? r.json() : Promise.reject(r.status)
  );

// the fetches start at once and run while the code types
function steps(f) {
  const job = (p, offline) => p.catch(() => `offline, using the built copy (${offline})`);
  return [
    {
      label: "GET /api/v1/profile.json",
      job: job(getJSON("/api/v1/profile.json").then((j) => `200  ${j.data.name}`), f.name),
    },
    {
      label: "GET /api/v1/projects.json",
      job: job(
        getJSON("/api/v1/projects.json").then((j) => `200  ${plural(j.meta.count, "project")}, picked ${f.picked}`),
        plural(f.projects, "project")
      ),
    },
    {
      label: "GET /api/v1/pulls.json",
      job: job(
        getJSON("/api/v1/pulls.json").then(
          (j) => `200  ${j.meta.count} PRs, ${j.data.filter((p) => p.state === "merged").length} merged`
        ),
        `${f.pulls} PRs, ${f.merged} merged`
      ),
    },
    {
      label: "GET /api/v1/awards.json",
      job: job(getJSON("/api/v1/awards.json").then((j) => `200  ${plural(j.meta.count, "award")}`), plural(f.awards, "award")),
    },
    { label: "effects", job: Promise.resolve("render() proven !panics") },
    { label: "layout", job: Promise.resolve("US Letter, 1 page") },
  ];
}

export function initResumeShow({ root, code, fallback, again, status, heading, printMs = 1050, onDone }) {
  const html = document.documentElement;
  const part = (name) => root.querySelector(`[data-resume-${name}]`);
  const idle = part("idle");
  const runBox = part("run");
  const codeEl = part("code");
  const logEl = part("log");
  const title = part("title");
  const live = part("live");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  let token = 0; // bumped by every run and skip, so a stale run stops where it is
  let lines = [];

  const paint = () => (logEl.innerHTML = lines.join("\n"));
  const setTitle = (text) => title && (title.textContent = text);
  const setStatus = (text) => status && (status.textContent = text);

  async function typeCode(t) {
    if (reduce) {
      codeEl.innerHTML = nx(code);
      return;
    }
    const start = performance.now();
    for (;;) {
      if (t !== token) return;
      const n = Math.min(code.length, Math.ceil(((performance.now() - start) / TYPE_MS) * code.length));
      codeEl.innerHTML = nx(code.slice(0, n)) + (n < code.length ? '<span class="caret">▌</span>' : "");
      if (n >= code.length) return;
      await wait(16);
    }
  }

  async function logStep(t, step) {
    // phones: no dot leaders, and the result goes on its own line
    const narrow = logEl.clientWidth < 480;
    const dots = narrow ? "" : " " + ".".repeat(Math.max(3, 29 - step.label.length)) + " ";
    const sep = narrow ? "\n      " : "";
    const at = lines.push("") - 1;
    let result = null;
    step.job.then((r) => (result = r));
    const started = performance.now();
    for (let k = 0; (result === null || performance.now() - started < (reduce ? 0 : 130)) && t === token; k++) {
      lines[at] = `  <span class="spin">${SPIN[k % SPIN.length]}</span> ${escapeHtml(step.label)}<span class="dim">${dots}</span>`;
      paint();
      await wait(60);
    }
    if (t !== token) return;
    const offline = result.startsWith("offline");
    lines[at] =
      `  <span class="${offline ? "warn" : "ok"}">${offline ? "!" : "✓"}</span> ${escapeHtml(step.label)}` +
      `<span class="dim">${dots}</span>${sep}${escapeHtml(result)}`;
    paint();
  }

  function finish(started) {
    html.removeAttribute("data-resume");
    try {
      sessionStorage.setItem("resume-built", "1");
    } catch {
      // no storage: the show comes back on every visit
    }
    setStatus(started ? `✓ built in ${((performance.now() - started) / 1000).toFixed(1)}s` : "✓ built");
    live.textContent = "Résumé ready.";
    idle.hidden = false;
    runBox.hidden = true;
    heading?.focus({ preventScroll: true });
    onDone?.({ skipped: !started });
  }

  async function run() {
    const t = ++token;
    const started = performance.now();
    html.dataset.resume = "generating";
    idle.hidden = true;
    runBox.hidden = false;
    setTitle("~/resume/resume.nx");
    codeEl.textContent = "";
    lines = [];
    paint();
    setStatus("");
    live.textContent = "Generating the résumé.";
    window.scrollTo({ top: 0 });

    const list = steps(fallback);
    await typeCode(t);
    if (t !== token) return;

    setTitle("~/resume · nx run");
    lines.push(`<span class="pr">$</span> nx run resume.nx`);
    paint();
    await wait(reduce ? 0 : 220);
    for (const step of list) {
      await logStep(t, step);
      if (t !== token) return;
    }
    lines.push(`  <span class="ok">✓</span> resume.pdf <span class="dim">· 1 page · printing…</span>`);
    paint();
    await wait(reduce ? 0 : 420);
    if (t !== token) return;

    // show the resume and give the theme's print-in its time
    html.dataset.resume = "rendering";
    window.scrollTo({ top: 0 });
    setStatus("printing…");
    await wait(reduce ? 0 : printMs);
    if (t !== token) return;
    finish(started);
  }

  function skip() {
    token++;
    finish();
  }

  root.addEventListener("click", (e) => {
    if (e.target.closest("[data-resume-go]")) run();
    else if (e.target.closest("[data-resume-skip]")) skip();
  });
  if (again) {
    again.hidden = false;
    again.addEventListener("click", run);
  }
  document.addEventListener("keydown", (e) => {
    const state = html.dataset.resume;
    // an Esc something else already handled (an open palette) isn't a skip
    if (e.key === "Escape" && !e.defaultPrevented && (state === "generating" || state === "rendering")) skip();
  });
}
