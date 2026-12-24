import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = new URL("../../../", import.meta.url);
const folder = new URL("docs/solar-architecture/evidence/walkthrough/", root);
process.env.PLAYWRIGHT_BROWSERS_PATH ||= fileURLToPath(new URL(".agent-work/browsers", root));
const { chromium } = await import("playwright");
const accelerated = process.platform === "win32" && process.env.ARVESSA_SOFTWARE_GL !== "1";
const browser = await chromium.launch({
  args: accelerated ? ["--use-angle=d3d11", "--ignore-gpu-blocklist"] : [],
});
const port = process.env.ARVESSA_TEST_PORT || "3097";
assert.match(port, /^\d+$/);
const results = [];
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({viewport: {width, height: width === 390 ? 844 : 960}});
    await page.goto("http://127.0.0.1:" + port + "/showroom?unit=A0302&camera=arrival");
    const model = page.getByTestId("flagship-model");
    for (const setting of ["site", "atelier"]) {
      await page.getByLabel("Bối cảnh").selectOption(setting);
      await page.waitForURL(url => (url.searchParams.get("setting") || "site") === setting);
      await page.waitForSelector('[data-loaded="true"]', {timeout: 60000});
      assert.equal(await model.getAttribute("data-selection"), "A0302", page.url());
      const hdr = setting === "site" ? "spruit-sunrise.hdr" : "atelier.hdr";
      await page.waitForFunction(name => performance.getEntriesByType("resource").some(e => e.name.endsWith(name) && e.responseEnd > 0), hdr);
      await page.locator(".flagship-loading").waitFor({state: "hidden"});
      await model.scrollIntoViewIfNeeded();
      await page.waitForFunction(() => Number(document.querySelector(".flagship-model")?.dataset.firstFrameMs) > 0);
      const stage = page.locator(".flagship-stage");
      await sharp(await stage.screenshot()).webp({quality: 85}).toFile(fileURLToPath(new URL(setting+"-"+width+".webp",folder)));
      const sample = await model.evaluate((el) => {
        const canvas = el.querySelector("canvas");
        const rect = canvas.getBoundingClientRect();
        const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
        if (document.elementFromPoint(x,y) !== canvas) throw Error("Canvas centre obscured");
        return { x, y, adapter: canvas.dataset.renderer, firstFrameMs: Number(el.dataset.firstFrameMs), bytes: Number(el.dataset.assetBytes) };
      });

      const frameTimes = [];
      await page.mouse.move(sample.x, sample.y);
      await page.mouse.down();
      await page.mouse.move(sample.x + 22, sample.y);
      const startFrames = Number(await model.getAttribute("data-frames"));
      const start = performance.now();
      let previous = start;
      while (performance.now() - start < 12000) {
        const phase = (performance.now() - start) / 1400;
        await page.mouse.move(sample.x + 42*Math.sin(phase), sample.y + 4*Math.cos(phase));
        await page.evaluate(() => new Promise(requestAnimationFrame));
        const time = performance.now();
        frameTimes.push(time - previous);
        previous = time;
      }
      await page.mouse.move(sample.x, sample.y);
      await page.mouse.up();
      assert.equal(new URL(page.url()).searchParams.get("unit"), "A0302");
      const durationMs = performance.now() - start;
      const frames = Number(await model.getAttribute("data-frames")) - startFrames;
      assert(frames > 1);
      const {x, y, ...diagnostics} = sample;
      results.push({width,setting,...diagnostics,durationMs,frames,renderedFramesPerSecond:frames*1000/durationMs,
        inputIntervalP95Ms:frameTimes.sort((a,b)=>a-b)[Math.floor(frameTimes.length*0.95)]});

    }
    await page.close();
  }
  await writeFile(new URL(accelerated ? "setting-drag.json" : "setting-drag-default.json", folder), JSON.stringify({browser:browser.version(), method:"One continuous 12 s CDP pointer drag per setting and viewport. Rate counts rendered application frames and includes driver latency. Windows desktop, mobile viewport emulated.",results},null,2)+"\n");
} finally { await browser.close(); }
