// Each question owns its field. A late timer must never grade the next card.
export function bindAnswer(
  input: HTMLInputElement,
  word: string,
  grade: (ok: boolean) => void,
) {
  let pending: number | undefined;
  let composing = false;
  const value = () => input.value.trim().normalize().toLowerCase();
  function check(immediate = false) {
    clearTimeout(pending);
    if (composing || !input.isConnected) return;
    const typed = value();
    if (!typed) return;
    if (typed === word || immediate) return grade(typed === word);
    // Give a full-length typo a moment for backspace or a keyboard correction.
    if (typed.length >= word.length) {
      pending = window.setTimeout(() => {
        if (input.isConnected && value() === typed) grade(false);
      }, 1200);
    }
  }
  input.addEventListener("compositionstart", () => {
    composing = true;
    clearTimeout(pending);
  });
  input.addEventListener("compositionend", () => {
    composing = false;
    check();
  });
  input.addEventListener("input", (event) => {
    if (!(event as InputEvent).isComposing) check();
  });
  input.form!.onsubmit = (event) => {
    event.preventDefault();
    check(true);
  };
  input.focus({ preventScroll: true });
}

// Capture only timestamps. The first letter includes reading/recall time,
// so an N-letter word has N-1 intervals. Corrections cost time, while the
// last tile's flight and the auto-submit delay never enter the measurement.
export interface EntryTime {
  firstMs: number;
  spanMs: number;
}
export function entryClock(start: number) {
  let first: number | undefined,
    last: number | undefined,
    invalid = false;
  return {
    mark(event?: Event) {
      const now = performance.now();
      if (
        event instanceof InputEvent &&
        (event.isComposing ||
          (event.inputType.startsWith("insert") &&
            (event.inputType !== "insertText" ||
              !event.data ||
              [...event.data].length !== 1)))
      )
        invalid = true;
      if (last !== undefined && now - last > 10000) invalid = true;
      first ??= now;
      last = now;
    },
    read(): EntryTime | undefined {
      if (
        invalid ||
        first === undefined ||
        last === undefined ||
        last === first ||
        last - start > 90000
      )
        return;
      return {
        firstMs: Math.round(first - start),
        spanMs: Math.round(last - first),
      };
    },
  };
}
export function perLetter(time: EntryTime, word: string) {
  const count = [...word.normalize()].length;
  return count > 1 ? time.spanMs / (count - 1) : 0;
}
