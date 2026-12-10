// The point a fraction u of the way along a polyline [[x, y], ...], by length.
// A route page's markers are placed with it at build time, and its camera
// follows the same line with it in the browser.
export function along(pts, u) {
  const run = [0];
  for (let i = 1; i < pts.length; i++) run.push(run[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const d = u * run[run.length - 1];
  let i = 1;
  while (i < run.length - 1 && run[i] < d) i++;
  const t = Math.min(1, Math.max(0, (d - run[i - 1]) / (run[i] - run[i - 1])));
  return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t];
}
