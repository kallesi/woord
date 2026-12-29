import { html } from "lit";
import { sets } from "../course.ts";
import type { Progress } from "../model.ts";
import { profile, sampleSize, threshold, type score } from "../skills.ts";
import { glyph } from "./icons.ts";
const result = (s: ReturnType<typeof score>) =>
  s.total ? s.percent + "% · " + s.right + "/" + s.total : "No attempts";
function measure(label: string, action: string, s: ReturnType<typeof score>) {
  return html`<button data-a=${action} class="skill">
    <span>${label} ${glyph("chevron-right")}</span
    ><b>${s.total ? result(s) : "Start"}</b
    ><span class="meter"><span style="width:${s.percent ?? 0}%"></span></span>
  </button>`;
}
export function statsCard(state: Progress) {
  const report = profile(state, sets);
  return html`<section class="box panel skills">
    <div class="row">
      <h3>Skill stats</h3>
      <button data-a="criteria" class="small">
        How it works ${glyph("info")}
      </button>
    </div>
    <div class="level-summary">
      <strong>${report.level ?? "—"}</strong>
      <div>
        <b>${report.level ? "Vocabulary benchmark" : "Building your profile"}</b
        ><small>CEFR practice bands</small>
      </div>
    </div>
    ${report.rows.map(
      ({ band, label, listening, context, ready }, i) =>
        html`<div class="band-scores">
          <h4>${band} · ${label} ${ready ? glyph("check") : ""}</h4>
          ${measure("Listening", "listenBand" + i, listening)}${measure("In context", "gapBand" + i, context)}
        </div>`,
    )}
    <div class="all-scores">
      <h4>Across the course</h4>
      <p class="row">
        Spoken word recognition<b>${result(report.listening)}</b>
      </p>
      <p class="row">Sentence completion<b>${result(report.context)}</b></p>
      <p class="row">Spelling from English<b>${result(report.typing)}</b></p>
    </div>
    <small>Latest first attempts · One result per word and skill</small>
  </section>`;
}
export const criteria = `<p>Tap Listening or In context to try a band. The highest band with at least ${sampleSize} different words in each task and ${threshold * 100}% correct in both becomes your vocabulary benchmark.</p>
<p>Listening measures recognition of isolated spoken words. Sentence completion combines reading and spelling with an English translation and a first-letter cue. Typing measures spelling from a meaning.</p>
<p>Only the latest first attempt per word and skill counts. Guesses count as misses. Immediate retries and placement skips earn no credit. Earlier lessons without skill records stay in your learning history.</p>
<p>Woord groups exercises by situations from the <a href="https://www.coe.int/en/web/common-european-framework-reference-languages/table-1-cefr-3.3-common-reference-levels-global-scale" target="_blank" rel="noopener noreferrer">Council of Europe CEFR scale</a>. The cutoffs are Woord’s practice goals. A full CEFR assessment also tests connected speech, conversation, longer texts and independent writing.</p>`;
