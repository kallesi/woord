import { activity, practiceAttempt, totals } from "../src/activity.ts";
import type { Word } from "../src/model.ts";
import assert from "node:assert/strict";
import { gradeableAttempt, recordAttempt } from "../src/review.ts";
import { makeBackup, parseBackup, emptyProgress } from "../src/backup.ts";
import { milestone } from "../src/forecast.ts";
const day = 86400000,
  now = 100 * day;
const state = emptyProgress();
const w: Word = (state.words[0] = { due: 0, level: 0, count: 0, right: 0 });
const attempt = (
  opts: Partial<{ ok: boolean; typed: boolean; guessed: boolean }> = {},
  time = now,
) =>
  recordAttempt(
    state,
    w,
    "ik",
    { ok: true, typed: true, guessed: false, ...opts },
    time,
  );
attempt({ guessed: true });
assert.equal(w.due, now + day);
assert.equal(w.level, 0);
assert.equal(w.right, 1);
assert.equal(milestone(state).count, 0);
attempt({}, now + day);
assert.equal(w.level, 1);
assert.equal(milestone(state).count, 1);
for (const [age, level, typed, offset, eligible] of [
  [29, 5, true, 0, false],
  [30, 4, true, 0, false],
  [30, 5, false, 0, false],
  [30, 5, true, 1, false],
  [30, 5, true, 0, true],
  [61, 6, true, 0, true],
] as const) {
  Object.assign(w, { level, last: now - age * day, due: now + offset });
  assert.equal(attempt({ typed }), eligible);
}
assert.deepEqual(w.check30, { at: now, passed: true });
attempt({ guessed: true }, now + 120 * day);
assert.equal(w.check30.passed, false);
assert.equal(w.level, 7);
assert.equal(w.due, now + 121 * day);
const restored = parseBackup(makeBackup(state, 2000), 2000);
assert.deepEqual(restored.words, state.words);
Object.assign(w.check30, { passed: "true" });
assert.throws(() => makeBackup(state, 2000));
attempt({ ok: false }, now + 151 * day);
assert.equal(w.level, 0);
assert.equal(w.due, now + 151 * day + 600000);
assert.equal(w.check30.passed, false);

const revised = emptyProgress();
revised.words[3] = { level: 4, count: 4, right: 4, last: now - day, due: now };
const apply = gradeableAttempt(
  revised,
  3,
  "huis",
  "2026-01-01",
  now,
  true,
  "listening",
  3500,
);
apply(false);
const earned = JSON.stringify(revised);
assert.equal(revised.words[3].level, 5);
assert.equal(
  parseBackup(makeBackup(revised, 10), 10).words[3].selection?.ms,
  3500,
);
apply(true);
assert.equal(revised.words[3].level, 4);
assert.equal(revised.words[3].count, 5);
assert.equal(revised.words[3].listening, false);
assert.equal(revised.words[3].selection, undefined);
assert.equal(revised.words[3].guessedRight, 1);
assert.equal(revised.words[3].due, now + day);
assert.equal(revised.model?.n, 1);
apply(false);
assert.equal(JSON.stringify(revised), earned);
const delayedAttempt = gradeableAttempt(
  revised,
  3,
  "huis",
  "2026-02-01",
  now + 31 * day,
  true,
  "typing",
);
delayedAttempt(false);
assert.equal(revised.words[3].check30?.passed, true);
delayedAttempt(true);
assert.equal(revised.words[3].check30?.passed, false);
assert.equal(revised.model?.n, 2);

const practice = emptyProgress();
activity(practice, 4).intro = 1;
activity(practice, 4).replay = 2;
const redo = practiceAttempt(practice, 4, "retry", true);
redo(false);
redo(true);
assert.equal(totals(practice).correct, 0);
redo(false);
practiceAttempt(practice, 4, "repeat", false)(true);
practiceAttempt(practice, 7, "match", true)(false);
practiceAttempt(practice, 9, "placement", false)(false);
const reloadedActivity = parseBackup(makeBackup(practice, 10), 10);
assert.deepEqual(totals(reloadedActivity, 4), {
  attempts: 2,
  correct: 1,
  guesses: 1,
  exposures: 1,
  replays: 2,
});
assert.equal(totals(reloadedActivity).attempts, 4);
assert.deepEqual(reloadedActivity.words, {});
assert.equal(milestone(reloadedActivity).count, 0);
activity(reloadedActivity, 4).retry!.correct = 2;
assert.throws(() => makeBackup(reloadedActivity, 10));

