import { html } from "lit";
import { join } from "lit/directives/join.js";

// The course marker denotes a whole word, regardless of its letter count.
export function sentence(line: string) {
  return join(
    line.split("___"),
    html`<span
      class="word-blank"
      role="img"
      aria-label="ontbrekend woord"
    ></span>`,
  );
}
