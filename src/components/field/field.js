import { bandOf, pattern, drawBand } from "./band.js";

const still = matchMedia("(prefers-reduced-motion: reduce)");
// a hairline is one canvas pixel, so the canvas has to match the screen
const ratio = () => Math.min(3, devicePixelRatio || 1);

// ink and paper where el sits; an .inv block swaps them
function inks(el) {
  const cs = getComputedStyle(el);
  return [cs.getPropertyValue("--fg").trim(), cs.getPropertyValue("--bg").trim()];
}

// paint now, and again on resize and whenever the frame inverts
function keepPainted(els, paint) {
  let raf = 0;
  const soon = () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(paint);
  };
  const ro = new ResizeObserver(soon);
  for (const el of els) ro.observe(el);
  document.addEventListener("framechange", paint);
  paint();
}

// one band on its own canvas: the headliner rows and the project page
export function paintCodes(canvases, opts) {
  const codes = [...canvases].map((cv) => ({ cv, pat: pattern(bandOf(cv)) }));
  keepPainted(
    codes.map((x) => x.cv),
    () => {
      const dpr = ratio();
      for (const { cv, pat } of codes) {
        const r = cv.getBoundingClientRect();
        const W = Math.round(r.width * dpr);
        const H = Math.round(r.height * dpr);
        if (!W || !H) continue;
        cv.width = W;
        cv.height = H;
        const c = cv.getContext("2d");
        const [fg, bg] = inks(cv);
        c.fillStyle = bg;
        c.fillRect(0, 0, W, H);
        drawBand(c, pat, 0, 0, W, H, dpr, fg, bg, opts);
      }
    }
  );
}

const ago = (d) => (d === 0 ? "today" : d === 1 ? "yesterday" : `${d} days ago`);

function listed(v) {
  const xs = v ? v.split("|") : [];
  return xs.length ? `${xs.length}: ${xs.join(", ")}` : "none";
}