// A model state begins at the next graded attempt without reconstructing history.
import { weekRecall } from "../src/recall.ts";
import { reviewOrder } from "../src/memory.ts";
import { pace } from "../src/forecast.ts";
const scored = emptyProgress();
scored.words[0] = { level: 2, count: 4, right: 3, last: now - day, due: now };
assert.equal(weekRecall(scored.words[0], now), undefined);
const grade = gradeableAttempt(
  scored,
  0,
  "huis",
  "2026-01-01",
  now,
  true,
  "typing",
);
grade(false);
const good = structuredClone(scored.words[0]);
assert.equal(good.due, now + 7 * day);
assert.equal(good.level, 3);
assert.ok(weekRecall(good, now)! > weekRecall(good, now + day)!);
grade(true);
assert.ok(weekRecall(scored.words[0], now)! < weekRecall(good, now)!);
assert.equal(scored.words[0].level, 2);
grade(false);
assert.deepEqual(scored.words[0], good);
gradeableAttempt(
  scored,
  0,
  "huis",
  "2026-01-08",
  now + 7 * day,
  true,
  undefined,
)(false);
assert.ok(scored.words[0].fsrs!.stability > good.fsrs!.stability);
assert.equal(scored.words[0].due, now + 21 * day);
gradeableAttempt(
  scored,
  1,
  "trein",
  "2026-01-08",
  now + 7 * day,
  false,
  undefined,
)(false);
const plain = structuredClone(scored);
for (const word of Object.values(plain.words)) delete word.fsrs;
const words: import("../src/model.ts").Deck = [
  ["huis", "house", 1, 1],
  ["trein", "train", 2, 1],
];
const later = now + 25 * day;
const planFor = (s: typeof scored) =>
  pace(s, 2, "2026-01-26", 6, new Date(later));
assert.deepEqual(planFor(scored), planFor(plain));
assert.deepEqual(
  reviewOrder(scored, words, [0, 1], later),
  reviewOrder(plain, words, [0, 1], later),
);
assert.deepEqual(parseBackup(makeBackup(scored, 2), 2).words, scored.words);
scored.words[0].fsrs!.stability = 0;
assert.throws(() => makeBackup(scored, 2));

// Compare an existing TypeScript backup with Rust across a lapse, a same-day
// success and a spaced success. Rust stores f32, so compare to measured tolerance.
const migrated = emptyProgress();
migrated.words[0] = {
  count: 3,
  right: 3,
  level: 3,
  due: 11 * day,
  last: 4 * day,
  fsrs: { stability: 19.83347414, difficulty: 2.1043314 },
};
for (const [date, ok, stability, difficulty, recall] of [
  [11, false, 1.86424555, 7.38997579, 0.78819328],
  [11, true, 1.88014422, 7.37781382, 0.78900459],
  [17, true, 8.62530383, 7.36566474, 0.91369301],
] as const) {
  const card = migrated.words[0];
  recordAttempt(
    migrated,
    card,
    "huis",
    { ok, guessed: false, typed: true },
    date * day,
  );
  assert.ok(Math.abs(card.fsrs!.stability - stability) < 0.0001);
  assert.ok(Math.abs(card.fsrs!.difficulty - difficulty) < 0.0001);
  assert.ok(Math.abs(weekRecall(card, date * day)! - recall) < 0.00001);
}

// Confidence toggles recompute a single observation with three FSRS ratings.
const uncertain = emptyProgress();
uncertain.words[2] = {
  level: 1,
  right: 1,
  count: 1,
  due: now,
  last: now - day,
};
const revise = gradeableAttempt(
  uncertain,
  2,
  "fiets",
  "2026-1-1",
  now,
  true,
  "typing",
);
revise(false);
const goodStability = uncertain.words[2].fsrs!.stability;
revise(false, true);
const hard = uncertain.words[2].fsrs!.stability;
assert.ok(hard < goodStability);
assert.equal(uncertain.words[2].level, 2);
assert.equal(uncertain.words[2].due, now + 1.5 * day);
assert.equal(uncertain.words[2].typing, true);
assert.equal(uncertain.words[2].guessedRight, undefined);
assert.deepEqual(
  parseBackup(makeBackup(uncertain, 10), 10).words,
  uncertain.words,
);
revise(true);
assert.ok(uncertain.words[2].fsrs!.stability < hard);
assert.equal(uncertain.words[2].level, 1);
assert.equal(uncertain.model?.n, 1);
assert.equal(uncertain.words[2].count, 2);

import { perLetter } from "../src/typing.ts";
assert.equal(perLetter({ firstMs: 2000, spanMs: 600 }, "huis"), 200);
assert.equal(perLetter({ firstMs: 500, spanMs: 1200 }, "fietsen"), 200);
assert.equal(perLetter({ firstMs: 500, spanMs: 0 }, "u"), 0);
const timedWord = activity(uncertain, 2);
timedWord.entry = { spelling: { firstMs: 500, spanMs: 700 } };
timedWord.quartersOff = 1;
assert.deepEqual(
  parseBackup(makeBackup(uncertain, 10), 10).activity,
  uncertain.activity,
);
timedWord.entry.spelling!.spanMs = -1;
assert.throws(() => makeBackup(uncertain, 10));
