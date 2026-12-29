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
