const stops = ["Rotterdam", "Delft", "Leiden", "Haarlem", "Amsterdam"];
const number = (n) => n.toLocaleString("en-US");
const repeat = (n, draw) =>
  Array.from({ length: n }, (_, i) => draw(i)).join("");
const group = (x, y, k, content) =>
  `<g transform="translate(${x} ${y}) scale(${k})">${content}</g>`;
const cloud =
  '<path d="M0 0Q0 -11 13 -10C15 -29 51 -28 50 -11Q69 -13 71 0Z" fill="#fffdf3"/>';
const mill = `<path fill="#fff5cf" d="M-23 4L-13 -54H13L23 4Z"/><path fill="#d78046" d="M0 -54H13L23 4H4Z"/>
<path fill="#224557" d="M-19 -50Q-15 -68 0 -70Q15 -68 19 -50ZM-6 4V-9Q0 -17 6 -9V4ZM-4 -28H4V-19H-4Z"/>
<g transform="translate(0 -51)"><g class="sails">${repeat(4, (i) => `<g transform="rotate(${i * 90 + 30})"><path d="M0 -11V-48H10V-11Z" fill="#f3ce95" stroke="#674b3c" stroke-width="2"/><path d="M0 0V-49M0 -20H10M0 -30H10M0 -40H10" stroke="#674b3c" stroke-width="2"/></g>`)}</g><circle r="5" fill="#eb5530"/></g>`;
const cottage = (
  paint,
) => `<path d="M0 0V-48H7V-58H14V-67H24V-58H31V-48H38V0Z" fill="${paint}" stroke="#fff9dc" stroke-width="2"/>
${repeat(6, (i) => `<rect x="${5 + 11 * (i % 3)}" y="${-40 + 16 * Math.floor(i / 3)}" width="6" height="10" fill="#214358" stroke="#ffedc5"/>`)}
<path d="M15 0V-12H23V0" fill="#153d48"/>`;
const flower = (color) =>
  `<path d="M0 -15V1Q-9 -4 -8 -9L0 -3L8 -10Q8 -4 0 1" stroke="#19826b" fill="#19826b" stroke-width="2"/><path d="M-7 -22L-3 -18L0 -23L3 -18L7 -22Q9 -9 0 -9Q-9 -9 -7 -22" fill="${color}"/>`;
const fox = `<ellipse cy="1" rx="43" ry="5" fill="#7f6727" opacity=".22"/>
<g stroke="#203f51" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round">
<circle cx="-24" cy="-14" r="14"/><circle cx="24" cy="-14" r="14"/>
<path d="M-24 -14L-11 -34L-3 -14H-24M-3 -14L18 -32L-11 -34" stroke="#e44135"/>
<path d="M24 -14L15 -40H22M-18 -35H-6"/></g>
<path d="M-10 -36Q-47 -28 -48 -64Q-35 -51 -22 -55Z" fill="#ed6326"/><path d="M-48 -64Q-42 -57 -31 -56L-35 -53L-30 -51L-40 -46Q-47 -51 -48 -64" fill="#ffefdb"/>
<path d="M-13 -36L-1 -31L-6 -19H0" stroke="#193650" stroke-width="7" stroke-linecap="round" fill="none"/>
<path d="M-21 -36Q-22 -63 -3 -59Q9 -52 1 -34Z" fill="#167d80"/>
<path d="M-6 -48L12 -40" stroke="#ff812d" stroke-width="7" stroke-linecap="round"/>
<path d="M-8 -52Q-27 -63 -38 -48L-31 -49L-30 -44Q-22 -52 -6 -48Z" fill="#f74839"/>
<path d="M-22 -70L-23 -92L-6 -82Q0 -84 7 -81L21 -91L21 -70Q32 -54 0 -50Q-32 -54 -22 -70" fill="#ff792f" stroke="#9e3f27" stroke-width="1.5"/>
<path fill="#7d3529" d="M-19 -85L-11 -80L-18 -76ZM17 -84L11 -80L17 -76Z"/>
<path d="M-24 -65Q-13 -72 4 -61Q19 -72 23 -65Q23 -51 1 -51Q-20 -51 -24 -65" fill="#fff6de"/>
<g fill="#203849"><circle cx="-7" cy="-69" r="2.6"/><circle cx="15" cy="-69" r="2.6"/><path d="M0 -64Q5 -67 9 -64Q4 -55 0 -64"/></g>
<path d="M-11 -77Q-3 -92 11 -78L13 -76L-14 -74Z" fill="#175668"/><path d="M-14 -75L15 -77" stroke="#194057" stroke-width="3" stroke-linecap="round"/>
<path d="M-13 -53L0 -51" stroke="#e43f29" stroke-width="5" stroke-linecap="round"/>`;
const y = (x) => Math.round(159 + 10 * Math.sin(x / 61));
const road =
  "M" +
  Array.from({ length: 61 }, (_, i) => [i * 10, y(i * 10)].join(" ")).join("L");
