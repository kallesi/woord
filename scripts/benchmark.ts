import { launchBrowser } from "../scripts/browser.ts";

import { preview } from "vite";
const browser = await launchBrowser();
try {
  const builds = process.argv.slice(2);
  if (!builds.length) builds.push("dist");
  for (const [index, outDir] of builds.entries()) {
    const port = 4323 + index;
    const server = await preview({
      build: { outDir },
      preview: { port, strictPort: true },
    });
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      serviceWorkers: "block",
    });
    await p.goto("http://localhost:" + port);
    if (await p.locator('[data-a="offline"]').count())
      await p.click('[data-a="offline"]');
    await p.waitForSelector(".hero", { timeout: 5000 });
    await p.evaluate(() => document.fonts.ready);
    await p.click("[data-a=p1]");
    const times = await p.evaluate(() => {
      const input = document.querySelector("input")!,
        times = [];
      for (let i = 0; i < 12; i++) {
        const start = performance.now();
        for (const q of ["w", "wa", "wat", "wate", "water", ""]) {
          input.value = q;
          input.dispatchEvent(new Event("input", { bubbles: true }));
          void document.body.offsetHeight;
        }
        times.push(performance.now() - start);
      }
      return times.slice(2).sort((a, b) => a - b);
    });
    if ((await p.locator(".entry").count()) !== 60)
      throw Error("Missing word rows");
    console.log(
      outDir,
      "median search sequence (ms)",
      (times[4] + times[5]) / 2,
    );
    if (outDir === "dist-native") {
      await p.click("[data-a=settings]");
      if (await p.locator("[data-a=update],[data-a=install]").count())
        throw Error("PWA-only settings");
    }
    await p.close();
    await server.close();
  }
} finally {
  await browser.close();
}
