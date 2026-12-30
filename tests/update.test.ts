import { launchBrowser } from "../scripts/browser.ts";
import type { AddressInfo } from "node:net";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

import assert from "node:assert/strict";
// Test the production service worker on the same origin across two releases.
// Optionally start with a previous build supplied as a command-line argument.
let version = 0;
const server = createServer(async (req, res) => {
  const path = new URL(req.url!, "http://localhost").pathname;
  const dir = version === 0 && process.argv[2] ? process.argv[2] : "dist";
  try {
    const body = await readFile(dir + (path === "/" ? "/index.html" : path));
    const types: Record<string, string> = {
      js: "application/javascript",
      css: "text/css",
      html: "text/html",
      svg: "image/svg+xml",
    };
    res.setHeader(
      "Content-Type",
      path === "/"
        ? "text/html"
        : types[path.split(".").pop()!] || "application/octet-stream",
    );
    res.setHeader("Cache-Control", "no-store");
    res.end(path === "/sw.js" ? body + "\n// revision " + version : body);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
const browser = await launchBrowser();
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(30000);
  await page.goto("http://127.0.0.1:" + (server.address() as AddressInfo).port);
  await page.evaluate(async () => {
    await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<never>((_, reject) =>
        setTimeout(
          () => reject(Error("Offline assets did not finish installing")),
          30000,
        ),
      ),
    ]);
  });
  await page.evaluate(() => {
    localStorage.setItem(
      "woord-v1",
      JSON.stringify({
        words: {
          0: {
            first: "2026-1-2",
            count: 5,
            right: 4,
            level: 3,
            last: 100000,
            fsrs: { stability: 19.83347414, difficulty: 2.1043314 },
            due: 123456,
          },
        },
        plan: { months: 6, start: Date.now() },
        days: { "2026-1-2": [0] },
        known: [4, 7],
        stars: [2, 0],
      }),
    );
  });
  await page.reload();
  const raw = () => page.evaluate(() => localStorage.getItem("woord-v1"));
  const original = await raw();
  for (const n of [1, 2]) {
    await page.waitForSelector(".hero");
    await page.waitForLoadState("load");
    await page.waitForFunction(
      () => navigator.serviceWorker.controller?.state === "activated",
    );
    await page.evaluate(() => {
      localStorage.setItem("woord-drive-v1", "obsolete");
      sessionStorage.setItem("woord-update-ticket", "obsolete");
    });
    version = n;
    await page.click('[data-a="settings"]');
    await Promise.all([
      page.waitForEvent("load"),
      page.click('[data-a="update"]'),
    ]);
    await page.waitForSelector(".tracker");
    assert.equal(await raw(), original);
    assert.ok(
      await page.evaluate(
        () =>
          !localStorage.getItem("woord-drive-v1") &&
          !sessionStorage.getItem("woord-update-ticket"),
      ),
    );
    assert.match(
      await page.innerText(".tracker"),
      /New words studied\s*1 \/ 10/,
    );
    assert.equal(
      await page.evaluate(() =>
        sessionStorage.getItem("woord-update-in-flight"),
      ),
      null,
    );
  }
  await page.context().setOffline(true);
  await page.reload();
  await page.waitForSelector(".hero");
  assert.equal(await raw(), original);
  await page.click('[data-a="p2"]');
  await page.waitForSelector(".recall-summary strong");
  assert.match(await page.innerText(".recall-summary"), /1 word scored/);
  console.log(
    "Both service-worker updates and offline relaunch preserved the original record",
  );
} finally {
  await browser.close();
  server.close();
}
