import assert from "node:assert/strict";
import { profile } from "../src/skills.ts";
import { emptyProgress, makeBackup, parseBackup } from "../src/backup.ts";
const state = emptyProgress();
const sets = { A1: Array.from({ length: 10 }, (_, i) => i), A2: [10], B1: [] };
assert.equal(profile(state, sets).level, undefined);
for (let i = 0; i < 10; i++)
  state.words[i] = {
    level: 2,
    right: 2,
    due: 1,
    count: 3,
    context: i < 8,
    listening: i < 7,
  };
assert.equal(profile(state, sets).level, undefined);
state.words[7].listening = true;
const restored = parseBackup(makeBackup(state, 2000), 2000);
assert.equal(profile(restored, sets).level, "A1");
assert.equal(profile(restored, sets).rows[0].context.percent, 80);
assert.equal(profile(restored, sets).typing.total, 0);
Object.assign(state.words[0], { context: "yes" });
assert.throws(() => makeBackup(state, 2000));
