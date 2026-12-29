import { zh, t, text } from "../locale.ts";
import { html } from "lit";
import { glyph } from "./icons.ts";

export function welcome(restore: (e: Event) => void) {
  return html`<section class="start-page">
    <div class="language-switch">
      <button data-a="langEn" lang="en" aria-pressed=${!zh}>English</button
      ><button data-a="langZh" lang="zh-CN" aria-pressed=${zh}>简体中文</button>
    </div>
    <div class="start-logo"><img src="./logo.svg" alt="" />Woord</div>
    <div class="start-art"><h1>Hallo!</h1></div>
    <div>
      <h2>
        ${zh ? html`学会最常用的<br />2,000 个荷兰语单词` : html`Your first 2,000<br />Dutch words`}
      </h2>
      <p>
        ${text("Learn a few words each day. Practice offline and pick up where you left off.", "每天学几个新词，随时离线练习。下次打开，接着上次的进度学。")}
      </p>
    </div>
    <div class="start-actions">
      <button class="primary" data-a="offline">
        ${t("Start learning")} ${glyph("arrow-right")}
      </button>
      <button data-a="startRestore">${t("Restore a backup")}</button>
      <input
        type="file"
        accept=".json,application/json"
        hidden
        @change=${restore}
      />
      <small>${t("Progress stays on this device.")}</small>
    </div>
  </section>`;
}
