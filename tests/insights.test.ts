import assert from "node:assert/strict";
import { test } from "node:test";
import { analyze, type Snapshot } from "../src/insights.ts";
import { observation, historyLimit, validHistory } from "../src/history.ts";
import { gradeableAttempt } from "../src/review.ts";
import { emptyProgress, makeBackup, parseBackup } from "../src/backup.ts";

const now = new Date(2026, 6, 20, 12).getTime(),
  day = 86400000;
function sample(): Snapshot {
  return {
    now,
    words: {
      0: {
        level: 4,
        count: 4,
        right: 4,
        last: now - day * 3,
        due: now,
        fsrs: { stability: 4, difficulty: 5 },
      },
    },
    lengths: Array(50).fill(6),
    known: [],
    cognates: [],
    days: Object.fromEntries(
      Array.from({ length: 10 }, (_, i) => [
        "2026-7-" + (19 - i),
        Array.from({ length: 10 }, (_, j) => j),
      ]),
    ),
    history: Array.from({ length: 60 }, (_, i) => [
      now - (60 - i) * 3600000,
      i % 20,
      "read",
      1,
      500 + i,
      0.5,
      0,
      1800,
    ]),
  };
}
test("a confidence edit replaces one delayed answer, including first mastery", () => {
  const s = emptyProgress();
  s.words = sample().words;
  s.activity = { 0: { intro: 1, replay: 3, lookup: 1 } };
  const record = observation(s, 0, "read", now, 450, 700);
  const grade = gradeableAttempt(
    s,
    0,
    "boek",
    "2026-7-20",
    now,
    true,
    undefined,
    450,
  );
  grade(false);
  record(true);
  assert.equal(s.history![0][6], 7);
  const prior = s.history![0][5];
  assert(prior > 0 && prior < 1);
  grade(true);
  record(false);
  assert.deepEqual(s.history, [[now, 0, "read", 0, 450, prior, 0, 700]]);
  assert.deepEqual(parseBackup(makeBackup(s, 50), 50).history, s.history);
  assert(!validHistory(Array(historyLimit + 1).fill(s.history![0]), 50));
  s.history![0][5] = 2;
  assert.throws(() => makeBackup(s, 50));
});
test("projection is deterministic, skips set-aside words and gates cold starts", () => {
  const s = sample(),
    r = analyze(s);
  assert.deepEqual(r, analyze(s));
  assert(
    r.finish && r.finish.low <= r.finish.mid && r.finish.mid <= r.finish.high,
  );
  assert.equal(r.model.tested, 40);
  assert.equal(r.model.base, 0.25);
  assert(r.model.use);
  assert.equal(r.weekly.recalled, 20);
  for (let i = 1; i < 4; i++)
    assert(r.horizons[i].expected < r.horizons[i - 1].expected);
  s.history = [];
  assert.equal(analyze(s).finish, undefined);
  s.known = [0];
  assert.equal(analyze(s).horizons[0].map[0], -1);
});
test("the first held-out answer cannot train its own prediction", () => {
  const s = sample();
  s.history.length = 21;
  const a = analyze(s);
  s.history[20][3] = 0;
  const b = analyze(s);
  assert(
    Math.abs(Math.sqrt(a.model.error) + Math.sqrt(b.model.error) - 1) < 1e-8,
  );
  assert(!a.model.use);
  for (const row of s.history) row[2] = "flash";
  assert.equal(analyze(s).weekly.accuracy, null);
});
