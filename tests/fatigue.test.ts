import assert from "node:assert/strict";
import { fatigue, breakMs, needsChoice } from "../src/fatigue.ts";
import type { Observation } from "../src/history.ts";
import type { Deck } from "../src/model.ts";
const deck: Deck = [
  ["a", "short", 0, 0],
  ["abcdef", "long", 0, 0],
];
const now = +new Date(2027, 0, 8, 17); // Friday
const day = 86400000;
function samples(n: number, end: number, ms = 30000, ok = 1): Observation[] {
  return Array.from({ length: n }, (_, i) => [
    end - (n - i - 1) * ms,
    0,
    "read",
    ok,
    0,
    -1,
    0,
    ms,
  ]);
}
const report = (rows: Observation[], lesson = 0) =>
  fatigue(rows, deck, lesson, now);
assert.equal(report([]).limit, 10);
// Lesson and session can independently change the recommendation.
assert.equal(report(samples(9, now)).limit, 10);
assert.equal(report(samples(9, now), 9).limit, 6);
assert.equal(report(samples(20, now)).limit, 6);
assert.equal(report(samples(30, now), 10).limit, 4);
const morning = samples(90, now - breakMs);
const priorDays = samples(400, now - day);
assert.equal(report(morning).session.count, 0);
assert.equal(report(morning).today.count, 90);
assert.equal(report(morning).limit, 10);
assert.equal(report(priorDays).limit, 10);
assert.equal(report([...priorDays, ...morning]).limit, 6);
assert.equal(
  report([...samples(400, now - 5 * day), ...morning]).week.count,
  90,
);
assert.equal(
  report([...priorDays, ...samples(90, now - day * 2)]).today.count,
  0,
);
// A run of slower, less accurate responses matters more than a single miss.
const fast = samples(8, now - 30000, 1000);
assert.equal(report([...fast, ...samples(1, now, 3000, 0)], 9).limit, 10);
const decline = report([...fast, ...samples(8, now, 3000, 0)], 8);
assert.ok(decline.lesson.slowing && decline.lesson.slipping);
assert.equal(decline.limit, 4);
const mixed = [...fast, ...samples(8, now, 2000)];
for (const [i, row] of mixed.entries()) {
  row[2] = "type";
  row[1] = Number(i >= 8);
}
assert.equal(report(mixed, 8).lesson.slowing, false);
for (const row of mixed.slice(8)) row[2] = "listen";
assert.equal(report(mixed, 8).lesson.slowing, false);

// Equal elapsed time, different effort. Do not inflate the actual clock.
const written = samples(14, now);
const chosen = report(written);
for (const row of written) row[2] = "type";
const typed = report(written);
assert.equal(chosen.limit, 10);
assert.equal(typed.limit, 6);
for (const k of ["session", "today", "week"] as const) {
  assert.equal(typed[k].active, chosen[k].active);
  assert.ok(typed[k].strain > chosen[k].strain);
}
for (const row of written) row[2] = "context";
assert.equal(report(written).limit, 6);
assert(needsChoice(written, 0, now));
assert(!needsChoice(written.slice(-1), 0, now));
assert(needsChoice(written.slice(-1), 1, now));
assert(!needsChoice(written, 2, now + breakMs));
written.at(-1)![2] = "read";
assert(!needsChoice(written, 1, now));
assert(needsChoice(written, 2, now));
