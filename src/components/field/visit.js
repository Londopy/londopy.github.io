// This visit, as the visitor's own browser saw it. Kept in sessionStorage,
// so it ends with the tab and never leaves the browser.

const LOG = "field-log";
const MAX = 8;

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

function saved() {
  try {
    const log = JSON.parse(sessionStorage.getItem(LOG) || "[]");
    return Array.isArray(log) ? log : [];
  } catch {
    // blocked or unreadable storage: the log starts with this page
    return [];
  }
}

// a long path breaks after a slash rather than in the middle of a name
const path = (p) => p.split(/(?<=\/)/).flatMap((s, i) => (i ? [document.createElement("wbr"), s] : [s]));

function line({ t, open, lift, all }) {
  const li = document.createElement("li");
  const time = document.createElement("time");
  const what = document.createElement("span");
  time.textContent = clock(t);
  what.append(...(open ? ["opened ", ...path(open)] : [all ? `lifted all ${all}` : `lifted "${lift}"`]));
  li.append(time, what);
  return li;
}

// The access log: the pages opened in this visit and the bars lifted on
// them (the "lifted" event from lift.js), the last MAX of them, and the
// screen size. Nothing else is recorded.
export function initLog(box) {
  const list = box.querySelector("ol");
  let log = saved();

  function add(entry) {
    log = [...log, { t: Date.now(), ...entry }].slice(-MAX);
    try {
      sessionStorage.setItem(LOG, JSON.stringify(log));
    } catch {
      // storage blocked: the entry lasts as long as this page
    }
    list.replaceChildren(...log.map(line));
  }

  add({ open: location.pathname });
  document.addEventListener("lifted", (e) => add(typeof e.detail === "number" ? { all: e.detail } : { lift: e.detail }));
  box.querySelector("[data-screen]").textContent = `screen ${screen.width} x ${screen.height}`;
  box.hidden = false;
}
