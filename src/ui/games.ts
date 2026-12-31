import { html } from "lit";

export function canal(done: number, total: number) {
  return html`<div class="waterway" aria-hidden="true">
    <svg viewBox="0 0 320 88" width="100%">
      <circle cx="255" cy="27" r="16" fill="#ffda88" />
      <path
        fill="#669795"
        d="M0 54V24L16 9l16 15v30h10V32l14-10 14 10v22h128V35l11-12 11 12v19h61V22l19-14 20 14v32"
      />
      <path
        fill="#ce5943"
        d="M25 54V29l12-10v-6h10v6l12 10v25h166V38l13-10 13 10v16h13V28l14-14 14 14v26"
      />
      <path
        stroke="#fff4cc"
        stroke-width="5"
        stroke-dasharray="6 5"
        d="M8 28h15M8 40h15M34 33h16M34 44h16M271 32h17M271 42h17M299 26h16M299 37h16"
      />
      <path
        d="M80 54q44-51 102 0"
        fill="none"
        stroke="#996452"
        stroke-width="9"
      />
      <path fill="#398699" d="M0 54h320v34H0z" />
      <path
        stroke="#90d5d6"
        stroke-width="2"
        stroke-linecap="round"
        stroke-dasharray="18 13 5 16"
        d="M6 62h308M26 76h285"
      />
    </svg>
    <svg
      class="sail"
      viewBox="0 0 44 48"
      style="left:${9 + (82 * done) / total}%"
    >
      <path fill="#183952" d="M2 36h40l-7 9H10zM21 3h2v35h-2z" />
      <path fill="#ffae31" d="M19 6v27H2z" />
      <path fill="#fffdf3" d="M25 12v21h16z" />
    </svg>
  </div>`;
}

// Keep the letter tray local to this question. The lesson handles grading,
// confidence changes, retries, pronunciation and feedback as usual.
export function bindTiles(
  main: HTMLElement,
  word: string,
  answer: (ok: boolean) => void,
  shuffle: <T>(a: T[]) => T[],
  mark: () => void,
) {
  const tray = main.querySelector<HTMLElement>(".letters")!;
  const slots = main.querySelector<HTMLElement>(".slots")!;
  const undo = main.querySelector<HTMLButtonElement>(".undo-tile")!;
  const extra = shuffle(
    [..."abcdefghijklmnopqrstuvwxyz"].filter((c) => !word.includes(c)),
  ).slice(0, 2);
  const letters = shuffle([...word, ...extra]);
  if (letters.join("").startsWith(word)) letters.reverse();
  const picked: HTMLButtonElement[] = [];
  // One destination per letter keeps the word width constant, including
  // repeated letters. Animate the destination from the tapped key's bounds.
  const targets = Array.from(word, () => {
    const target = document.createElement("span");
    target.textContent = "·";
    slots.append(target);
    return target;
  });
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  undo.disabled = true;
  function pick(button: HTMLButtonElement) {
    if (button.disabled || picked.length === word.length) return;
    mark();
    const target = targets[picked.length];
    const duration = reduced.matches ? 0 : 145;
    // Batch geometry reads before any DOM changes. Account for the lesson
    // scale on small screens so the flight starts exactly under the finger.
    const from = button.getBoundingClientRect(),
      to = target.getBoundingClientRect();
    const scale = main.getBoundingClientRect().width / main.offsetWidth || 1;
    const dx = (from.left - to.left + (from.width - to.width) / 2) / scale;
    const dy = (from.top - to.top + (from.height - to.height) / 2) / scale;
    picked.push(button);
    button.disabled = true;
    target.textContent = button.textContent;
    undo.disabled = false;
    const flight = duration
      ? target.animate(
          [
            { transform: `translate3d(${dx}px,${dy}px,0) scale(1.22)` },
            { transform: "translate3d(0,0,0) scale(1)" },
          ],
          { duration, easing: "cubic-bezier(.16,.76,.32,1)" },
        )
      : null;
    if (picked.length === word.length) {
      undo.disabled = true;
      const correct = picked.map((b) => b.textContent).join("") === word;
      const submit = () => {
        // Never let an animation from a dismissed lesson grade a new card.
        if (slots.isConnected) answer(correct);
      };
      if (flight) flight.finished.then(submit, submit);
      else submit();
    }
  }
  for (const letter of letters) {
    const button = document.createElement("button");
    button.textContent = letter;
    button.onclick = () => pick(button);
    tray.append(button);
  }
  undo.onclick = () => {
    const last = picked.pop();
    if (!last) return;
    last.disabled = false;
    const target = targets[picked.length];
    target.getAnimations().forEach((a) => a.cancel());
    target.textContent = "·";
    undo.disabled = !picked.length;
  };
}

// Desktop keys trigger exactly the same controls as tapping. No document
// listeners are retained per lesson, and IME / editing shortcuts pass through.
document.addEventListener("keydown", (event) => {
  if (
    event.defaultPrevented ||
    event.isComposing ||
    event.ctrlKey ||
    event.metaKey ||
    event.altKey ||
    event.repeat ||
    document.querySelector("dialog[open]") ||
    document.activeElement?.matches("input,textarea,[contenteditable]")
  )
    return;
  const task = document.querySelector<HTMLElement>("main.lesson .tile-task");
  if (!task) return;
  const key = event.key.toLowerCase();
  const button =
    key === "backspace"
      ? task.querySelector<HTMLButtonElement>(".undo-tile")
      : Array.from(
          task.querySelectorAll<HTMLButtonElement>(".letters button:enabled"),
        ).find((b) => b.textContent === key);
  if (button) {
    event.preventDefault();
    button.click();
  }
});
