// The gate on a visitor's first field page. Field.astro inlines this right
// after the gate's <dialog> (import with ?raw), so the page behind is inert
// before any of it paints; the head script has already set html[data-gate]
// if this visit gets the gate.
(() => {
  const root = document.documentElement;
  if (!("gate" in root.dataset)) return;
  const gate = document.getElementById("gate");
  const look = gate.querySelector("[data-look]");
  const away = gate.querySelector("[data-away]");

  function remember() {
    try {
      localStorage.setItem("field-gate", "1");
    } catch {
      // storage full or blocked since the head script read it: it shows again next time
    }
  }

  function pass() {
    if (!("gate" in root.dataset)) return;
    remember();
    delete root.dataset.gate;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) gate.close();
    else
      gate
        .animate({ opacity: [1, 0] }, { duration: 260, easing: "cubic-bezier(.16, 1, .3, 1)", fill: "forwards" })
        .finished.then(() => gate.close());
  }

  // Tab and shift-tab go round the two choices, and the page's own keys
  // (/ and ctrl-k open the palette) don't act behind the gate
  function keys(e) {
    if (e.key === "Tab") {
      const [first, next] = e.shiftKey ? [away, look] : [look, away];
      e.preventDefault();
      (document.activeElement === first ? next : first).focus();
    } else if (e.key === "/" || ((e.key === "k" || e.key === "K") && (e.ctrlKey || e.metaKey))) {
      e.preventDefault();
      e.stopPropagation();
    }
  }

  look.addEventListener("click", pass);
  away.addEventListener("click", remember);
  // Esc closes the dialog on its own, and counts as looking anyway
  gate.addEventListener("close", () => {
    remember();
    delete root.dataset.gate;
    removeEventListener("keydown", keys, true);
  });
  addEventListener("keydown", keys, true);
  gate.showModal();
})();
