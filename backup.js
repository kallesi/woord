import { validModel } from "./memory.js";
import { plans } from "./forecast.js";
export const emptyProgress = () => ({
  words: {},
  stars: [],
  days: {},
});
function validate(s, size) {
  const valid = (i) => Number.isInteger(i) && i >= 0 && i < size;
  if (
    [s.days, s.words].some(
      (x) => !x || typeof x !== "object" || Array.isArray(x),
    ) ||
    (s.model !== undefined && !validModel(s.model)) ||
    (s.known !== undefined &&
      (!Array.isArray(s.known) || !s.known.every(valid))) ||
    (s.plan !== undefined &&
      (!plans.includes(s.plan.months) ||
        !Number.isFinite(s.plan.start) ||
        !Number.isFinite(new Date(s.plan.start).getTime()))) ||
    (s.deviceVoice !== undefined && typeof s.deviceVoice !== "boolean") ||
    !s.stars.every(valid) ||
    !Object.entries(s.words).every(
      ([i, w]) =>
        valid(+i) &&
        String(+i) === i &&
        Number.isFinite(w.due) &&
        (w.reached === undefined || typeof w.reached === "boolean") &&
        (w.last === undefined || Number.isFinite(w.last)) &&
        w.count >= 0 &&
        w.right >= 0 &&
        w.right <= w.count &&
        Number.isInteger(w.level) &&
        w.level >= 0 &&
        w.level <= 7 &&
        Number.isInteger(w.count) &&
        Number.isInteger(w.right),
    ) ||
    !Object.entries(s.days).every(
      ([d, v]) => /^\d{4}-\d{1,2}-\d{1,2}$/.test(d) && v.every(valid),
    )
  )
    throw Error();

  const { plan, words, stars, days, known, model, deviceVoice } = s;
  return { plan, words, stars, days, known, model, deviceVoice };
}
function sizeOf(c) {
  return Object.values(c.locales)[0].deck.length;
}
export function makeBackup(catalog, storage, active, state) {
  const courses = {};
  for (const c of catalog) {
    const data =
      c.code === active
        ? state
        : (JSON.parse(storage.getItem(c.key)) ?? emptyProgress());
    courses[c.code] = validate(data, sizeOf(c));
  }
  return JSON.stringify({
    app: "Woord",
    version: 2,
    savedAt: new Date().toISOString(),
    courses,
  });
}
export function parseBackup(text, catalog) {
  const b = JSON.parse(text);
  if (
    b.app !== "Woord" ||
    b.version !== 2 ||
    !b.courses ||
    Array.isArray(b.courses) ||
    !Number.isFinite(Date.parse(b.savedAt))
  )
    throw Error();
  const entries = Object.entries(b.courses);
  if (!entries.length) throw Error();
  // Validate every included course before writing any progress.
  return entries.map(([code, data]) => {
    const c = catalog.find((c) => c.code === code);
    if (!c) throw Error();
    return { code, key: c.key, data: validate(data, sizeOf(c)) };
  });
}
export function applyBackup(entries, storage) {
  const changes = entries.map(({ key, data }) => ({
    key,
    before: storage.getItem(key),
    after: JSON.stringify(data),
  }));
  // Apply shrinking changes first so rollback also fits within the quota.
  changes.sort(
    (a, b) =>
      a.after.length -
      (a.before?.length ?? 0) -
      (b.after.length - (b.before?.length ?? 0)),
  );
  const applied = [];
  try {
    for (const change of changes) {
      storage.setItem(change.key, change.after);
      applied.push(change);
    }
  } catch (error) {
    for (const { key, before } of applied.reverse()) {
      if (before === null) storage.removeItem(key);
      else storage.setItem(key, before);
    }
    throw error;
  }
}
