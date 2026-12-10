// This visit, as the visitor's own browser saw it. Kept in sessionStorage,
// so it ends with the tab and never leaves the browser.

export const clock = (t) => new Date(t).toTimeString().slice(0, 8);

// when the first field page of this visit was opened
export function openedAt() {
  try {
    let t = Number(sessionStorage.getItem("field-opened"));
    if (!t) sessionStorage.setItem("field-opened", String((t = Date.now())));
    return t;
  } catch {
    // storage blocked: the visit can't be followed across pages, so this page's own time
    return Date.now();
  }
}
