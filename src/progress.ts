import type { Progress } from "./model.ts";
import { emptyProgress, validate, parseBackup } from "./backup.ts";

// Only one deck ID changes per interaction. Cache groups of numeric keys
// in the same ascending order JSON.stringify uses. All other fields (including
// the rolling history) are serialized fresh. There is still one atomic record.
function snapshotEncoder(size: number) {
  const blockSize = 64;
  const cache = new Map<string, string[]>();
  return (value: Progress, id: number) => {
    const fields: string[] = [];
    for (const [key, field] of Object.entries(value)) {
      if (field === undefined) continue;
      let encoded: string;
      if (key === "words" || key === "activity") {
        const blocks = cache.get(key) ?? [];
        const dirty = Math.floor(id / blockSize);
        for (let start = 0, b = 0; start < size; start += blockSize, b++) {
          if (b !== dirty && blocks[b] !== undefined) continue;
          const part: Record<number, unknown> = {};
          for (let i = start; i < Math.min(start + blockSize, size); i++) {
            if (field[i] !== undefined) part[i] = field[i];
          }
          blocks[b] = JSON.stringify(part).slice(1, -1);
        }
        cache.set(key, blocks);
        encoded = "{" + blocks.filter(Boolean).join(",") + "}";
      } else encoded = JSON.stringify(field);
      fields.push(JSON.stringify(key) + ":" + encoded);
    }
    return "{" + fields.join(",") + "}";
  };
}

// Keep the original Dutch record as the only persistent source of truth.
// A temporary copy survives the service-worker reload in this tab only.
const transfer = "woord-update-in-flight";
export function openProgress(key: string, size: number) {
  const read = () => localStorage.getItem(key);
  function decode(raw: string | null): Progress {
    if (raw === null) throw Error();
    const value = JSON.parse(raw);
    validate(value, size);
    return value;
  }
  let encode: ReturnType<typeof snapshotEncoder> | undefined;
  let validated: Progress | undefined;
  let original: string | null | undefined,
    data = emptyProgress(),
    issue = "",
    pending: string | null | undefined;
  try {
    original = read();
    if (original !== null) data = decode(original);
    validated = data;
  } catch {
    issue =
      "Woord couldn’t read this device’s record. Saving and updates are paused to protect it.";
  }
  try {
    pending = sessionStorage.getItem(transfer);
    if (pending !== null) {
      const before = decode(pending);
      if (original === null && !issue) {
        data = before;
        write(before);
      }
      if (original === pending) sessionStorage.removeItem(transfer);
      else
        issue ||=
          "The record changed during the update. Check both records before continuing.";
    }
  } catch {
    if (pending)
      issue ||=
        "Woord couldn’t finish transferring progress. Save a JSON file before leaving.";
  }
  function write(value: Progress, changed: Progress = value, id?: number) {
    // Validate the live record directly. Decoding the entire serialized history
    // on every tap duplicates the word and activity trees just before paint.
    // A replacement or a previous failed write requires a complete check.
    const check = validated === value ? changed : value;
    validated = undefined;
    validate(check, size);
    // Discard all fragments on restore, a full save or a failed write.
    // Small records are faster to serialize directly.
    const previous = encode;
    encode = undefined;
    const incremental =
      check !== value && id !== undefined && (original?.length ?? 0) > 64000
        ? (previous ?? snapshotEncoder(size))
        : undefined;
    const raw = incremental ? incremental(value, id!) : JSON.stringify(value);
    if (raw !== original) {
      localStorage.setItem(key, raw);
      if (read() !== raw) throw Error();
      original = raw;
    }
    encode = incremental;
    validated = value;
  }
  function current() {
    if (issue || original === undefined || read() !== original) throw Error();
  }
  function save(value: Progress) {
    current();
    write(value);
  }
  // Loaded/restored records are fully validated. A lesson action mutates
  // only one word, its practice counters, today's log and small metadata.
  // Keep the entire snapshot synchronous and atomic, including on iOS exit.
  function saveInteraction(value: Progress, id: number, today?: string) {
    current();
    const word = value.words[id],
      counters = value.activity?.[id];
    write(
      value,
      {
        ...value,
        words: word ? { [id]: word } : {},
        activity: counters ? { [id]: counters } : undefined,
        days: today && value.days[today] ? { [today]: value.days[today] } : {},
        drawings: undefined,
        // Only the newest first answer can change during an interaction.
        history: value.history?.slice(-1),
      },
      id,
    );
  }
  function prepare(value: Progress, stage = true) {
    if (original === undefined) throw Error();
    current();
    if (original === null) {
      if (JSON.stringify(value) !== JSON.stringify(emptyProgress()))
        throw Error();
      return;
    }
    if (JSON.stringify(value) !== JSON.stringify(decode(original)))
      throw Error();
    if (!stage) return;
    sessionStorage.setItem(transfer, original);
    if (sessionStorage.getItem(transfer) !== original) throw Error();
  }
  function replace(value: Progress) {
    // Only after an explicit restore confirmation. Refuse concurrent changes.
    if (original === undefined || read() !== original) throw Error();
    write(value);
    if (pending) sessionStorage.removeItem(transfer);
    issue = "";
  }
  function candidates() {
    const found = [];
    // Read only user-created files left by previous releases. Never create one.
    for (const [name, get] of [
      ["Before update", () => decode(sessionStorage.getItem(transfer))],
      [
        "Saved Dutch record",
        () => parseBackup(localStorage.getItem("woord-backup-all-v2")!, size),
      ],
      [
        "Saved Dutch record",
        () => {
          const old = JSON.parse(localStorage.getItem(key + "-backup")!);
          if (old?.course !== "nl" || old.version !== 1) throw Error();
          return validate(old, size);
        },
      ],
    ] as const) {
      try {
        const value = get();
        if (JSON.stringify(value) !== original) found.push({ name, value });
      } catch {}
    }
    return found;
  }
  return {
    data,
    issue,
    save,
    saveInteraction,
    prepare,
    replace,
    candidates,
    current,
  };
}
