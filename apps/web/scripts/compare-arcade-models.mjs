/** Capture the c182217 and current detail layers through the same showroom camera. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const repo = fileURLToPath(new URL("../../../", import.meta.url));
process.env.PLAYWRIGHT_BROWSERS_PATH ||= path.join(
  repo,
  ".agent-work/browsers",
);
const { chromium } = await import("@playwright/test");
const origin = "http://127.0.0.1:" + (process.env.ARVESSA_TEST_PORT || "3079");
const dir = "apps/web/public/spatial-flagships";
const detail = dir + "/estuary-details-light.glb";
const runtime = path.join(repo, dir);
const evidence = path.join(
  repo,
  "docs/architectural-excellence/evidence/exterior",
);
await mkdir(evidence, { recursive: true });
const base = await readFile(path.join(runtime, "Stillwater-light.glb"));
const units = JSON.parse(
  await readFile(path.join(runtime, "stillwater-interaction.json"), "utf8"),
);
assert.equal(new Set(units.map((u) => u.id)).size, 48);
const variants = {
  baseline: execFileSync("git", ["show", "c182217:" + detail], {
    cwd: repo,
    maxBuffer: 4000000,
  }),
  current: await readFile(path.join(repo, detail)),
};
const results = [];
const browser = await chromium.launch({
  args: ["--use-angle=d3d11", "--ignore-gpu-blocklist"],
});
try {
  for (const [variant, geometry] of Object.entries(variants)) {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 1000 },
      deviceScaleFactor: 1,
      reducedMotion: "reduce",
    });
    try {
      await page.route("**/estuary-details-light.glb", (r) =>
        r.fulfill({ body: geometry, contentType: "model/gltf-binary" }),
      );
      await page.goto(
        origin + "/spatial-review?review=1&scene=Stillwater&view=model",
      );
      await page
        .locator(".flagship-view-controls select")
        .first()
        .selectOption("light");
      const model = page.getByTestId("flagship-model");
      await page.waitForFunction(
        (w) => {
          const el = document.querySelector('[data-testid="flagship-model"]');
          return (
            el?.dataset.loaded === "true" && Number(el.dataset.assetBytes) === w
          );
        },
        base.length + geometry.length,
        { timeout: 120000 },
      );
      await page
        .getByRole("button", { name: "Góc máy Cycles", exact: true })
        .click();
      await page
        .locator(".flagship-model-shell")
        .evaluate((el) =>
          Object.assign(el.style, {
            width: "800px",
            height: "534px",
            minHeight: "0",
            maxHeight: "none",
            aspectRatio: "auto",
          }),
        );
      await page.waitForFunction(
        () =>
          document.querySelector('[data-testid="flagship-model"]').dataset
            .camera === "62.00,53.00,98.00",
      );
      const canvas = model.locator("canvas");
      await canvas.screenshot({
        path: path.join(evidence, `showroom-${variant}.jpg`),
        quality: 93,
        type: "jpeg",
        style:
          ".flagship-model-caption,.flagship-benchmark{visibility:hidden!important}",
      });
      const data = await model.evaluate((el) => ({
        ...el.dataset,
        renderer: el.querySelector("canvas").dataset.renderer,
      }));
      const box = await canvas.boundingBox();
      await page.mouse.move(
        box.x + box.width * 0.43,
        box.y + box.height * 0.48,
      );
      await page.mouse.down();
      await page.mouse.move(
        box.x + box.width * 0.57,
        box.y + box.height * 0.48,
        { steps: 8 },
      );
      await page.mouse.up();
      await page.waitForFunction(
        (eye) =>
          document.querySelector('[data-testid="flagship-model"]').dataset
            .camera !== eye,
        data.camera,
      );
      results.push({
        variant,
        detailSHA256: createHash("sha256").update(geometry).digest("hex"),
        detailBytes: geometry.length,
        assetBytes: Number(data.assetBytes),
        camera: data.camera,
        triangles: Number(data.triangles),
        drawCalls: Number(data.drawCalls),
        firstFrameMs: Number(data.firstFrameMs),
        decodeMs: Number(data.decodeMs),
        renderer: data.renderer,
        orbit: true,
      });
    } finally {
      await page.close();
    }
  }
  const layers = [];
  for (const [i, file] of [
    path.join(runtime, "Stillwater-showroom.webp"),
    path.join(evidence, "showroom-baseline.jpg"),
    path.join(evidence, "showroom-current.jpg"),
  ].entries()) {
    layers.push({
      input: await sharp(file).resize(640, 427).png().toBuffer(),
      left: i * 640,
      top: 0,
    });
  }
  await sharp({
    create: { width: 1920, height: 427, channels: 3, background: "#fff" },
  })
    .composite(layers)
    .webp({ quality: 93 })
    .toFile(path.join(evidence, "cycles-webgl.webp"));
  await writeFile(
    path.join(evidence, "cycles-webgl.json"),
    JSON.stringify(
      {
        browser: browser.version(),
        viewport: [1440, 1000],
        canvas: [800, 534],
        method:
          "Two cold Light loads, fixed Cycles camera, baseline detail intercepted from c182217. Diagnostic draw metrics and orbit observed in the actual viewer.",
        results,
      },
      null,
      2,
    ) + "\n",
  );
} finally {
  await browser.close();
}
