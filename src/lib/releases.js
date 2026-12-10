// Build-time fetch of each repo's releases, or of its tags when it has no
// releases, for the moves on a route's page. One call per repo (a tag also
// needs one for its commit's date), each memoized for the build. Offline or
// rate-limited, a repo's history is unknown (null), which the pages say
// rather than claiming it has none.

const TIMEOUT_MS = 8000;
// a tag carries no date, and each one costs a call for its commit's
const TAG_DATES = 12;

const cache = new Map();
// set once GitHub can't be reached or rate-limits us, to stop asking
let down = false;

async function get(path) {
  if (down) return null;
  const headers = { "User-Agent": "londo.me", Accept: "application/vnd.github+json" };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  try {
    const res = await fetch(`https://api.github.com${path}`, { headers, signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (res.status === 403 || res.status === 429) down = true;
    return res.ok ? await res.json() : null;
  } catch (e) {
    // offline, DNS or a reset connection (TypeError), or a slow API
    if (!(e instanceof TypeError) && e?.name !== "TimeoutError") throw e;
    down = true;
    return null;
  }
}

const byDate = (a, b) => (a.date ?? "").localeCompare(b.date ?? "");

async function releases(repo) {
  const list = await get(`/repos/${repo}/releases?per_page=100`);
  if (!list) return null;
  return list
    .filter((r) => !r.draft && !r.prerelease)
    .map((r) => ({ tag: r.tag_name, name: r.name ?? "", date: r.published_at ?? r.created_at, url: r.html_url }))
    .sort(byDate);
}

// the first TAG_DATES tags in GitHub's order (highest version first), and how
// many there are
async function tags(repo) {
  const list = await get(`/repos/${repo}/tags?per_page=100`);
  if (!list) return null;
  const out = [];
  for (const t of list.slice(0, TAG_DATES)) {
    const commit = await get(`/repos/${repo}/commits/${t.commit.sha}`);
    if (!commit) return null;
    out.push({
      tag: t.name,
      name: "",
      date: commit.commit.committer?.date ?? commit.commit.author?.date ?? null,
      url: `https://github.com/${repo}/tree/${encodeURIComponent(t.name)}`,
    });
  }
  return { list: out.sort(byDate), total: list.length };
}

// { kind: "release" | "tag" | null, list, total } with the list oldest first
// and kind null when the repo has neither; null when GitHub couldn't say
async function load(repo) {
  const rel = await releases(repo);
  if (rel === null) return null;
  if (rel.length) return { kind: "release", list: rel, total: rel.length };
  const tagged = await tags(repo);
  if (tagged === null) return null;
  return { kind: tagged.total ? "tag" : null, ...tagged };
}

// repoUrl: https://github.com/<owner>/<name>
export function historyOf(repoUrl) {
  const repo = new URL(repoUrl).pathname.slice(1).replace(/\/+$/, "");
  if (!cache.has(repo)) cache.set(repo, load(repo));
  return cache.get(repo);
}
