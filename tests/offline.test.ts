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
  assert.deepEqual(external, []);
  console.log(
    "Offline first launch, cancelled restore, backup import and local-only settings passed",
  );
} finally {
  await browser.close();
  await server.close();
}
