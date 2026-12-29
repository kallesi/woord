import fs from "node:fs";
import sharp from "sharp";
const svg = (w, h, s) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${s}</svg>`;
const logo = svg(
  64,
  64,
  `<path fill="#209577" d="M32 62Q6 61 4 35Q21 35 29 49V30H35V49Q44 35 60 35Q58 61 32 62"/><path fill="#ff572c" d="M11 7Q22 9 32 20Q42 9 53 7V22A21 21 0 0 1 11 22"/><path fill="#ff973e" d="M20 15L32 1L44 15L32 29Z"/><path fill="#ff7236" d="M11 7Q32 14 42 39Q11 46 11 19"/> `,
);
fs.writeFileSync("public/logo.svg", logo);
for (const n of [180, 192, 512])
  await sharp(
    Buffer.from(
      svg(
        84,
        84,
        '<rect width="84" height="84" fill="#fffaf0"/><g transform="translate(10 10)">' +
          logo.replace("viewBox", 'width="64" height="64" viewBox') +
          "</g>",
      ),
    ),
  )
    .resize(n)
    .png()
    .toFile("public/" + n + ".png");
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
const path = (d, c) => `<path d="${d}" fill="${c}"/>`;
const rect = (x, y, w, h, c) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
const g = (x, y, k, s, r = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})">${s}</g>`;
let seed = 123;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const navy = "#243b54",
  white = "#fff9e6";
const cloud = path(
  "M0 0Q2 -11 17 -10C13 -36 53 -41 60 -19Q84 -25 88 -8Q103 -10 108 0Z",
  "#fff",
);
const bird =
  '<path d="M0 0Q8 -2 12 5Q15 -4 24 -5" fill="none" stroke="#31587b" stroke-width="2.6" stroke-linecap="round"/>';
const mill =
  path("M-52 126L-30 6H30L53 126Z", white) +
  path("M-17 126L-8 9H30L53 126Z", "#e5b996") +
  rep(10, (i) => rect(-29 + (i % 3) * 9, 19 + i * 10, 8, 3, "#da9a71")) +
  path("M-41 13Q-34 -8 -9 -16L0 -26L8 -16Q34 -9 41 13Z", "#b03526") +
  path("M-41 13Q-34 -8 -9 -16L0 -26L-8 13Z", "#ff6433") +
  rect(-42, 10, 84, 6, navy) +
  rect(-59, 76, 118, 7, navy) +
  rect(-59, 59, 118, 3, navy) +
  rep(13, (i) => rect(-59 + i * 9.6, 58, 2.7, 19, navy)) +
  path("M-56 81L-44 97V81M56 81L44 97V81", navy) +
  rep(2, (i) =>
    g(
      -18 + i * 39,
      35,
      1,
      rect(-2, -2, 14, 19, white) +
        rect(0, 0, 10, 15, navy) +
        rect(4, 0, 2, 15, white) +
        rect(0, 6, 10, 2, white),
    ),
  ) +
  path("M-2 126V101A10 10 0 0 1 18 101V126", navy) +
  rep(4, (i) =>
    g(
      0,
      0,
      1,
      rect(-3, -102, 6, 103, navy) +
        rect(-18, -101, 15, 80, "#f8edd6") +
        rect(-19, -102, 3, 82, navy) +
        rect(-11, -102, 2, 82, navy) +
        rep(10, (j) => rect(-19, -102 + 9 * j, 18, 2.9, navy)),
      i * 90 + 34,
    ),
  ) +
  '<circle r="11" fill="#fff2d6"/><circle r="7" fill="#e24f26"/>';
const tree =
  path("M-13 0Q-26 -21 -7 -61Q0 -77 8 -58Q28 -16 13 0Z", "#499d69") +
  path("M0 0V-66Q23 -27 13 0", "#247763");
