// Keep the legacy storage schema and use additive fields for v1.3.
export const VERSION = "1.3.0";
const localDate = (d) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
export const shiftDate = (k, n) => {
  const d = new Date(k + "T12:00:00");
  d.setDate(d.getDate() + n);
  return localDate(d);
};
const dayIndex = (k) => (new Date(k + "T12:00:00").getDay() + 6) % 7;
export const planOn = (db, k) =>
  db.plans[
    Object.keys(db.plans)
      .sort()
      .filter((x) => x <= k)
      .at(-1)
  ] || [];
export const scheduledOn = (db, k) =>
  planOn(db, k).filter((t) => t.days.includes(dayIndex(k)));
export const checkin = (db, k, id) => db.logs[k]?.[id];
export const standardAction = (t, mode) =>
  t.actions?.[mode]?.trim() ||
  (mode === 0
    ? "Start with a small part of: " + t.task
    : mode === 2
      ? "Complete the target and one useful extra step: " + t.task
      : t.task);
export const identityHints = [
  [
    "I am becoming a capable finance professional.",
    "Build the skills to transition into financial services.",
    "After breakfast",
    "Solve one practice question",
    "Complete and review a finance exercise",
    "Solve one additional problem and explain the answer",
  ],
  [
    "I am a disciplined and analytical chess player.",
    "Improve my decision-making and tactical awareness.",
    "After lunch",
    "Solve one tactic carefully",
    "Solve five tactics and review mistakes",
    "Revisit one missed tactic and explain the solution",
  ],
  [
    "I am a writer who practices consistently.",
    "Develop the craft to finish my book.",
    "After dinner",
    "Write or revise one paragraph",
    "Draft a scene with a clear conflict",
    "Polish one additional paragraph",
  ],
];
// Only look at the most recent scheduled occurrence of this particular routine.
// Rest days and newly created routines do not create missed sessions.
export function previousOccurrence(db, k, id) {
  const starts = Object.keys(db.plans)
    .filter((d) => d < k && db.plans[d].some((t) => t.id === id))
    .sort();
  if (!starts.length) return null;
  const first = starts[0];
  for (let d = shiftDate(k, -1); d >= first; d = shiftDate(d, -1)) {
    if (scheduledOn(db, d).some((t) => t.id === id)) return d;
  }
  return null;
}
export function recoveryFor(db, k, t) {
  const previous = previousOccurrence(db, k, t.id);
  return previous && !checkin(db, previous, t.id) && !checkin(db, k, t.id)
    ? previous
    : null;
}
export function makeCheckin(db, k, t, mode, evidence = "", recover = false) {
  const old = checkin(db, k, t.id);
  // Maintain one check-in per routine/day; never double count an upgrade.
  const previous = previousOccurrence(db, k, t.id);
  return {
    mode,
    min: t.mins[mode],
    ...(evidence.trim() ? { evidence: evidence.trim() } : {}),
    extraMinutes: mode === 2 ? Math.max(0, t.mins[2] - t.mins[1]) : 0,
    ...(old?.recoveredFrom
      ? { recoveredFrom: old.recoveredFrom }
      : recover && previous && !checkin(db, previous, t.id)
        ? { recoveredFrom: previous }
        : {}),
  };
}
export function metrics(db, k, id = null, days = 30) {
  let planned = 0,
    done = 0,
    extra = 0,
    extraMinutes = 0,
    recovered = 0;
  for (let d = k, i = 0; i < days && d >= db.first; i++, d = shiftDate(d, -1)) {
    for (const t of scheduledOn(db, d)) {
      if (id !== null && t.id !== id) continue;
      planned++;
      const l = checkin(db, d, t.id);
      if (!l) continue;
      done++;
      if (l.mode === 2) {
        extra++;
        extraMinutes += l.extraMinutes ?? Math.max(0, l.min - t.mins[1]);
      }
      if (l.recoveredFrom && !checkin(db, l.recoveredFrom, t.id)) recovered++;
    }
  }
  return {
    planned,
    done,
    extra,
    extraMinutes,
    recovered,
    rate: planned ? Math.round((done * 100) / planned) : 0,
  };
}
export function validateExtras(x) {
  const str = (v, max) =>
    v === undefined || (typeof v === "string" && v.length <= max);
  if (!str(x.vision, 2000)) return false;
  for (const a of Object.values(x.plans))
    for (const t of a) {
      if (!str(t.identity, 240) || !str(t.purpose, 400) || !str(t.cue, 180))
        return false;
      if (
        t.actions !== undefined &&
        (!Array.isArray(t.actions) ||
          t.actions.length !== 3 ||
          !t.actions.every((v) => typeof v === "string" && v.length <= 180))
      )
        return false;
    }
  for (const [d, logs] of Object.entries(x.logs))
    for (const l of Object.values(logs)) {
      if (
        !str(l.evidence, 500) ||
        (l.extraMinutes !== undefined &&
          (!Number.isInteger(l.extraMinutes) ||
            l.extraMinutes < 0 ||
            l.extraMinutes > l.min ||
            (l.mode !== 2 && l.extraMinutes !== 0)))
      )
        return false;
      if (
        l.recoveredFrom !== undefined &&
        (!/^\d{4}-\d\d-\d\d$/.test(l.recoveredFrom) ||
          l.recoveredFrom < x.first ||
          l.recoveredFrom >= d ||
          localDate(new Date(l.recoveredFrom + "T12:00:00")) !==
            l.recoveredFrom)
      )
        return false;
    }
  return true;
}
