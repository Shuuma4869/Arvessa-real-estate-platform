// Production loopback, balanced motion enabled. One JSON record per journey.
import { chromium } from "playwright";
const port = Number(process.env.ARVESSA_TEST_PORT || 3348);
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--disable-background-networking", "--disable-extensions"],
  });
  try {
    for (let n = 1; n <= 10; n++) {
      const p = await browser.newPage({
        viewport: { width: 1440, height: 900 },
      });
      p.on("pageerror", (e) => console.error(e.message));
      for (const cache of ["cold", "warm"]) {
        await p.goto(
          "http://127.0.0.1:" + port + "/showroom?view=cinema&unit=A0302",
        );
        await p.waitForSelector(".tower [data-first-frame-ms]");
        await p.waitForTimeout(900);
        await p.evaluate(() => {
          const t = document.querySelector(".tower .flagship-model"),
            m = document.querySelector("main.cinema");
          const data = (window.glass = {
            gaps: [],
            walkGaps: [],
            contextLosses: 0,
            renderer: t.querySelector("canvas").dataset.renderer,
          });
          document.addEventListener(
            "webglcontextlost",
            () => data.contextLosses++,
            true,
          );
          document.addEventListener(
            "click",
            () => {
              const origin = performance.now();
              let last = 0,
                progress,
                walk;
              const check = () => {
                const a = document.querySelector(".apartment .flagship-model");
                const now = performance.now(),
                  dt = Math.round(now - origin);
                if (m.dataset.stage !== "outside") data.feedback ??= dt;
                if (
                  t.dataset.progress != null &&
                  progress !== t.dataset.progress
                ) {
                  progress = t.dataset.progress;
                  data.start ??= dt;
                  if (last) data.gaps.push(+(now - last).toFixed(1));
                  last = now;
                }
                if (
                  m.dataset.inside === "true" &&
                  a?.dataset.shellVisible === "true" &&
                  a.querySelector("canvas") === document.activeElement
                ) {
                  data.enter ??= dt;
                  data.quality = a.dataset.quality;
                  data.textures = +a.dataset.gpuTextures;
                  data.heap = performance.memory?.usedJSHeapSize;
                }
                const blend = a?.querySelector("canvas")?.dataset.transfer;
                if (blend !== undefined && blend !== walk) {
                  walk = blend;
                  if (data.prev)
                    data.walkGaps.push(+(now - data.prev).toFixed(1));
                  data.prev = now;
                }
                if (
                  data.depart &&
                  blend === undefined &&
                  a?.dataset.camera === "5.42,1.55,8.15"
                ) {
                  data.kitchen = Math.round(now - data.depart);
                  delete data.prev;
                  delete data.depart;
                  observe.disconnect();
                  document.removeEventListener("focusin", check);
                }
              };
              const observe = new MutationObserver(check);
              document.addEventListener("focusin", check);
              observe.observe(m, {
                attributes: true,
                childList: true,
                subtree: true,
                attributeFilter: [
                  "data-progress",
                  "data-frames",
                  "data-stage",
                  "data-inside",
                  "data-shell-visible",
                  "data-transfer",
                  "data-camera",
                ],
              });
            },
            { capture: true, once: true },
          );
          document.addEventListener(
            "change",
            () => {
              data.depart = performance.now();
            },
            { capture: true, once: true },
          );
        });
        await p
          .getByRole("button", { name: "Vào phòng khách", exact: true })
          .click();
        await p.waitForFunction(() => window.glass.enter, null, {
          timeout: 60000,
        });
        await p.getByLabel("Điểm bắt đầu đi bộ").selectOption("kitchen");
        await p.waitForFunction(() => window.glass.kitchen);
        console.log(
          JSON.stringify({
            n,
            cache,
            ...(await p.evaluate(() => window.glass)),
          }),
        );
      }
      await p.close();
    }
  } finally {
    await browser.close();
  }
})();
