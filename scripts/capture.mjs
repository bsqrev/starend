/**
 * Saves a full-page screenshot of a prospect's current site to
 * public/shots/<slug>-before.png, using the Chrome already on this machine.
 *
 *   npm run capture -- <slug> <url> [width]
 *
 * Set CHROME_PATH if Chrome isn't in a standard location.
 */
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import puppeteer from "puppeteer-core";

const [slug, url, widthArg] = process.argv.slice(2);
const width = Number(widthArg ?? 1440);

if (!slug || !url || !/^[a-z0-9-]+$/.test(slug) || !/^https?:\/\//.test(url) || !width) {
  console.error("Usage: npm run capture -- <slug> <https://their-site.com> [width]");
  process.exit(1);
}

const chromePath = [
  process.env.CHROME_PATH,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
].find((p) => p && existsSync(p));

if (!chromePath) {
  console.error("Chrome not found. Set CHROME_PATH to your Chrome or Chromium executable.");
  process.exit(1);
}

const outDir = path.join(process.cwd(), "public", "shots");
const outFile = path.join(outDir, `${slug}-before.png`);
mkdirSync(outDir, { recursive: true });

const browser = await puppeteer.launch({ executablePath: chromePath, headless: true });
try {
  const page = await browser.newPage();
  await page.setViewport({ width, height: 900 });
  await page.goto(url, { waitUntil: "networkidle2", timeout: 60_000 });

  // Scroll to the bottom so lazy-loaded images render, then back to the top.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += window.innerHeight) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 250));
    }
    window.scrollTo(0, 0);
  });
  await new Promise((r) => setTimeout(r, 1000));

  await page.screenshot({ path: outFile, fullPage: true });
} finally {
  await browser.close();
}

console.log(`Saved ${path.relative(process.cwd(), outFile)}`);
console.log(`"before": { "kind": "image", "src": "/shots/${slug}-before.png" }`);
