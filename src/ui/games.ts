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
  function draw() {
    const spelling = picked.map((b) => b.textContent).join("");
    slots.textContent = spelling + "·".repeat(word.length - picked.length);
    undo.disabled = !picked.length;
    if (picked.length === word.length) answer(spelling === word);
  }
  for (const letter of letters) {
    const button = document.createElement("button");
    button.textContent = letter;
    button.onclick = () => {
      button.disabled = true;
      picked.push(button);
      draw();
    };
    tray.append(button);
  }
  undo.onclick = () => {
    const last = picked.pop();
    if (last) last.disabled = false;
    draw();
  };
  draw();
}
