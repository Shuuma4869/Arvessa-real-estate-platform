import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../../", import.meta.url));
process.env.PLAYWRIGHT_BROWSERS_PATH ||= resolve(root, ".agent-work/browsers");
const { chromium, expect } = await import("@playwright/test");
const out = resolve(root, process.env.ARVESSA_CUSTOMER_EVIDENCE || "docs/premium-upgrade/evidence/customer");
await mkdir(out, { recursive: true });
const base = "http://127.0.0.1:" + (process.env.ARVESSA_TEST_PORT || 3062);
const browser = await chromium.launch({
  args: process.platform === "win32" ? ["--use-angle=d3d11", "--ignore-gpu-blocklist"] : [],
});
const report = { browser:browser.version(), runs:[] };
try {
  for (const width of [1440, 390]) {
    const mobile = width === 390;
    const context = await browser.newContext({
      viewport:{ width, height:mobile ? 844 : 960 }, hasTouch:mobile, isMobile:mobile,
      deviceScaleFactor:1, reducedMotion:"reduce",
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(base + "/showroom?view=model");
    for (const scene of ["Stillwater","A0302"]) {
      const model = page.getByTestId("flagship-model");
      if (scene === "A0302") {
        await page.getByRole("button",{name:/Bước vào căn A0302/}).click();
        await expect(page.getByRole("button", {name: /Residence A0302/})).toHaveAttribute("aria-pressed", "true");
      }
      await page.waitForFunction(() => {
        const d = document.querySelector('[data-testid="flagship-model"]')?.dataset;
        return d?.loaded === "true" && Number(d.firstFrameMs) > 0;
      }, null, {timeout:120000});
      assert.equal(await page.getByRole("button",{name:"Đo hiệu năng xoay"}).count(),0);
      assert.equal(await page.locator(".flagship-review-status").count(),0);
      assert.equal(await model.getAttribute("data-frame-profile"),null);
      await model.scrollIntoViewIfNeeded();
      const stage = page.locator(".flagship-workspace");
      await page.waitForTimeout(350);
      await stage.screenshot({path:resolve(out,scene+"-"+width+".jpg"),quality:90});
      await page.screenshot({path:resolve(out,scene+"-"+width+"-viewport.jpg"),quality:88});
      const data = await model.evaluate(e => ({quality:e.dataset.quality, bytes:Number(e.dataset.assetBytes),camera:e.dataset.camera, loaded:e.dataset.loaded, width:innerWidth, overflow:document.documentElement.scrollWidth>innerWidth}));
      assert.equal(data.overflow,false);
      if (scene === "Stillwater") {
        await page.getByLabel("Tháp",{ exact:true }).selectOption("B");
        await page.getByLabel("Tầng",{ exact:true }).selectOption("4");
        await page.getByRole("button",{name:/B0403/}).click();
        await expect(page.locator(".flagship-cta")).toHaveAttribute("href", "/properties/B0403");
        await expect(page.getByTestId("flagship-selection")).toContainText("B0403");
        await page.getByLabel("Tháp",{ exact:true }).selectOption("A");
        await page.getByLabel("Tầng",{ exact:true }).selectOption("3");
        await page.getByRole("button",{name:/^A0302/}).click();
      } else {
        await page.getByRole("button",{name:"Phòng ngủ 2",exact:true}).click();
        await expect(page.getByTestId("flagship-selection")).toContainText("Phòng ngủ 2");
      }
      report.runs.push({scene, viewportWidth:width, simulatedTouch:mobile, ...data});
    }
    assert.deepEqual(errors,[]);
    await context.close();
  }
  await writeFile(resolve(out,"checks.json"),JSON.stringify(report,null,2)+"\n");
} finally { await browser.close(); }