const house =
  rect(0, -32, 45, 33, white) +
  path("M0 -32L17 -56H49L66 -32Z", "#ed6441") +
  path("M36 -32L50 -56L66 -32V0H36", "#ca4834") +
  rect(45, -23, 10, 23, navy) +
  rep(2, (i) => rect(5 + i * 15, -23, 9, 13, navy));
let scene =
  g(127, 101, 0.85, cloud) +
  g(473, 78, 1.35, cloud) +
  g(10, 179, 0.62, cloud) +
  g(273, 52, 0.48, cloud) +
  g(216, 139, 0.8, bird) +
  g(240, 118, 1, bird) +
  g(277, 133, 0.6, bird) +
  g(492, 111, 0.65, bird) +
  g(514, 124, 0.47, bird);
scene +=
  path("M0 242Q214 160 360 200Q500 135 620 195V320H0", "#a4dba3") +
  rep(46, (i) => g(88 + i * 12, 217 - 0.1 * i, rand() * 0.65 + 0.16, tree)) +
  g(199, 218, 0.7, house) +
  g(245, 216, 0.45, house) +
  g(456, 204, 0.92, house) +
  g(522, 197, 1.3, tree) +
  g(550, 191, 0.92, tree) +
  g(378, 113, 1, mill);
scene +=
  path("M0 242Q95 204 222 218Q460 206 620 173V320H0", "#7dc850") +
  path("M0 259Q220 233 420 224L620 191V320H0", "#419e67") +
  path("M0 246Q256 229 372 239Q426 244 284 254Q193 263 535 320H0", "#81d6f4") +
  rep(27, (i) =>
    rect(75 + rand() * 227, 243 + rand() * 72, rand() * 42 + 7, 2, "#cff6ff"),
  ) +
  path("M0 285L244 320H0", "#92cf4c") +
  path("M214 320Q399 247 620 222V320", "#247b58");
const flower = (c) =>
  path(
    "M0 51Q-20 38 -17 23Q-6 28 -2 40V8H2V34Q8 23 19 20Q14 44 0 51",
    "#105e4e",
  ) +
  path("M-12 -9L-5 -4L0 -12L5 -4L12 -9Q15 13 0 13Q-14 13 -12 -9", c) +
  path("M-12 -9L-5 -4L2 11Q-14 12 -12 -9", "#fff4ba55");
for (let j = 0; j < 5; j++)
  scene += rep(24, (i) =>
    g(
      268 + i * 15 + rand() * 10,
      294 - 3.7 * i + j * 14 + rand() * 12,
      0.32 + j * 0.14 + i * 0.009,
      flower(
        ["#ff4e28", "#ffac1f", "#ff7431", "#ed3c47"][Math.floor(rand() * 4)],
      ),
      rand() * 42 - 21,
    ),
  );
fs.writeFileSync(
  "public/land.svg",
  svg(
    600,
    320,
    '<defs><linearGradient id="fade"><stop stop-color="white" stop-opacity="0"/><stop offset=".23" stop-color="white"/></linearGradient><mask id="blend"><rect width="600" height="320" fill="url(#fade)"/></mask></defs><g mask="url(#blend)">' +
      scene +
      "</g>",
  ),
);
const arch = path("M0 25V7A7 7 0 0 1 14 7V25Z", "#514356");
const villa =
  rect(0, 0, 50, 40, "#fff6dc") +
  rect(36, 0, 14, 40, "#efb487") +
  path("M-4 0L6 -11H46L54 0", "#da5737") +
  g(14, 15, 1, arch) +
  rect(4, 6, 6, 8, "#287489") +
  rect(25, 6, 6, 8, "#287489");
const tower =
  rect(-23, 0, 46, 124, "#ffdea7") +
  rect(11, 0, 12, 124, "#dd885b") +
  rect(-27, -3, 54, 6, "#ad452c") +
  path("M-26 -3Q-24 -25 0 -33Q23 -24 26 -3", "#238897") +
  rect(-2, -43, 4, 13, "#483544") +
  g(-16, 10, 1.3, arch) +
  rect(-26, 47, 51, 5, "#c96942") +
  g(-14, 62, 1, arch);
