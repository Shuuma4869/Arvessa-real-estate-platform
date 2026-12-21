// Compare landing response sizes under the same network profile as performance.spec.
// Collect aggregate timings only. Never save response bodies or browser headers.
import { chromium } from "playwright";

const port = Number(process.env.ARVESSA_TEST_PORT ?? 3346);
const url = `http://127.0.0.1:${port}/`;

function sizes(html) {
  const lengths = Array.from(
    html.matchAll(/<script\b[^>]*>(.*?)<\/script>/gis),
    ([, body]) => body.length,
  );
  return {
    htmlChars: html.length,
    longestInlineScriptChars: Math.max(0, ...lengths),
    firstNextAssetOffset: html.indexOf("/_next/"),
  };
}

const direct = await fetch(url);
if (!direct.ok) throw new Error(`Landing responded ${direct.status}`);
console.log(JSON.stringify({
  client: "node",
  encoding: direct.headers.get("content-encoding"),
  ...sizes(await direct.text()),
}));

for (const channel of ["chrome", undefined]) {
  const browser = await chromium.launch({
    channel,
    args: ["--disable-background-networking", "--disable-extensions", "--disable-crash-reporter"],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const session = await page.context().newCDPSession(page);
    await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await session.send("Network.enable");
    await session.send("Network.emulateNetworkConditions", {
      offline: false, latency: 100, downloadThroughput: 200000, uploadThroughput: 100000,
    });
    const response = await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
    if (!response?.ok()) throw new Error("Failed to load landing");
    const timings = await page.evaluate(() => {
      const [nav] = performance.getEntriesByType("navigation");
      const css = performance.getEntriesByType("resource")
        .find(entry => entry.name.includes("/_next/") && entry.name.endsWith(".css"));
      return {
        documentBytes: nav.transferSize,
        responseEndMs: nav.responseEnd,
        stylesheetStartMs: css?.startTime,
        firstPaintMs: performance.getEntriesByName("first-contentful-paint")[0]?.startTime,
      };
    });
    console.log(JSON.stringify({
      client: channel || "chromium",
      version: browser.version(),
      encoding: response.headers()["content-encoding"] ?? null,
      ...sizes(await response.text()),
      ...timings,
    }));
  } finally {
    await browser.close();
  }
}
