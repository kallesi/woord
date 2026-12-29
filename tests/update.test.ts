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
  let signIns = 0,
    checks = 0,
    snapshot = "";
  await page.route("https://accounts.google.com/gsi/client", (route) => {
    signIns++;
    return route.fulfill({
      contentType: "application/javascript",
      body: `window.google={accounts:{oauth2:{initTokenClient(o){return {requestAccessToken(){o.callback({access_token:"mock-update-token",expires_in:3600})}}}}}}`,
    });
  });
  await page.route("https://www.googleapis.com/**", (route) => {
    const req = route.request();
    assert.equal(req.headers().authorization, "Bearer mock-update-token");
    if (req.url().includes("/about?")) {
      checks++;
      return route.fulfill({ json: { user: { permissionId: "account" } } });
    }
    if (req.method() === "POST") {
      snapshot = req.postData()!.split("\r\n")[7];
      return route.fulfill({ json: { id: "file" } });
    }
    if (req.url().includes("alt=media"))
      return route.fulfill({ body: snapshot });
    return route.fulfill({
      json: {
        files: snapshot
          ? [{ id: "file", version: "1", name: "woord-sync-v1-device" }]
          : [],
      },
    });
  });
  for (const n of [1, 2]) {
    await page.waitForSelector(".hero");
    await page.waitForLoadState("load");
    await page.waitForFunction(
      () => navigator.serviceWorker.controller?.state === "activated",
    );
    if (n === 2) {
      await page.click('[data-a="settings"]');
      await page.click('dialog [data-a="drive"]');
      await page.fill("#drive-id", "123-demo.apps.googleusercontent.com");
      await page.getByText("Sign in with Google", { exact: true }).click();
      await page
        .locator(".drive-state")
        .filter({ hasText: "Synced" })
        .waitFor();
      await page.click('[data-a="close"]');
    }
    version = n;
    await page.click('[data-a="settings"]');
    await Promise.all([
      page.waitForEvent("load"),
      page.click('[data-a="update"]'),
    ]);
    await page.waitForSelector(".tracker");
    assert.equal(await raw(), original);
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
  await page.click('[data-a="settings"]');
  await page
    .locator("[data-drive-state]")
    .filter({ hasText: "Synced" })
    .waitFor({ timeout: 6000 });
  assert.equal(checks, 2);
  assert.equal(signIns, 1);
  assert.ok(
    await page.evaluate(
      () =>
        !sessionStorage.getItem("woord-update-ticket") &&
        !JSON.stringify({ ...localStorage, ...sessionStorage }).includes(
          "mock-update-token",
        ),
    ),
  );
  await page.context().setOffline(true);
  await page.reload();
  await page.waitForSelector(".hero");
  assert.equal(await raw(), original);
  console.log(
    "Both service-worker updates and offline relaunch preserved the original record",
  );
} finally {
  await browser.close();
  server.close();
}
