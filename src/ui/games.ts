import { html, nothing, render } from "lit";
import { activity, practiceAttempt } from "../activity.ts";
import { deck } from "../course.ts";
import { t, text } from "../locale.ts";
import type { Progress } from "../model.ts";
import { autoplay, effect, stop } from "../playback.ts";
import { lockLesson } from "../surface.ts";
import { glyph } from "./icons.ts";

type Mode = "canal" | "tiles";
const title = (mode: Mode) =>
  mode === "canal"
    ? text("Canal run", "运河听力赛")
    : text("Letter dock", "字母码头");
function marks(state: Progress) {
  const entries = Object.values(state.activity ?? {});
  const canal = entries.filter((a) => a.canal?.correct);
  return {
    canal: canal.length,
    tiles: entries.filter((a) => a.tiles?.correct).length,
    stamps: canal.filter((a) => a.tiles?.correct).length,
  };
}
const countLabel = (n: number) =>
  text(n === 1 ? "1 stamp" : n + " stamps", n + " 枚印章");
const rule = () =>
  text(
    "Get the same word right on your first try in both games to earn a stamp.",
    "同一个词在两种游戏中都首次答对且未猜测，即可获得印章。",
  );
export function games(state: Progress) {
  const m = marks(state);
  return html`<section class="arcade">
    <div class="row">
      <h2>${text("Word games", "词汇游戏")}</h2>
      <button class="stamp-link" data-a="stamps">
        <b>${countLabel(m.stamps)}</b> ${glyph("chevron-right")}
      </button>
    </div>
    <div class="game-cards">
      ${(["canal", "tiles"] as const).map(
        (mode) =>
          html`<button data-a=${mode}>
            ${glyph(mode === "canal" ? "headphones" : "layers")}<strong
              >${title(mode)}</strong
            >
            <span
              >${mode === "canal" ? text("Hear it. Pick the meaning.", "听发音，选词义") : text("Build the Dutch word.", "拼出荷兰语单词")}</span
            >
          </button>`,
      )}
    </div>
    <small>${rule()}</small>
  </section>`;
}
export function collection(state: Progress) {
  const m = marks(state);
  return html`<section class="box panel">
    <h3>${text("Word games", "词汇游戏")} · ${countLabel(m.stamps)}</h3>
    <p>${rule()}</p>
    <button class="small" data-a="stamps">
      ${t("Game stamps")} ${glyph("chevron-right")}
    </button>
    ${(["canal", "tiles"] as const).map((mode) => html`<div class="row"><span>${title(mode)}</span><b>${m[mode]} / 2,000</b></div>`)}
  </section>`;
}

