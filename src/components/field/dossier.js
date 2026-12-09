// The redacted dossier. A blur lies over the page with a clear circle that
// follows the pointer, or the focused element when you move by keyboard. A
// few words carry black bars (Redact.astro) that hover, focus or a tap lift,
// and the lift switches take the blur and the bars away, remembered.

const root = document.documentElement;
const still = matchMedia("(prefers-reduced-motion: reduce)");

// where the circle starts: on the page's heading, if it's on screen
function home() {
  const h1 = document.querySelector("main h1");
  if (h1) {
    const range = document.createRange();
    range.selectNodeContents(h1);
    const r = range.getBoundingClientRect();
    if (r.height && r.bottom > 0 && r.top < innerHeight) return [r.left + r.width / 2, r.top + r.height / 2];
  }
  return [innerWidth / 2, innerHeight * 0.4];
}

export function initVeil(veil) {
  // a touch screen has nothing to follow; field.css blurs the barred words instead
  if (matchMedia("(pointer: coarse)").matches) return;
  let [x, y] = home();
  let [tx, ty] = [x, y];
  let prev = 0;
  let raf = 0;
  let anchor = null;

  function paint() {
    veil.style.setProperty("--x", `${x.toFixed(1)}px`);
    veil.style.setProperty("--y", `${y.toFixed(1)}px`);
  }

  function frame(t) {
    raf = 0;
    const dt = prev ? t - prev : 16;
    prev = t;
    // eases out, most of the way there in a tenth of a second
    const k = still.matches ? 1 : 1 - Math.exp(-dt / 50);
    x += (tx - x) * k;
    y += (ty - y) * k;
    if (Math.hypot(tx - x, ty - y) < 0.5) {
      [x, y] = [tx, ty];
      prev = 0;
    } else raf = requestAnimationFrame(frame);
    paint();
  }

  function aim(nx, ny) {
    [tx, ty] = [nx, ny];
    raf ||= requestAnimationFrame(frame);
  }

  // the circle widens to take in a large focused element, such as a whole form field
  function follow() {
    const r = anchor.getBoundingClientRect();
    veil.style.setProperty("--fit", `${Math.round(Math.hypot(r.width, r.height) / 2 + 14)}px`);
    aim(r.left + r.width / 2, r.top + r.height / 2);
  }

  addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType === "touch") return;
      anchor = null;
      veil.style.removeProperty("--fit");
      aim(e.clientX, e.clientY);
    },
    { passive: true }
  );
  document.addEventListener("focusin", (e) => {
    if (!e.target.matches(":focus-visible")) return;
    anchor = e.target;
    follow();
  });
  document.addEventListener("focusout", (e) => {
    if (e.target === anchor) anchor = null;
  });
  // typing brings the circle back to the field, wherever the pointer went
  document.addEventListener("input", (e) => {
    anchor = e.target;
    follow();
  });
  for (const type of ["scroll", "resize"]) addEventListener(type, () => anchor && follow(), { passive: true });
  paint();
  dropWhenSlow(veil);
}

// Without a GPU the blur is redrawn on the CPU for every frame of a scroll,
// which drags a software-rendered Chromium down to 15 to 30 fps. Under 25 fps
// (a battery saver's 30 fps cap doesn't count) the veil goes and the bars stay.
function dropWhenSlow(veil) {
  let busy = false;
  function sample() {
    if (busy || veil.hidden || root.dataset.redact !== "on" || getComputedStyle(veil).display === "none") return;
    busy = true;
    const gaps = [];
    let last = 0;
    requestAnimationFrame(function tick(t) {
      if (last) gaps.push(t - last);
      last = t;
      if (gaps.length < 30) {
        requestAnimationFrame(tick);
        return;
      }
      gaps.sort((a, b) => a - b);
      veil.hidden = gaps[15] > 40;
      busy = false;
    });
  }
  addEventListener("scroll", sample, { passive: true });
}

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
