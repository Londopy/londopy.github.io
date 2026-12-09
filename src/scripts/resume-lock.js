// Inline it before the resume (import lock from "../scripts/resume-lock.js?raw",
// then <script is:inline set:html={lock} />) so a locked resume never flashes.
(() => {
  if (/bot|crawl|spider|slurp|lighthouse|headless/i.test(navigator.userAgent)) return;
  try {
    if (sessionStorage.getItem("resume-built")) return;
  } catch {
    // no storage: show it every time
  }
  document.documentElement.dataset.resume = "locked";
})();
