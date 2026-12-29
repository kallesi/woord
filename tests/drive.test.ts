import { preview } from "vite";
import assert from "node:assert/strict";
import { launchBrowser } from "../scripts/browser.ts";
import type { Page } from "playwright";
const server = await preview({ preview: { port: 4278, strictPort: true } });
const browser = await launchBrowser();
const client = "123-demo.apps.googleusercontent.com";
const files = new Map<
  string,
  { name: string; version: number; text: string }
>();
let account = "test-account";
const errors: string[] = [];
let loads = 0;
async function open() {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    serviceWorkers: "block",
  });
  page.on("pageerror", (error) => errors.push(error.message));
  page.setDefaultTimeout(7500);
  await page.route("https://accounts.google.com/gsi/client", (route) => {
    loads++;
    return route.fulfill({
      contentType: "application/javascript",
      body: `window.google={accounts:{oauth2:{initCodeClient(options){
 if(!options.scope.includes("drive.appdata")||options.client_id!=="${client}")throw Error()
 return {requestCode(){options.callback({code:"mock-code"})}}
 },initTokenClient(options){
 if(options.scope!=="https://www.googleapis.com/auth/drive.appdata" || options.client_id!=="${client}" || options.include_granted_scopes)throw Error()
 return {requestAccessToken(){
 if(window.popup==="blocked")return options.error_callback({type:"popup_failed_to_open"})
 if(window.popup==="silent"){window.late=options.callback;return}
 options.callback({access_token:"test-access-token",expires_in:3600})}}
 }}}}`,
    });
  });
  await page.route("https://www.googleapis.com/**", async (route) => {
    const req = route.request();
    if (req.method() === "OPTIONS")
      return route.fulfill({
        status: 204,
        headers: {
          "access-control-allow-origin": "*",
          "access-control-allow-methods": "POST,PATCH,GET",
          "access-control-allow-headers": "authorization,content-type",
        },
      });
    assert.equal(req.headers().authorization, "Bearer test-access-token");
    const url = new URL(req.url());
    const id = url.pathname.split("/").pop()!;
    if (id === "about")
      return route.fulfill({ json: { user: { permissionId: account } } });
    if (req.method() === "POST") {
      assert.equal(url.searchParams.get("uploadType"), "multipart");
      const parts = req.postData()!.split("\r\n");
      const info = JSON.parse(parts[3]);
      assert.deepEqual(info.parents, ["appDataFolder"]);
      files.set(String(files.size + 1), {
        name: info.name,
        text: parts[7],
        version: 1,
      });
      return route.fulfill({ json: { id: String(files.size) } });
    }
    if (id === "files") {
      assert.equal(url.searchParams.get("spaces"), "appDataFolder");
      return route.fulfill({
        json: {
          files: [...files].map(([id, f]) => ({
            id,
            name: f.name,
            version: String(f.version),
          })),
        },
      });
    }
    const file = files.get(id)!;
    if (req.method() === "PATCH") {
      file.text = req.postData()!;
      file.version++;
      return route.fulfill({ json: { id } });
    }
    return route.fulfill({ body: file.text, contentType: "application/json" });
  });
  await page.goto("http://localhost:4278");
  return page;
}
const click = (p: Page, a: string) => p.click('[data-a="' + a + '"]');
async function login(p: Page) {
  await click(p, "drive");
  await p.getByText("Sign in with Google", { exact: true }).waitFor();
  const input = p.locator("#drive-id");
  if (!(await input.inputValue())) await input.fill(client);
  await click(p, "driveLogin");
}
async function synced(p: Page) {
  await p
    .locator(".drive-state")
    .filter({ hasText: /Synced/ })
    .waitFor();
  assert.ok(
    !JSON.stringify(
      await p.evaluate(() => ({ ...localStorage, ...sessionStorage })),
    ).includes("test-access-token"),
  );
}
const stars = (p: Page) =>
  p.evaluate(() => JSON.parse(localStorage["woord-v1"]).stars);
