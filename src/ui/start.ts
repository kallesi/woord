import { zh, t, text } from "../locale.ts";
import { html, nothing } from "lit";
import { keyed } from "lit/directives/keyed.js";
import { glyph } from "./icons.ts";

export function welcome(restore: (e: Event) => void, page: number) {
  const panels = [
    [
      "Koffie of thee?",
      text("Coffee or tea?", "咖啡还是茶？"),
      text("Three words, one decision", "三个词，一个选择"),
      text(
        "Noor freezes at the café. Then she hears koffie. Starting with the words you hear most is a fast way to grasp the basics. Woord teaches 2,000 of them.",
        "咖啡馆里，诺尔一时没听懂，直到她听见了 koffie。先学最常听到的词，就能快速入门。Woord 带你掌握 2,000 个荷兰语高频词。",
      ),
      text(
        "A barista offers Noor coffee and tea.",
        "咖啡师让诺尔在咖啡和茶之间选择。",
      ),
    ],
    [
      "Een koffie, graag.",
      text("A coffee, please.", "请来一杯咖啡。"),
      text("Give the word a picture", "给单词配个画面"),
      text(
        "Noor imagines sailing down a canal in a giant cup of coffee. Now look away. Can you say what she ordered in Dutch?",
        "诺尔想象自己坐在巨大的咖啡杯里，沿着运河漂流。现在移开视线，你能用荷兰语说出她点了什么吗？",
      ),
      text(
        "Noor sails in a giant coffee cup.",
        "诺尔坐着巨大的咖啡杯在运河上航行。",
      ),
    ],
    [
      "Ik zet koffie.",
      text("I’m making coffee.", "我在煮咖啡。"),
      text("Follow the story", "跟着画面听懂荷兰语"),
      text(
        "At home, Noor hears koffie again. Once you know a few words, try beginner Dutch videos you can follow from the action. That’s comprehensible input. Start with a coffee tutorial.",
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
              <b lang="nl">${line}</b><span>${translation}</span>
            </div>
          </div>
          <div class="story-index">
            ${panels.map((_, n) => html`<button data-a="panel${n}" aria-current=${n === page ? "step" : nothing} aria-label=${text("Panel ", "画面 ") + (n + 1)}></button>`)}
          </div>
          <h1>${title}</h1>
          <p>${copy}</p>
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
