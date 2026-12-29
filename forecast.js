export const intervals = [10 / 1440, 1, 3, 7, 14, 30, 60, 120];
export const plans = [36, 24, 12, 6, 3, 2];
export const names = [
  "Relaxed",
  "Easy",
  "Steady",
  "Focused",
  "Intensive",
  "Sprint",
];
export const duration = (m) =>
  m >= 12 ? m / 12 + " year" + (m === 12 ? "" : "s") : m + " months";
export const formatDate = (date) =>
  date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
const calendarDay = (d) =>
  Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
export function targetDate(months, start = new Date()) {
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
  state,
  size,
  day,
  months = state.plan?.months ?? 12,
  now = new Date(),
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
    if (!w?.reached && !(w?.level >= 5)) remaining++;
    if (!w) unseen++;
    else if (w.first !== day && w.due <= now.getTime() && !answered.has(i))
      reviews.push(i);
  }
  const daily = Math.ceil((unseen + learned) / Math.max(1, days - reserve + 1));
  // Don't turn missed days into a single overwhelming catch-up session.
  const quota = Math.min(60, daily);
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
    fresh,
    behind:
      daily > 60 ||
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
export const milestones = [
  10,
  25,
  50,
  75,
  100,
  ...Array.from({ length: 19 }, (_, i) => (i + 2) * 100),
];
function track(count) {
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

export function milestone(state) {
  const words = Object.values(state.words);
  const hits = words.map((w) => w.right - (w.guessedRight || 0));
  return {
    ...track(hits.filter((n) => n > 0).length),
    studied: track(words.length),
    recalls: hits.reduce((sum, n) => sum + n, 0),
  };
}
