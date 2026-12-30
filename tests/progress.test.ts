import assert from "node:assert/strict";
import { openProgress } from "../src/progress.ts";
import { makeBackup, emptyProgress } from "../src/backup.ts";
import { milestone } from "../src/forecast.ts";
function storage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => m.set(k, v),
    removeItem: (k: string) => m.delete(k),
    size: () => m.size,
  };
}
Object.defineProperty(globalThis, "localStorage", { value: storage() });
Object.defineProperty(globalThis, "sessionStorage", { value: storage() });
const key = "woord-v1",
  open = () => openProgress(key, 2000);
const data = {
  ...emptyProgress(),
  stars: [2],
  known: [90],
  days: { "2026-2-2": [1, 2] },
  words: {
    1: { right: 3, count: 4, level: 2, due: 1234, guessedRight: 1 },
    2: { right: 0, count: 1, level: 0, due: 456 },
  },
};
const stats = milestone(data);
assert.equal(stats.count, 1);
assert.equal(stats.studied.count, 2);
assert.equal(stats.recalls, 2);
const blank = open();
open().save(data);
assert.throws(() => blank.save(emptyProgress()));
assert.throws(() => blank.prepare(emptyProgress()));
assert.deepEqual(open().data, data);
open().prepare(data);
assert.equal(sessionStorage.size(), 1);
assert.deepEqual(open().data, data);
assert.equal(sessionStorage.size(), 0);
open().prepare(data);
localStorage.removeItem(key);
assert.deepEqual(open().data, data);
assert.deepEqual(JSON.parse(localStorage.getItem(key)!), data);
open().prepare(data);
const newer = { ...data, stars: [2, 3] };
openProgress(key, 2000).save(newer);
assert.deepEqual(open().data, newer);
localStorage.setItem(key, "{");
const broken = open();
assert.ok(broken.issue);
assert.throws(() => broken.save(data));
assert.equal(localStorage.getItem(key), "{");
localStorage.setItem("woord-backup-all-v2", makeBackup(data, 2000));
assert.deepEqual(broken.candidates()[0].value.words, data.words);
broken.replace(data);
assert.deepEqual(open().data, data);

// A fast lesson save still checks the modified record and rejects stale tabs.
const active = open();
const stale = open();
const card = active.data.words[1];
card.right = 4;
active.saveInteraction(active.data, 1, "2026-2-2");
assert.equal(open().data.words[1].right, 4);
assert.throws(() => stale.saveInteraction(stale.data, 1));
card.right = 5;
assert.throws(() => active.saveInteraction(active.data, 1));
assert.throws(() => active.saveInteraction(active.data, 2));
assert.equal(open().data.words[1].right, 4);