// One stop per challenge. The boat moves on every attempt, including misses.
function canal(done: number, total: number) {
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
interface Actions {
  save: () => void;
  speak: (id: number) => void;
  toast: (message: string) => void;
  shuffle: <T>(a: T[]) => T[];
}
export function playGame(
  mode: Mode,
  state: Progress,
  main: HTMLElement,
  head: HTMLElement,
  { save, speak, toast, shuffle }: Actions,
) {
  const listening = mode === "canal",
    other = listening ? "tiles" : "canal";
  const retired = new Set(state.known);
  const pool = shuffle(
    Object.keys(state.words)
      .map(Number)
      .filter((i) => state.words[i].count > 0 && !retired.has(i)),
  );
  const senses = (i: number) =>
    deck[i][1]
      .toLowerCase()
      .split(" / ")
      .map((s) => s.replace(/(?: \(.+\)|（.+）)$/, ""));
  const choices = (i: number) => {
    const used = new Set(senses(i)),
      list = [i];
    for (const id of shuffle(pool)) {
      const meanings = senses(id);
      if (meanings.some((s) => used.has(s))) continue;
      meanings.forEach((s) => used.add(s));
      list.push(id);
      if (list.length === 3) break;
    }
    return shuffle(list);
  };
  if (
    pool.length < 3 ||
    (listening && !pool.some((i) => choices(i).length >= 2))
  ) {
    toast(
      text(
        "Study at least three words with different meanings in a daily lesson first.",
        "请先在每日课程中学习至少三个不同含义的词。",
      ),
    );
    return false;
  }
  // Finish half-stamped words first, then unearned marks, then old wins.
  const priority = (i: number) =>
    state.activity?.[i]?.[mode]?.correct
      ? 2
      : state.activity?.[i]?.[other]?.correct
        ? 0
        : 1;
  const queue: number[] = [];
  for (const id of pool.sort((a, b) => priority(a) - priority(b))) {
    if (!listening || choices(id).length >= 2) queue.push(id);
    if (queue.length === 5) break;
  }
  const start = marks(state).stamps,
    first = queue.length;
  let done = 0,
    points = 0,
    run = 0,
    best = 0;
  head.hidden = true;
  lockLesson(main);
  function turn() {
    stop();
    if (done === queue.length) {
      effect("complete");
      const earned = marks(state).stamps - start;
      render(
        html`<section class="box panel finish voyage">
          ${canal(done, done)}
          <h2>${points === done ? "Perfect!" : "Goed gedaan!"}</h2>
          <p>
            ${text("Practice score", "练习得分")} · ${points} / ${done}<br />${text("Best streak", "最长连对")}
            · ${best}
          </p>
          <h3>+${countLabel(earned)}</h3>
          <p>${rule()}</p>
          <button class="primary" data-a=${other}>
            ${title(other)} ${glyph("arrow-right")}
          </button>
          <button data-a=${mode}>${t("Play again")}</button>
          <button data-a="exit">${t("Done")}</button>
        </section>`,
        main,
      );
      return;
    }
    const id = queue[done],
      [word, meaning] = deck[id],
      retry = done >= first;
    const options = listening ? choices(id) : [];
    const extra = shuffle(
      [..."abcdefghijklmnopqrstuvwxyz"].filter((c) => !word.includes(c)),
    ).slice(0, 2);
    const letters = shuffle([...word, ...extra]);
    if (letters.join("").startsWith(word)) letters.reverse();
    const hadMark = !!state.activity?.[id]?.[mode]?.correct;
    const picked: number[] = [];
    const spelling = () => picked.map((n) => letters[n]).join("");
    let result: boolean | undefined,
      guessed = false,
      grade: (guess: boolean) => void;
    function submit(ok: boolean) {
      if (result !== undefined) return;
      result = ok;
      grade = practiceAttempt(state, id, retry ? "retry" : mode, ok);
      grade(false);
      save();
      effect(
        ok ? "correct" : "incorrect",
        autoplay.enabled ? () => speak(id) : undefined,
      );
      draw();
    }
    function next() {
      if (result === undefined) return;
      if (result && !guessed) {
        points++;
        best = Math.max(best, ++run);
      } else {
        run = 0;
        if (!retry) queue.push(id);
      }
      done++;
      turn();
    }
    function draw() {
      const answered = result !== undefined,
        win = result && !guessed;
      const stamp =
        win && !hadMark && !retry && state.activity?.[id]?.[other]?.correct;
      render(
        html`<section class="voyage">
          <div class="row">
            <button data-a="exit" aria-label=${t("End game")}>
              ${glyph("x")}</button
            ><b>${title(mode)}</b
            ><b>${done + Number(answered)} / ${queue.length}</b>
          </div>
          ${canal(done + Number(answered), queue.length)}
          <div class="row game-count">
            <b
              >${retry ? text("Second chance", "再试一次") : text("Streak", "连对") + " × " + (answered ? (win ? run + 1 : 0) : run)}</b
            ><b>${text("Score", "得分")} · ${points + Number(!!win)}</b>
          </div>
          ${
            answered
              ? html`<div class="result ${win ? "won" : ""}" aria-live="polite">
                    <b
                      >${guessed ? text("Marked as a guess", "已标为猜测") : win ? (stamp ? html`<span class="ink-stamp">${text("Stamp earned", "获得印章")}</span>` : "Goed zo!") : text("Try to remember", "记一记")}</b
                    >
                    <h2 lang="nl">${word}</h2>
                    ${meaning}
                    ${!result && spelling() ? html`<small>${text("You built", "你的拼写")} · ${spelling()}</small>` : nothing}
                    <button
                      @click=${() => speak(id)}
                      aria-label=${text("Listen", "听发音")}
                    >
                      ${glyph("volume-2")}
                    </button>
                  </div>
                  <button
                    class="small"
                    aria-pressed=${String(guessed)}
                    @click=${() => {
                      guessed = !guessed;
                      grade(guessed);
                      save();
                      draw();
                    }}
                  >
                    ${guessed ? "✓ " : ""}${text("I guessed", "我是猜的")}
                  </button>
                  <button class="primary" @click=${next}>
                    ${t("Continue")}
                  </button>`
              : listening
                ? html`<h2>${text("What did you hear?", "你听到了什么？")}</h2>
                    <button
                      class="echo"
                      aria-label=${text("Play again", "再听一次")}
                      @click=${() => {
                        const a = activity(state, id);
                        a.replay = (a.replay ?? 0) + 1;
                        save();
                        speak(id);
                      }}
                    >
                      ${glyph("volume-2")}
                    </button>
                    ${options.map((n) => html`<button class="meaning" @click=${() => submit(n === id)}>${deck[n][1]}</button>`)}`
                : html`<small
                      >${text("Build the word · Two spare letters", "拼出单词 · 有两个多余字母")}</small
                    >
                    <h2>${meaning}</h2>
                    <div class="slots" aria-live="polite">
                      ${spelling() + "·".repeat(word.length - picked.length)}
                    </div>
                    <div class="letters">
                      ${letters.map(
                        (c, n) =>
                          html`<button
                            ?disabled=${picked.includes(n)}
                            @click=${() => {
                              picked.push(n);
                              if (picked.length === word.length)
                                submit(spelling() === word);
                              else draw();
                            }}
                          >
                            ${c}
                          </button>`,
                      )}
                    </div>
                    <button
                      class="small"
                      ?disabled=${!picked.length}
                      @click=${() => {
                        picked.pop();
                        draw();
                      }}
                    >
                      ${glyph("rotate-ccw")} ${text("Undo", "撤销")}
                    </button>`
          }
          ${answered ? nothing : html`<button class="pass" @click=${() => submit(false)}>${t("I don’t know")}</button>`}
        </section>`,
        main,
      );
    }
    draw();
    if (listening) speak(id);
  }
  turn();
  return true;
}
