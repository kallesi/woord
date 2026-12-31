import { sentence } from "./sentence.ts";
import { zh, t, text } from "../locale.ts";
import { html, nothing } from "lit";
import { keyed } from "lit/directives/keyed.js";
import { glyph } from "./icons.ts";

export function welcome(
  restore: (e: Event) => void,
  page: number,
  choice?: string,
) {
  const panels = [
    [
      "Koffie of thee?",
      text("Coffee or tea?", "咖啡还是茶？"),
      text("Your first Dutch order", "第一次用荷兰语点单"),
      text(
        "Noor catches one word in a busy café. Koffie. That’s enough to start. Learn 2,000 common Dutch words, a few at a time.",
        "在热闹的咖啡馆里，诺尔听懂了一个词：koffie（咖啡）。这就是开始。每天学几个词，逐步掌握 2,000 个荷兰语高频词。",
      ),
      text(
        "A barista offers Noor coffee and tea.",
        "咖啡师让诺尔在咖啡和茶之间选择。",
      ),
    ],
    [
      choice === "koffie" ? "Een koffie, graag." : "Een ___, graag.",
      text("A coffee, please.", "请来一杯咖啡。"),
      text("What’s missing?", "空格里填什么？"),
      text("Help Noor order a coffee.", "帮诺尔点一杯咖啡。"),
      text(
        "Noor sails in a giant coffee cup.",
        "诺尔坐着巨大的咖啡杯在运河上航行。",
      ),
    ],
    [
      "Ik zet koffie.",
      text("I’m making coffee.", "我在煮咖啡。"),
      text("Listen for familiar words", "跟着画面听懂荷兰语"),
      text(
        "Noor hears koffie again in a video. Try a short Dutch tutorial where the actions help you follow the words. That’s comprehensible input.",
        "回到家，诺尔又听到了 koffie。学会几个词后，试着看能靠画面和动作听懂的荷兰语入门视频。这就是「可理解输入」。先看一段煮咖啡的教程吧。",
      ),
      text("Noor watches a Dutch coffee tutorial.", "诺尔在看荷兰语咖啡教程。"),
    ],
  ];
  const [line, translation, title, copy, alt] = panels[page];
  const last = page === panels.length - 1;
  return html`<section class="start-page">
    <div class="story-top">
      <div class="start-logo"><img src="./logo.svg" alt="" />Woord</div>
      <div class="language-switch">
        <button data-a="langEn" lang="en" aria-pressed=${!zh}>English</button>
        <button data-a="langZh" lang="zh-CN" aria-pressed=${zh}>
          简体中文
        </button>
      </div>
    </div>
    <div aria-live="polite">
      ${keyed(
        page,
        html`<div class="chapter">
          <div class="strip">
            <div class="comic scene-${page}" role="img" aria-label=${alt}></div>
            <div class="dialogue">
              <b lang="nl">${sentence(line)}</b><span>${translation}</span>
            </div>
          </div>
          <div class="story-index">
            ${panels.map((_, n) => html`<button data-a="panel${n}" aria-current=${n === page ? "step" : nothing} aria-label=${text("Panel ", "画面 ") + (n + 1)}></button>`)}
          </div>
          <h1>${title}</h1>
          ${
            page === 1
              ? html`<div class="story-try">
                  <div class="story-options">
                    ${(["thee", "koffie"] as const).map(
                      (word) =>
                        html`<button
                          lang="nl"
                          data-a=${"try-" + word}
                          ?disabled=${choice === "koffie"}
                          data-result=${choice === word ? (word === "koffie" ? "hit" : "miss") : nothing}
                        >
                          ${choice === word ? glyph(word === "koffie" ? "check" : "x") : nothing}${word}
                        </button>`,
                    )}
                  </div>
                  <div aria-live="polite">
                    ${choice === "koffie" ? text("Correct! Koffie means coffee.", "答对了！koffie 就是咖啡。") : choice === "thee" ? text("Thee means tea. Try again.", "thee 是茶。再试一次。") : copy}
                  </div>
                </div>`
              : html`<p>${copy}</p>`
          }
        </div>`,
      )}
    </div>
    <div class="start-actions">
      <button class="primary" data-a=${last ? "offline" : "panel" + (page + 1)}>
        ${last ? t("Start learning") : text("Continue", "继续")}
        ${glyph("arrow-right")}
      </button>
      <div class="story-links">
        ${last ? html`<button data-a="panel1">${text("Back", "上一步")}</button>` : html`<button data-a="offline">${text("Skip story", "跳过故事")}</button>`}
        <button data-a="startRestore">${t("Restore a backup")}</button>
      </div>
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
