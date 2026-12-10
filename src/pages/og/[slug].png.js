// /og/<route name>.png for each route's page and /og/default.png for every
// other page: the link preview images, drawn at build time.

import data from "../../data/projects.json";
import { preview } from "../../components/guide/preview.js";

export function getStaticPaths() {
  return ["default", ...data.projects.map((p) => p.name)].map((slug) => ({ params: { slug } }));
}

export async function GET({ params }) {
  return new Response(await preview(params.slug), { headers: { "Content-Type": "image/png" } });
}