let village =
  '<circle cx="470" cy="93" r="48" fill="#ffb033"/>' +
  g(167, 82, 1, cloud) +
  g(492, 98, 0.87, cloud) +
  g(313, 65, 0.95, bird) +
  g(279, 87, 0.7, bird) +
  path(
    "M0 240L243 152L302 175L405 127L468 158L556 110L600 135V320H0",
    "#eba383",
  ) +
  path("M0 211Q280 165 600 204V320H0", "#55b8c5") +
  rep(36, () =>
    rect(rand() * 530, 210 + rand() * 110, 6 + rand() * 40, 2, "#acede7"),
  ) +
  path("M90 320L600 136V320", "#699343") +
  g(387, 105, 1, tower);
for (let j = 0; j < 3; j++)
  village += rep(
    7,
    (i) =>
      g(
        207 + i * 61 + j * 44,
        228 - i * 12 + j * 32,
        0.9 + rand() * 0.45,
        villa,
      ) + g(203 + i * 61 + j * 44, 260 - i * 12 + j * 32, 0.5 + rand(), tree),
  );
village +=
  path("M244 320Q332 277 415 292Q510 229 600 223V320", "#287359") +
  rep(
    87,
    (i) =>
      '<circle cx="' +
      (332 + i * 3.4) +
      '" cy="' +
      (309 - i * 0.7 + rand() * 52) +
      '" r="' +
      (4 + rand() * 6) +
      '" fill="' +
      ["#f04671", "#f76f98", "#f9a527"][i % 3] +
      '"/>',
  );
fs.writeFileSync(
  "public/spain.svg",
  fs.readFileSync("public/land.svg", "utf8").replace(scene, village),
);

// A night sky and lit windows for the two course landscapes.
const nightColors = {
  "#fff": "#748ac34a",
  "#31587b": "#b3c9f8",
  "#fff9e6": "#e7d5be",
  "#243b54": "#13233f",
  "#7dc850": "#387965",
  "#92cf4c": "#24605b",
  "#a4dba3": "#456e83",
  "#419e67": "#20596a",
  "#247763": "#0e3846",
  "#499d69": "#1c5a5a",
  "#247b58": "#174a4d",
  "#105e4e": "#0c343e",
  "#81d6f4": "#286594",
  "#cff6ff": "#91c8db",
  "#e5b996": "#99869c",
  "#f8edd6": "#bfc9df",
  "#55b8c5": "#27678d",
  "#acede7": "#8cbed7",
  "#eba383": "#706082",
  "#699343": "#276761",
  "#287359": "#16404b",
  "#287489": "#ffdb85",
  "#514356": "#ffc869",
  "#fff6dc": "#b7b0be",
  "#efb487": "#896b7a",
  "#ffdea7": "#d4aca0",
  "#dd885b": "#a27075",
  "#da5737": "#bc594c",
};
for (const name of ["land", "spain"]) {
  const stars = rep(48, () =>
    g(
      45 + rand() * 550,
      10 + rand() * 150,
      0.25 + 0.75 * rand(),
      path("M0 -4L1 -1L4 0L1 1L0 4L-1 1L-4 0L-1 -1Z", "#fff8d8"),
    ),
  );
  const moon = g(
    name === "land" ? 481 : 478,
    52,
    1,
    path("M10 -27A29 29 0 1 0 27 9A26 26 0 0 1 10 -27", "#fff3c9"),
  );
  const night = fs
    .readFileSync("public/" + name + ".svg", "utf8")
    .replace('<circle cx="470" cy="93" r="48" fill="#ffb033"/>', "")
    .replace(/#[\da-f]+/gi, (c) => nightColors[c] ?? c)
    .replace(
      /(width="(?:9|10)" height="(?:13|15)" fill=")#13233f/g,
      "$1#ffdc87",
    )
    .replace("</defs>", "</defs>" + stars + moon);
  fs.writeFileSync("public/" + name + "-night.svg", night);
}
