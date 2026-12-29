import type { Progress } from "./model.ts";
import { budgets, introductions, unit, type Workload } from "./effort.ts";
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
  m >= 12 ? m / 12 + " year" + (m === 12 ? "" : "s") : m + " months";
export const formatDate = (date: Date) =>
  date.toLocaleDateString("en-GB", {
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
    reviewed = 0;
  const reviews = [];
  for (let i = 0; i < size; i++) {
    const w = state.words[i];
    // Historical first attempts still count if a word was later set aside.
    if (w) {
      studied++;
      if (w.first === day) learned++;
      else if (answered.has(i)) reviewed++;
    }
    if (skip.has(i)) continue;
    if (w?.level >= 5) mastered++;
    if (!(w?.level >= 5)) remaining++;
    if (!w) unseen++;
    else if (w.first !== day && w.due <= now.getTime() && !answered.has(i))
      reviews.push(i);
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
  const quota = introductions(effortLeft, 0, slots);
  const fresh = Math.min(unseen, Math.max(0, quota - learned));
  const pending = fresh + reviews.length;
  return {
    months,
    end,
    days,
    remaining,
    unseen,
    reviews,
    quota,
    effortLeft,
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
    total: quota + reviewed + reviews.length,
  };
}
// Project the introduction quota as it will be recalculated each morning.
// Existing cards use their own due dates, including any recent lapses.
export function forecast(
  state: Progress,
  p: ReturnType<typeof pace>,
  now = new Date(),
) {
  const today = calendarDay(now);
  const dateAt = (offset: number) =>
    new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, 12);
  const start =
    state.plan?.months === p.months ? new Date(state.plan.start) : now;
  const elapsed = Math.max(0, today - calendarDay(start));
  const skip = new Set(state.known);
  const events = new Map<number, number>();
  function add(day: number, count: number) {
    if (count) events.set(day, (events.get(day) || 0) + count);
  }
  let recent = 0;
  const priorDays = new Set();
  for (let i = 1; i <= 7; i++) {
    const d = dateAt(-i);
    priorDays.add([d.getFullYear(), d.getMonth() + 1, d.getDate()].join("-"));
  }
  for (const [id, w] of Object.entries(state.words)) {
    if (priorDays.has(w.first)) recent++;
    if (skip.has(+id) || w.level >= 5) continue;
    const due = new Date(w.due);
    const wait = Number.isFinite(+due)
      ? Math.max(0, calendarDay(due) - today)
      : 0;
    // The next due success advances one level. Only later gaps remain.
    add(
      wait + intervals.slice((w.level ?? 0) + 1, 5).reduce((a, b) => a + b, 0),
      1,
    );
  }
  let left = p.unseen,
    offset = 0;
  while (left > 0) {
    const count =
      offset === 0
        ? p.fresh
        : introductions(
            p.effortLeft,
            p.learned + p.unseen - left,
            p.days - reserve + 1 - offset,
          );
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
    recent: elapsed >= 7 ? recent : null,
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
