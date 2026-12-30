import { readFileSync, mkdirSync } from "node:fs";
import { preview } from "vite";
import { launchBrowser } from "./browser.ts";
import type { Progress, Deck } from "../src/model.ts";

// Generate product screenshots with a synthetic record in a fresh browser.
const deck: Deck = JSON.parse(readFileSync("data/deck.json", "utf8"));
const targets = (path: string) =>
  readFileSync(path, "utf8")
    .trim()
    .split(/\r?\n/)
    .filter((l) => !l.startsWith("#"))
    .map((l) => deck.findIndex(([word]) => word === l.split("|")[0]));
const starter = targets("data/dutch-lessons.txt"),
  extra = targets("data/context.txt");
const now = Date.now(),
  day = 86400000;
function date(n: number) {
  const d = new Date(now - day * n);
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join("-");
}
const state: Progress = {
  words: {},
  stars: [],
  days: {},
  plan: { months: 6, start: now - 84 * day },
};
const studied = [...new Set([...starter, ...deck.keys()])].slice(0, 1040);
for (const [j, i] of studied.entries()) {
  const first = date(Math.ceil((studied.length - j) / 13));
  (state.days[first] ??= []).push(i);
  state.words[i] = {
    first,
    count: 8,
    right: 7,
    level: j < 732 ? 5 : 3,
    due: now + ((j % 17) - 1) * day,
    typing: j % 5 !== 0,
  };
}
for (const [j, i] of [...starter.slice(0, 20), ...extra].entries()) {
  const w = (state.words[i] ??= {
    first: date(6),
    count: 4,
    right: 3,
    level: 2,
    due: now + day,
  });
  w.listening = j % 20 < [19, 17, 14][Math.floor(j / 20)];
  w.context = j % 20 < [18, 16, 11][Math.floor(j / 20)];
}
const server = await preview({ preview: { port: 4292, strictPort: true } });
const browser = await launchBrowser();
try {
  const page = await browser.newPage({
    locale: "en-GB",
    reducedMotion: "reduce",
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  page.setDefaultTimeout(5000);
  await page.addInitScript(
    (record) => localStorage.setItem("woord-v1", JSON.stringify(record)),
    state,
  );
  await page.goto("http://localhost:4292/");
  await page.waitForSelector(".hero");
  await page.evaluate(() => document.fonts.ready);
  mkdirSync("docs/images", { recursive: true });
  const shot = async (name: string) => {
    await page.evaluate(() => document.fonts.ready);
    if (
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      )
    )
      throw Error("Overflow on " + name);
    await page.screenshot({
      path: "docs/images/" + name + ".png",
      animations: "disabled",
    });
  };
  const click = (action: string) => page.click('[data-a="' + action + '"]');
  await shot("plan");
  await click("p2");
  await page
    .locator(".skills")
    .evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().top - 78));
  await shot("skills");
  await click("gapBand1");
  const id = parseInt((await page.innerText(".prompt small")).slice(1)) - 1;
  await page.fill("input", deck[id][0].slice(0, -1));
  await shot("sentence");
  await click("exit");
  await click("p0");
  await click("info");
  await page
    .locator(".study summary")
    .filter({ hasText: "Complete a sentence" })
    .click();
  await page
    .locator(".study[open]")
    .evaluate((el) => el.scrollIntoView({ block: "center" }));
  await shot("research");
  await page.evaluate(() => localStorage.setItem("woord-language", "zh-CN"));
  await page.reload();
  await page.waitForSelector(".hero");
  await shot("zh");
  await page.evaluate(() => localStorage.setItem("woord-language", "en"));
  await page.reload();
  await click("settings");
  await click("appearance");
  await shot("appearance");
  await click("skin1");
  await click("close");
  await shot("playful");
} finally {
  await browser.close();
  await server.close();
}
