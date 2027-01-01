import { preview } from "vite";
import { launchBrowser } from "../scripts/browser.ts";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const json = (name: string) =>
  JSON.parse(readFileSync("data/" + name + ".json", "utf8"));
const words = json("zh-words"),
  sentences = json("zh-sentences");
const deck = json("deck");
assert.equal(Object.keys(words).length, 2000);
for (const [word] of deck) assert.match(words[word], /\p{Script=Han}/u);
for (const file of ["context", "dutch-lessons"]) {
  for (const line of readFileSync("data/" + file + ".txt", "utf8")
    .trim()
    .split(/\r?\n/)) {
    if (!line.startsWith("#"))
      assert.match(sentences[line.split("|")[1]], /\p{Script=Han}/u);
  }
}
for (const [sentence] of json("examples"))
  assert.match(sentences[sentence], /\p{Script=Han}/u);
const server = await preview({ preview: { port: 4291, strictPort: true } });
const b = await launchBrowser();
try {
  const p = await b.newPage({
    viewport: { width: 393, height: 854 },
    isMobile: true,
    hasTouch: true,
    locale: "zh-CN",
  });
  p.setDefaultTimeout(5000);
  p.on("pageerror", (e) => console.error(e));
  const tap = async (id: string) => {
    await p.tap('[data-a="' + id + '"]');
    await p.waitForTimeout(360);
  };
  const snap = async (name: string) => {
    await p.screenshot({ path: "test-results/" + name + ".png" });
  };
  await p.addInitScript(() =>
    Object.defineProperty(navigator, "standalone", { value: true }),
  );
  await p.goto("http://localhost:4291");
  await p.waitForSelector("[data-a=offline]");
  assert.equal(await p.getAttribute("html", "lang"), "zh-CN");
  await snap("zh-start");
  await tap("langEn");
  assert.equal(await p.getAttribute("html", "lang"), "en");
  await tap("langZh");
  await tap("offline");
  await snap("zh-home");
  assert.doesNotMatch(
    await p.innerText("main"),
    /undefined|English|mastered|words|Review/,
  );
  await tap("daily");
  await snap("zh-lesson");
  assert.match(await p.innerText(".prompt"), /你好/);
  for (let i = 0; i < 4; i++) await tap("next");
  const answer = await p.innerText(".prompt h1");
  await tap(
    "answer" + deck.findIndex(([word]: string[]) => word === answer.trim()),
  );
  assert.match(await p.innerText("#feedback"), /答对了/);
  await tap("exit");
  const record = () => p.evaluate(() => localStorage["woord-v1"]);
  const before = await record();
  assert.ok(before);
  await tap("settings");
  await snap("zh-settings");
  await tap("appearance");
  assert.equal(await p.locator(".scheme button").count(), 3);
  await tap("theme2");
  assert.equal(await p.getAttribute("html", "data-theme"), "dark");
  await tap("appearance");
  await tap("theme0");
  await tap("language");
  await tap("langEn");
  assert.equal(await record(), before);
  await tap("close");
  await snap("en-home");
  await tap("settings");
  await tap("language");
  await tap("langZh");
  await tap("close");
  await tap("p1");
  await p.fill("input[type=search]", "咖啡");
  assert.match(await p.innerText("article"), /koffie/);
  await tap("p2");
  assert.doesNotMatch(
    await p.innerText("main"),
    /undefined|English|mastered|words|Review/,
  );
  await tap("forecast");
  await snap("zh-forecast");
  await tap("close");
  await p.emulateMedia({ colorScheme: "dark" });
  await tap("p0");
  await snap("zh-night");
  await p.setViewportSize({ width: 320, height: 600 });
  for (const id of ["settings", "forecast", "guide", "placement", "info"]) {
    if (id === "forecast") await tap("expandGoals");
    await tap(id);
    assert.equal(
      await p
        .locator("dialog")
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
      true,
      id,
    );
    await tap("close");
  }
  await snap("zh-small");
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.context().setOffline(true);
  await p.reload();
  await p.waitForSelector("[data-a=daily]");
  assert.equal(await p.getAttribute("html", "lang"), "zh-CN");
  assert.equal(await record(), before);
  await tap("context");
  assert.match(await p.innerText(".prompt p"), /\p{Script=Han}/u);
  console.log(
    "Chinese course coverage, offline language switch and progress passed",
  );
} finally {
  await b.close();
  await server.close();
}
