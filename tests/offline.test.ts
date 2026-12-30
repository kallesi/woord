import assert from "node:assert/strict";
import { preview } from "vite";
import { launchBrowser } from "../scripts/browser.ts";
import { makeBackup } from "../src/backup.ts";

const server = await preview({ preview: { port: 4295, strictPort: true } });
const browser = await launchBrowser();
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  page.setDefaultTimeout(7500);
  const external: string[] = [];
  const base = "http://localhost:4295";
  page.on("request", (r) => {
    if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== base)
      external.push(r.url());
  });
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      const sound = this.src.startsWith("blob:")
        ? "voice"
        : this.src.split("/").pop()!;
      document.body.dataset.started = sound;
      this.onended = () => (document.body.dataset.ended = sound);
      return play.call(this);
    };
  });
  await page.goto(base);
  await page.waitForSelector(".start-page");
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: "test-results/start.png" });
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.context().setOffline(true);
  await page.reload();
  const data = { words: {}, days: {}, stars: [5, 9] };
  const restore = async () => {
    const picker = page.waitForEvent("filechooser");
    await page.tap('[data-a="startRestore"]');
    await (
      await picker
    ).setFiles({
      name: "woord.json",
      mimeType: "application/json",
      buffer: Buffer.from(makeBackup(data, 2000)),
    });
  };
  await restore();
  await page.tap('dialog [data-a="close"]');
  await page.waitForSelector(".start-page");
  await restore();
  await page.tap('[data-a="restoreNow"]');
  await page.waitForSelector(".hero");
  await page.reload();
  await page.waitForSelector(".hero");
  assert.deepEqual(
    await page.evaluate(() => JSON.parse(localStorage["woord-v1"]).stars),
    data.stars,
  );
  await page.tap('[data-a="settings"]');
  assert.doesNotMatch(
    await page.innerText("dialog"),
    /Google|Cloudflare|sync/i,
  );
  const tap = (id: string) => page.tap(`[data-a="${id}"]`);
  async function heard(sound: string) {
    await page.waitForFunction(
      (name) => document.body.dataset.ended === name,
      sound,
    );
    await page.evaluate(() => delete document.body.dataset.ended);
  }
  await tap("close");
  await tap("mode0");
  await heard("voice");
  await tap("flip");
  await tap("miss");
  await heard("incorrect.wav");
  assert.ok(
    await page.evaluate(() =>
      Object.values<{ fsrs?: { stability: number } }>(
        JSON.parse(localStorage["woord-v1"]).words,
      ).some((w) => w.fsrs?.stability === Math.fround(0.212)),
    ),
  );
  for (let i = 0; i < 2; i++) {
    await tap("next");
    await tap("flip");
    await tap("hit");
    await heard("correct.wav");
  }
  await tap("next");
  await heard("complete.wav");
  await tap("exit");
  await tap("settings");
  await tap("effects");
  await tap("voice");
  await tap("autoplay");
  await page.reload();
  await tap("settings");
  assert.equal(
    await page.getAttribute("[data-a=effects]", "aria-checked"),
    "false",
  );
  await tap("close");
  await tap("mode0");
  assert.equal(
    await page.evaluate(() => document.body.dataset.started),
    undefined,
  );
  await page.tap(".prompt .sound");
  await heard("voice");
  await tap("flip");
  await tap("hit");
  await page.waitForTimeout(600);
  assert.equal(
    await page.evaluate(() => document.body.dataset.ended),
    undefined,
  );
  await tap("exit");
  await tap("mode1");
  await heard("voice");
  await tap("exit");
  await tap("settings");
  await tap("effects");
  await heard("correct.wav");
  await tap("voice");
  await tap("autoplay");
  await tap("close");
  await page.evaluate(() => delete document.body.dataset.started);
  await tap("mode2");
  await page.waitForTimeout(300);
  assert.equal(
    await page.evaluate(() => document.body.dataset.started),
    undefined,
  );
  await tap("miss");
  await heard("incorrect.wav");
  await heard("voice");
  await tap("exit");
  await tap("daily");
  await heard("voice");
  assert.deepEqual(external, []);
  console.log(
    "Offline answer, retry and completion sounds, mute persistence and Dutch pronunciation passed",
  );
  console.log(
    "Offline first launch, cancelled restore, backup import and local-only settings passed",
  );
} finally {
  await browser.close();
  await server.close();
}
