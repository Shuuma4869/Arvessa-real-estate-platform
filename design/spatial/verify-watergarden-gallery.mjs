import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { readFile, writeFile } from "node:fs/promises";
const root = process.cwd();
process.env.PLAYWRIGHT_BROWSERS_PATH ||= resolve(root,".cache/spatial/browsers");
const require = createRequire(resolve(root,"apps/web/package.json"));
const { chromium } = require("@playwright/test");
const out = resolve(root,"docs/quality-closure/evidence");
const browser = await chromium.launch({headless:true});
const exteriorViews = [["day","Ánh sáng ban ngày"],["golden","Giờ vàng"],["aerial","Toàn cảnh dự án"],["night","Ban đêm"],["entrance","Sảnh đón tháp A"],["landscape","Vườn nước"],["facade","Chi tiết mặt đứng"],["showroom","Sa bàn"]];
const interior = process.argv.includes("--interior");
const prefix = interior ? "a0302" : "stillwater";
const views = interior ? [
  ["dollhouse", "Dollhouse"], ["living", "Phòng khách"], ["kitchen", "Bếp"], ["dining", "Bàn ăn"],
  ["bedroom-1", "Phòng ngủ 1"], ["bedroom-2", "Phòng ngủ 2"], ["bath-1", "Phòng tắm 1"],
  ["bath-2", "Phòng tắm 2"], ["hall", "Sảnh"], ["balcony", "Loggia"], ["joinery", "Chi tiết vật liệu"],
] : exteriorViews;
const published = resolve(root, "apps/web/public/spatial-flagships");
const renderLog = JSON.parse(await readFile(resolve(published, "production-report.json"), "utf8"));
const tourLog = interior ? JSON.parse(await readFile(resolve(out, "room-tour.json"), "utf8")) : [];
const expected = new Map(renderLog.photographs.map(p => [p.webFile, p]));
for (const room of tourLog) for (const view of room.views) {
  if (!expected.has("tour/" + view.file)) expected.set("tour/" + view.file,
    {width: 1000, height: 690, sha256: view.sha256});
}
const result = { date:new Date().toISOString(), browser:browser.version(), viewports:[], errors:[] };
try {
  for (const [width,height] of [[1440,960],[390,844]]) {
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:width<500,hasTouch:width<500});
    page.on("pageerror", e=>result.errors.push(e.message));
    page.on("response", r=>{if(r.status()>=400)result.errors.push(r.status()+" "+r.url());});
    await page.goto(process.argv[2]+"/spatial-review",{waitUntil:"networkidle"});
    const checked = [];
    if (interior) await page.getByRole("button", {name: /Residence A0302/}).click();
    for(const [key,label] of views) {
      const control=page.getByRole("button",{name:"Xem ảnh "+label,exact:true});
      await control.click();
      const img=page.locator(".flagship-photograph img");
      const filename = interior ? (key === "dollhouse" ? "" : "tour/") + "A0302-" + key + ".webp" : "Stillwater-" + key + ".webp";
      const archive = expected.get(filename);
      if (!archive?.sha256) throw Error("Missing hash for " + filename);
      await page.waitForFunction(src=>document.querySelector(".flagship-photograph img")?.getAttribute("src")===src,"/spatial-flagships/"+filename);
      const size=await img.evaluate(async node=>{await node.decode(); return [node.naturalWidth,node.naturalHeight]});
      if(size[0]!==archive.width || size[1]!==archive.height || (await control.getAttribute("aria-pressed"))!=="true") throw Error(key+" failed");
      const delivered = await page.request.get(new URL("/spatial-flagships/"+filename,page.url()).href);
      const sha256 = createHash("sha256").update(await delivered.body()).digest("hex");
      if(!delivered.ok() || sha256 !== archive.sha256) throw Error("Cached or mismatched photograph: "+key);
      checked.push({key,sha256,width:size[0],height:size[1]});
      if(key===(interior ? (width===1440?"dollhouse":"living") : (width===1440?"entrance":"showroom"))) {
        await page.locator(".flagship-stage").scrollIntoViewIfNeeded();
        await page.screenshot({path:resolve(out,prefix+"-web-"+width+".jpg"),quality:89});
      }
    }
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
    if(overflow)throw Error("Overflow at "+width);
    result.viewports.push({width,height,decoded:checked,overflow});
    await page.close();
  }
  await writeFile(resolve(out,prefix+"-gallery-check.json"),JSON.stringify(result,null,2));
  if(result.errors.length)throw Error(result.errors.join("\n"));
  console.log(JSON.stringify(result));
} finally {await browser.close()}
