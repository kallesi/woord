import type { Word, Progress } from "../src/model.ts";
const base: Word = { level: 0, due: 0, right: 0, count: 1 };
import {
  pace,
  targetDate,
  plans,
  milestone,
  forecast,
} from "../src/forecast.ts";
import assert from "node:assert/strict";
const now = new Date(2026, 0, 1, 12);
const state: Progress = { stars: [], words: {}, days: {} };
const day = "2026-1-1";
const quotas = plans.map((m) => pace(state, 2000, day, m, now).quota);
assert.deepEqual(quotas, [2, 3, 6, 13, 31, 58]);
assert.equal(targetDate(2, new Date(2026, 11, 31)).getDate(), 28);
state.plan = { months: 12, start: +now };
state.words[0] = { ...base, right: 1, first: day, due: +now };
state.words[1] = { ...base, right: 0, due: +now };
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
for (let i = 0; i < 10; i++) state.words[i] = { ...base, right: 1 };
assert.equal(milestone(state).last, 10);
assert.equal(milestone(state).next, 25);
const practice: Progress = {
  stars: [],
  days: { [day]: [0, 1, 2, 3, 4, 4] },
  words: {
    0: { ...base, first: day, due: now.getTime() + 1 },
    1: { ...base, first: day, due: now.getTime() + 1 },
    2: { ...base, first: day, due: now.getTime() + 1 },
    3: { ...base, first: "2025-12-01", level: 5, due: now.getTime() + 1 },
    4: { ...base, first: "2025-12-01", due: now.getTime() + 1 },
    5: { ...base, first: "2025-12-01", due: now.getTime() - 1 },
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
const fresh: Progress = { stars: [], days: {}, words: {} };
const six = pace(fresh, 2000, day, undefined, now);
assert.equal(six.months, 6);
assert.equal(six.quota, 13);
const firstForecast = forecast(fresh, six, now);
assert.equal(
  firstForecast.estimated!.getTime(),
  new Date(2026, 6, 1, 12).getTime(),
);
assert.equal(
  firstForecast.lastNew!.getTime(),
  new Date(2026, 5, 6, 12).getTime(),
);
assert.equal(firstForecast.nextMark, 1);
assert.deepEqual(firstForecast.nextDate, new Date(2026, 0, 26, 12));
const partial: Progress = {
  stars: [],
  words: {
    0: { ...base, level: 4, due: +now + 3 * 86400000 },
    1: { ...base, level: 3, due: +now + 4 * 86400000, reached: true },
    2: { ...base, level: 5 },
  },
  known: [3],
  days: {},
  plan: { months: 12, start: +now },
};
const current = pace(partial, 4, day, undefined, now);
assert.equal(current.months, 12);
assert.equal(current.remaining, 2);
assert.equal(current.steps, 12);
assert.deepEqual(current.levelCounts, [0, 0, 0, 1, 1, 1]);
assert.equal(current.stepGoal, 15);
assert.equal(current.learning, 2);
const early = pace(
  {
    ...partial,
    words: {
      0: { ...base, level: 1 },
      1: { ...base, level: 0 },
      3: { ...base, level: 7 },
    },
  },
  4,
  day,
  undefined,
  now,
);
assert.equal(early.mastered, 0);
assert.equal(early.steps, 1);
assert.equal(early.learning, 2);
assert.equal(early.stepGoal, 15);
assert.equal(
  pace(
    { ...partial, words: { 0: { ...base, level: 7 } } },
    4,
    day,
    undefined,
    now,
  ).steps,
  5,
);
assert.equal(forecast(partial, current, now).active, 3);
assert.equal(forecast(partial, current, now).days, 18);
assert.equal(forecast(partial, current, now).lastNew, null);
const late: Progress = {
  stars: [],
  days: {},
  words: {},
  plan: { start: +new Date(2025, 0, 1), months: 6 },
};
const slipped = forecast(late, pace(late, 2000, day, undefined, now), now);
const fixed = { ...late, paceLocked: true };
const lockedEstimate = forecast(
  fixed,
  pace(fixed, 2000, day, undefined, now),
  now,
);
assert.equal(lockedEstimate.days, 33 + 25);
assert.equal(slipped.days, lockedEstimate.days); // no history yet
assert.ok(slipped.delay > 0);
const done: Progress = {
  stars: [],
  days: {},
  words: { 0: { ...base, level: 5 } },
};
assert.equal(
  forecast(done, pace(done, 1, day, undefined, now), now).estimated,
  null,
);

// A mixed deck with two introduction days remaining. A fixed target allocates
// fewer words on long-word days, while every mastery still counts as one.
const { effort, effortLabel, introductions, budgets } =
  await import("../src/effort.ts");
assert.equal(effortLabel(effort("water")), "1×");
assert.equal(effortLabel(effort("bedankt")), "1.1×");
assert.equal(effort("geïnteresseerd"), effort("gei\u0308nteresseerd"));
assert.equal(effortLabel(effort("verantwoordelijk")), "1.5×");
const mixed = {
  order: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  weights: [30, 30, 30, 30, 20, 20, 20, 20, 20, 20],
};
const target: Progress = {
  stars: [],
  days: {},
  words: {},
  plan: { months: 2, start: +new Date(2025, 10, 27, 12) },
};
const weighted = (record: Progress, work = mixed) =>
  pace(record, 10, day, 2, now, work);
const heavy = weighted(target);
assert.equal(heavy.days, 26);
assert.equal(heavy.quota, 4);
assert.equal(
  weighted(target, { ...mixed, order: mixed.order.toReversed() }).quota,
  6,
);
assert.equal(forecast(target, heavy, now).days, 26);
const after = {
  ...target,
  days: { [day]: [0] },
  words: { 0: { ...base, first: day, level: 1, due: +now + 86400000 } },
};
assert.equal(weighted(after).quota, 4);
assert.equal(weighted(after).fresh, 3);
assert.equal(forecast(after, weighted(after), now).days, 26);
assert.equal(weighted({ ...target, known: [0, 1, 2, 3] }).quota, 3);
assert.equal(
  introductions(budgets([...Array(60).fill(30), ...Array(60).fill(20)]), 0, 2),
  60,
);

// A change of plan should not erase the observed pace.
function projection(counts: number[], months = 6, today = 0, weight = 20) {
  const record: Progress = {
    days: {},
    words: {},
    stars: [],
    plan: { months, start: +now },
    paceLocked: true, // isolate historical pace from adaptive review pressure
  };
  let id = 0;
  [today, ...counts].forEach((n, age) => {
    const date = new Date(2026, 0, 1 - age);
    const first = [
      date.getFullYear(),
      date.getMonth() + 1,
      date.getDate(),
    ].join("-");
    for (let i = 0; i < n; i++) {
      (record.days[first] ??= []).push(id);
      record.words[id++] = { ...base, first, level: 1, due: +date + 86400000 };
    }
  });
  const size = 2000;
  const work = {
    order: Array.from({ length: size }, (_, i) => i),
    weights: Array.from({ length: size }, (_, i) => (i < id ? 20 : weight)),
  };
  return forecast(record, pace(record, size, day, months, now, work), now);
}
const fast = projection([20, 20, 20]);
assert.equal(fast.history, true);
assert.equal(fast.days, 96 + 25);
assert.ok(fast.difference < 0);
assert.ok(projection([5, 5, 5]).difference > 0);
assert.equal(projection([10, 30, 20], 2).days, fast.days);
assert.equal(projection([20, 20, 20], 6, 20).days, fast.days);
assert.equal(projection([20, 20, 20], 6, 40).days, fast.days - 1);
assert.ok(projection([20, 20, 20], 6, 0, 30).days > fast.days);
assert.equal(projection([20, 20]).history, false);
assert.equal(projection([0, 20, 0, 20]).daily, 10);
assert.ok(projection([0, 20, 0, 20]).days > projection([10, 10, 10, 10]).days);
assert.equal(projection([...Array(14).fill(0), 20]).history, false);
assert.equal(projection([...Array(14).fill(5), 20]).daily, 5);

// A day's goal includes overdue and later-today words, never tomorrow's.
// Both queues contribute to the remaining daily sessions.
const scheduled: Progress = {
  stars: [],
  days: {},
  known: [3],
  words: {
    0: { ...base, due: +now - 1000 },
    1: { ...base, due: +new Date(2026, 0, 1, 23, 59) },
    2: { ...base, due: +new Date(2026, 0, 2) },
    3: { ...base, due: +now },
  },
};
const morning = pace(scheduled, 2000, day, 6, now);
assert.equal(morning.reviewGoal, 2);
assert.equal(morning.pending, morning.fresh + 2);
assert.deepEqual(morning.later, [1]);
assert.deepEqual(morning.reviews, [0]);
scheduled.days[day] = [0, 0];
const evening = pace(scheduled, 2000, day, 6, new Date(2026, 0, 1, 23, 59));
assert.equal(evening.reviewGoal, 2);
assert.equal(evening.reviewed, 1);
assert.deepEqual(evening.reviews, [1]);
assert.equal(evening.quota, morning.quota);
assert.equal(evening.pending, evening.fresh + 1);

// A full review roster stays available, including when reviews alone use
// more than the soft budget. The quota must not rise as reviews are logged.
const sprint: Progress = {
  words: {},
  stars: [],
  days: {},
  plan: { months: 2, start: +now },
};
for (let i = 0; i < 143; i++)
  sprint.words[i] = { ...base, level: 2, due: +now };
const load = (locked = false) =>
  pace({ ...sprint, paceLocked: locked }, 2000, day, undefined, now);
assert.equal(load().quota, load().planned);
for (const [age, n] of [5, 163, 400].entries()) {
  const key = "2025-12-" + (31 - age);
  sprint.days[key] = Array.from({ length: n }, (_, i) => i);
}
assert.equal(load().budget, 163);
assert.equal(load().quota, 10);
assert.equal(load().reviewsLeft, 143);
assert.equal(load(true).quota, load().planned);
assert.ok(load(true).quota > 18);
assert.deepEqual(load().end, load(true).end);
sprint.days[day] = Array.from({ length: 123 }, (_, i) => i);
assert.equal(load().quota, 10);
assert.equal(load().reviewsLeft, 20);
for (let i = 143; i < 190; i++) sprint.words[i] = { ...base, due: +now };
assert.equal(load().quota, 0);
assert.equal(load().pending, 67);
sprint.words[190] = { ...base, first: day, due: +now + 86400000 };
assert.equal(load().quota, 1);
assert.equal(load().completed, 1);
assert.equal(load().fresh, 0);

// A learner with more capacity can exceed the old global budget.
// Duplicate answers, today and dates outside the window do not count.
const { dailyBudget } = await import("../src/effort.ts");
const many = Array.from({ length: 240 }, (_, i) => i);
const historyDays: Progress["days"] = {
  [day]: [1],
  "2025-12-17": [1],
  "2025-12-31": many,
  "2025-12-30": many,
};
const regular = {
  days: historyDays,
  words: { 0: { ...base, first: "2025-12-29" } },
};
assert.equal(dailyBudget(regular, now), Infinity);
historyDays["2025-12-29"] = [...many, 0, 0];
assert.equal(dailyBudget(regular, now), 240);
historyDays["2025-12-28"] = many.concat(240, 241);
assert.equal(dailyBudget(regular, now), 240.5);
assert.equal(dailyBudget({ ...regular, paceLocked: true }, now), Infinity);
