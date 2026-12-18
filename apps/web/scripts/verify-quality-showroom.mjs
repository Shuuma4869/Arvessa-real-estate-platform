/** ARVESSA_TEST_PORT=3053 node apps/web/scripts/verify-quality-showroom.mjs */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { cpus, release, totalmem } from "node:os";
import { basename, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const assets = resolve(root, "apps/web/public/spatial-flagships");
const out = resolve(
  root,
  process.env.ARVESSA_SHOWROOM_EVIDENCE ||
    "docs/premium-upgrade/evidence/realtime",
);
const base = "http://127.0.0.1:" + (process.env.ARVESSA_TEST_PORT || "3000");
process.env.PLAYWRIGHT_BROWSERS_PATH ||= resolve(root, ".agent-work/browsers");
const { chromium } = await import("@playwright/test");
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  args:
    process.platform === "win32"
      ? ["--use-angle=d3d11", "--ignore-gpu-blocklist"]
      : [],
});
const layouts = [
  {
    name: "desktop",
    viewport: { width: 1440, height: 1000 },
    deviceScaleFactor: 1,
    tier: "balanced",
  },
  {
    name: "mobile-emulation",
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    hasTouch: true,
    isMobile: true,
    tier: "light",
  },
];
const scenes = [
  {
    name: "Stillwater",
    tab: /The Stillwater/,
    plate: "Stillwater-showroom.webp",
    eye: "62.00,53.00,98.00",
  },
  {
    name: "A0302",
    tab: /Residence A0302/,
    plate: "A0302-dollhouse.webp",
    eye: "14.25,22.00,16.44",
  },
];
const data = {
  recordedAt: new Date().toISOString(),
  browser: browser.version(),
  os: process.platform + " " + release(),
  cpu: cpus()[0]?.model,
  logicalProcessors: cpus().length,
  totalSystemBytes: totalmem(),
  origin: base,
  method:
    "Loopback production HTTP. Click to next paint includes UI and lazy imports. GLB parse includes embedded textures. Frame times are requestAnimationFrame intervals during continuous orbit; framebuffer segments count draw-target changes in a steady frame. CDP heap is JS isolate heap, texture bytes are estimated, neither represents total VRAM.",
  runs: [],
  lifecycle: [],
  captures: [],
  pageErrors: [],
};
const waitReady = (page, tier) =>
  page.waitForFunction(
    (tier) => {
      const d = document.querySelector(
        '[data-testid="flagship-model"]',
      )?.dataset;
      return (
        d?.loaded === "true" && d.quality === tier && Number(d.firstFrameMs) > 0
      );
    },
    tier,
    { timeout: 120000 },
  );
