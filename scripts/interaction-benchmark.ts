import { launchBrowser } from "./browser.ts";
import { preview } from "vite";

// Include style and layout, exclude network, human delay and animation duration.
const browser = await launchBrowser();
try {
  for (const [index, outDir] of (process.argv.length > 2
    ? process.argv.slice(2)
    : ["dist"]
  ).entries()) {
    const port = 4360 + index;
    const server = await preview({
      build: { outDir },
      preview: { port, strictPort: true },
    });
    try {
      const p = await browser.newPage({
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        serviceWorkers: "block",
        reducedMotion: "reduce",
      });
      const errors: string[] = [];
      p.on("pageerror", (e) => errors.push(e.message));
      await p.addInitScript(() => {
        const ids = Array.from({ length: 2000 }, (_, i) => i);
        const words = Object.fromEntries(
          ids.map((i) => [
            i,
            {
              level: 2,
              count: 6,
              right: 4,
              due: 123,
              last: Date.now() - 86400000,
              fsrs: { stability: 4, difficulty: 6 },
              selection: { mode: "reading", ms: 900 + i },
            },
          ]),
        );
        const activity = Object.fromEntries(
          ids.map((i) => [
            i,
            { intro: 1, repeat: { attempts: 1, correct: 1, guesses: 0 } },
          ]),
        );
        localStorage.setItem(
          "woord-v1",
          JSON.stringify({ words, days: {}, stars: [], activity }),
        );
        localStorage.setItem("woord-autoplay", "off");
        localStorage.setItem("woord-sound-effects", "off");
      });
      await p.goto("http://localhost:" + port);
      await p.waitForSelector(".hero");
      await p.evaluate(() => document.fonts.ready);
      const result = await p.evaluate(async () => {
        const frame = () => new Promise(requestAnimationFrame);
        const samples: Record<string, number[]> = {};
        function click(a: string, label?: string) {
          const button = document.querySelector<HTMLButtonElement>(
            '[data-a="' + a + '"]',
          )!;
          const start = performance.now();
          button.click();
          void document.body.offsetHeight;
          if (label) (samples[label] ??= []).push(performance.now() - start);
        }
        for (let i = 0; i < 12; i++) {
          await frame();
          click("p1", "Word bank");
          await frame();
          click("p2", "Progress");
          await frame();
          click("p0", "Learn");
        }
        for (let lesson = 0; lesson < 3; lesson++) {
          await frame();
          click("daily");
          for (let i = 0; i < 10; i++) {
            const id =
              parseInt(
                document
                  .querySelector(".prompt small")!
                  .textContent.trim()
                  .slice(1),
              ) - 1;
            await frame();
            click("answer" + id, "Answer");
            if (!document.querySelector("#feedback [data-result=hit]"))
              throw Error("Answer was not graded");
            await frame();
            click("guessed", "Confidence");
            await frame();
            click("guessed", "Confidence");
            await frame();
            click("next", i === 9 ? undefined : "Continue");
          }
          if (
            !document.querySelector(".finish") ||
            document.querySelector("#storage-warning")
          )
            throw Error("Lesson failed");
          click("exit");
        }
        return Object.fromEntries(
          Object.entries(samples).map(([name, values]) => {
            const sorted = values.slice(2).sort((a, b) => a - b);
            const mid = Math.floor(sorted.length / 2);
            return [
              name,
              Number(
                (
                  (sorted[Math.floor((sorted.length - 1) / 2)] + sorted[mid]) /
                  2
                ).toFixed(2),
              ),
            ];
          }),
        );
      });
      if (errors.length) throw Error(errors.join("\n"));
      console.log(
        outDir,
        "median synchronous ms with 2,000 studied words",
        result,
      );
      await p.close();
    } finally {
      await server.close();
    }
  }
} finally {
  await browser.close();
}
