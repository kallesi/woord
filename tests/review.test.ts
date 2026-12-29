import type { Word } from "../src/model.ts";
import assert from "node:assert/strict";
import { recordAttempt } from "../src/review.ts";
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
