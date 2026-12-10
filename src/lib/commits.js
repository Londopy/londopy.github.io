// Build-time fetch of the commits per day across @Londopy's public repos (forks
// left out) for the DAYS days up to a given day, from each repo's commit
// activity stats. GitHub works those out on demand and answers 202 until
// they're ready, so a repo gets a few tries before it counts as missing.
// Offline, rate-limited or with no stats back at all, the trace is unknown
// (null) and the page says so.

const TIMEOUT_MS = 8000;
const DAYS = 84;
const DAY_MS = 86400000;
// waits before asking again for the repos GitHub is still counting
const RETRY_MS = [3000, 6000];
// stats requests open at once; GitHub's secondary rate limit trips on bursts
const IN_FLIGHT = 10;

let cache = null;
// set once GitHub can't be reached or rate-limits us, to stop asking
let down = false;

async function get(path) {
  if (down) return null;
  const headers = { "User-Agent": "londo.me", Accept: "application/vnd.github+json" };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  try {
    const res = await fetch(`https://api.github.com${path}`, { headers, signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (res.status === 403 || res.status === 429) down = true;
    return { status: res.status, body: res.status === 200 ? await res.json() : null };
  } catch (e) {
    // offline, DNS or a reset connection (TypeError), a slow API, or a 200 that
    // isn't JSON (SyntaxError), say from a proxy's error page
    if (!(e instanceof TypeError || e instanceof SyntaxError) && e?.name !== "TimeoutError") throw e;
    down = true;
    return null;
  }
}

// replies in the order of paths, with at most IN_FLIGHT requests open at once
async function getAll(paths) {
  const replies = [];
  let next = 0;
  const worker = async () => {
    while (next < paths.length) {
      const i = next++;
      replies[i] = await get(paths[i]);
    }
  };
  await Promise.all(Array.from({ length: IN_FLIGHT }, worker));
  return replies;
}

const ymd = (t) => new Date(t).toISOString().slice(0, 10);

// public repos the account owns, forks left out, and the profile repo, whose
// commits are mostly automated readme updates
async function repos() {
  const out = [];
  for (let page = 1; ; page++) {
    const res = await get(`/users/Londopy/repos?per_page=100&type=owner&page=${page}`);
    if (res?.status !== 200 || !Array.isArray(res.body)) return null;
    out.push(...res.body.filter((r) => !r.fork && !r.private && r.name !== "Londopy"));
    if (res.body.length < 100) return out;
  }
}

// { days: [{ date, n }] oldest first, ending on the day last (YYYY-MM-DD, UTC)
// or on the build day without one, repos, missing } where missing counts the
// repos whose stats never came back
async function load(last) {
  const list = await repos();
  if (!list) return null;
  const end = Date.parse(last || ymd(Date.now()));
  const start = end - (DAYS - 1) * DAY_MS;
  // a repo last pushed before the window opened has no commits in it
  let waiting = list.filter((r) => Date.parse(r.pushed_at) >= start).map((r) => r.name);
  const asked = waiting.length;

  const counts = new Map();
  // weeks start on a Sunday, with a count for each of its days
  const add = (weeks) => {
    for (const w of weeks) {
      w.days.forEach((n, d) => {
        const date = ymd(w.week * 1000 + d * DAY_MS);
        counts.set(date, (counts.get(date) ?? 0) + n);
      });
    }
  };
  let missing = 0;
  for (const wait of [0, ...RETRY_MS]) {
    if (!waiting.length) break;
    await new Promise((done) => setTimeout(done, wait));
    const replies = await getAll(waiting.map((name) => `/repos/Londopy/${name}/stats/commit_activity`));
    const again = [];
    replies.forEach((res, i) => {
      if (res?.status === 202) again.push(waiting[i]);
      // a reply that isn't a list of weeks counts as missing rather than failing the build
      else if (res?.status === 200 && Array.isArray(res.body)) add(res.body);
      // 204 is an empty repo: nothing to add
      else if (res?.status !== 204) missing++;
    });
    waiting = again;
  }
  missing += waiting.length;
  if (asked && missing === asked) return null;

  const days = [];
  for (let t = start; t <= end; t += DAY_MS) days.push({ date: ymd(t), n: counts.get(ymd(t)) ?? 0 });
  return { days, repos: list.length, missing };
}

export function getCommits(last) {
  cache ??= load(last);
  return cache;
}
