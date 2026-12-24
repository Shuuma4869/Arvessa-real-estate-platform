/** Run against the production frontend on loopback. Captures customer-visible pages. */
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import sharp from "sharp";

const root = new URL("../../../", import.meta.url);
process.env.PLAYWRIGHT_BROWSERS_PATH ||= fileURLToPath(new URL(".agent-work/browsers", root));
const { chromium } = await import("playwright");
const port = process.env.ARVESSA_TEST_PORT || "3078";
assert.match(port, /^\d+$/);
const baseURL = `http://127.0.0.1:${port}`;
const folder = new URL(process.env.ARVESSA_VIEWPORT_EVIDENCE || "docs/architectural-excellence/evidence/customer/", root);
const report = { browser: "", measurements: [], accessibility: [], errors: [] };
await mkdir(folder, { recursive: true });
const browser = await chromium.launch();
report.browser = browser.version();

async function signIn(page, role) {
  await page.goto("/sign-in");
  await page.getByLabel("Vai trò trình diễn").selectOption(role);
  await page.getByRole("button", { name: "Vào không gian demo" }).click();
  await page.getByLabel("Chuyển vai trò demo").waitFor();
}

const routes = [
  ["landing", "/", ".atelier-hero"],
  ["discovery", "/discover", ".discovery-intro"],
  ["masterplan", "/projects/stillwater?tower=B&floor=4&unit=B0402#masterplan", "#masterplan"],
  ["showroom", "/showroom?unit=B0402", ".flagship-workspace"],
  ["floorplan", "/properties/A0302", ".residence-experience"],
  ["buyer", "/buyer/properties", ".workspace-content", "buyer"],
  ["crm", "/crm/leads", ".workspace-content", "sales"],
  ["management", "/management/security", ".workspace-content", "admin"],
];

const widths = [320, 360, 390, 430, 768, 1024, 1280, 1366, 1440, 1920, 2560];
try {
  for (const width of widths) {
    const height = width <= 430 ? 844 : 960;
    const context = await browser.newContext({ baseURL, viewport: { width, height }, hasTouch: width <= 768 });
    try {
      const page = await context.newPage();
      page.on("pageerror", (error) => report.errors.push({ width, route: page.url(), error: error.message }));
      for (const [name, path, selector, role] of routes) {
        if (role) await signIn(page, role);
        await page.goto(path);
        const region = page.locator(selector);
        await region.waitFor();
        if (name === "showroom") await page.locator('[data-testid="flagship-model"][data-loaded="true"]').waitFor();
        if (name === "masterplan") await page.getByRole("link", { name: "Xem căn B0402" }).waitFor();
        await page.evaluate(() => document.fonts.ready);
        const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
        report.measurements.push({ width, height, name, path, pageWidth });
        if (width === 390 || width === 1440) {
          if (["masterplan","showroom","floorplan"].includes(name)) {
            await region.evaluate((node) => node.scrollIntoView({ block: "start", behavior: "instant" }));
          }
          const screenshot = await page.screenshot({ type: "png", animations: "disabled" });
          await sharp(screenshot).webp({ quality: 85 }).toFile(fileURLToPath(new URL(`${name}-${width}.webp`, folder)));
          const audit = await new AxeBuilder({ page }).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze();
          report.accessibility.push({ width, name, violations: audit.violations.map(({ id, impact, nodes }) =>
            ({ id, impact, nodes: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })) })) });
        }
      }
      console.log("Đã đo viewport", width);
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
  await writeFile(new URL("measurements.json", folder), JSON.stringify(report, null, 2) + "\n");
}
assert.equal(report.measurements.length, routes.length * widths.length);
assert.deepEqual(report.measurements.filter((result) => result.pageWidth > result.width), []);
assert.deepEqual(report.errors, []);
assert.deepEqual(report.accessibility.flatMap((audit) =>
  audit.violations.filter((violation) => ["critical","serious"].includes(violation.impact))
    .map((violation) => [audit.name, audit.width, violation.id])), []);
