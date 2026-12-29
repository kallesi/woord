import fs from "node:fs";
import sharp from "sharp";
const svg = (w, h, s) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${s}</svg>`;
const seal = `<rect width="64" height="64" rx="8" fill="#aa422c"/>
<g fill="#fff5df"><path d="M32 44Q14 39 15 14L26 21L32 10L38 21L49 14Q50 39 32 44Z"/>
<path d="M8 32Q24 35 32 49Q40 35 56 32V44Q44 45 32 55Q20 45 8 44Z"/></g>
<path d="M16 15Q29 28 32 44Q35 28 48 15" fill="none" stroke="#aa422c" stroke-width="2"/>`;
fs.writeFileSync("public/logo.svg", svg(64, 64, seal));
for (const n of [180, 192, 512])
  await sharp(
    Buffer.from(
      svg(
        80,
        80,
        '<rect width="80" height="80" fill="#aa422c"/><g transform="translate(8 8)">' +
          seal +
          "</g>",
      ),
    ),
  )
    .resize(n)
    .png()
    .toFile("public/" + n + ".png");

// A two-ink canal front. Draw each gable, window and reflection at print scale.
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
const group = (x, y, s, body) =>
  `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;
const path = (d, fill = "none", width = 1.1) =>
  `<path d="${d}" fill="${fill}" stroke-width="${width}"/>`;
const ink = "#163645",
  paper = "#e8d8ae";
const pane = path("M0 0H10V19H0ZM5 0V19M0 7H10M-2 20H12M-1 -2H11", ink, 0.9);
const gables = [
  "M0 0V-6H7V-14H14V-22H22V-31H38V-22H46V-14H53V-6H60V0",
  "M0 0Q18 -2 17 -18H14V-22L30 -32L46 -22V-18H43Q42 -2 60 0",
  "M0 0L30 -30L60 0",
  "M0 0V-8H60V0",
];
function house(x, y, s, style, rows) {
  const base = rows * 30 + 6;
  return group(
    x,
    y,
    s,
    path(gables[style] + "V" + base + "H0Z", ink, 1.7) +
      path("M0 0H60M0 3H60") +
      rep(12, (j) => path(`M${j * 5} 4v${base - 6}`, "none", 0.26)) +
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
  house(153, 154, 0.7, 1, 2) +
  house(197, 134, 0.8, 0, 3) +
  house(245, 150, 0.9, 2, 2) +
  house(302, 124, 0.95, 1, 3) +
  house(360, 98, 1.23, 0, 3) +
  house(435, 130, 1.06, 2, 3) +
  house(499, 93, 1.37, 1, 3) +
  house(580, 106, 1.3, 0, 3);
const plate = `<defs><pattern id="screen" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 1H4" stroke="${ink}" stroke-width="1"/></pattern></defs>
<circle cx="423" cy="93" r="66" fill="#db794e"/><circle cx="423" cy="93" r="66" fill="url(#screen)"/>
<g fill="none" stroke="${paper}" stroke-linejoin="round" stroke-linecap="round">
${rep(12, (j) => path(`M${145 + j * 13} ${80 + j * 2}h${96 - j * 8} M${491 + j * 10} ${38 + j * 2}h110`, "none", 0.55))}
${path("M221 59q9 0 11 6q4 -10 14 -11M257 33q7 1 8 5q2 -6 9 -7M187 90q6 0 8 5q3 -7 9 -8")}
${town}
${path("M55 223Q141 191 245 206H610V239H244C232 202 132 203 107 239H55Z", ink, 2)}
${path("M62 218Q141 187 245 201H610M80 236Q160 192 245 226H610M256 212H600M259 217H600")}
${rep(35, (i) => path(`M${246 + 10 * i} 200v-13`))}${path("M246 187H600M246 192H600")}
${rep(84, (i) => path(`M${46 + ((i * 83) % 550)} ${243 + ((i * 19) % 53)}h${6 + ((i * 7) % 54)}`, "none", i % 3 === 0 ? 1.5 : 0.6))}
</g>`;
fs.writeFileSync("public/canal.svg", svg(600, 300, plate));
