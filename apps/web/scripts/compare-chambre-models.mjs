/** Compare the archived and current A0302 Light assets in the same production showroom. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
process.env.PLAYWRIGHT_BROWSERS_PATH ||= path.join(repo, ".agent-work/browsers");
const { chromium } = await import("@playwright/test");
const work = path.join(repo, ".agent-work/archviz-c182217/interior");
const evidence = path.join(repo, "docs/architectural-excellence/evidence/interior");
const origin = "http://127.0.0.1:" + (process.env.ARVESSA_TEST_PORT || "3079");
const variants = {
  baseline: path.join(work, "baseline/A0302-light.glb"),
  initial: path.join(work, "A0302-light-original.glb"),
  result: process.argv[2] ? path.resolve(process.argv[2]) : path.join(repo, "apps/web/public/spatial-flagships/A0302-light.glb"),
};
await mkdir(evidence, { recursive: true });
const browser = await chromium.launch({ args: ["--use-angle=d3d11", "--ignore-gpu-blocklist"] });
const records = [];
try {
  for (const [name, file] of Object.entries(variants)) {
    const bytes = await readFile(file);
    const page = await browser.newPage({ viewport: { width: 1280, height: 960 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    try {
      await page.route("**/A0302-light.glb", route => route.fulfill({body:bytes, contentType:"model/gltf-binary"}));
      await page.goto(origin+"/spatial-review?review=1&scene=A0302&view=model");
      await page.locator(".flagship-view-controls select").first().selectOption("light");
      await page.waitForFunction(expected => {
        const host = document.querySelector('[data-testid="flagship-model"]');
        return host?.dataset.loaded === "true" && Number(host.dataset.assetBytes) === expected;
      }, bytes.length, { timeout: 120000 });
      const host=page.getByTestId("flagship-model");
      await page.getByRole("button",{name:"Góc máy Cycles",exact:true}).click();
      await page.waitForFunction(() => document.querySelector('[data-testid="flagship-model"]').dataset.camera==="14.25,22.00,16.44");
      const shell=page.locator(".flagship-model-shell");
      await shell.evaluate(el=>Object.assign(el.style,{width:"800px",height:"600px",minHeight:"0",maxHeight:"none",aspectRatio:"auto"}));
      const canvas = host.locator("canvas");
      await canvas.scrollIntoViewIfNeeded();
      await page.waitForFunction(()=>document.querySelector('[data-testid="flagship-model"] canvas').clientWidth===800);
      await page.waitForTimeout(350);
      await canvas.screenshot({path:path.join(evidence,"webgl-"+name+".jpg"),type:"jpeg",quality:93});
      const data=await host.evaluate(el => ({...el.dataset, rooms:el.querySelector("canvas").dataset.rooms,renderer:el.querySelector("canvas").dataset.renderer}));
      assert.equal(Number(data.rooms),8);
      const box=await canvas.boundingBox();
      await page.mouse.move(box.x+box.width*.5,box.y+box.height*.55);
      await page.mouse.down(); await page.mouse.move(box.x+box.width*.62,box.y+box.height*.56,{steps:8}); await page.mouse.up();
      await page.waitForFunction(before => document.querySelector('[data-testid="flagship-model"]').dataset.camera!==before,data.camera);
      records.push({name,sha256:createHash("sha256").update(bytes).digest("hex"),bytes:bytes.length, camera:data.camera,
        quality:data.quality,rooms:Number(data.rooms),triangles:Number(data.triangles),drawCalls:Number(data.drawCalls),
        decodeMs:Number(data.decodeMs),firstFrameMs:Number(data.firstFrameMs),renderer:data.renderer,orbitChangesCamera:true});
    } finally { await page.close(); }
  }
  assert.equal(new Set(records.map(r=>r.sha256)).size,3);
  await writeFile(path.join(evidence,"cycles-webgl.json"),JSON.stringify({browser:browser.version(),viewport:[1280,960],method:"Same production application, fixed Cycles camera and Light tier. Baseline GLB served by intercept from versioned archive. Measures one cold Chromium context per version.",records},null,2)+"\n");
} finally { await browser.close(); }
