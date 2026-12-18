/** Event Timing on actual carousel controls; each context starts with an empty HTTP cache. */
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const [label, port] = process.argv.slice(2);
assert.match(label ?? "", /^[a-z0-9-]+$/);
assert.match(port ?? "", /^\d+$/);
const root = new URL("../../../", import.meta.url);
process.env.PLAYWRIGHT_BROWSERS_PATH ||= fileURLToPath(new URL(".agent-work/browsers", root));
const { chromium } = await import("playwright");
const browser = await chromium.launch();
const records = [];
try {
  for (let run = 1; run <= 5; run++) {
    const context = await browser.newContext({ viewport: { width:1440, height:1000 } });
    const page = await context.newPage();
    await page.goto("http://127.0.0.1:" + port, { waitUntil:"networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.locator(".immersive-carousel").scrollIntoViewIfNeeded();
    await page.evaluate(() => {
      window.timings = [];
      window.eventObserver = new PerformanceObserver(list => {
        for (const e of list.getEntries()) {
          if (!e.interactionId || !e.target?.closest(".immersive-carousel")) continue;
          window.timings.push({ name:e.name, id:e.interactionId, duration:e.duration, delay:e.processingStart-e.startTime, handler:e.processingEnd-e.processingStart, presentation:Math.max(0,e.duration-(e.processingEnd-e.startTime)) });
        }
      });
      window.eventObserver.observe({ type:"event", durationThreshold:16 });
    });
    for (const name of ["Dự án 2: Cedar House","Dự án 3: Horizon Bay","Dự án 1: The Stillwater","Dự án 2: Cedar House","Dự án 3: Horizon Bay"]) {
      const control = page.getByRole("button",{ name,exact:true });
      await control.click();
      assert.equal(await control.getAttribute("aria-current"),"true");
      await page.waitForTimeout(700);
    }
    const events = await page.evaluate(() => window.timings);
    records.push({ run, events });
    await context.close();
  }
  const durations = records.flatMap(r => Array.from(new Set(r.events.map(e => e.id)), id => Math.max(...r.events.filter(e => e.id===id).map(e=>e.duration))));
  const sorted = durations.sort((a,b)=>a-b);
  const folder = new URL(process.env.ARVESSA_PERFORMANCE_EVIDENCE || "docs/premium-upgrade/evidence/",root);
  await mkdir(folder,{recursive:true});
  const result = { label, browser:browser.version(), viewport:"1440x1000", repetitions:5, controlsPerRun:5, observableInteractions:sorted.length, thresholdMs:16, p75ObservedMs:sorted[Math.ceil(sorted.length*.75)-1]??null, records };
  await writeFile(new URL("coverflow-"+label+".json",folder), JSON.stringify(result,null,2)+"\n");
  console.log(label, result.observableInteractions, result.p75ObservedMs);
} finally { await browser.close(); }
