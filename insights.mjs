import { shiftDate, scheduledOn, checkin } from "./model.mjs";
export const monday = (k) =>
  shiftDate(k, -((new Date(k + "T12:00:00").getDay() + 6) % 7));
export const themes = ["Sunrise", "Forest", "Midnight"];
export const causes = [
  "Phone",
  "Social media",
  "Noise",
  "Interruption",
  "Wandering attention",
  "Other",
];
export const unit = (t) =>
  t.unit ?? (["exercises", "puzzles", "words"][t.id] || "");
const obj = (x) => !!x && Object.getPrototypeOf(x) === Object.prototype;
const int = (v, n) => Number.isInteger(v) && v >= 0 && v <= n;
const date = (k) =>
  typeof k === "string" && /^\d{4}-\d\d-\d\d$/.test(k) && shiftDate(k, 0) === k;
const note = (x) => typeof x === "string" && x.length <= 2000;
export function validV2(x, today) {
  const fields = [
    "trigger",
    "belief",
    "reframe",
    "courage",
    "win",
    "next",
    "reason",
    "goal0",
    "goal1",
    "goal2",
    "close0",
    "close1",
    "close2",
  ];
  const map = (v, fn) =>
    v === undefined ||
    (obj(v) &&
      Object.entries(v).every(
        ([k, a]) => date(k) && k <= today && obj(a) && fn(k, a),
      ));
  const ids = new Set(
    Object.values(x.plans)
      .flat()
      .map((t) => t.id),
  );
  if (
    (x.theme !== undefined && !themes.includes(x.theme)) ||
    (x.motion !== undefined && typeof x.motion !== "boolean") ||
    (x.compact !== undefined && typeof x.compact !== "boolean")
  )
    return false;
  for (const t of Object.values(x.plans).flat())
    if (
      (t.unit !== undefined && (!note(t.unit) || t.unit.length > 32)) ||
      (t.goal !== undefined && !int(t.goal, 1e9))
    )
      return false;
  for (const l of Object.values(x.logs).flatMap(Object.values))
    if (
      (l.actual !== undefined && !int(l.actual, 1440)) ||
      (l.output !== undefined && !int(l.output, 1e9)) ||
      (l.unit !== undefined && (!note(l.unit) || l.unit.length > 32))
    )
      return false;
  return (
    map(
      x.journal,
      (k, a) =>
        k >= x.first &&
        Object.entries(a).every(([f, v]) => {
          if (fields.includes(f)) return note(v);
          if (["mood", "energy", "drive"].includes(f))
            return int(v, 5) && v > 0;
          if (["gentle", "brave"].includes(f)) return typeof v === "boolean";
          if (f === "breaks")
            return (
              Array.isArray(v) &&
              v.every(
                (b) =>
                  obj(b) &&
                  causes.includes(b.cause) &&
                  int(b.min, 1440) &&
                  b.min > 0 &&
                  note(b.detail) &&
                  (!b.id || ids.has(b.id) || /^[a-f0-9-]{1,40}$/.test(b.id)),
              )
            );
          if (f === "people")
            return (
              Array.isArray(v) &&
              v.every(
                (p) =>
                  obj(p) &&
                  note(p.name) &&
                  note(p.action) &&
                  (!p.due || date(p.due)) &&
                  typeof p.done === "boolean" &&
                  ["Connection", "Service"].includes(p.kind),
              )
            );
          return false;
        }),
    ) &&
    map(
      x.reviews,
      (k, a) =>
        k === monday(k) &&
        k >= monday(x.first) &&
        Object.entries(a).every(
          ([f, v]) => ["keep", "adjust", "priority"].includes(f) && note(v),
        ),
    )
  );
}
export function correlation(pairs) {
  if (pairs.length < 5) return null;
  const mean = (i) => pairs.reduce((n, p) => n + p[i], 0) / pairs.length;
  const a = mean(0),
    b = mean(1);
  let xy = 0,
    xx = 0,
    yy = 0;
  for (const [x, y] of pairs) {
    xy += (x - a) * (y - b);
    xx += (x - a) ** 2;
    yy += (y - b) ** 2;
  }
  return xx && yy ? xy / Math.sqrt(xx * yy) : null;
}
export function report(db, end, n = 28, id = "") {
  const rows = [],
    tasks = new Map(),
    modes = [0, 0, 0],
    lost = new Map(),
    pairs = [],
    previous = new Map(),
    outputs = new Map();
  let attempts = 0,
    restarts = 0,
    run = 0,
    best = 0,
    measured = 0,
    events = 0,
    services = 0,
    contacts = 0;
  const start = shiftDate(end, 1 - n);
  for (let i = 0; i < n; i++) {
    const k = shiftDate(start, i),
      j = db.journal?.[k] || {},
      row = { k, total: 0, done: 0, plan: 0, time: 0, lost: 0 };
    for (const t of scheduledOn(db, k)) {
      tasks.set(t.id, t.name);
      if (id && id !== t.id) continue;
      row.total++;
      row.plan += t.mins[1];
      const l = checkin(db, k, t.id);
      if (previous.get(t.id) === false) {
        attempts++;
        if (l) restarts++;
      }
      previous.set(t.id, !!l);
      if (!l) continue;
      row.done++;
      modes[l.mode]++;
      if (l.actual != null) {
        row.time += l.actual;
        measured++;
      }
      if (l.output != null) {
        const u = l.unit || unit(t) || "units";
        outputs.set(u, (outputs.get(u) || 0) + l.output);
      }
    }
    if (row.total) {
      run = row.done ? run + 1 : 0;
      best = Math.max(run, best);
      if (j.mood) pairs.push([j.mood, row.done / row.total]);
    }
    for (const b of j.breaks || [])
      if (!id || b.id === id) {
        events++;
        row.lost += b.min;
        lost.set(b.cause, (lost.get(b.cause) || 0) + b.min);
      }
    for (const p of j.people || [])
      p.kind === "Service" ? services++ : contacts++;
    rows.push(row);
  }
  const sum = (f) => rows.reduce((a, b) => a + b[f], 0);
  return {
    rows,
    tasks,
    modes,
    attempts,
    restarts,
    best,
    measured,
    events,
    services,
    contacts,
    outputs,
    causes: [...lost].sort((a, b) => b[1] - a[1]),
    r: correlation(pairs),
    samples: pairs.length,
    plan: sum("plan"),
    time: sum("time"),
    lost: sum("lost"),
    done: sum("done"),
    total: sum("total"),
  };
}
export function forecast(db, t, k) {
  const u = unit(t);
  if (!t.goal || !u) return "";
  let all = 0,
    recent = 0;
  for (const [date, logs] of Object.entries(db.logs)) {
    const l = logs[t.id];
    if (date > k || !l?.output || l.unit !== u) continue;
    all += l.output;
    if (date > shiftDate(k, -28)) recent += l.output;
  }
  const days = Math.min(
    28,
    1 + Math.round((Date.parse(k) - Date.parse(db.first)) / 86400000),
  );
  return (
    all +
    " / " +
    t.goal +
    " " +
    u +
    " · " +
    (all >= t.goal
      ? "Goal reached"
      : recent && days >= 7
        ? "About " +
          Math.ceil(((t.goal - all) * days) / recent) +
          " days left at recent pace"
        : "Estimate needs a week of history and recent output")
  );
}
