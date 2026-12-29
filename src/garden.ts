// The first few lessons change the illustration quickly. The bar is linear.
import { zh, t } from "./locale.ts";
const buds = [1, 10, 25, 50, 100, 250, 500, 1000, 1500, 2000];
const stems: [number, number, number, string][] = [
  [70, 48, 0, "#ff5949"],
  [41, 58, -18, "#ffac24"],
  [99, 57, 18, "#ed6698"],
  [23, 78, -32, "#f56542"],
  [116, 77, 32, "#ffb929"],
  [54, 79, -10, "#b487ef"],
  [85, 78, 10, "#ff7758"],
  [36, 29, -17, "#e888c6"],
  [103, 28, 18, "#ff7953"],
  [70, 16, 0, "#ffc33d"],
];
function bouquet(count: number) {
  const plants = stems.map(([x, y, a, color], i) =>
    count < buds[i]
      ? ""
      : `<g transform="translate(${x} ${y}) rotate(${a})">
 <path d="M0 0V${102 - y}" stroke="#148168" stroke-width="4"/>
 <path d="M0 23Q-18 17 -16 3Q-3 7 0 23M0 31Q15 28 17 10Q2 14 0 31" fill="#31aa70"/>
 <path d="M-13 -11Q-13 -15 -10 -12L-5 -7L0 -15L6 -7L12 -12C17 17 -16 18 -13 -11" fill="${color}" stroke="var(--garden)" stroke-width="1.5"/>
 <path d="M-10 -5Q-10 5 0 6Q-6 2 -10 -5" fill="#fff" opacity=".5"/></g>`,
  );
  return `<svg viewBox="0 0 140 150" aria-hidden="true">
 <ellipse cx="70" cy="142" rx="44" ry="5" fill="#13765b" opacity=".17"/>
 <g fill="#f3b32a"><path d="M14 34l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z"/><path d="M119 6l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"/></g>
 ${count ? plants.reverse().join("") : `<path d="M70 97Q73 68 60 49" stroke="#148168" stroke-width="5" fill="none"/><path fill="#35b780" d="M69 72Q30 76 31 39Q68 39 69 72"/><path fill="#118667" d="M70 81Q70 46 109 52Q108 84 70 81"/>`}
 <path d="M31 94H109L101 132Q100 142 90 142H50Q40 142 39 132Z" fill="#2674ba"/>
 <path d="M39 101H96L89 140H49Q41 140 39 129Z" fill="#408fd4"/>
 <rect x="26" y="89" width="88" height="15" rx="6" fill="#fff8e4" stroke="#2466a5" stroke-width="3"/>
 <path d="M30 96H110" stroke="#3386c5" stroke-width="5" stroke-dasharray="3 7"/>
 <g fill="#112d45"><circle cx="56" cy="119" r="3.3"/><circle cx="84" cy="119" r="3.3"/></g>
 <path d="M64 122Q70 130 76 122" stroke="#112d45" stroke-width="3" stroke-linecap="round" fill="none"/>
 <path d="M47 125h5M88 125h5" stroke="#ffafa3" stroke-width="4" stroke-linecap="round"/></svg>`;
}
export function garden(studied: number, mastered: number) {
  const next = buds.find((n) => n > studied);
  const fmt = (n: number) => n.toLocaleString("en-US");
  return `<button class="garden" data-a="garden">
 ${bouquet(studied)}
 <span class="garden-copy"><span class="garden-title">${t("Your vocabulary")}</span>
 <b>${fmt(studied)} / 2,000 ${zh ? "已学" : "studied"}</b>
 <span class="growth"><span style="width:${studied / 20}%"></span></span>
 <span>${fmt(mastered)} ${zh ? "已掌握" : "mastered"}</span>
 <small>${zh ? (next ? "学到 " + fmt(next) + " 词再开一朵" : "全部 2,000 词已学完") : next ? "Next tulip at " + fmt(next) : "All 2,000 words studied!"} ›</small></span></button>`;
}
