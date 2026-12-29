import { emptyProgress, validate } from "./backup.ts";
import type { Progress } from "./model.ts";
import { DriveError, type Drive } from "./drive.ts";

// One file per installation, so concurrent offline edits never overwrite
// another device's file. Logical counters do not depend on device time.
type Clock = Record<string, number>;
interface Snapshot {
  device: string;
  clock: Clock;
  data: Progress;
  savedAt: number;
}
interface Checkpoint {
  clock: Clock;
  digest: string;
}
export interface Config {
  client: string;
  device: string;
  account?: string;
  workerUrl?: string;
  pairing?: import("./personal.ts").Pairing;
  base?: Checkpoint;
  last?: number;
}
const invalid = () =>
  new DriveError(
    "Unrecognized Drive data. Sync paused to protect your progress.",
  );
const uuid = /^[a-f0-9-]{36}$/;
function decode(text: string, size: number): Snapshot {
  try {
    const s = JSON.parse(text);
    if (
      s.format !== 1 ||
      !uuid.test(s.device) ||
      !Number.isFinite(s.savedAt) ||
      !s.clock?.[s.device] ||
      !Object.entries(s.clock).every(
        ([k, v]) => uuid.test(k) && Number.isSafeInteger(v) && Number(v) > 0,
      )
    )
      throw invalid();
    return { ...s, data: validate(s.data, size) };
  } catch {
    throw invalid();
  }
}
function covers(a: Clock, b: Clock) {
  return Object.entries(b).every(([id, n]) => a[id] >= n);
}
function combine(clocks: Clock[]) {
  const result: Clock = {};
  for (const clock of clocks)
    for (const [id, n] of Object.entries(clock))
      result[id] = Math.max(result[id] ?? 0, n);
  return result;
}
async function digest(text: string) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return Array.from(new Uint8Array(bytes), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
export interface Conflict {
  key: string;
  copies: Snapshot[];
}
export type Choice = { key: string; index: number };
export async function exchange(
  drive: Pick<Drive, "list" | "read" | "put">,
  config: Config,
  local: Progress,
  size: number,
  current: () => boolean,
  choice?: Choice,
) {
  const data = JSON.stringify(validate(local, size));
  const localHash = await digest(data);
  const entries = await drive.list();
  const files = await Promise.all(
    entries.map(async (e) => ({
      ...decode(await drive.read(e), size),
      id: e.id,
    })),
  );
  if (new Set(files.map((s) => s.device)).size !== files.length)
    throw invalid();
  const heads = files.filter(
    (s) => !files.some((t) => t !== s && covers(t.clock, s.clock)),
  );
  const clock = combine(files.map((s) => s.clock));
  const base = config.base;
  if ((files.length && !heads.length) || (base && !covers(clock, base.clock)))
    throw new DriveError(
      "Drive history is incomplete. Sync paused. Check your account and retry.",
    );
  const unchanged = base
    ? base.digest === localHash
    : data === JSON.stringify(emptyProgress());
  const same = heads.length === 1 && JSON.stringify(heads[0].data) === data;
  const conflict =
    heads.length > 1 ||
    (!same &&
      heads.length === 1 &&
      !unchanged &&
      (!base || !covers(base.clock, clock)));
  const key = localHash + JSON.stringify(heads.map((h) => [h.id, h.clock]));
  if (!current()) return;
  if (conflict && choice?.key !== key)
    return { conflict: { key, copies: heads } as Conflict };
  let selected = JSON.parse(data) as Progress;
  if (conflict && choice && choice.index >= 0)
    selected = heads[choice.index].data;
  const push = conflict || (!same && !unchanged);
  if (push) {
    clock[config.device] = (clock[config.device] ?? 0) + 1;
    const snapshot = {
      format: 1,
      device: config.device,
      clock,
      savedAt: Date.now(),
      data: selected,
    };
    await drive.put(
      files.find((f) => f.device === config.device)?.id,
      config.device,
      JSON.stringify(snapshot),
    );
  } else if (!same && heads.length) selected = heads[0].data;
  const text = JSON.stringify(selected);
  return {
    data: selected,
    changed: text !== data,
    base: { clock, digest: await digest(text) },
  };
}
