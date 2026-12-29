import fs from "node:fs";
import sharp from "sharp";
const svg = (w: number, h: number, s: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${s}</svg>`;
const seal = `<rect width="64" height="64" rx="8" fill="#e74932"/>
<g fill="#fff5df"><path d="M32 44Q14 39 15 14L26 21L32 10L38 21L49 14Q50 39 32 44Z"/>
<path d="M8 32Q24 35 32 49Q40 35 56 32V44Q44 45 32 55Q20 45 8 44Z"/></g>
<path d="M16 15Q29 28 32 44Q35 28 48 15" fill="none" stroke="#e74932" stroke-width="2"/>`;
fs.writeFileSync("public/logo.svg", svg(64, 64, seal));
for (const n of [180, 192, 512])
  await sharp(
    Buffer.from(
      svg(
        80,
        80,
        '<rect width="80" height="80" fill="#e74932"/><g transform="translate(8 8)">' +
          seal +
          "</g>",
      ),
    ),
  )
    .resize(n)
    .png()
    .toFile("public/" + n + ".png");

// A canal postcard with stepped gables and a little sailboat.
const rep = (n: number, f: (index: number) => string) =>
  Array.from({ length: n }, (_, i) => f(i)).join("");
const group = (x: number, y: number, s: number, body: string) =>
  `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;
const path = (d: string, fill = "none", width = 1.1) =>
  `<path d="${d}" fill="${fill}" stroke-width="${width}"/>`;
const ink = "#163645",
  paper = "#fff6dd";
const pane = path("M0 0H10V19H0ZM5 0V19M0 7H10M-2 20H12M-1 -2H11", ink, 0.9);
const gables = [
  "M0 0V-6H7V-14H14V-22H22V-31H38V-22H46V-14H53V-6H60V0",
  "M0 0Q18 -2 17 -18H14V-22L30 -32L46 -22V-18H43Q42 -2 60 0",
  "M0 0L30 -30L60 0",
  "M0 0V-8H60V0",
];
function house(
  x: number,
  y: number,
  s: number,
  style: number,
  rows: number,
  paint: string,
) {
  const base = rows * 30 + 6;
  return group(
    x,
    y,
    s,
    path(gables[style] + "V" + base + "H0Z", paint, 2.8) +
      path("M0 0H60M0 3H60") +
      path("M0 0H8V" + base + "H0Z", "#1c36532a", 0) +
      (style !== 3 ? group(26, -18, 0.78, pane) : "") +
      rep(rows, (j) =>
        rep(3, (k) =>
          group(
            7 + 18 * k,
            9 + 30 * j,
            1,
            j === rows - 1 && k === 1
              ? path("M-1 26V0H11V26M-1 6H11M2 9H8V22H2Z", ink)
              : pane,
          ),
        ),
      ),
  );
}
const tower = group(
  305,
  48,
  1,
  path(
    "M-23 160V49H-26V43H-18V23H-21L-13 12Q-22 3 -9 -6L0 -33L9 -6Q22 3 13 12L21 23H18V43H26V49H23V160Z",
    ink,
    1.7,
  ) +
    path(
      "M0 -43V-24M-6 -38H6M-12 12H12M-20 23H20M-18 27H18M-26 43H26M-23 54H23M-23 98H23",
    ) +
    rep(5, (i) => path("M" + (-14 + i * 7) + " 28v14")) +
    '<circle cy="75" r="15"/><circle cy="75" r="12"/>' +
    path("M-6 69L0 75V65"),
);
const town =
  tower +
  house(153, 154, 0.7, 1, 2, "#f5724d") +
  house(197, 134, 0.8, 0, 3, "#38a59b") +
  house(245, 150, 0.9, 2, 2, "#f6ae33") +
  house(302, 124, 0.95, 1, 3, "#e8543a") +
  house(360, 98, 1.23, 0, 3, "#3279ba") +
  house(435, 130, 1.06, 2, 3, "#ef9b27") +
  house(499, 93, 1.37, 1, 3, "#eb5d47") +
  house(580, 106, 1.3, 0, 3, "#246e81");
const cloud =
  '<path fill="#fffdf3" d="M0 18Q4 5 19 9Q32 -17 49 5Q64 2 70 12Q83 10 87 18Z"/>';
const tree =
  '<path d="M-5 5Q-39 6 -29 -31Q-43 -54 -21 -66Q-20 -97 7 -90Q31 -88 24 -61Q47 -48 29 -26Q38 3 -5 5" fill="#22936f"/><path d="M0 20V-64M0 -28L-17 -48M0 -12L17 -33" stroke="#154e4b" stroke-width="4" fill="none"/>';
const plate = `<circle cx="433" cy="73" r="68" fill="#ffce46"/>
${group(478, 22, 1.4, cloud)}${group(170, 73, 1.16, cloud)}${group(371, 45, 0.69, cloud)}
<g stroke="#194358" stroke-linecap="round">${path("M221 38q9 0 11 6q4 -10 14 -11M257 15q7 1 8 5q2 -6 9 -7M187 60q6 0 8 5q3 -7 9 -8", "none", 3)}</g>
<path fill="#89cfc1" d="M0 228Q105 180 128 157L153 148V124L162 114L194 147H615V236Z"/>
<g fill="none" stroke="${paper}" stroke-linejoin="round" stroke-linecap="round">${town}</g>
${group(550, 191, 0.73, tree)}${group(258, 189, 0.95, tree)}${group(120, 197, 0.64, tree)}
<path d="M0 218H610V320H0" fill="#46b8ce"/>
<g stroke="#fff1ba" opacity=".77">${rep(58, (i) => path(`M${(i * 83) % 600} ${231 + ((i * 19) % 72)}h${7 + ((i * 7) % 45)}`, "none", i % 3 === 0 ? 3 : 1.5))}</g>
<path fill="#164c60" d="M0 212Q116 184 218 197H610V227H209C201 202 103 197 80 229H0Z"/>
<path d="M0 212Q116 184 218 197H610" fill="none" stroke="#fff2cb" stroke-width="6"/>
<g stroke="#153c50" stroke-width="3">${rep(29, (i) => path(`M${230 + 13 * i} 194v-13`, "none", 2.5))}${path("M230 181H600", "none", 3)}</g>
<g transform="translate(353 267)"><path fill="#143a50" d="M-60 -7H65L41 6H-35Z"/><path fill="#fff7df" d="M0 -112V-12H-47Z"/><path fill="#ff7456" d="M6 -94V-12H57Z"/><path d="M3 -6V-118" stroke="#183b50" stroke-width="3"/><path fill="#f84939" d="M5 -119L34 -112L5 -106Z"/></g>
${rep(11, (i) => group(463 + i * 15, 319 - ((i * 11) % 22), 0.7 + (i % 3) * 0.2, `<path fill="#106855" d="M0 18Q-19 -5 -20 -25L-2 -8V-45H2V-12L20 -30Q15 -4 0 18"/><path fill="${["#ff4f48", "#ffa22f", "#fff3cc"][i % 3]}" d="M0 -34Q-15 -36 -13 -57L-5 -50L0 -60L5 -50L13 -57Q15 -37 0 -34"/>`))}
`;
fs.writeFileSync("public/canal.svg", svg(600, 300, plate));
