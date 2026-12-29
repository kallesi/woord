import { zh, t } from "../locale.ts";
import { html } from "lit";
import { sets } from "../course.ts";
import type { Progress } from "../model.ts";
import { profile, sampleSize, threshold, type score } from "../skills.ts";
import { glyph } from "./icons.ts";
const result = (s: ReturnType<typeof score>) =>
  s.total ? s.percent + "% · " + s.right + "/" + s.total : t("No attempts");
function measure(label: string, action: string, s: ReturnType<typeof score>) {
  return html`<button data-a=${action} class="skill">
    <span>${t(label)} ${glyph("chevron-right")}</span
    ><b>${s.total ? result(s) : t("Start")}</b
    ><span class="meter"><span style="width:${s.percent ?? 0}%"></span></span>
  </button>`;
}
export function statsCard(state: Progress) {
  const report = profile(state, sets);
  return html`<section class="box panel skills">
    <div class="row">
      <h3>${t("Skill stats")}</h3>
      <button data-a="criteria" class="small">
        ${t("How it works")} ${glyph("info")}
      </button>
    </div>
    <div class="level-summary">
      <strong>${report.level ?? "—"}</strong>
      <div>
        <b
          >${report.level ? t("Vocabulary benchmark") : t("Building your profile")}</b
        ><small>${t("CEFR practice bands")}</small>
      </div>
    </div>
    ${report.rows.map(
      ({ band, label, listening, context, ready }, i) =>
        html`<div class="band-scores">
          <h4>${band} · ${t(label)} ${ready ? glyph("check") : ""}</h4>
          ${measure("Listening", "listenBand" + i, listening)}${measure("In context", "gapBand" + i, context)}
        </div>`,
    )}
    <div class="all-scores">
      <h4>${t("Across the course")}</h4>
      <p class="row">
        ${t("Spoken word recognition")}<b>${result(report.listening)}</b>
      </p>
      <p class="row">
        ${t("Sentence completion")}<b>${result(report.context)}</b>
      </p>
      <p class="row">
        ${t("Spelling from English")}<b>${result(report.typing)}</b>
      </p>
    </div>
    <small>${t("Latest first attempts · One result per word and skill")}</small>
  </section>`;
}
export const criteria = () =>
  zh
    ? `<p>点按听力或语境填空，测试对应等级。两项练习分别完成至少 ${sampleSize} 个不同单词，且各自正确率达到 ${threshold * 100}%，就能获得该等级。这里显示符合要求的最高等级。</p>
<p>听力考查单个词的辨认，语境填空结合句子、中文翻译和首字母提示，拼写则根据中文词义写出荷兰语单词。</p>
<p>每个词的每项技能只计最近一次首答。猜测计为错误，即时重试和跳过的单词不计分。早期学习记录仍会保留。</p>
<p>练习场景参考<a href="https://www.coe.int/en/web/common-european-framework-reference-languages/table-1-cefr-3.3-common-reference-levels-global-scale" target="_blank" rel="noopener noreferrer">欧洲语言共同参考框架</a>。分数线是 Woord 的练习目标。完整的 CEFR 评估还涉及连续语音、对话、长文阅读和独立写作。</p>`
    : `<p>Tap Listening or In context to try a band. The highest band with at least ${sampleSize} different words in each task and ${threshold * 100}% correct in both becomes your vocabulary benchmark.</p>
<p>Listening measures recognition of isolated spoken words. Sentence completion combines reading and spelling with an English translation and a first-letter cue. Typing measures spelling from a meaning.</p>
<p>Only the latest first attempt per word and skill counts. Guesses count as misses. Immediate retries and placement skips earn no credit. Earlier lessons without skill records stay in your learning history.</p>
<p>Woord groups exercises by situations from the <a href="https://www.coe.int/en/web/common-european-framework-reference-languages/table-1-cefr-3.3-common-reference-levels-global-scale" target="_blank" rel="noopener noreferrer">Council of Europe CEFR scale</a>. The cutoffs are Woord’s practice goals. A full CEFR assessment also tests connected speech, conversation, longer texts and independent writing.</p>`;
