import { pace, targetDate, plans, milestone } from "./forecast.js";
import assert from "node:assert/strict";
const now = new Date(2026, 0, 1, 12);
const state = { words: {}, days: {} };
const day = "2026-1-1";
const quotas = plans.map((m) => pace(state, 2000, day, m, now).quota);
assert.deepEqual(quotas, [2, 3, 6, 13, 31, 58]);
assert.equal(targetDate(2, new Date(2026, 11, 31)).getDate(), 28);
state.plan = { months: 12, start: +now };
state.words[0] = { right: 1, first: day, due: +now };
state.words[1] = { right: 0, due: +now };
state.days[day] = [0];
const p = pace(state, 2000, day, 12, now);
assert.equal(p.fresh, 5);
assert.equal(p.total, 7);
assert.deepEqual(p.reviews, [1]);
assert.equal(
  pace(state, 2000, day, 12, new Date(2026, 5, 1)).end.getTime(),
  p.end.getTime(),
);
assert.equal(pace(state, 2000, day, 12, new Date(2027, 5, 1)).behind, true);
assert.equal(milestone(state).count, 1);
for (let i = 0; i < 10; i++) state.words[i] = { right: 1 };
assert.equal(milestone(state).last, 10);
assert.equal(milestone(state).next, 25);
const practice = {
  days: { [day]: [0, 1, 2, 3, 4, 4] },
  words: {
    0: { first: day, due: now.getTime() + 1 },
    1: { first: day, due: now.getTime() + 1 },
    2: { first: day, due: now.getTime() + 1 },
    3: { first: "2025-12-01", level: 5, due: now.getTime() + 1 },
    4: { first: "2025-12-01", due: now.getTime() + 1 },
    5: { first: "2025-12-01", due: now.getTime() - 1 },
  },
};
const slow = pace(practice, 2000, day, 36, now);
assert.equal(slow.studied, 6);
assert.equal(slow.mastered, 1);
assert.equal(slow.learned, 3);
assert.equal(slow.reviewed, 2);
assert.equal(slow.completed, 2);
assert.equal(slow.extra, 1);
assert.equal(slow.pending, 1);
const faster = pace(practice, 2000, day, 2, now);
assert.equal(faster.studied, slow.studied);
assert.equal(faster.completed, 3);
assert.equal(faster.extra, 0);
assert.equal(faster.pending, faster.quota - 3 + 1);
