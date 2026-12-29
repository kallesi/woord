import { html } from "lit";
import { glyph } from "./icons.ts";

export function welcome(restore: (e: Event) => void) {
  return html`<section class="start-page">
    <div class="start-logo"><img src="./logo.svg" alt="" />Woord</div>
    <div class="start-art"><h1>Hallo!</h1></div>
    <div>
      <h2>Your first 2,000<br />Dutch words</h2>
      <p>
        Learn a few words each day. Practice offline and pick up where you left
        off.
      </p>
    </div>
    <div class="start-actions">
      <button class="primary" data-a="offline">
        Start learning ${glyph("arrow-right")}
      </button>
      <button data-a="startRestore">Restore a backup</button>
      <input
        type="file"
        accept=".json,application/json"
        hidden
        @change=${restore}
      />
      <small>Progress stays on this device.</small>
    </div>
  </section>`;
}
