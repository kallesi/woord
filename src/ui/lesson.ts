import { sentence } from "./sentence.ts";
import { canal } from "./games.ts";
import { t, text, locale } from "../locale.ts";
import { html, nothing, render } from "lit";
import { keyed } from "lit/directives/keyed.js";
import { live } from "lit/directives/live.js";

import {
  deck,
  examples,
  gaps,
  topic,
  traps,
  links,
  language,
} from "../course.ts";
import type { Lesson, Question } from "../session.ts";
import { picture } from "./picture.ts";
import { unsafeHTML } from "lit/directives/unsafe-html.js";
import { glyph } from "./icons.ts";

const speaker = (i: number) =>
  html`<button data-a="hear${i}" class="sound" aria-label=${t("Hear Dutch")}>
    ${glyph("volume-2")}
  </button>`;
function example(i: number) {
  const word = deck[i][0],
    sentence = examples[i],
    hint = traps[word] || links[word];
  return html`${sentence ? html`<p lang="nl">${sentence[0]}<br /><small lang=${locale()}>${sentence[1]}</small></p>` : nothing}
  ${hint ? html`<p class="note"><b>${traps[word] ? t("False friend") : t("English link")}</b> · ${hint}</p>` : nothing}`;
}
export function question(
  r: Lesson,
  item: Question,
  saved: boolean,
  options: () => number[],
  drawing?: string,
  gauge?: string,
) {
  const { i, intro, spell, retry } = item,
    [nl, en] = deck[i];
  const listen = r.mode === "Listening" || item.canal,
    context = spell && !r.test && gaps[i],
    typing = context || r.mode === "Typing" || spell,
    cards = r.mode === "Flashcards";
  const title = intro
    ? t("New word")
    : item.tiles
      ? text("Build the Dutch word", "拼出荷兰语单词")
      : cards
        ? t("Recall the meaning")
        : context
          ? t("Fill in the missing word")
          : typing
            ? text("Type in " + language, "请用荷兰语拼写")
            : listen
              ? t("What did you hear?")
              : t("Choose the meaning");
  // Keep the header, prompt and audio controls mounted. The bookmark
  // can change directly on a tap, so compare against its live DOM value.
  return html`<div class="row">
      <button data-a="exit" aria-label=${t("End session")}>
        ${glyph("x")}
      </button>
      <div class="meter">
        <div style="transform:scaleX(${r.done / r.total})"></div>
      </div>
      <b .textContent=${r.done + " / " + r.total}></b>
      ${gauge ? html`<button data-a="fatigue" class="lesson-energy" aria-label=${text("Fatigue estimate", "疲劳估算")}>${unsafeHTML(gauge)}</button>` : nothing}
    </div>
    <h2>${title}</h2>
    ${item.canal ? canal(r.done, r.total) : nothing}
    <section class="box prompt" data-intro=${intro ? "yes" : "no"}>
      <div class="row">
        <small
          >#${i + 1} ·
          ${((intro || context) && topic[i]) || (retry ? text("Retry", "再试一次") : item.repeat ? text("Second round", "第二轮") : t(r.mode))}</small
        >
        ${intro ? html`<button class="draw-link" data-a="draw${i}" aria-label=${text("Draw a memory cue", "画一幅记忆图")}>${glyph("pencil")}</button>` : nothing}
        <button
          data-a="star${i}"
          class=${live(saved ? "marked" : "")}
          aria-label=${live(saved ? t("Unsave") : t("Save word"))}
        >
          ${glyph("bookmark")}
        </button>
      </div>
      <h1
        lang=${(typing || item.tiles) && !context ? locale() : "nl"}
        class=${context ? "sentence" : ""}
      >
        ${listen ? "" : context ? sentence(gaps[i]) : typing || item.tiles ? en : nl}
        ${typing || item.tiles ? nothing : speaker(i)}
      </h1>
      ${context ? html`<p>${examples[i][1]}</p>` : nothing}${
        intro
          ? html`<h3>${en}</h3>
              ${unsafeHTML(picture(i, drawing))} ${example(i)}`
          : nothing
      }
    </section>
    ${prepared.get(item) ?? keyed(item, controls(r, item, options))}`;
}

