// The resume's "generate" show, build-time half: the resume.nx program it
// types out (Nexium, filled in from the real data) and the built numbers its
// log shows when the live API can't be reached. The client half is
// src/scripts/resume-show.js.

import { profile } from "../data/profile.js";

// `picked` is how many projects the resume lists, `awards` how many awards it names
export function resumeShow(s, resume, picked, awards) {
  const school = resume.education[0];
  const code = [
    "// resume.nx: builds this page from the site's own API",
    "import site.api",
    "",
    "fn main() -> !void {",
    '    let me = try api.get("/api/v1/profile.json")',
    "    var page = Resume.new(me.name, .letter)",
    "",
    `    page.education("${school.school}", "${school.degree}")`,
    '    let projects = try api.get("/api/v1/projects.json")',
    `    for p in pick(projects, ${picked}) { page.project(p) }`,
    '    page.open_source(try api.get("/api/v1/pulls.json"))',
    '    page.awards(try api.get("/api/v1/awards.json"))',
    "    try page.render(.one_page)",
    "}",
    "",
    'artifact pdf { name = "resume" }',
  ].join("\n");
  return {
    code,
    fallback: {
      name: profile.name,
      projects: s.projects.length,
      picked,
      pulls: s.prStats.count,
      merged: s.prStats.merged,
      awards,
    },
  };
}
