import { dailyBudget, newCapacity } from "./effort.ts";
import { recallAt, recallEnabled } from "./recall.ts";
import type { Progress, Word } from "./model.ts";
import type { Observation } from "./history.ts";

// This module is pure so the worker and deterministic tests use identical math.
// It never writes to the scheduler or awards points. IDs are stable deck indices.
export interface Snapshot {
  paceLocked?: boolean;
  words: Progress["words"];
  history: Observation[];
  known: number[];
  days: Progress["days"];
  lengths: number[];
  cognates: number[];
  now: number;
}
const day = 86400000;
function localDay(at: number) {
  const d = new Date(at);
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / day;
}
function dateKey(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return Date.UTC(y, m - 1, d) / day;
}
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));

// Learn a small correction to FSRS in log-odds space. Evaluate each
// prediction BEFORE updating the coefficients, including after a restore.
// Only deploy it for simulations when it beats the unmodified model on
// chronological squared error. The displayed memory map stays pure FSRS.
function calibrate(s: Snapshot) {
  let bias = 0,
    length = 0,
    n = 0,
    base = 0,
    error = 0;
  const feature = (i: number) => clamp((s.lengths[i] - 6) / 5, -1, 1);
  function predict(p: number, i: number) {
    const odds = Math.exp(bias + length * feature(i));
    return (p * odds) / (1 - p + p * odds);
  }
  for (const row of s.history) {
    const [, i, mode, y, , p] = row;
    if (p < 0 || mode === "flash") continue;
    const estimate = predict(p, i);
    if (n >= 20) {
      base += (y - p) ** 2;
      error += (y - estimate) ** 2;
    }
    const rate = 0.25 / Math.sqrt(1 + n / 40);
    bias += rate * (y - estimate - 0.02 * bias);
    length += rate * ((y - estimate) * feature(i) - 0.02 * length);
    n++;
  }
  const tested = Math.max(0, n - 20),
    use = tested >= 30 && error < base;
  return {
    adjust: (p: number, i: number) => (use ? predict(p, i) : p),
    report: {
      tested,
      use,
      base: tested ? base / tested : 0,
      error: tested ? error / tested : 0,
    },
  };
}

