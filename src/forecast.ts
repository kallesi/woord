import { zh, locale } from "./locale.ts";
import type { Progress } from "./model.ts";
import {
  dailyBudget,
  newCapacity,
  budgets,
  introductions,
  unit,
  type Workload,
} from "./effort.ts";
export const intervals = [10 / 1440, 1, 3, 7, 14, 30, 60, 120];
export const defaultMonths = 6;
export const plans = [36, 24, 12, 6, 3, 2];
export const names = [
  "Relaxed",
  "Easy",
  "Steady",
  "Focused",
  "Intensive",
  "Sprint",
];
export const duration = (m: number) =>
  zh
    ? m >= 12
      ? m / 12 + " 年"
      : m + " 个月"
    : m >= 12
      ? m / 12 + " year" + (m === 12 ? "" : "s")
      : m + " months";
export const formatDate = (date: Date) =>
  date.toLocaleDateString(locale(), {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
const calendarDay = (d: Date) =>
  Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
export function targetDate(months: number, start = new Date()) {
  const end = new Date(
    start.getFullYear(),
    start.getMonth() + months + 1,
    0,
    12,
  );
  end.setDate(Math.min(start.getDate(), end.getDate()));
  return end;
}
// Leave time after the last introduction for the four scheduled reviews.
const remainingGaps = intervals
  .slice(0, 5)
  .map((_, level) => intervals.slice(level + 1, 5).reduce((a, b) => a + b, 0));
const reserve = intervals.slice(1, 5).reduce((a, b) => a + b, 0);
export function pace(
  state: Progress,
  size: number,
  day: string,
  months = state.plan?.months ?? defaultMonths,
  now = new Date(),
  workload?: Workload,
) {
  const start =
    state.plan?.months === months ? new Date(state.plan.start) : now;
  const end = targetDate(months, start);
  const days = calendarDay(end) - calendarDay(now);
  const skip = new Set(state.known);
  const answered = new Set(state.days[day]);
  let unseen = 0,
    remaining = 0,
    learned = 0;
  let studied = 0,
    mastered = 0,
    steps = 0,
    reviewed = 0;
  // Count through local midnight (including 23/25-hour days). Keep due
  // and later-today words separate so overdue reviews always go first.
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  const reviews: number[] = [];
  const later: number[] = [];
  const levelCounts = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < size; i++) {
    const w = state.words[i];
    // Historical first attempts still count if a word was later set aside.
    if (w) {
      studied++;
      if (w.first === day) learned++;
      else if (answered.has(i)) reviewed++;
    }
    if (skip.has(i)) continue;
    if (w) {
      const level = Math.min(5, w.level);
      steps += level;
      levelCounts[level]++;
    }
    if (w?.level >= 5) mastered++;
    if (!(w?.level >= 5)) remaining++;
    if (!w) unseen++;
    else if (w.first !== day && w.due < +midnight && !answered.has(i))
      (w.due <= +now ? reviews : later).push(i);
  }
  // Keep introductions already answered today at the front. Each normal
  // answer moves one item across this boundary without moving the goal.
  const today = new Set(
    [...answered].filter((i) => state.words[i]?.first === day),
  );
  const upcoming: number[] = [];
  for (const id of workload?.order ??
    Array.from({ length: size }, (_, i) => i)) {
    if (state.words[id]?.first === day) today.add(id);
    else if (!state.words[id] && !skip.has(id)) upcoming.push(id);
  }
  const effortLeft = budgets(
    [...today, ...upcoming].map((id) => workload?.weights[id] ?? unit),
  );
  const slots = days - reserve + 1;
  // Include completed reviews so finishing a batch never raises today's
  // target. A change of pace cannot take away earned introductions.
  const reviewsLeft = reviews.length + later.length;
  const reviewGoal = reviewed + reviewsLeft;
  const planned = introductions(effortLeft, 0, slots);
  const budget = dailyBudget(state, now);
  const capacity = newCapacity(reviewGoal, budget);
  const limited = planned > capacity;
  const quota = Math.min(planned, Math.max(learned, capacity));
  const fresh = Math.min(unseen, Math.max(0, quota - learned));
  const pending = fresh + reviewsLeft;
  // Only current scheduled recall levels count. Retention levels above five
  // cannot offset missing steps on a different word.
  const stepGoal = (mastered + remaining) * 5;
  return {
    steps,
    levelCounts,
    stepGoal,
    learning: remaining - unseen,
    months,
    end,
    days,
    remaining,
    unseen,
    reviews,
    later,
    reviewGoal,
    reviewsLeft,
    quota,
    planned,
    limited,
    budget,
    effortLeft,
    weights: workload?.weights,
    upcoming,
    fresh,
    behind:
      unseen + learned > 60 * Math.max(1, slots) ||
      (days < reserve && unseen > 0) ||
      (days < 0 && remaining > 0),
    studied,
    mastered,
    learned,
    reviewed,
    pending,
    extra: Math.max(0, learned - quota),
    completed: Math.min(learned, quota),
    total: quota + reviewGoal,
  };
}
// Project the introduction quota as it will be recalculated each morning.
// Existing cards use their own due dates, including any recent lapses.
export function forecast(
  state: Progress,
  p: ReturnType<typeof pace>,
  now = new Date(),
  simulatedDays?: number,
) {
  const today = calendarDay(now);
  const dateAt = (offset: number) =>
    new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, 12);
  const start =
    state.plan?.months === p.months ? new Date(state.plan.start) : now;
  const elapsed = Math.max(0, today - calendarDay(start));
  // Once there is enough evidence, use the worker median consistently on
  // both tabs and the timeline. Skip the older full-course projection.
  if (simulatedDays !== undefined && p.remaining)
    return {
      active: p.mastered + p.remaining,
      days: simulatedDays,
      estimated: dateAt(simulatedDays),
      nextMark: undefined,
      nextDate: undefined,
      lastNew: null,
      dayNumber: elapsed + 1,
      started: !!state.plan,
      history: true,
      span: 0,
      daily: 0,
      sessions: 0,
      difference: simulatedDays - p.days,
      delay: Math.max(0, simulatedDays - p.days),
    };
  const skip = new Set(state.known);
  const events = new Map<number, number>();
  function add(day: number, count: number) {
    if (count) events.set(day, (events.get(day) || 0) + count);
  }
  // Use full local calendar days, independent of changes to the chosen plan.
  const activity = new Set<number>();
  for (const [key, ids] of Object.entries(state.days)) {
    if (!ids.length) continue;
    const [y, m, d] = key.split("-").map(Number);
    const age = today - Date.UTC(y, m - 1, d) / 86400000;
    if (age > 0) activity.add(age);
  }
  const span = Math.min(14, Math.max(0, ...activity));
  const recent = new Set<string>();
  let missedWait = 0,
    sessions = 0;
  for (let age = 1; age <= span; age++) {
    const d = dateAt(-age);
    recent.add([d.getFullYear(), d.getMonth() + 1, d.getDate()].join("-"));
    if (activity.has(age)) sessions++;
    // Average wait from a due date to a study day if the pattern repeats.
    for (
      let i = 0;
      i < span && !activity.has(((age - 1 - i + span) % span) + 1);
      i++
    )
      missedWait++;
  }
  let points = 0,
    count = 0;
  for (const id in state.words) {
    const w = state.words[+id];
    if (w.first && recent.has(w.first)) {
      points += p.weights?.[+id] ?? unit;
      count++;
    }
  }
  const history = span >= 3 && sessions > 0 && (!p.unseen || points > 0);
  const reviewWait = history ? missedWait / span : 0;
  // Project cohorts rather than scanning the deck on every simulated day.
  // Count retention reviews as workload, but stop awarding steps at mastery.
  const load = new Map<number, number>();
  const horizon = Math.min(
    3650,
    Math.max(
      365,
      p.days + 120,
      history ? Math.ceil((span * p.effortLeft[p.learned]) / points) + 120 : 0,
    ),
  );
  function schedule(first: number, level: number, n: number) {
    if (!Number.isFinite(p.budget) || !p.unseen || !n) return;
    let d = first;
    while (d <= horizon) {
      if (d > 0) load.set(d, (load.get(d) ?? 0) + n);
      level = Math.min(7, level + 1);
      d += intervals[level];
    }
  }
  function room(d: number) {
    return d === 0
      ? Math.max(0, newCapacity(p.reviewGoal, p.budget) - p.learned)
      : newCapacity(load.get(d) ?? 0, p.budget);
  }
  for (const id in state.words) {
    const w = state.words[+id];
    if (skip.has(+id)) continue;
    const due = new Date(w.due);
    const wait = Number.isFinite(+due)
      ? Math.max(0, calendarDay(due) - today)
      : 0;
    schedule(wait, w.level, 1);
    if (w.level >= 5) continue;
    // The next due success advances one level. Only later gaps remain.
    add(
      wait +
        Math.round(reviewWait * (5 - w.level)) +
        remainingGaps[w.level ?? 0],
      1,
    );
  }
  let left = p.unseen,
    offset = 0;
  if (history && left) {
    // Credit today's work immediately, but never charge excess work to tomorrow.
    const available = Math.max(
      0,
      points - span * (p.effortLeft[0] - p.effortLeft[p.learned]),
    );
    const total = p.effortLeft[p.learned];
    let batch = 0,
      when = 0;
    for (let i = 1; i <= left; i++) {
      const cost = total - p.effortLeft[p.learned + i];
      const earliest = Math.max(
        0,
        Math.ceil((cost * span - available) / points),
      );
      if (earliest > when || batch >= room(when)) {
        schedule(when + 1, 1, batch);
        when = Math.max(earliest, when + 1);
        batch = 0;
      }
      while (room(when) === 0) when++;
      batch++;
      add(when + reserve + Math.round(4 * reviewWait), 1);
      offset = when + 1;
    }
  } else
    while (left > 0) {
      const target =
        offset === 0
          ? p.fresh
          : introductions(
              p.effortLeft,
              p.learned + p.unseen - left,
              p.days - reserve + 1 - offset,
            );
      const count = Math.min(target, room(offset));
      schedule(offset + 1, 1, count);
      add(offset + reserve, count);
      left -= count;
      offset++;
    }
  const active = p.mastered + p.remaining;
  const nextMark = [1, 10, 25, 50, 100, 250, 500, 1000, 1500].find(
    (n) => n > p.mastered && n < active,
  );
  let nextDate,
    days = 0,
    passed = p.mastered;
  for (const [when, count] of [...events].sort((a, b) => a[0] - b[0])) {
    passed += count;
    if (nextMark !== undefined && !nextDate && passed >= nextMark)
      nextDate = dateAt(when);
    days = when;
  }
  return {
    active,
    days,
    estimated: p.remaining ? dateAt(days) : null,
    nextMark,
    nextDate,
    lastNew: p.unseen ? dateAt(offset - 1) : null,
    dayNumber: elapsed + 1,
    started: !!state.plan,
    history: history && !!p.remaining,
    span,
    daily: span ? count / span : 0,
    sessions,
    difference: days - p.days,
    delay: p.remaining ? Math.max(0, days - p.days) : 0,
  };
}

export const milestones = [
  10,
  25,
  50,
  75,
  100,
  ...Array.from({ length: 19 }, (_, i) => (i + 2) * 100),
];
function track(count: number) {
  const earned = milestones.filter((n) => n <= count);
  const last = earned.at(-1) ?? 0;
  const next = milestones[earned.length];
  return {
    count,
    last,
    next,
    percent: next ? (100 * count) / next : 100,
  };
}

export function milestone(state: Progress) {
  const words = Object.values(state.words);
  const hits = words.map((w) => w.right - (w.guessedRight || 0));
  return {
    ...track(hits.filter((n) => n > 0).length),
    studied: track(words.length),
    recalls: hits.reduce((sum, n) => sum + n, 0),
  };
}
