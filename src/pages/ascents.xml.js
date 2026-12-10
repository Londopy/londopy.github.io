// /ascents.xml: new ascents, an Atom feed of the latest releases across every
// route (a route's version tags stand in when it has no releases), newest
// first. It comes from the same history as each route's beta, so a repo
// GitHub couldn't be asked about during the build is missing until the next.

import { abs } from "../lib/api.js";
import { historyOf } from "../lib/releases.js";
import { getGuide, whereOf } from "../components/guide/routes.js";
import { release } from "../components/guide/beta.js";

const LATEST = 50;

// text for XML 1.0: escaped, and without the control characters it can't hold
const xml = (s) =>
  String(s)
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\uFFFE\uFFFF]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function entry({ r, kind, tag, name, url, at }) {
  const when = new Date(at).toISOString();
  const what = `${kind === "tag" ? "Tag" : "Release"} ${tag} of ${r.name}`;
  return `  <entry>
    <id>${xml(url)}</id>
    <title>${xml(`${r.name} ${tag}${name ? `, ${name}` : ""}`)}</title>
    <link rel="alternate" type="text/html" href="${xml(url)}"/>
    <link rel="related" type="text/html" href="${xml(abs(r.href))}"/>
    <published>${when}</published>
    <updated>${when}</updated>
    <summary>${xml(`${what}. ${whereOf(r)}.`)}</summary>
  </entry>
`;
}

export async function GET() {
  const { s, routes } = await getGuide();
  const ascents = [];
  for (const r of routes) {
    const history = await historyOf(r.p.repo);
    if (!history?.kind) continue;
    for (const item of history.list) {
      // a release with no readable date has no place in the order
      const at = Date.parse(item.date);
      if (!Number.isNaN(at)) ascents.push({ r, kind: history.kind, at, ...release(item, r.name) });
    }
  }
  const latest = ascents.sort((a, b) => b.at - a.at).slice(0, LATEST);
  const updated = new Date(latest[0]?.at ?? s.generated).toISOString();

  const body = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <id>${abs("/ascents.xml")}</id>
  <title>New ascents | London C.</title>
  <subtitle>The latest releases across every route in the guide, newest first.</subtitle>
  <link rel="self" type="application/atom+xml" href="${abs("/ascents.xml")}"/>
  <link rel="alternate" type="text/html" href="${abs("/routes/")}"/>
  <updated>${updated}</updated>
  <author>
    <name>London C.</name>
    <uri>${abs("/")}</uri>
  </author>
${latest.map(entry).join("")}</feed>
`;
  return new Response(body, { headers: { "Content-Type": "application/atom+xml; charset=utf-8" } });
}
