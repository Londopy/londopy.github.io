// The redacted dossier: a few words carry black bars (Redact.astro) that
// hover, focus or a tap lift, and the lift switches take the bars away,
// remembered.

const root = document.documentElement;

export function initRedaction(switches) {
  const bars = document.querySelectorAll(".rd");

  function sync() {
    const on = root.dataset.redact === "on";
    for (const s of switches) s.setAttribute("aria-pressed", String(!on));
    // each bar is a tab stop, so the keyboard can lift it the way hover does
    for (const b of bars) {
      if (on) b.tabIndex = 0;
      else b.removeAttribute("tabindex");
    }
  }

  function toggle() {
    const on = root.dataset.redact !== "on";
    root.dataset.redact = on ? "on" : "off";
    try {
      if (on) localStorage.removeItem("field-redact");
      else localStorage.setItem("field-redact", "off");
    } catch {
      // storage blocked: lifted for this visit only
    }
    sync();
  }

  for (const s of switches) s.addEventListener("click", toggle);
  // a tap has no hover, so it lifts the bar and leaves it lifted
  document.addEventListener("click", (e) => e.target.closest(".rd")?.classList.add("on"));
  sync();
}