// Only the replaceable controls go into the detached fragment. Prompt data,
// bookmarks, progress and input focus are always resolved on the actual turn.
const prepared = new WeakMap<Question, DocumentFragment>();
export function prepareControls(
  r: Lesson,
  item: Question,
  options: () => number[],
) {
  const fragment = document.createDocumentFragment();
  render(controls(r, item, options), fragment);
  prepared.set(item, fragment);
}
function controls(r: Lesson, item: Question, options: () => number[]) {
  const { intro, spell, i } = item;
  const nl = deck[i][0];
  const cards = r.mode === "Flashcards",
    typing = r.mode === "Typing" || spell;
  // Keep the choice grid anchored when the confidence control disappears.
  const choice = !typing && !item.tiles;
  const guess =
    !intro && !typing && !cards && !r.test
      ? html`<button data-a="guess" class="guess" aria-pressed="false">
          ${t("I’m guessing")}
        </button>`
      : nothing;
  return html`${choice ? nothing : guess}
    <div id="actions">
      ${
        intro
          ? html`<button data-a="next" class="primary">
              ${t("Continue")} ${glyph("arrow-right")}
            </button>`
          : cards
            ? html`<button data-a="flip" class="primary">
                ${t("Show meaning")}
              </button>`
            : item.tiles
              ? html`<div class="tile-task">
                  <div class="slots" aria-live="polite"></div>
                  <div class="letters" lang="nl"></div>
                  <button class="small undo-tile">
                    ${glyph("rotate-ccw")} ${text("Undo", "撤销")}
                  </button>
                </div>`
              : typing
                ? html`<form novalidate>
                    <input
                      lang="nl"
                      required
                      aria-label=${t("Dutch answer")}
                      enterkeyhint="done"
                      autocomplete="off"
                      autocapitalize="off"
                      autocorrect="off"
                      spellcheck="false"
                      placeholder="${text(language, "荷兰语")} · ${nl[0] + "_".repeat(nl.length - 1)}"
                    />
                  </form>`
                : html`<div class="opts">
                    ${options().map((k) => html`<button data-a="answer${k}" class="box">${deck[k][1]}</button>`)}
                  </div>`
      }
      ${r.test || typing || item.tiles ? html`<button data-a="miss" class="small unsure">${t("I don’t know")}</button>` : nothing}
    </div>
    ${choice ? guess : nothing}
    <div id="feedback"></div>`;
}
// Prepare a single off-screen result panel while the learner is thinking.
// Nothing is attached or announced until the actual grade is available.
// Lit then patches the icon, example and score without rebuilding the panel.
const panels = new WeakMap<Question, HTMLDivElement>();
export function prepareFeedback(r: Lesson, item: Question, drawing?: string) {
  const panel = document.createElement("div");
  panel.id = "feedback";
  // Prepare the more expensive miss case with its example sentence.
  render(feedback(r, item, false, false, undefined, drawing), panel);
  panels.set(item, panel);
}
export function showFeedback(
  r: Lesson,
  item: Question,
  ok: boolean,
  delayed: boolean,
  ms?: number,
  drawing?: string,
) {
  const current = document.getElementById("feedback")!;
  const panel = panels.get(item) ?? current;
  render(feedback(r, item, ok, delayed, ms, drawing), panel);
  if (panel !== current) current.replaceWith(panel);
  panels.delete(item);
}
function feedback(
  r: Lesson,
  item: Question,
  ok: boolean,
  delayed: boolean,
  ms?: number,
  drawing?: string,
) {
  const { i, retry } = item;
  const typed = r.mode === "Typing" || item.spell;
  return html`<div
      class="row answer-result"
      data-result=${ok ? "hit" : "miss"}
      aria-live="polite"
    >
      <span class="result-mark">${glyph(ok ? "check" : "x")}</span>
      <div class="result-copy">
        <h3>
          ${ok ? t("Correct!") : r.test ? t("Keep practicing") : retry ? t("Review again later") : t("Let’s revisit this")}
        </h3>
        ${deck[i][0]} — ${deck[i][1]}
      </div>
      ${speaker(i)}
    </div>
    <details class="adjustment">
      <summary class="confidence-row" data-a="adjust">
        <span
          >${r.hard || (r.guess && typed) ? text("Unsure", "不太确定") : r.guess ? text("Guessed", "猜测") : text("Adjust", "调整")}${glyph("chevron-right")}</span
        >
        <small
          >${ms !== undefined ? html`${glyph("clock")}${(ms / 1000).toFixed(1)}${text(" s", " 秒")} · ` : nothing}${text("Score", "得分")}
          ${r.points}/${r.attempts}</small
        >
      </summary>
      <div class="confidence-row adjustments">
        ${
          ok && !r.test
            ? html`<button data-a="hard" aria-pressed=${!!r.hard}>
                ${r.hard ? text("Undo unsure", "撤销不确定") : text("I was unsure", "不太确定")}
              </button>`
            : nothing
        }
        ${
          !typed || (ok && r.test)
            ? html`<button data-a="guessed" aria-pressed=${!!r.guess}>
                ${r.guess ? text("Undo", "撤销") : typed ? text("I was unsure", "不太确定") : ok ? text("Lucky guess", "碰巧猜对") : text("I guessed", "我是猜的")}
              </button>`
            : nothing
        }
        <button data-a="misclick">
          ${typed ? text("Typo", "打错了") : text("Misclick", "点错了")}
        </button>
      </div>
    </details>
    ${!r.test && drawing ? unsafeHTML(picture(i, drawing)) : nothing}
    ${r.hard ? html`<p>${retry || item.repeat ? text("Partial practice credit.", "获得部分练习分。") : text("Correct recall · Shorter review interval", "回忆正确 · 缩短复习间隔")}</p>` : nothing}
    ${delayed ? html`<p>${t("30-day recall ·")} ${ok && !r.guess ? t("Passed") : t("Missed")}</p>` : nothing}
    ${r.guess && r.test ? html`<p>${text("This word stays in your lessons.", "这个词将保留在课程中。")}</p>` : ok && r.guess && (retry || item.repeat) ? html`<p>${text("Correct guess. No practice point.", "猜对了，本题不计分。")}</p>` : ok && r.guess ? html`<p>${t("Correct guess. Your level stays the same. Due again within a day.")}</p>` : nothing}
    ${!r.test && (!ok || r.guess || (item.spell && gaps[i])) ? example(i) : nothing}<button
      data-a="next"
      class="primary"
    >
      ${t("Continue")}
    </button>`;
}
