import { html, nothing } from "lit";
import type { Cloud } from "../cloud.ts";
import type { Progress } from "../model.ts";
import { glyph } from "./icons.ts";

export function welcome() {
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
      <button class="primary" data-a="drive">
        Set up Google Drive ${glyph("arrow-right")}
      </button>
      <button data-a="offline">Skip · Offline only</button>
      <small>You can change this in Settings.</small>
    </div>
  </section>`;
}
const summary = (p: Progress) =>
  Object.keys(p.words).length +
  " words · " +
  Object.keys(p.days).length +
  " days · " +
  p.stars.length +
  " saved";
export function drivePanel(cloud: Cloud, state: Progress) {
  const { config, authorized, conflict, busy } = cloud;
  return html`<section class="drive-panel">
    <p>
      Sync your progress with the same Google account and client ID on each
      device. Woord uses a private app folder in your Drive.
    </p>
    ${
      !config
        ? html`<details>
            <summary>Get your own client ID</summary>
            <ol>
              <li>
                In
                <a
                  href="https://console.cloud.google.com/apis/library/drive.googleapis.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  >Google Cloud</a
                >, create or select a project and enable the Google Drive API.
              </li>
              <li>
                Configure Google Auth Platform. Add your Google account as a
                test user if the app is in testing.
              </li>
              <li>
                Create a
                <a
                  href="https://console.cloud.google.com/auth/clients"
                  target="_blank"
                  rel="noopener noreferrer"
                  >Web application OAuth client</a
                >. Add this exact authorized JavaScript origin.
              </li>
            </ol>
            <input
              aria-label="Authorized JavaScript origin"
              readonly
              .value=${location.origin}
              @click=${(e: Event) => (e.target as HTMLInputElement).select()}
            />
            <p>
              Use only a client you control. Never enter a client secret or API
              key.
            </p>
          </details>`
        : nothing
    }
    ${
      !authorized
        ? html`<label for="drive-id">Web OAuth client ID</label>
            <input
              id="drive-id"
              autocapitalize="off"
              autocomplete="off"
              autocorrect="off"
              spellcheck="false"
              placeholder="Paste your client ID"
              .value=${config?.client ?? ""}
              ?readOnly=${!!config || busy}
            />
            <small
              >Woord remembers the client ID on this device. Sign in again after
              restarting or when Google access expires.</small
            >`
        : nothing
    }
    <p
      class="drive-state"
      aria-live="polite"
      ?hidden=${cloud.status === "Offline only"}
    >
      ${cloud.status}${config?.last ? html`<small>Last synced ${new Date(config.last).toLocaleString()}</small>` : nothing}
    </p>
    ${
      !authorized && busy
        ? html`<button data-a="cancelLogin">Cancel sign-in</button>`
        : !authorized
          ? html`<button
              class="primary"
              data-a="driveLogin"
              ?disabled=${cloud.loading}
            >
              ${cloud.loading ? "Loading Google…" : cloud.ready ? "Sign in with Google" : "Retry loading Google"}
            </button>`
          : conflict
            ? html`<p>
                  Both copies changed. Choose one to replace progress across
                  devices. Save a backup first to keep this device’s copy.
                </p>
                <button data-a="shareFile">Save a backup</button>
                <button data-a="keepLocal" ?disabled=${busy}>
                  Keep this device<small>${summary(state)}</small>
                </button>
                ${conflict.copies.map((c, i) => html`<button data-a="keepDrive${i}" ?disabled=${busy}>Keep Drive · ${new Date(c.savedAt).toLocaleString()}<small>${summary(c.data)}</small></button>`)}`
            : html`<button class="primary" data-a="syncNow" ?disabled=${busy}>
                Sync now
              </button>`
    }
    ${config ? html`<button data-a="disconnect">Disconnect on this device</button><small>Disconnecting keeps your progress here and in Drive.</small>` : html`<button data-a="offline">Skip · Offline only</button>`}
  </section>`;
}
