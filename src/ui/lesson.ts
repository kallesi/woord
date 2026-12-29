import { html, nothing } from "lit";
import { keyed } from "lit/directives/keyed.js";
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
import { glyph } from "./icons.ts";

const speaker = (i: number) =>
  html`<button data-a="hear${i}" class="sound" aria-label="Hear Dutch">
    ${glyph("volume-2")}
  </button>`;
function example(i: number) {
  const word = deck[i][0],
    sentence = examples[i],
    hint = traps[word] || links[word];
  return html`${sentence ? html`<p lang="nl">${sentence[0]}<br /><small lang="en">${sentence[1]}</small></p>` : nothing}
  ${hint ? html`<p class="note"><b>${traps[word] ? "False friend" : "English link"}</b> · ${hint}</p>` : nothing}`;
}
export function question(
  r: Lesson,
  item: Question,
  saved: boolean,
  options: () => number[],
) {
  const { i, intro, spell, retry } = item,
    [nl, en] = deck[i];
  const listen = r.mode === "Listening",
    context = spell && !r.test && gaps[i],
    typing = context || r.mode === "Typing" || spell,
    cards = r.mode === "Flashcards";
  const title = intro
    ? "New word"
    : cards
      ? "Recall the meaning"
      : context
        ? "Fill in the missing word"
        : typing
          ? "Type in " + language
          : listen
            ? "What did you hear?"
            : "Choose the meaning";
  // Each attempt owns its input, feedback and disabled buttons, including retries.
  return keyed(
    item,
    html`<div class="row">
        <button data-a="exit" aria-label="End session">${glyph("x")}</button>
        <div class="meter">
          <div style="width:${(100 * r.done) / r.total}%"></div>
        </div>
        <b>${r.done} / ${r.total}</b>
      </div>
      <h2>${title}</h2>
      <section class="box prompt">
        <div class="row">
          <small
            >#${i + 1} · ${((intro || context) && topic[i]) || r.mode}</small
          >
          <button
            data-a="star${i}"
            class=${saved ? "marked" : ""}
            aria-label=${saved ? "Unsave" : "Save word"}
          >
            ${glyph("bookmark")}
          </button>
        </div>
        <h1 class=${context ? "sentence" : ""}>
          ${listen ? "" : context ? gaps[i] : typing ? en : nl}
          ${typing ? nothing : speaker(i)}
        </h1>
        ${context ? html`<p>${examples[i][1]}</p>` : nothing}${
          intro
            ? html`<h3>${en}</h3>
                ${example(i)}`
            : nothing
        }
      </section>
      ${!intro && !cards && !r.test && !retry ? html`<button data-a="guess" class="guess" aria-pressed="false">I’m guessing</button>` : nothing}
      <div id="actions">
        ${
          intro
            ? html`<button data-a="next" class="primary">
                Continue ${glyph("arrow-right")}
              </button>`
            : cards
              ? html`<button data-a="flip" class="primary">
                  Show meaning
                </button>`
              : typing
                ? html`<form novalidate>
                    <input
                      required
                      aria-label="Dutch answer"
                      enterkeyhint="done"
                      autocomplete="off"
                      autocapitalize="off"
                      autocorrect="off"
                      spellcheck="false"
                      placeholder="${language} · ${nl[0] + "_".repeat(nl.length - 1)}"
                    /><button data-a="submit" class="primary">Check</button>
                  </form>`
                : html`<div class="opts">
                    ${options().map((k) => html`<button data-a="answer${k}" class="box">${deck[k][1]}</button>`)}
                  </div>`
        }
        ${r.test || typing ? html`<button data-a="miss" class="small unsure">I don’t know</button>` : nothing}
      </div>
      <div id="feedback"></div>`,
  );
}
export function feedback(
  r: Lesson,
  item: Question,
  ok: boolean,
  delayed: boolean,
) {
  const { i, retry } = item;
  return html`<div class="row">
      <div>
        <h3>
          ${ok ? "Correct!" : r.test ? "Keep practicing" : retry ? "Review again later" : "Let’s revisit this"}
        </h3>
        ${deck[i][0]} — ${deck[i][1]}
      </div>
      ${speaker(i)}
    </div>
    ${delayed ? html`<p>30-day recall · ${ok && !r.guess ? "Passed" : "Missed"}</p>` : nothing}
    ${ok && r.guess ? html`<p>Correct guess. Your level stays the same. Due again within a day.</p>` : nothing}
    ${!r.test && (!ok || r.guess || (item.spell && gaps[i])) ? example(i) : nothing}<button
      data-a="next"
      class="primary"
    >
      Continue
    </button>`;
}
