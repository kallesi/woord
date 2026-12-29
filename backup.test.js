import {
  makeBackup,
  parseBackup,
  applyBackup,
  emptyProgress,
} from "./backup.js";
import assert from "node:assert/strict";
const catalog = ["nl", "es", "fr"].map((code) => ({
  code,
  key: code,
  locales: { en: { deck: [1, 2, 3] } },
}));
const data = new Map([
  [
    "nl",
    JSON.stringify({ ...emptyProgress(), plan: { months: 6, start: 1000 } }),
  ],
]);
const storage = {
  getItem: (k) => data.get(k) ?? null,
  setItem: (k, v) => data.set(k, v),
  removeItem: (k) => data.delete(k),
};
const text = makeBackup(catalog, storage, "es", {
  ...emptyProgress(),
  plan: { months: 12, start: 1000 },
});
const entries = parseBackup(text, catalog);
assert.deepEqual(
  entries.map((c) => c.data.plan?.months),
  [6, 12, undefined],
);
const corrupt = JSON.parse(text);
corrupt.courses.fr.stars = [4];
assert.throws(() => parseBackup(JSON.stringify(corrupt), catalog));
assert.throws(() =>
  parseBackup(JSON.stringify({ version: 1, ...emptyProgress() }), catalog),
);
data.set(
  "nl",
  JSON.stringify({ ...emptyProgress(), plan: { months: 36, start: 1000 } }),
);
const before = new Map(data);
assert.throws(() =>
  applyBackup(entries, {
    ...storage,
    setItem(k, v) {
      if (k === "fr") throw Error("quota");
      storage.setItem(k, v);
    },
  }),
);
assert.deepEqual(data, before);
applyBackup(entries, storage);
assert.equal(JSON.parse(data.get("nl")).plan.months, 6);
assert.equal(JSON.parse(data.get("es")).plan.months, 12);
