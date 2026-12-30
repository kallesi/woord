import { preview } from "vite";
import { launchBrowser } from "../scripts/browser.ts";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { makeBackup, parseBackup } from "../src/backup.ts";
const names = (file: string) =>
  readFileSync("data/" + file + ".txt", "utf8")
    .trim()
    .split("\n");
const deck = JSON.parse(readFileSync("data/deck.json", "utf8")) as string[][];
const mapped = new Set<string>();
for (const row of names("pictures")) {
  const [id, ...words] = row.split(" ");
  assert.match(id, /^[a-z]+$/);
  assert.ok(words.length);
  assert.match(readFileSync("public/symbols/" + id + ".svg", "utf8"), /<svg /);
  for (const word of words) {
    assert.equal(deck.find(([w]) => w === word)?.[1], id, word);
    assert.ok(!mapped.has(word), word);
    mapped.add(word);
  }
}
const server = await preview({
  build: { outDir: process.argv[2] ?? "dist" },
  preview: { port: 4342, strictPort: true },
});
const b = await launchBrowser();
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(5000);
  const snap = async (name: string) => {
    await p.waitForTimeout(180);
    await p.screenshot({ path: "test-results/" + name + ".png" });
  };
  const tap = (id: string) => p.tap('[data-a="' + id + '"]');
  await p.goto("http://localhost:4342/");
  await p.waitForSelector(".comic");
  // Native builds ship their files inside the app and omit the service worker.
  if (process.argv[2] !== "dist-native") {
    await p.evaluate(() => navigator.serviceWorker.ready);
    await p.context().setOffline(true);
  }
  await p.reload();
  await p.evaluate(() => document.fonts.ready);
  await p.evaluate(
    async (ids) => {
      await Promise.all(
        ids.map(async (id) => {
          const img = new Image();
          img.src = "./symbols/" + id + ".svg";
          await img.decode();
        }),
      );
    },
    names("pictures").map((row) => row.split(" ")[0]),
  );
  for (let i = 0; i < 3; i++) {
    if (i) await p.tap(".start-actions .primary");
    await p.waitForSelector(".scene-" + i);
    await snap("strip" + i);
  }
  assert.match(await p.innerText(".chapter"), /comprehensible input/);
  await tap("langZh");
  await snap("strip-zh");
  await tap("langEn");
  await tap("offline");
  await p.waitForSelector(".hero");
  await p.reload();
  await p.waitForSelector(".hero");
  await tap("daily");
  await snap("illustration");
  await p.tap(".draw-link");
  await p.waitForSelector(".sheet-body .sketch");
  await p.tap(".sheet-body .sketch");
  await p.tap(".save-sketch");
  await p.waitForSelector(".prompt .sketch");
  await p.tap(".draw-link");
  await p.tap(".clear-sketch");
  await p.tap(".save-sketch");
  await p.waitForSelector(".prompt .sketch", { state: "detached" });
  for (let i = 0; i < 4; i++) await tap("next");
  assert.equal(await p.locator(".memory-cue").count(), 0);
  const id = parseInt((await p.innerText(".prompt small")).slice(1)) - 1;
  await tap("answer" + id);
  await p.waitForSelector("#feedback .primary");
  assert.equal(await p.locator("#feedback .memory-cue").count(), 0);
  await snap("cue-result");
  await tap("exit");
  await tap("p1");
  for (const [word, id] of [
    ["tussen", "between"],
    ["geld", "money"],
    ["zag", ""],
    ["omdat", ""],
  ]) {
    await p.fill("input[type=search]", word);
    await tap("detail" + deck.findIndex(([w]) => w === word));
    await p.waitForSelector("dialog .memory-cue");
    const art = p.locator("dialog .memory-art");
    if (id) {
      assert.equal(await art.getAttribute("src"), "./symbols/" + id + ".svg");
      await art.evaluate((img) => (img as HTMLImageElement).decode());
    } else assert.equal(await art.count(), 0);
    await snap("picture-" + word);
    await tap("close");
  }
  await p.fill("input[type=search]", "koffie");
  await p.locator(".entry .detail").first().tap();
  await snap("coffee");
  await p.locator("[data-a^=draw]").tap();
  const box = (await p.locator("dialog .sketch").boundingBox())!;
  await p.mouse.move(box.x + 22, box.y + 40);
  await p.mouse.down();
  await p.mouse.move(box.x + 90, box.y + 130, { steps: 10 });
  await p.mouse.move(box.x + 220, box.y + 22, { steps: 12 });
  await p.mouse.up();
  await p.tap(".save-sketch");
  await p.waitForSelector(".memory-cue .sketch");
  const data = await p.evaluate(() => JSON.parse(localStorage["woord-v1"]));
  assert.deepEqual(
    parseBackup(makeBackup(data, 2000), 2000).drawings,
    data.drawings,
  );
  await p.reload();
  await tap("p1");
  await p.fill("input[type=search]", "koffie");
  await p.locator(".entry .detail").first().tap();
  assert.equal(
    await p.getAttribute(".memory-cue path", "d"),
    Object.values(data.drawings)[0],
  );
  await tap("close");
  await tap("p0");
  await tap("info");
  await tap("story");
  await p.waitForSelector(".scene-0");
  await p.setViewportSize({ width: 320, height: 568 });
  await snap("short-story");
  console.log(
    "Story, reviewed symbols, hidden cues, word drawings and backup passed",
  );
} finally {
  await b.close();
  await server.close();
}
