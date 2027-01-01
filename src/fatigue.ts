import type { Observation } from "./history.ts";
import type { Deck } from "./model.ts";

export const breakMs = 10 * 60000;
export type Load = ReturnType<typeof estimate>;

const isProduction = (row: Observation) =>
  row[2] === "type" || row[2] === "context";
// Compare like exercises. Normalize production time for the fixed reading
// overhead plus word length. Ignore interrupted prompts and lengthy pauses.
function estimate(
  rows: Observation[],
  deck: Deck,
  minutes: number,
  baseline: Observation[] = [],
  windowSize = 12,
) {
  const count = rows.length;
  // Keep the displayed clock literal. The extra half-weight is a tuning
  // heuristic for producing a word rather than recognizing an option.
  let active = 0,
    work = 0;
  for (const row of rows) {
    const ms = Math.min(30000, row[7]);
    active += ms;
    work += ms * (isProduction(row) ? 1.5 : 1);
  }
  const recent = rows.slice(-Math.min(windowSize, Math.ceil(count / 2)));
  const prior = baseline
    .concat(rows.slice(0, count - recent.length))
    .slice(-60);
  const time = (r: Observation) => {
    const ms = r[7];
    if (ms < 200 || ms > 30000) return 0;
    return isProduction(r) ? ms / (4 + deck[r[1]][0].length) : ms;
  };
  const median = (values: number[]) =>
    values.sort((a, b) => a - b)[Math.floor(values.length / 2)];
  const ratios: number[] = [];
  let expected = 0,
    actual = 0,
    matched = 0;
  for (const row of recent) {
    const peers = prior.filter((p) => p[2] === row[2]);
    if (peers.length < 4) continue;
    expected += peers.reduce((sum, p) => sum + p[3], 0) / peers.length;
    actual += row[3];
    matched++;
    const samples = peers.map(time).filter(Boolean);
    if (time(row) && samples.length >= 4)
      ratios.push(time(row) / median(samples));
  }
  // Longer horizons need more evidence. A tough lesson alone should not
  // label an entire week as tiring.
  const minimum = Math.ceil(windowSize / 3);
  const slowing = ratios.length >= minimum && median(ratios) >= 1.5;
  const slipping =
    matched >= minimum && expected - actual >= Math.max(2, matched * 0.25);
  // Heuristic bands, not a medical assessment. A single difficult item
  // cannot trigger advice. Volume alone is enough for a gentle break cue.
  const trend = (Number(slowing) + Number(slipping)) * 0.5;
  const strain = Math.min(1, work / (minutes * 60000) + trend);
  const level = strain >= 0.85 ? 2 : strain >= 0.45 ? 1 : 0;
  return { count, active, slowing, slipping, level, strain };
}

export function sessionRows(history: Observation[], now: number) {
  let start = history.length,
    end = now;
  while (start > 0) {
    const at = history[start - 1][0];
    if (end - at >= breakMs || at > end) break;
    start--;
    end = at;
  }
  return history.slice(start);
}

export function fatigue(
  history: Observation[],
  deck: Deck,
  lessonCount = 0,
  now = Date.now(),
) {
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  const session = sessionRows(history, now);
  const n = Math.min(lessonCount, session.length);
  const loads = {
    lesson: estimate(
      session.slice(session.length - n),
      deck,
      6,
      session.slice(0, session.length - n),
    ),
    session: estimate(session, deck, 15),
    today: estimate(
      history.filter((r) => r[0] >= +today && r[0] <= now),
      deck,
      45,
      [],
      24,
    ),
    week: estimate(
      history.filter((r) => r[0] >= +monday && r[0] <= now),
      deck,
      240,
      [],
      48,
    ),
  };
  // Blend overlapping windows instead of adding answer times. The most
  // recent work carries 65% of the weight. Rest clears only short windows.
  const score =
    0.25 * loads.lesson.strain +
    0.4 * loads.session.strain +
    0.2 * loads.today.strain +
    0.15 * loads.week.strain;
  const level = score >= 0.55 ? 2 : score >= 0.25 ? 1 : 0;
  const limit = level === 2 ? 4 : level === 1 ? 6 : 10;
  return { ...loads, combined: { ...loads.session, level }, limit };
}

// Limit runs of production prompts across lesson boundaries. Spacing is in
// scored first attempts, so an immediate retry doesn't count as a rest.
export function needsChoice(
  history: Observation[],
  level: number,
  now = Date.now(),
) {
  const span = level === 2 ? 3 : level === 1 ? 1 : 2;
  const recent = sessionRows(history.slice(-span), now);
  return level === 0
    ? recent.length === span && recent.every(isProduction)
    : recent.some(isProduction);
}
