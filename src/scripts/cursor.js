// Calls callback(event) with the latest pointermove at most once a frame, so
// a theme can draw its own cursor. Off for touch-first pointers and under
// prefers-reduced-motion. Returns a function that stops it.
export function trackPointer(callback) {
  if (!matchMedia("(pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return () => {};
  }
  let frame = 0;
  let last = null;
  const onMove = (e) => {
    // a touchscreen laptop has a fine pointer but still sends touches
    if (e.pointerType === "touch") return;
    last = e;
    frame ||= requestAnimationFrame(() => {
      frame = 0;
      callback(last);
    });
  };
  addEventListener("pointermove", onMove, { passive: true });
  return () => {
    removeEventListener("pointermove", onMove);
    cancelAnimationFrame(frame);
  };
}
