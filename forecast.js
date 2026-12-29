// Plan until every active word has reached level five at least once.
// A planning day has one session. A lapse becomes due the next session.
export const intervals = [10 / 1440, 1, 3, 7, 14, 30, 60, 120];
const horizon = 3653;
export const goals = [5, 10, 15, 20, 30, 40, 50, 60];
export function forecast(
  state,
  size,
  today,
  goal = state.goal,
  now = Date.now(),
) {
  const skipped = new Set(state.known);
  const cards = [];
  let remaining = 0;
  for (let i = 0; i < size; i++) {
    if (skipped.has(i)) continue;
    const w = state.words[i];
    const done = !!w?.reached || w?.level >= 5;
    if (!done) remaining++;
    cards.push({
      level: w?.level ?? 0,
      done,
      due: w ? Math.max(0, Math.ceil((w.due - now) / 86400000)) : -1,
    });
  }
  if (!remaining) return { remaining };
  function run(seed) {
    const schedule = [],
      queue = [],
      fresh = [];
    let left = remaining,
      head = 0,
      milestone;
    for (const card of cards) {
      const c = { ...card };
      if (c.due < 0) fresh.push(c);
      else if (c.due <= horizon) (schedule[c.due] ??= []).push(c);
    }
    for (let d = 0; d <= horizon; d++) {
      if (schedule[d]) queue.push(...schedule[d]);
      let budget = d ? goal : Math.max(0, goal - today);
      while (budget > 0 && (head < queue.length || fresh.length)) {
        const c = head < queue.length ? queue[head++] : fresh.pop();
        budget--;
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        c.level = seed / 4294967296 < 0.9 ? Math.min(7, c.level + 1) : 0;
        if (!c.done && c.level >= 5) {
          c.done = true;
          left--;
          if (remaining - left === Math.min(remaining, 100)) milestone = d;
          if (!left) return { days: d, milestone };
        }
        const next = d + Math.max(1, intervals[c.level]);
        (schedule[next] ??= []).push(c);
      }
    }
    return { days: Infinity, milestone: milestone ?? Infinity };
  }
  // Fixed seeds keep estimates stable when the same plan is reopened.
  const runs = [17, 381, 793].map(run);
  const median = (key) => runs.map((r) => r[key]).sort((a, b) => a - b)[1];
  return { remaining, days: median("days"), milestone: median("milestone") };
}
export function completion(days, now = new Date()) {
  if (!Number.isFinite(days)) return "Over 10 years";
  if (!days) return "Today";
  const date = new Date(now);
  date.setDate(date.getDate() + days);
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
export function duration(days) {
  if (!Number.isFinite(days)) return "Over 10 years";
  if (!days) return "Today";
  if (days < 60) return days + " day" + (days === 1 ? "" : "s");
  const months = Math.round(days / 30.4375);
  return [
    months >= 12 ? Math.floor(months / 12) + " yr" : "",
    months % 12 ? (months % 12) + " mo" : "",
  ]
    .filter(Boolean)
    .join(" ");
}