try {
  const a = await open();
  await a.waitForSelector(".start-page");
  await a.evaluate(() => document.fonts.ready);
  await a.screenshot({ path: "test-results/start.png" });
  await click(a, "offline");
  await a.reload();
  await a.waitForSelector(".hero");
  assert.equal(loads, 0);
  await click(a, "p1");
  await click(a, "star0");
  await click(a, "settings");
  await login(a);
  await synced(a);
  assert.equal(files.size, 1);
  const b = await open();
  await click(b, "drive");
  await b.getByText("Sign in with Google", { exact: true }).waitFor();
  for (const colorScheme of ["light", "dark"] as const) {
    await b.emulateMedia({ colorScheme });
    await b.waitForSelector('html[data-theme="' + colorScheme + '"]');
    const label = b.locator('label[for="drive-id"]');
    assert.equal(
      await label.evaluate((el) => getComputedStyle(el).backgroundColor),
      "rgba(0, 0, 0, 0)",
    );
    assert.equal(
      await b
        .locator("dialog")
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
      true,
    );
    await b.screenshot({
      path: "test-results/drive-" + colorScheme + ".png",
      animations: "disabled",
    });
  }
  const signIn = b.locator('[data-a="driveLogin"]');
  await signIn.tap();
  await b.getByText(/Paste your client ID first/).waitFor();
  assert.ok(
    await b
      .locator("#drive-id")
      .evaluate((el) => el === document.activeElement),
  );
  await b.fill("#drive-id", client);
  await b.evaluate(() => {
    Object.assign(window, { popup: "blocked" });
  });
  await signIn.tap();
  await b.getByText(/Allow pop-ups/).waitFor();
  assert.equal(await b.inputValue("#drive-id"), client);
  await b.evaluate(() => {
    Object.assign(window, { popup: "silent" });
  });
  await signIn.tap();
  await b.locator('[data-a="cancelLogin"]').tap();
  await b.evaluate(() => {
    Object.assign(window, { popup: "ok" });
    (window as unknown as { late: (token: object) => void }).late({
      access_token: "stale",
      expires_in: 3600,
    });
  });
  assert.equal(
    await b.evaluate(() => localStorage.getItem("woord-drive-v1")),
    null,
  );
  await click(b, "driveLogin");
  await synced(b);
  assert.deepEqual(await stars(b), [0]);
  await click(b, "close");
  await click(b, "p1");
  await click(b, "star1");
  await b.waitForTimeout(2100);
  assert.equal(files.size, 2);
  await click(a, "syncNow");
  await a.waitForFunction(
    () => JSON.parse(localStorage["woord-v1"]).stars.length === 2,
  );
  assert.deepEqual(await stars(a), [0, 1]);
  await click(a, "close");
  await a.context().setOffline(true);
  await click(a, "star2");
  await click(b, "star3");
  await b.waitForTimeout(2200);
  await a.context().setOffline(false);
  await click(a, "settings");
  await click(a, "drive");
  await a.waitForSelector('[data-a="keepDrive0"]');
  assert.deepEqual(await stars(a), [0, 1, 2]);
  await click(a, "keepDrive0");
  await synced(a);
  assert.deepEqual(await stars(a), [0, 1, 3]);
  await a.reload();
  await a.getByText("Resume Drive sync", { exact: true }).waitFor();
  account = "different-account";
  await login(a);
  await a.getByText(/original Google account/).waitFor();
  assert.equal(await a.inputValue("#drive-id"), client);
  account = "test-account";
  await click(a, "driveLogin");
  await synced(a);
  const file = files.get("2")!;
  file.text = "corrupted";
  file.version++;
  await click(a, "syncNow");
  await a.getByText(/Unrecognized Drive data/).waitFor();
  assert.deepEqual(await stars(a), [0, 1, 3]);
  await click(a, "disconnect");
  assert.equal(
    await a.evaluate(() => localStorage.getItem("woord-drive-v1")),
    null,
  );
  assert.deepEqual(await stars(a), [0, 1, 3]);
  let renewals = 0,
    disconnected = false;
  await a.route("https://personal.example.workers.dev/**", async (route) => {
    const action = new URL(route.request().url()).pathname;
    const body = route.request().postDataJSON();
    if (action === "/config")
      return route.fulfill({ json: { client, version: 1 } });
    if (action === "/pair") assert.deepEqual(body, { code: "mock-code" });
    else assert.deepEqual(body, { handle: "a".repeat(72) });
    if (action === "/renew") renewals++;
    if (action === "/disconnect") disconnected = true;
    return route.fulfill({
      json: {
        access: "test-access-token",
        seconds: 3600,
        handle: "a".repeat(72),
      },
    });
  });
  files.clear();
  await a.locator('dialog [data-a="drive"]').click();
  await click(a, "personalSetup");
  await a.screenshot({
    path: "test-results/personal.png",
    animations: "disabled",
  });
  await a.fill("#worker-url", "personal.example.workers.dev");
  await click(a, "checkWorker");
  await click(a, "pairWorker");
  await synced(a);
  const scripts = loads;
  await a.reload();
  await click(a, "settings");
  await a.locator("[data-drive-state]").filter({ hasText: "Synced" }).waitFor();
  assert.equal(renewals, 1);
  assert.equal(loads, scripts);
  await a.locator('dialog [data-a="drive"]').click();
  await synced(a);
  // Advance past Google's access-token lifetime without closing the app.
  await a.evaluate(() => {
    const now = Date.now;
    Date.now = () => now() + 3700000;
  });
  await click(a, "syncNow");
  await synced(a);
  assert.equal(renewals, 2);
  assert.equal(loads, scripts);
  assert.deepEqual(await stars(a), [0, 1, 3]);
  await click(a, "disconnect");
  await a.waitForTimeout(200);
  assert.ok(disconnected);
  assert.deepEqual(errors, []);
  console.log(
    "First run, offline skip, two-way Drive sync, conflicts, automatic reopen, expiry and disconnect passed",
  );
} finally {
  await browser.close();
  await server.close();
}