// Bootstrap full local days (including days off). Each trial spends the
// observed number of first answers on due cards before introducing more.
// A miss resets progress. Completed cards leave the workload: the endpoint
// is first mastery of all remaining words, not lifetime maintenance.
function simulate(
  s: Snapshot,
  active: number[],
  adjust: (p: number, i: number) => number,
) {
  const today = localDay(s.now),
    capacities = Array<number>(28).fill(0);
  let span = 0;
  for (const [key, ids] of Object.entries(s.days)) {
    const age = today - dateKey(key);
    if (age < 1 || !Number.isInteger(age) || !ids.length) continue;
    span = Math.max(span, Math.min(age, 28));
    if (age <= 28) capacities[age - 1] = ids.length;
  }
  const pending = active.filter((i) => !(s.words[i]?.level >= 5));
  const spaced = s.history.filter((r) => r[5] >= 0 && r[2] !== "flash");
  if (
    !pending.length ||
    span < 7 ||
    capacities.filter(Boolean).length < 4 ||
    spaced.length < 20
  )
    return;
  const plannedBudget = dailyBudget(s, new Date(s.now));
  const rate = mean(spaced.map((r) => r[3]));
  const probability = new Float32Array(s.lengths.length);
  const due = new Int32Array(s.lengths.length);
  const levels = new Uint8Array(s.lengths.length);
  const fresh: number[] = [],
    seen: number[] = [];
  for (const i of pending) {
    const w: Word | undefined = s.words[i];
    const difficulty = w?.fsrs?.difficulty ?? 5;
    // Shrink noisy per-word outcomes toward the learner's overall success.
    const prior = w
      ? (w.right - (w.guessedRight ?? 0) + 8 * rate) / (w.count + 8)
      : rate;
    const current = w && recallAt(w, s.now, Math.max(0, (w.due - s.now) / day));
    const chance = adjust(
      current === undefined ? prior : 0.65 * prior + 0.35 * current,
      i,
    );
    probability[i] = clamp(
      chance - 0.018 * (difficulty - 5) - 0.009 * Math.max(0, s.lengths[i] - 5),
      0.35,
      0.98,
    );
    if (w) {
      levels[i] = w.level;
      due[i] = clamp(localDay(w.due) - today, 0, 3651);
      seen.push(i);
    } else fresh.push(i);
  }
  // Mature words still consume review slots. Their maintenance schedule
  // affects the introduction budget without counting them as unmastered.
  const upkeep = new Uint16Array(3651);
  function maintenance(days: Uint16Array, d: number, level: number) {
    for (; d < days.length; d += level === 6 ? 60 : 120, level++) days[d]++;
  }
  if (!s.paceLocked && fresh.length)
    for (const i of active) {
      const w = s.words[i];
      if (w?.level >= 5)
        maintenance(upkeep, Math.max(1, localDay(w.due) - today), w.level + 1);
    }
  // A reproducible seed keeps the window stable on successive tab visits.
  let seed = (today + pending.length) >>> 0;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const finishes: number[] = [],
    gaps = [1, 1, 3, 7, 14];
  for (let trial = 0; trial < 80; trial++) {
    const maintenanceDue = upkeep.slice();
    const stage = levels.slice(),
      calendar: number[][] = [],
      ready: number[] = [];
    let head = 0,
      next = 0,
      left = pending.length,
      d = 0;
    for (const i of seen) (calendar[Math.max(1, due[i])] ??= []).push(i);
    while (left && d < 3650) {
      d++;
      if (calendar[d]) ready.push(...calendar[d]);
      let budget = capacities[Math.floor(random() * span)];
      const limit =
        next +
        newCapacity(ready.length - head + maintenanceDue[d], plannedBudget);
      while (budget-- > 0 && (head < ready.length || next < fresh.length)) {
        if (head === ready.length && next >= limit) break;
        const i = head < ready.length ? ready[head++] : fresh[next++];
        stage[i] = random() < probability[i] ? stage[i] + 1 : 0;
        if (stage[i] === 5) {
          left--;
          if (!s.paceLocked && next < fresh.length)
            maintenance(maintenanceDue, d + 30, 6);
        } else (calendar[d + gaps[stage[i]]] ??= []).push(i);
      }
    }
    finishes.push(left ? Infinity : d);
  }
  finishes.sort((a, b) => a - b);
  // Don't fabricate a precise date for a projection beyond ten years.
  if (Number.isFinite(finishes[71]))
    return { low: finishes[8], mid: finishes[40], high: finishes[71] };
}

