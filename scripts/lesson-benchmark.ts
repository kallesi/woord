import { launchBrowser } from "./browser.ts";
import { preview } from "vite";
import type { Page } from "playwright";
import type { Activity, Word } from "../src/model.ts";

// Alternate builds between lessons so slow host periods affect both versions.
// Timing ends at forced layout. A screen refresh or audio completion is separate.
const builds = process.argv.slice(2);
if (builds.length !== 2) throw Error("Supply two build directories");
const browser = await launchBrowser();
const servers: Awaited<ReturnType<typeof preview>>[] = [],
  pages: Page[] = [],
  errors: string[] = [];
const scores: { answer: number; js: number; next: number }[][] = [[], []];
try {
  for (const [i, outDir] of builds.entries()) {
    const port = 4490 + i;
    servers.push(
      await preview({ build: { outDir }, preview: { port, strictPort: true } }),
    );
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      serviceWorkers: "block",
    });
    pages.push(p);
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript(() => {
      const words: Record<number, Word> = {},
        activity: Record<number, Activity> = {};
      for (let i = 0; i < 2000; i++) {
        words[i] = {
          level: 2,
          count: 6,
          right: 4,
          due: 123,
          last: Date.now() - 86400000,
          fsrs: { stability: 4, difficulty: 6 },
          selection: { mode: "reading", ms: 900 + i },
        };
        activity[i] = {
          intro: 1,
          repeat: { attempts: 1, correct: 1, guesses: 0 },
        };
      }
      localStorage.setItem(
        "woord-v1",
        JSON.stringify({ words, activity, stars: [], days: {} }),
      );
    });
    await p.goto("http://localhost:" + port);
    await p.waitForSelector(".hero");
    await p.evaluate(() => document.fonts.ready);
  }
  for (let n = 0; n < 6; n++)
    for (const i of n % 2 ? [1, 0] : [0, 1]) {
      const results = await pages[i].evaluate(async () => {
        const delay = () =>
          new Promise<void>((resolve) =>
            requestAnimationFrame(() => setTimeout(resolve, 65)),
          );
        const click = (a: string) =>
          document
            .querySelector<HTMLButtonElement>('[data-a="' + a + '"]')!
            .click();
        const id = () =>
          parseInt(
            document
              .querySelector(".prompt small")!
              .textContent.trim()
              .slice(1),
          ) - 1;
        click("daily");
        const scores = [];
        for (let j = 0; j < 10; j++) {
          await delay();
          let before = id();
          const t = performance.now();
          click("answer" + before);
          void document.body.offsetHeight;
          const answer = performance.now() - t;
          if (!document.querySelector("#feedback [data-result=hit]"))
            throw Error("Not graded");
          await delay();
          const tap = performance.now();
          click("next");
          const js = performance.now() - tap;
          void document.body.offsetHeight;
          const next = performance.now() - tap;
          if (j < 9) {
            if (
              id() === before ||
              document.querySelectorAll(".opts button:enabled").length !== 4 ||
              document.querySelector("#feedback [data-result]")
            )
              throw Error("Stale question");
            scores.push({ answer, js, next });
          }
        }
        if (
          !document.querySelector(".finish") ||
          document.querySelector("#storage-warning")
        )
          throw Error("save failed");
        click("exit");
        return scores;
      });
      scores[i].push(...results);
    }
  if (errors.length) throw Error(errors.join("\n"));
  for (const [i, entries] of scores.entries()) {
    console.log(builds[i], entries.length);
    for (const k of ["answer", "js", "next"] as const) {
      const times = entries.map((e) => e[k]).sort((a, b) => a - b);
      console.log(
        k,
        "median",
        ((times[26] + times[27]) / 2).toFixed(2),
        "p90",
        times[48].toFixed(2),
      );
    }
  }
} finally {
  await browser.close();
  for (const server of servers) await server.close();
}