const button = (page, name) => page.getByRole("button", { name, exact: true });
async function openModel(page, tier) {
  await button(page, "Mô hình 3D").evaluate((el) => {
    el.addEventListener("click", () => performance.mark("model-click"), {
      once: true,
      capture: true,
    });
  });
  await button(page, "Mô hình 3D").click();
  await waitReady(page, tier);
}
async function loadStats(page, cdp, filename, net) {
  const result = await page
    .getByTestId("flagship-model")
    .evaluate(async (el, filename) => {
      // A RAF queued inside a RAF observes at least one paint opportunity.
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
      const d = el.dataset;
      const timing = performance
        .getEntriesByType("resource")
        .filter((e) => new URL(e.name).pathname.endsWith("/" + filename))
        .at(-1);
      if (!timing) throw Error("Missing ResourceTiming for " + filename);
      const click = performance.getEntriesByName("model-click").at(-1).startTime;
      const geometryRequests = performance.getEntriesByType("resource")
        .filter(entry => entry.startTime >= click && new URL(entry.name).pathname.endsWith(".glb"))
        .map(entry => ({path:new URL(entry.name).pathname, transferred:entry.transferSize,
          compressed:entry.encodedBodySize, decoded:entry.decodedBodySize, durationMs:entry.duration}));
      return {
        modelBytes: Number(d.assetBytes),
        geometryRequests,
        parseMs: Number(d.decodeMs),
        firstRenderedFrameMs: Number(d.firstFrameMs),
        clickToObservedFrameMs: Math.round(
          performance.now() -
            performance.getEntriesByName("model-click").at(-1).startTime,
        ),
        resource: {
          transferBytes: timing.transferSize,
          encodedBodyBytes: timing.encodedBodySize,
          durationMs: timing.duration,
          deliveryType: timing.deliveryType,
        },
      };
    }, filename);
  return {
    ...result,
    network: net.findLast(request => request.url.endsWith("/" + filename)),
    heap: await cdp.send("Runtime.getHeapUsage"),
  };
}
async function equivalentCamera(page, scene, model) {
  const plate = resolve(assets, scene.plate);
  const meta = await sharp(plate).metadata();
  await button(page, "Góc máy Cycles").click();
  const original = await page
    .locator(".flagship-model-shell")
    .getAttribute("style");
  // Take an optical comparison separate from the unmodified UI captures.
  await page.locator(".flagship-model-shell").evaluate(
    (e, [w, h]) => {
      e.style.width = w + "px";
      e.style.height = h + "px";
      e.style.minHeight = "0";
      e.style.maxHeight = "none";
      e.style.aspectRatio = "auto";
    },
    [800, Math.round((800 * meta.height) / meta.width)],
  );
  await page.waitForFunction(
    (eye) =>
      document.querySelector('[data-testid="flagship-model"]').dataset
        .camera === eye,
    scene.eye,
  );
  await page.waitForTimeout(500);
  const filename = scene.name + "-matched-webgl.jpg";
  const canvas = model.locator("canvas");
  // Capture the canvas section, hiding sibling UI only for the camera comparison.
  await canvas.screenshot({
    path: resolve(out, filename),
    type: "jpeg",
    quality: 90,
    style:
      ".flagship-model-caption,.flagship-benchmark{visibility:hidden!important}",
  });
  const web = await sharp(resolve(out, filename)).metadata();
  const offline = await sharp(plate)
    .resize(web.width, web.height, { fit: "fill" })
    .jpeg({ quality: 90 })
    .toBuffer();
  const spread = scene.name + "-cycles-webgl.jpg";
  await sharp({
    create: {
      width: web.width * 2,
      height: web.height,
      channels: 3,
      background: "#222",
    },
  })
    .composite([
      { input: offline, left: 0, top: 0 },
      { input: resolve(out, filename), left: web.width, top: 0 },
    ])
    .jpeg({ quality: 88 })
    .toFile(resolve(out, spread));
  await page.locator(".flagship-model-shell").evaluate((el, style) => {
    if (style === null) el.removeAttribute("style");
    else el.setAttribute("style", style);
  }, original);
  await button(page, "Góc máy Cycles").click();
  data.captures.push({
    scene: scene.name,
    offline: scene.plate,
    matchingEyeThreeXYZ: scene.eye,
    offlinePixels: [meta.width, meta.height],
    webPixels: [web.width, web.height],
    comparison: spread,
    realtime: filename,
  });
}
async function compareShowroomWithBaseline(scene, latest) {
  const previous = resolve(
    root,
    process.env.ARVESSA_SHOWROOM_BASELINE || "docs/quality-closure/evidence/realtime",
    scene.name + "-desktop.jpg",
  );
  const width = 740,
    height = 610;
  const sourcePanels = await Promise.all(
    [previous, resolve(out, latest)].map((file) =>
      sharp(file)
        .resize(width, height, { fit: "contain", background: "#eae7df" })
        .jpeg({ quality: 87 })
        .toBuffer(),
    ),
  );
  const combined = scene.name + "-baseline-current.jpg";
  await sharp({
    create: { width: width * 2, height, channels: 3, background: "#eae7df" },
  })
    .composite(
      sourcePanels.map((input, i) => ({ input, left: i * width, top: 0 })),
    )
    .jpeg({ quality: 87 })
    .toFile(resolve(out, combined));
  data.captures.push({
    scene: scene.name,
    baseline: process.env.ARVESSA_SHOWROOM_BASELINE_COMMIT || "93329f9",
    baselineFile: basename(previous),
    current: latest,
    comparison: combined,
  });
}
async function selectByRay(page, model, touch) {
  const canvas = model.locator("canvas"),
    label = page.getByTestId("flagship-selection");
  await canvas.scrollIntoViewIfNeeded();
  const rect = await canvas.boundingBox(),
    before = await label.innerText();
  for (const y of [0.48, 0.58, 0.38, 0.66, 0.27])
    for (const x of [0.45, 0.56, 0.35, 0.66, 0.25, 0.74]) {
      await canvas.evaluate((el) => {
        const model = el.parentElement,
          previous = model.dataset.selection;
        delete model.dataset.pickObservation;
        const generation = (Number(model.dataset.pickGeneration) || 0) + 1;
        model.dataset.pickGeneration = String(generation);
        el.addEventListener(
          "pointerup",
          (e) => {
            const released = e.timeStamp;
            function observeSelection() {
              if (Number(model.dataset.pickGeneration) !== generation) return;
              const selected = model.dataset.selection;
              if (selected && selected !== previous)
                requestAnimationFrame(() => {
                  model.dataset.pickObservation = JSON.stringify({
                    id: selected,
                    ms: performance.now() - released,
                  });
                });
              else if (performance.now() - released < 220)
                requestAnimationFrame(observeSelection);
            }
            requestAnimationFrame(observeSelection);
          },
          { once: true, capture: true },
        );
      });
      const point = [rect.x + rect.width * x, rect.y + rect.height * y];
      if (touch) await page.touchscreen.tap(...point);
      else await page.mouse.click(...point);
      const after = await label.innerText();
      if (after === before) continue;
      await page.waitForFunction(
        () =>
          document.querySelector('[data-testid="flagship-model"]').dataset
            .pickObservation,
        null,
        { timeout: 2000 },
      );
      const timing = JSON.parse(
        await model.getAttribute("data-pick-observation"),
      );
      return {
        before,
        after,
        normalizedXY: [x, y],
        pointerUpToObservedPaintMs: timing.ms,
        selectedId: timing.id,
      };
    }
  throw Error("No unit/room ray hit changed selection: " + before);
}
async function measureOrbit(page, model) {
  await model.evaluate(el => { delete el.dataset.benchmark; });
  await page.getByLabel("Thời lượng đo").selectOption("30");
  await button(page, "Đo hiệu năng xoay").click();
  await page.waitForFunction(
    () =>
      document.querySelector('[data-testid="flagship-model"]')?.dataset
        .benchmark,
    null,
    { timeout: 95000 },
  );
  const orbit = JSON.parse(await model.getAttribute("data-benchmark"));
  assert(orbit.durationMs >= 30000, "Full 30s sample required");
  assert(orbit.framebufferProfile?.draws > 0, "Missing framebuffer sample");
  return orbit;
}
async function runViewport(layout) {
  const { name, tier, ...options } = layout;
  const context = await browser.newContext(options);
  try {
    const page = await context.newPage(),
      cdp = await context.newCDPSession(page);
    page.on("pageerror", (e) => data.pageErrors.push(e.message));
    await cdp.send("Network.enable");
    const requests = new Map(),
      net = [];
    cdp.on("Network.responseReceived", ({ requestId, response }) => {
      if (!response.url.endsWith(".glb")) return;
      const record = {
        url: new URL(response.url).pathname,
        fromDiskCache: response.fromDiskCache,
        fromServiceWorker: response.fromServiceWorker,
        status: response.status,
      };
      requests.set(requestId, record);
      net.push(record);
    });
    cdp.on("Network.loadingFinished", (e) => {
      const record = requests.get(e.requestId);
      if (record) record.encodedNetworkBytes = e.encodedDataLength;
    });
    await page.goto(base + "/spatial-review?review=1", { waitUntil: "networkidle" });
    for (const scene of scenes) {
      await page.getByRole("button", { name: scene.tab }).click();
      const filename = scene.name + "-" + tier + ".glb";
      const hash = createHash("sha256")
        .update(await readFile(resolve(assets, filename)))
        .digest("hex");
      console.log(name, scene.name, hash.slice(0, 12));
      await cdp.send("Network.clearBrowserCache");
      await openModel(page, tier);
      const run = {
        device: name,
        viewport: options.viewport,
        displayDpr: options.deviceScaleFactor,
        scene: scene.name,
        tier,
        filename,
        sha256: hash,
        cold: await loadStats(page, cdp, filename, net),
      };
      assert.equal(run.cold.geometryRequests.reduce((sum,entry)=>sum+entry.decoded,0), run.cold.modelBytes,
        "The model byte count must match the decoded GLBs transferred for this scene");
      data.runs.push(run);
      const model = page.getByTestId("flagship-model");
      await model.scrollIntoViewIfNeeded();
      await page.waitForTimeout(650);
      const shot = scene.name + "-" + name + ".jpg";
      await page
        .locator(".flagship-workspace")
        .screenshot({ path: resolve(out, shot), quality: 86 });
      const viewportShot = scene.name + "-" + name + "-viewport.jpg";
      await page.screenshot({
        path: resolve(out, viewportShot),
        quality: 85,
        scale: "css",
      });
      data.captures.push({
        scene: scene.name,
        device: name,
        workspace: shot,
        viewport: viewportShot,
      });
      if (name === "desktop") {
        await compareShowroomWithBaseline(scene, shot);
        await equivalentCamera(page, scene, model);
      }
      await page.waitForTimeout(500);
      run.picking = await selectByRay(page, model, options.hasTouch);
      run.orbits = [];
      for (let trial = 0; trial < 3; trial++) run.orbits.push(await measureOrbit(page, model));
      run.orbit = run.orbits[0];
      await page.waitForTimeout(500);
      const frames = Number(await model.getAttribute("data-frames"));
      await page.waitForTimeout(600);
      run.idleRenderDelta =
        Number(await model.getAttribute("data-frames")) - frames;
      run.horizontalOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      );
      assert(!run.horizontalOverflow);
      await button(page, "Ảnh Cycles").click();
      await openModel(page, tier);
      run.warm = await loadStats(page, cdp, filename, net);
      assert.equal(run.cold.modelBytes, run.warm.modelBytes);
      const original = await page.getByTestId("flagship-selection").innerText();
      const lost = await model.locator("canvas").evaluate((el) => {
        const ext = el.getContext("webgl2")?.getExtension("WEBGL_lose_context");
        if (!ext) return false;
        ext.loseContext();
        return true;
      });
      assert(lost, "Context loss extension missing in benchmark browser");
      await button(page, "Thử lại").click();
      await waitReady(page, tier);
      const recovered = await page
        .getByTestId("flagship-selection")
        .innerText();
      assert.equal(
        original,
        recovered,
        "Context recovery lost inventory selection",
      );
      run.recovery = {
        preservedSelection: recovered,
        firstFrameMs: Number(await model.getAttribute("data-first-frame-ms")),
      };
      if (name === "desktop") {
        const selector = page.getByLabel("Chất lượng vật liệu");
        await selector.selectOption("high");
        await waitReady(page, "high");
        const highFilename = scene.name + ".glb";
        run.highDetail = {
          file: highFilename,
          sha256: createHash("sha256")
            .update(await readFile(resolve(assets, highFilename)))
            .digest("hex"),
          orbits: [],
        };
        for (let trial = 0; trial < 3; trial++) run.highDetail.orbits.push(await measureOrbit(page, model));
        run.highDetail.orbit = run.highDetail.orbits[0];
        await selector.selectOption("auto");
        await waitReady(page, tier);
      }
      await writeFile(
        resolve(out, "runtime.json"),
        JSON.stringify(data, null, 2) + "\n",
      );
    }
    for (let i = 0; i < 4; i++) {
      const scene = scenes[i % scenes.length];
      await page.getByRole("button", { name: scene.tab }).click();
      await openModel(page, tier);
      const model = page.getByTestId("flagship-model");
      data.lifecycle.push({
        device: name,
        switch: i + 1,
        scene: scene.name,
        bytes: Number(await model.getAttribute("data-asset-bytes")),
        openCanvases: await page.locator(".flagship-workspace canvas").count(),
        heap: await cdp.send("Runtime.getHeapUsage"),
      });
      assert.equal(data.lifecycle.at(-1).openCanvases, 1);
    }
    await button(page, "Ảnh Cycles").click();
    await page.waitForFunction(
      () =>
        document.querySelectorAll(".flagship-workspace canvas").length === 0,
    );
    await cdp.send("HeapProfiler.collectGarbage");
    data.lifecycle.push({
      device: name,
      after: "All canvases unmounted, JS GC requested",
      openCanvases: 0,
      heap: await cdp.send("Runtime.getHeapUsage"),
    });
  } finally {
    await context.close();
  }
}
async function recordInteraction() {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    recordVideo: {
      dir: resolve(root, ".agent-work/closure-eebc5b8/video"),
      size: { width: 960, height: 600 },
    },
  });
  const page = await context.newPage();
  try {
    await page.goto(base + "/spatial-review?view=model&review=1");
    await waitReady(page, "balanced");
    const canvas = page.getByTestId("flagship-model").locator("canvas");
    await canvas.scrollIntoViewIfNeeded();
    const r = await canvas.boundingBox();
    const beforeCamera = await page
      .getByTestId("flagship-model")
      .getAttribute("data-camera");
    await page.mouse.move(r.x + r.width * 0.58, r.y + r.height * 0.52);
    await page.mouse.down();
    await page.mouse.move(r.x + r.width * 0.3, r.y + r.height * 0.6, {
      steps: 36,
    });
    await page.mouse.up();
    await page.waitForFunction(
      (before) =>
        document.querySelector('[data-testid="flagship-model"]').dataset
          .camera !== before,
      beforeCamera,
    );
    data.drag = {
      start: beforeCamera,
      end: await page.getByTestId("flagship-model").getAttribute("data-camera"),
    };
    await page.getByRole("button", { name: scenes[1].tab }).click();
    await openModel(page, "balanced");
    await selectByRay(page, page.getByTestId("flagship-model"), false);
    await button(page, "Tour căn hộ 360°").click();
    await page.locator(".flagship-tour canvas").waitFor();
    await page.locator(".tour-loading").waitFor({ state: "hidden" });
    await page.waitForTimeout(650);
  } finally {
    await context.close();
  }
  const filename = "showroom-interaction.webm";
  await page.video().saveAs(resolve(out, filename));
  data.captures.push({ recording: filename });
}
async function checkFallbackAndMotion() {
  const fallback = await browser.newPage();
  try {
    await fallback.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...options) {
        return kind === "webgl2" ? null : original.call(this, kind, ...options);
      };
    });
    await fallback.goto(base + "/spatial-review?review=1");
    const open = button(fallback, "Mô hình 3D");
    await open.focus();
    await fallback.keyboard.press("Enter");
    await fallback.getByText(/Thiết bị chưa mở được WebGL/).waitFor();
    await button(fallback, "Ảnh Cycles").focus();
    await fallback.keyboard.press("Enter");
    await fallback
      .locator(".flagship-photograph img")
      .evaluate((img) => img.decode());
    data.fallback = {
      webgl: "simulated unavailable",
      keyboardPhoto: true,
      photoAlt: await fallback
        .locator(".flagship-photograph img")
        .getAttribute("alt"),
    };
  } finally {
    await fallback.close();
  }
  const reduced = await browser.newPage({
    reducedMotion: "reduce",
    viewport: layouts[0].viewport,
  });
  try {
    await reduced.goto(base + "/spatial-review?view=model&review=1");
    await waitReady(reduced, "balanced");
    const cycle = button(reduced, "Góc máy Cycles");
    await cycle.focus();
    await reduced
      .getByTestId("flagship-model")
      .locator("canvas")
      .evaluate((canvas) => (canvas.dataset.identity = "reduced-motion-check"));
    await reduced.keyboard.press("Enter");
    await reduced.waitForFunction(
      (eye) =>
        document.querySelector('[data-testid="flagship-model"]').dataset
          .camera === eye,
      scenes[0].eye,
    );
    const same = await reduced
      .locator('canvas[data-identity="reduced-motion-check"]')
      .count();
    assert.equal(same, 1);
    data.reducedMotion = {
      keyboardPreset: true,
      retainedCanvas: same === 1,
      eye: scenes[0].eye,
    };
  } finally {
    await reduced.close();
  }
}
try {
  for (const layout of layouts) await runViewport(layout);
  await recordInteraction();
  await checkFallbackAndMotion();
  assert.deepEqual(data.pageErrors, []);
} finally {
  await browser.close();
  await writeFile(
    resolve(out, "runtime.json"),
    JSON.stringify(data, null, 2) + "\n",
  );
}
console.log("Wrote " + basename(out) + "/runtime.json");