export function analyze(s: Snapshot) {
  const skipped = new Set(s.known);
  const active = s.lengths.flatMap((_, i) => (skipped.has(i) ? [] : [i]));
  const scored = active.filter((i) => recallEnabled && s.words[i]?.fsrs);
  // Ignore future timestamps after a clock correction and omit retired
  // words from both the model checks and the descriptive comparisons.
  const rows = s.history.filter((r) => !skipped.has(r[1]) && r[0] <= s.now);
  const snapshot = { ...s, history: rows };
  const model = calibrate(snapshot);
  // -1 is an unscored cell, never a zero-probability prediction.
  const horizons = [0, 7, 30, 90].map((days) => {
    const map = new Int16Array(s.lengths.length).fill(-1);
    let expected = 0;
    for (const i of scored) {
      const p = recallAt(s.words[i], s.now, days)!;
      expected += p;
      map[i] = Math.round(100 * p);
    }
    return { days, map, expected };
  });
  const today = localDay(s.now);
  const tested = rows.filter((r) => r[2] !== "flash");
  const age = (r: Observation) => today - localDay(r[0]);
  const current = tested.filter((r) => age(r) < 7);
  const previous = tested.filter((r) => age(r) >= 7 && age(r) < 14);
  const rate = (sample: Observation[]) =>
    sample.length >= 10
      ? Math.round(100 * mean(sample.map((r) => r[3])))
      : null;
  const links = new Set(s.cognates);
  const measures = {
    reading: rate(tested.filter((r) => r[2] === "read")),
    listening: rate(tested.filter((r) => r[2] === "listen")),
    typing: rate(tested.filter((r) => r[2] === "type")),
    context: rate(tested.filter((r) => r[2] === "context")),
    short: rate(tested.filter((r) => s.lengths[r[1]] <= 5)),
    long: rate(tested.filter((r) => s.lengths[r[1]] > 5)),
    linked: rate(tested.filter((r) => links.has(r[1]))),
    other: rate(tested.filter((r) => !links.has(r[1]))),
  };
  // Restrict speed comparisons to the same task. Replays, interruptions
  // and answers under 200 ms never have a valid selection time.
  const timed = tested.filter((r) => r[2] === "read" && r[4] > 0);
  const median = timed.map((r) => r[4]).sort((a, b) => a - b)[
    Math.floor(timed.length / 2)
  ];
  const fast = rate(timed.filter((r) => r[4] <= median)),
    slow = rate(timed.filter((r) => r[4] > median));
  const times = Array.from({ length: 6 }, (_, h) =>
    rate(tested.filter((r) => Math.floor(new Date(r[0]).getHours() / 4) === h)),
  );
  // A break of more than 90 s starts another study bout. Count short
  // inter-answer gaps once, including feedback and practice in between.
  let last = 0,
    start = 0,
    ms = 0;
  const early: Observation[] = [],
    late: Observation[] = [];
  const retained = new Set<number>(),
    introduced = new Set<number>();
  for (const r of rows) {
    const gap = r[0] - last;
    if (!last || gap > 90000 || gap < 0) {
      start = r[0] - r[7];
      ms += r[7];
    } else ms += gap;
    last = r[0];
    if (r[2] !== "flash") {
      if (last - start < 300000) early.push(r);
      if (last - start >= 900000) late.push(r);
      if (r[5] >= 0 && r[3] && introduced.has(r[1])) retained.add(r[1]);
    }
    if (
      s.words[r[1]]?.first &&
      dateKey(s.words[r[1]].first!) === localDay(last)
    )
      introduced.add(r[1]);
  }
  const mastered = rows.filter((r) => r[6] > 0);
  const durations = mastered
    .map((r) => localDay(r[0]) - dateKey(s.words[r[1]]?.first ?? ""))
    .filter((d) => Number.isFinite(d) && d >= 0);
  const learned = active.filter((i) => {
    const first = s.words[i]?.first;
    if (!first) return false;
    const days = today - dateKey(first);
    return days >= 0 && days < 7;
  }).length;
  return {
    horizons,
    scored: scored.length,
    model: model.report,
    finish: simulate(snapshot, active, model.adjust),
    measures,
    fast,
    slow,
    median,
    times,
    early: rate(early),
    late: rate(late),
    perHour:
      ms >= 1800000 &&
      introduced.size >= 10 &&
      tested.filter((r) => r[5] >= 0).length >= 10
        ? (retained.size * 3600000) / ms
        : null,
    encounters: mastered.length >= 5 ? mean(mastered.map((r) => r[6])) : null,
    duration: durations.length >= 5 ? mean(durations) : null,
    weekly: {
      learned,
      recalled: new Set(
        current.filter((r) => r[5] >= 0 && r[3]).map((r) => r[1]),
      ).size,
      delayed: current.some((r) => r[5] >= 0),
      accuracy: rate(current),
      previous: rate(previous),
    },
  };
}
export type Report = ReturnType<typeof analyze>;