const scene = `<rect width="600" height="210" fill="var(--skyline)"/><circle cx="383" cy="50" r="27" fill="#ffd363"/>
${group(55, 40, 0.75, cloud)}${group(254, 51, 1.1, cloud)}${group(411, 33, 0.6, cloud)}
<path d="M0 96Q100 56 280 101Q510 51 600 82V210H0" fill="#94d6ac"/>
${group(181, 113, 1, mill)}${["#e55543", "#2085af", "#f39e25", "#ed735b"].map((c, i) => group(454 + i * 37, 107, [0.9, 1.06, 0.92, 1.26][i], cottage(c))).join("")}
<path d="M0 109Q131 85 308 110T600 104V210H0" fill="#63bd84"/>
<path d="M0 127Q229 110 348 120T600 115V210H0" fill="#b9dd70"/>
${repeat(46, (i) => group(i * 13.4, 128 + 4 * Math.sin(i), 0.55, flower(["#fc643d", "#ffed9c", "#fa5274"][i % 3])))}
<g fill="none" stroke-linejoin="round"><path d="${road}" stroke="#d19c62" stroke-width="34"/><path d="${road}" stroke="#ffdfa1" stroke-width="30"/><path d="${road}" stroke="#fff8da" stroke-width="3.5" stroke-dasharray="14 12"/></g>
${repeat(38, (i) => group(i * 16.3, 209 + 4 * Math.sin(i), 1 + (i % 3) * 0.2, flower(["#ee4250", "#ff8c35", "#fff8d5", "#ed5578"][i % 4])))}
${stops.map((_, i) => `<circle cx="${56 + i * 122}" cy="${y(56 + i * 122)}" r="7" stroke="#fff" stroke-width="3" fill="#297163"/>`).join("")}`;
export function journey(studied, mastered) {
  const x = 56 + (488 * studied) / 2000;
  const stop = Math.floor(studied / 500) + 1;
  const label =
    stop < stops.length
      ? `${number(stop * 500 - studied)} more to ${stops[stop]}`
      : "Welcome to Amsterdam!";
  return `<button class="journey" data-a="route"><div><h3>Road to Amsterdam</h3><b>${number(studied)} / 2,000</b></div>
 <svg aria-hidden="true" viewBox="0 0 600 210">${scene}${group(x, y(x) + 5, 1.13, fox)}</svg>
 <div><span>${label}</span><span>${number(mastered)} mastered</span></div></button>`;
}
export function itinerary(studied) {
  return (
    "<p>Every new word you answer moves your fox along the route. Reviews build mastery. Placement skips stay off the distance counter.</p>" +
    stops
      .map(
        (name, i) =>
          `<p class="row"><b>${studied >= i * 500 ? "✓ " : ""}${name}</b><span>${number(i * 500)} words</span></p>`,
      )
      .join("")
  );
}
