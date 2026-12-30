import { deck } from "../course.ts";
import { text } from "../locale.ts";
import pictures from "../../data/pictures.txt?raw";
import symbols from "../../data/symbols.txt?raw";
import atlas from "./cues.svg?url";
import "./picture.css";

const cues = new Map<string, string[]>();
for (const line of symbols.trim().split("\n")) {
  const [key, en, zh] = line.split("|");
  const [symbol, ...words] = key.split(" ");
  for (const word of words) cues.set(word, [symbol, en, zh]);
}
for (const line of pictures.trim().split("\n")) {
  const [key, en, zh] = line.split("|");
  const [word, symbol] = key.split(" ");
  cues.set(word, [symbol, en, zh]);
}
function illustration(symbol: string) {
  if (symbol === "cup") return '<span class="memory-art comic scene-1"></span>';
  if (/^\d+$/.test(symbol)) {
    const scene = +symbol >= 12;
    const i = +symbol - (scene ? 12 : 0);
    const cols = scene ? 4 : 3;
    return `<span class="memory-art portrait${scene ? " vignette" : ""}" style="background-position:${((i % cols) * 100) / (cols - 1)}% ${(Math.floor(i / cols) * 100) / 3}%"></span>`;
  }
  const glyphs = symbol
    .split("+")
    .map((id) => `<svg viewBox="0 0 24 24"><use href="${atlas}#${id}"/></svg>`)
    .join("");
  return `<span class="memory-art motif${symbol === "MoneyBag" ? " money" : ""}">${glyphs}</span>`;
}
const sketch = (path: string) =>
  `<svg viewBox="0 0 180 120" class="sketch" aria-hidden="true"><path d="${path}" /></svg>`;
export function picture(i: number, path?: string, editable = false) {
  const [symbol, en, cn] = cues.get(deck[i][0]) ?? [];
  const visual = path ? sketch(path) : symbol ? illustration(symbol) : "";
  const caption = !path && en ? text(en, cn) : "";
  if (!visual && !editable) return "";
  return `<div class="memory-cue" data-cue="${i}">${visual ? `<div class="cue-body"><span aria-hidden="true">${visual}</span>${caption ? `<span>${caption}</span>` : ""}</div>` : ""}
 ${editable ? `<button class="small" data-a="draw${i}">${path ? text("Edit my drawing", "编辑我的图画") : text("Draw a memory cue", "画一幅记忆图")}</button>` : ""}</div>`;
}
export function sketchEditor(
  sheet: HTMLDialogElement,
  initial: string,
  onSave: (path: string) => void,
) {
  const pad = sheet.querySelector<SVGSVGElement>(".sketch")!;
  const line = pad.querySelector("path")!;
  const strokes = initial.split(/(?=M)/).filter(Boolean);
  let active: number | undefined;
  const undo = sheet.querySelector<HTMLButtonElement>(".undo-stroke")!;
  const clear = sheet.querySelector<HTMLButtonElement>(".clear-sketch")!;
  const save = sheet.querySelector<HTMLButtonElement>(".save-sketch")!;
  function update() {
    const data = strokes.join("");
    line.setAttribute("d", data);
    clear.disabled = undo.disabled = !data;
    save.disabled = data === initial;
    sheet
      .querySelector(".draw-limit")!
      .toggleAttribute("hidden", data.length < 2035);
  }
  function point(e: PointerEvent, start = false) {
    if (e.pointerId !== active) return;
    const rect = pad.getBoundingClientRect();
    const x = Math.round(
      Math.max(0, Math.min(180, ((e.clientX - rect.left) * 180) / rect.width)),
    );
    const y = Math.round(
      Math.max(0, Math.min(120, ((e.clientY - rect.top) * 120) / rect.height)),
    );
    const pair = x + "," + y;
    if (strokes.join("").length >= 2035) return;
    if (start) strokes.push("M" + pair + "l0,0");
    else if (!strokes.at(-1)?.endsWith("L" + pair))
      strokes[strokes.length - 1] += "L" + pair;
    update();
  }
  pad.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    pad.setPointerCapture(e.pointerId);
    active = e.pointerId;
    point(e, true);
  };
  pad.onpointermove = (e) => point(e);
  pad.onlostpointercapture = () => {
    active = undefined;
  };
  undo.onclick = () => {
    strokes.pop();
    update();
  };
  clear.onclick = () => {
    strokes.length = 0;
    update();
  };
  save.onclick = () => onSave(strokes.join(""));
  update();
}
export const sketchForm = (
  i: number,
  initial: string,
) => `<p>${deck[i][1]} · ${text("Draw something that brings this word to mind.", "画一幅让你想起这个词的图。")}</p>${sketch(initial)}
<small class="draw-limit" hidden>${text("Sketch full. Undo a stroke or clear to start again.", "画布已满，请撤销一笔或清空重画。")}</small>
<div class="row"><button class="undo-stroke">${text("Undo", "撤销")}</button><button class="clear-sketch">${text("Clear", "清空")}</button></div>
<button class="primary save-sketch">${text("Save drawing", "保存图画")}</button>`;