// The field of every project: one band per repo, grouped by domain, under a
// sine that drifts only while the pointer is in the field. Hovering or
// focusing a band inverts it and fills the readout; the readout's own text,
// the key, comes back when the pointer leaves.
export function initField(fieldEl, readoutEl) {
  const cv = fieldEl.querySelector("canvas");
  const nav = fieldEl.querySelector(".bands");
  const links = [...nav.querySelectorAll(".band")];
  const pats = links.map((a) => pattern(bandOf(a)));
  const groupOf = links.map((a) => Number(a.dataset.g));
  const off = document.createElement("canvas");
  const F = { dpr: 1, W: 0, H: 0, top: 0, base: 0, bands: [], hover: -1, phase: 0.9, raf: 0, last: 0, drawn: 0, inside: false };

  const parts = Object.fromEntries([...readoutEl.querySelectorAll("[data-ro]")].map((el) => [el.dataset.ro, el]));
  const key = Object.fromEntries(Object.entries(parts).map(([k, el]) => [k, el.textContent]));

  function size() {
    const r = fieldEl.getBoundingClientRect();
    const dpr = ratio();
    const W = Math.max(1, Math.round(r.width * dpr));
    const H = Math.max(1, Math.round(r.height * dpr));
    cv.width = off.width = W;
    cv.height = off.height = H;
    Object.assign(F, { dpr, W, H, top: Math.round(6 * dpr), base: H - Math.round(16 * dpr), thin: r.width < 560 });
    const gap = Math.round((r.width >= 900 ? 12 : r.width >= 560 ? 6 : 3) * dpr);
    const bw = (W - gap * groupOf[groupOf.length - 1]) / links.length;
    F.bands = links.map((_, i) => {
      const x = i * bw + groupOf[i] * gap;
      return [Math.round(x), Math.round(x + bw)];
    });
    links.forEach((a, i) => {
      const [x0, x1] = F.bands[i];
      a.style.left = `${x0 / dpr}px`;
      a.style.width = `${(x1 - x0) / dpr}px`;
    });
    paintOff();
  }

  function paintOff() {
    const c = off.getContext("2d");
    const [fg, bg] = inks(fieldEl);
    const { W, H, top, base, dpr } = F;
    c.fillStyle = bg;
    c.fillRect(0, 0, W, H);
    F.bands.forEach(([a, b], i) => drawBand(c, pats[i], a, top, b - a, base - top, dpr, fg, bg, { thin: F.thin }));
    c.fillStyle = fg;
    const px = Math.max(1, Math.round(dpr));
    const y = base + Math.round(4 * dpr);
    c.fillRect(0, y, W, px);
    F.bands.forEach(([a, b], i) => {
      if (i === 0 || groupOf[i] !== groupOf[i - 1]) c.fillRect(a, y, px, Math.round(10 * dpr));
      c.fillRect(Math.round((a + b) / 2), y, px, Math.round(4 * dpr));
    });
  }

  function draw() {
    const c = cv.getContext("2d");
    const { W, top, base, dpr } = F;
    c.globalCompositeOperation = "source-over";
    c.drawImage(off, 0, 0);
    // difference with white inverts whatever is underneath, in either frame
    c.globalCompositeOperation = "difference";
    c.fillStyle = c.strokeStyle = "#fff";
    if (F.hover >= 0) {
      const [a, b] = F.bands[F.hover];
      c.fillRect(a, 0, b - a, base);
    }
    const mid = top + (base - top) * 0.52;
    const amp = (base - top) * 0.3;
    const k = (Math.PI * 5) / W;
    c.lineWidth = Math.max(1, 1.25 * dpr);
    c.beginPath();
    for (let x = 0; x <= W; x += 2) {
      const y = mid + amp * Math.sin(x * k + F.phase);
      if (x) c.lineTo(x, y);
      else c.moveTo(x, y);
    }
    c.stroke();
    c.globalCompositeOperation = "source-over";
  }

  function frame(t) {
    F.raf = 0;
    if (F.last) F.phase += (t - F.last) * 0.0004;
    F.last = t;
    // a slow wave gains nothing from more than 30 frames a second
    if (t - F.drawn > 32) {
      F.drawn = t;
      draw();
    }
    loop();
  }

  function loop() {
    if (!F.inside || still.matches || document.hidden) {
      F.last = 0;
      return;
    }
    F.raf ||= requestAnimationFrame(frame);
  }

  function show(i) {
    const d = links[i]?.dataset;
    const v = d
      ? {
          t: d.name,
          stars: d.stars,
          langs: listed(d.langs),
          push: d.pushed ? `${d.pushed}, ${ago(Number(d.days))}` : "unknown",
          tags: listed(d.tags),
          dom: d.domain,
        }
      : key;
    for (const k in parts) parts[k].textContent = v[k];
    readoutEl.classList.toggle("on", !!d);
    readoutEl.classList.remove("in");
    if (!still.matches) {
      // restart the sharpen animation
      void readoutEl.offsetWidth;
      readoutEl.classList.add("in");
    }
  }

  function setHover(i) {
    if (i === F.hover) return;
    F.hover = i;
    draw();
    show(i);
  }

  nav.addEventListener("pointerover", (e) => {
    const i = links.indexOf(e.target);
    if (i >= 0) setHover(i);
  });
  nav.addEventListener("pointerleave", () => setHover(links.indexOf(document.activeElement)));
  nav.addEventListener("focusin", (e) => {
    const i = links.indexOf(e.target);
    links.forEach((a, j) => (a.tabIndex = j === i ? 0 : -1));
    setHover(i);
  });
  nav.addEventListener("focusout", (e) => {
    if (!nav.contains(e.relatedTarget) && !nav.matches(":hover")) setHover(-1);
  });
  nav.addEventListener("keydown", (e) => {
    const i = links.indexOf(document.activeElement);
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: links.length - 1 }[e.key];
    if (to == null || i < 0) return;
    e.preventDefault();
    links[(to + links.length) % links.length].focus();
  });

  fieldEl.addEventListener("pointerenter", (e) => {
    if (e.pointerType === "touch") return;
    F.inside = true;
    loop();
  });
  fieldEl.addEventListener("pointerleave", () => {
    F.inside = false;
  });
  document.addEventListener("visibilitychange", loop);

  keepPainted([fieldEl], () => {
    size();
    draw();
  });
}
