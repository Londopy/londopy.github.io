import { getSnapshot, languagesOf, pipOf, clusterOf } from "../../lib/api.js";

const DAY = 864e5;

export const ymd = (iso) => (iso ? iso.slice(0, 10) : "");
// the day of the latest push to anything in the field, "" when none is known
export const lastEntry = (projects) => ymd(projects.reduce((a, p) => (p.pushed && p.pushed > a ? p.pushed : a), ""));
export const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function awardText(a) {
  const medal = a.medal[0].toUpperCase() + a.medal.slice(1);
  return `${a.place} (${medal})${a.track ? `, ${a.track} track` : ""}, ${a.event}`;
}

function linksOf(p) {
  const demo = p.demo?.includes("pypi.org") ? "PyPI" : p.demo?.includes("itch.io") ? "itch.io" : "demo";
  return [
    { label: "repo", url: p.repo },
    ...(p.demo ? [{ label: demo, url: p.demo }] : []),
    ...(p.docsUrl ? [{ label: "docs", url: p.docsUrl }] : []),
    ...(p.links ?? []),
    ...(p.award?.url ? [{ label: "closing ceremony", url: p.award.url }] : []),
  ];
}

// days are counted to the build, which reruns every night
function reading(p, built) {
  const pip = pipOf(p);
  return {
    ...p,
    langs: languagesOf(p),
    tags: p.tags ?? [],
    stars: p.stars ?? 0,
    clusterTitle: clusterOf(p.cluster).title,
    days: p.pushed ? Math.max(0, Math.floor((Date.parse(built) - Date.parse(p.pushed)) / DAY)) : null,
    install: pip ? { kind: "install", cmd: `pip install ${pip}` } : { kind: "source", cmd: `git clone ${p.repo}` },
    links: linksOf(p),
  };
}

// every project in field order (domain by domain, as projects.json lists
// them), and the featured ones in the order projects.json gives them
export async function getField() {
  const s = await getSnapshot();
  const projects = s.clusters
    .flatMap((c) => s.projects.filter((p) => p.cluster === c.id))
    .map((p) => reading(p, s.generated));
  const featured = s.projects.filter((p) => p.featured).map((p) => projects.find((q) => q.name === p.name));
  return { ...s, projects, featured };
}

// what a canvas needs to draw a project's band (see band.js)
export const bandData = (p) => ({
  "data-name": p.name,
  "data-stars": p.stars,
  "data-langs": p.langs.join("|"),
  "data-tags": p.tags.join("|"),
  "data-days": p.days ?? "",
});
