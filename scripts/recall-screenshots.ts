import { readFileSync } from "node:fs";
import { preview } from "vite";
import { launchBrowser } from "./browser.ts";
import { recordAttempt } from "../src/review.ts";
import { emptyProgress } from "../src/backup.ts";
import type { Deck, Word } from "../src/model.ts";

// Replay synthetic attempts through the production scorer, including delayed checks.
const deck: Deck = JSON.parse(readFileSync("data/deck.json", "utf8"));
const state = emptyProgress();
const day = 86400000;
const now = Date.now();
const coffee = deck.findIndex(([w]) => w === "koffie");
const order = [coffee, ...deck.keys()].filter(
  (id, i) => i === 0 || id !== coffee,
);
for (let d = 60; d >= 0; d--) {
  const time = now - d * day;
  const date = new Date(time);
  const key = [date.getFullYear(), date.getMonth() + 1, date.getDate()].join(
    "-",
  );
  for (const [j, id] of order
    .slice(0, Math.min(600, (61 - d) * 10))
    .entries()) {
    const word: Word = (state.words[id] ??= {
      level: 0,
      count: 0,
      right: 0,
      due: 0,
      first: key,
    });
    if (word.due > time) continue;
    const ok = (j * 13 + word.count * 7) % 17 > 1;
    recordAttempt(
      state,
      word,
      deck[id][0],
      { ok, typed: true, guessed: false },
      time,
    );
    (state.days[key] ??= []).push(id);
  }
}
const server = await preview({ preview: { port: 4293, strictPort: true } });
const browser = await launchBrowser();
try {
  const p = await browser.newPage({
    locale: "en-GB",
    reducedMotion: "reduce",
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  await p.addInitScript(
    (record) => localStorage.setItem("woord-v1", JSON.stringify(record)),
    state,
  );
  await p.goto("http://localhost:4293/");
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.context().setOffline(true);
  await p.reload();
  await p.waitForSelector(".hero");
  await p.evaluate(() => document.fonts.ready);
  const tap = (id: string) => p.tap('[data-a="' + id + '"]');
  const shot = async (name: string) => {
    await p.waitForTimeout(300);
    await p.screenshot({
      path: "docs/images/" + name + ".png",
      animations: "disabled",
    });
  };
  await tap("p2");
  await p.waitForSelector(".recall-summary strong");
  await p
    .locator(".recall-summary")
    .evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().top - 82));
  await shot("recall");
  await tap("p1");
  await p.fill("input[type=search]", "koffie");
  await tap("detail" + coffee);
  await p.tap(".word-recall summary");
  await shot("word-memory");
} finally {
  await browser.close();
  await server.close();
}
