import test from "node:test";
import assert from "node:assert/strict";
import {
  report,
  monday,
  validV2,
  forecast,
  correlation,
} from "../insights.mjs";
const k = "2026-12-21",
  first = "2026-12-14";
const t = {
  id: "0",
  unit: "lessons",
  goal: 12,
  name: "Course",
  mins: [5, 30, 45],
  days: [0, 1, 2, 3, 4],
};
const db = {
  first,
  plans: { [first]: [t] },
  logs: {
    [first]: { 0: { mode: 1, min: 30 } },
    [k]: { 0: { mode: 0, min: 5, actual: 4, output: 3, unit: "lessons" } },
  },
  journal: {
    [k]: { mood: 2, breaks: [{ cause: "Noise", min: 5, id: "0", detail: "" }] },
  },
};
test("planned, measured and output totals stay independent", () => {
  const r = report(db, k, 8);
  assert.deepEqual(
    [
      r.total,
      r.done,
      r.plan,
      r.time,
      r.measured,
      r.outputs.get("lessons"),
      r.lost,
    ],
    [6, 2, 180, 4, 1, 3, 5],
  );
  assert.deepEqual(r.modes, [1, 1, 0]);
});
test("scheduled recovery ignores weekend and earlier dates", () => {
  const r = report(db, k, 8);
  assert.equal(r.restarts, 1);
  assert.equal(r.attempts, 4);
  assert.equal(report(db, k, 1).attempts, 0);
});
test("filter excludes unrelated time and interruptions", () => {
  const r = report(db, k, 7, "1");
  assert.equal(r.time + r.lost + r.total, 0);
});
test("mood needs sufficient varied observations", () => {
  assert.equal(correlation([[1, 1]]), null);
  assert.equal(correlation(Array(5).fill([1, 1])), null);
  assert.equal(correlation([1, 2, 3, 4, 5].map((x) => [x, 6 - x])), -1);
});
test("weekly key crosses calendar years", () =>
  assert.equal(monday("2027-01-01"), "2026-12-28"));
test("estimates use comparable output units only", () => {
  assert.match(forecast(db, t, k), /24 days/);
  assert.match(forecast(db, { ...t, unit: "pages" }, k), /needs/);
});
test("reject malformed data before import", () => {
  assert.ok(validV2(db, k));
  for (const change of [
    { journal: { [k]: { mood: 6 } } },
    { reviews: { "2026-12-16": { keep: "test" } } },
    { logs: { [k]: { 0: { actual: -1 } } } },
    { theme: "unknown" },
  ])
    assert.equal(validV2({ ...db, ...change }, k), false);
});
