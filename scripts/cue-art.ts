import { readFileSync, writeFileSync } from "node:fs";
import * as icons from "lucide";

// Bundle just the pictograms referenced by the course, outside the JS bundle.
const custom: Record<string, string> = {
  MoneyBag: `<g stroke-width="1.1">
    <path fill="#65bfae" d="M14 8Q13 4 9 2C4 0 0 7 2 12Q4 17 12 13L15 17L19 9Z"/>
    <path d="M11 13L14 8M9 10L12 11M11 6L13 9"/>
    <ellipse cx="17" cy="13" rx="2.1" ry="4.6" transform="rotate(28 17 13)" fill="#21435a"/>
    <g fill="#ffc442">
      <circle cx="18" cy="15" r="2.6"/>
      <circle cx="12" cy="19" r="2.7"/>
      <ellipse cx="19" cy="21" rx="3.7" ry="1.45"/>
    </g>
    <path stroke="#fff4af" d="M17 15Q17 14 18 14M11 19Q11 18 12 18"/>
    <path stroke="#ffce56" d="M19 2V6M17 4H21"/>
  </g>`,
  Tooth:
    '<path d="M12 4C1-2 2 9 5 13Q7 29 10 17Q12 10 14 17Q17 29 19 13C22 9 23-2 12 4Z"/>',
  Lips: '<path d="M2 12Q9 4 12 8Q15 4 22 12Q12 25 2 12ZM2 12Q12 15 22 12"/>',
  Nose: '<path d="M12 2Q11 10 6 15Q4 19 11 18Q15 22 18 18Q20 16 17 14M14 18H16"/>',
  Horse:
    '<path d="M5 22Q5 16 10 11L5 14Q1 14 2 10L10 3V1L14 4Q22 6 21 22ZM8 8H9M16 7Q19 11 18 16"/>',
  Pants: '<path d="M5 2H19L21 22H14L12 9L10 22H3ZM5 6H19"/>',
  Dress: '<path d="M8 2Q12 8 16 2L18 6L15 10L21 21H3L9 10L6 6ZM9 10H15"/>',
  Cabinet:
    '<rect x="3" y="2" width="18" height="20" rx="2"/><path d="M12 2V22M9 10V14M15 10V14"/>',
};
custom.Kiss = custom.Lips;
for (const [name, color] of Object.entries({
  White: "white",
  Black: "black",
  Red: "#e33724",
  Blue: "#2371ec",
}))
  custom[name] = `<circle cx="12" cy="12" r="10" fill="${color}"/>`;
const flags: Record<string, string> = {
  DE: '<path stroke="#181818" d="M0 6H24"/><path stroke="#e33" d="M0 12H24"/><path stroke="#fc0" d="M0 18H24"/>',
  FR: '<path stroke="#163783" d="M4 3V21"/><path stroke="#e33" d="M20 3V21"/>',
  MX: '<path stroke="#075" d="M4 3V21"/><path stroke="#e33" d="M20 3V21"/><circle fill="#98622d" stroke="none" r="2" cx="12" cy="12"/>',
  GB: '<path stroke="#163783" stroke-width="18" d="M0 12H24"/><path stroke="white" stroke-width="3" d="M0 3L24 21M0 21L24 3"/><path stroke="white" d="M12 3V21M0 12H24"/><path stroke="#e33" stroke-width="3" d="M12 3V21M0 12H24"/>',
  US: '<path stroke="#d33" stroke-width="2" d="M0 4H24M0 8H24M0 12H24M0 16H24M0 20H24"/><path stroke="#163783" stroke-width="10" d="M0 8H12"/><path stroke="white" stroke-width="2" d="M2 6H4M8 6H10M5 10H7"/>',
};
for (const [name, flag] of Object.entries(flags))
  custom[name] =
    `<g stroke-width="${name === "DE" ? 6 : 8}" stroke-linecap="butt"><rect x="0" y="3" width="24" height="18" fill="white" stroke="none"/>${flag}</g>`;
function glyph(id: string) {
  if (custom[id]) return custom[id];
  if (/^N\d+$/.test(id))
    return `<text x="12" y="13" text-anchor="middle" dominant-baseline="central" fill="#172e4a" stroke="none" font-family="sans-serif" font-weight="bold" font-size="${Math.min(22, 37 / (id.length - 1))}">${id.slice(1)}</text>`;
  const nodes = icons[id as keyof typeof icons] as typeof icons.Coffee;
  if (!Array.isArray(nodes)) throw Error("Unknown cue " + id);
  return nodes
    .map(
      ([tag, props]) =>
        `<${tag} ${Object.entries(props)
          .map(([k, v]) => k + '="' + v + '"')
          .join(" ")}/>`,
    )
    .join("");
}
const ids = new Set<string>();
for (const [file, index] of [
  ["pictures", 1],
  ["symbols", 0],
] as const) {
  for (const line of readFileSync("data/" + file + ".txt", "utf8")
    .trim()
    .split("\n")) {
    const key = line.split("|")[0].split(" ")[index];
    if (key !== "cup" && !/^\d+$/.test(key))
      for (const id of key.split("+")) ids.add(id);
  }
}
const sprite = [...ids]
  .sort()
  .map(
    (id) =>
      `<symbol id="${id}" viewBox="0 0 24 24"><g stroke="#142c47" stroke-width="1.9" fill="none" stroke-linecap="round" stroke-linejoin="round">${glyph(id)}</g></symbol>`,
  );
writeFileSync(
  "src/ui/cues.svg",
  '<svg xmlns="http://www.w3.org/2000/svg">\n' +
    sprite.join("\n") +
    "\n</svg>\n",
);
