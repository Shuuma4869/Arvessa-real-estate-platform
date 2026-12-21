// Run against a local production build. No authentication or remote telemetry.
import { chromium } from "playwright";
import { PerspectiveCamera, Vector3 } from "three";
import { readFile } from "node:fs/promises";

const viewport = { width: 1440, height: 900 };
const url =
  "http://127.0.0.1:" +
  (process.env.ARVESSA_TEST_PORT || "3324") +
  "/showroom?view=cinema&unit=A0302";
const units = JSON.parse(
  await readFile(
    new URL(
      "../public/spatial-flagships/stillwater-interaction.json",
      import.meta.url,
    ),
    "utf8",
  ),
);
const [x, y, z] = units.find((u) => u.id === "A0302").blender;
function camera(data) {
  const cam = new PerspectiveCamera(
    Number(data.fov),
    viewport.width / viewport.height,
    0.1,
    600,
  );
  cam.position.fromArray(data.camera.split(",").map(Number));
  cam.lookAt(new Vector3().fromArray(data.target.split(",").map(Number)));
  cam.updateMatrixWorld();
  return cam;
}
function alignment(a, b) {
  const outside = camera(a),
    inside = camera(b);
  return [
    [0, 0, 10.44],
    [10.24, 0, 10.44],
    [5.12, 0, 5.22],
  ].map((point) => {
    const local = new Vector3(...point),
      world = local.clone().add(new Vector3(x - 5.12, z - 1.42, -y - 10.44));
    const delta = world.project(outside).sub(local.project(inside));
    return Math.hypot(delta.x * viewport.width, delta.y * viewport.height) / 2;
  });
}
const browser = await chromium.launch({
  channel: process.env.ARVESSA_BROWSER==="chromium"?undefined:"chrome",
  args: ["--disable-extensions", "--disable-background-networking"],
});
try {
  for (let round = 1; round <= 10; round++) {
    const p = await browser.newPage({ viewport });
    for (const cache of ["cold", "warm"]) {
      await p.goto(url);
      await p.waitForSelector(".tower [data-first-frame-ms]");
      await p.waitForTimeout(900);
      await p.evaluate(() => {
        const tower = document.querySelector(".tower .flagship-model"),
          main = document.querySelector("main.cinema");
        const stats = {
          gaps: [],
          adapter: tower.querySelector("canvas").dataset.renderer,
        };
        document.addEventListener(
          "click",
          () => {
            const origin = performance.now();
            let previous = 0,
              frame;
            const stamp = () => Math.round(performance.now() - origin);
            const observer = new MutationObserver(() => {
              if (main.dataset.stage !== "outside") stats.feedback ??= stamp();
              const flat = document.querySelector(".apartment .flagship-model");
              if (flat?.dataset.firstFrameMs) stats.firstFrame ??= stamp();
              if (
                tower.dataset.lift &&
                !stats.end &&
                frame !== tower.dataset.frames
              ) {
                frame = tower.dataset.frames;
                const now = performance.now();
                stats.start ??= stamp();
                if (previous) stats.gaps.push(+(now - previous).toFixed(2));
                previous = now;
              }
              if (main.dataset.inside === "true") stats.end ??= stamp();
              if (
                stats.end &&
                flat?.parentElement.parentElement.querySelector(
                  "button[data-anchor]:not([hidden])",
                )
              ) {
                observer.disconnect();
                requestAnimationFrame(() => {
                  window.measured = {
                    ...stats,
                    pins: stamp(),
                    outside: { ...tower.dataset },
                    inside: { ...flat.dataset },
                    transfer: performance
                      .getEntriesByType("resource")
                      .find(
                        (e) =>
                          e.name.includes("/A0302-") && e.name.endsWith("glb"),
                      )?.transferSize,
                  };
                });
              }
            });
            observer.observe(main, {
              attributes: true,
              childList: true,
              subtree: true,
              attributeFilter: [
                "data-stage",
                "data-frames",
                "data-inside",
                "hidden",
              ],
            });
          },
          { once: true, capture: true },
        );
      });
      await p.getByRole("button", { name: "Vào A0302" }).click();
      await p.waitForFunction(() => window.measured);
      const data = await p.evaluate(() => window.measured);
      console.log(
        JSON.stringify({
          round,
          cache,
          viewport,
          browser: browser.version(),
          ...data,
          projectionErrorPx: alignment(data.outside, data.inside),
        }),
      );
    }
    await p.close();
  }
} finally {
  await browser.close();
}
