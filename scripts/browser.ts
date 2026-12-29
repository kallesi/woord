import { existsSync } from "node:fs";
import { chromium } from "playwright";
// Fall back to the Playwright-managed browser on macOS, Windows and CI.
export const launchBrowser = () =>
  chromium.launch({
    executablePath:
      process.env.CHROMIUM_PATH ||
      (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
  });
