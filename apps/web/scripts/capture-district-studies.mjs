/** Capture the live district and its controls. Run with --plates to publish the four gallery views. */
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
const root = new URL("../../../",import.meta.url);
process.env.PLAYWRIGHT_BROWSERS_PATH ||= fileURLToPath(new URL(".agent-work/browsers",root));
const { chromium } = await import("@playwright/test");
const base = "http://127.0.0.1:"+(process.env.ARVESSA_TEST_PORT || "3045");
const current = process.argv.includes("--arcade");
const premium = current || process.argv.includes("--premium");
const evidence = new URL(current ? "docs/architectural-excellence/evidence/district/" : premium ? "docs/premium-upgrade/evidence/district/" : "docs/quality-closure/evidence/spatial/",root);
const plates = new URL("apps/web/public/images/district-studies/",root);
const publish = process.argv.includes("--plates");
await mkdir(evidence,{recursive:true}); if(publish) await mkdir(plates,{recursive:true});
const browser=await chromium.launch({args:process.platform==="win32"?["--use-angle=d3d11"]:[]});
const report={browser:browser.version(),sites:[],errors:[]};
try {
  const page=await browser.newPage({viewport:{width:1440,height:960},reducedMotion:"reduce"});
  page.on("pageerror",err=>report.errors.push(err.message));
  const canvas=page.locator("#masterplan canvas");
  const assembly=page.locator("#masterplan .masterplan-layout");
  async function capturePlate(id,view) {
    // For the image used in the gallery, capture the original WebGL framebuffer composition without control overlays.
    const style = "body * {visibility:hidden!important} #masterplan canvas {visibility:visible!important}";
    const bytes=await canvas.screenshot({style,animations:"disabled"});
    await sharp(bytes).webp({quality:88}).toFile(fileURLToPath(new URL(id+"-"+view+".webp",plates)));
  }
  for(const [id,total,tower] of [["cedar",16,"C"],["horizon",20,"D"],["stillwater",48,"B"]]){
    if(publish && id==="stillwater") continue;
    await page.goto(base+"/projects/"+id);
    const site=page.locator("#masterplan");
    await site.getByRole("button",{name:"Khám phá tổng thể 3D"}).click();
    await canvas.scrollIntoViewIfNeeded();
    await page.waitForFunction(count=>document.querySelector("#masterplan canvas")?.dataset.inventory===String(count), total);
    if (premium) {
      if (id==="stillwater") await page.waitForFunction(()=>document.querySelector("#masterplan canvas")?.dataset.architecture==="estuary-court",null,{timeout:120000});
      await page.waitForFunction(()=>performance.getEntriesByType("resource").some(r=>r.name.includes("canopy-atlas.webp") && r.responseEnd>0));
    }
    if (current) {
      await page.waitForFunction(id=>{
        const fetched=performance.getEntriesByType("resource").filter(r=>r.responseEnd>0);
        const daylight=fetched.some(r=>r.name.endsWith("/daylight.hdr"));
        const scans=new Set(fetched.filter(r=>r.name.includes("/district-studies/materials/")).map(r=>r.name));
        return daylight && (id==="stillwater" || scans.size===6);
      },id);
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    }
    await page.evaluate(()=>document.fonts.ready);
    if(publish){
      await capturePlate(id,"aerial");
      await site.getByLabel("Góc nhìn khu đất").selectOption("waterfront");
      await canvas.hover();await page.mouse.wheel(0,-190);await page.waitForTimeout(420);
      await capturePlate(id,"facade");
      continue;
    }
    await site.getByRole("button",{name:"Khám phá tháp "+tower,exact:true}).click();
    await site.getByRole("combobox",{name:"Tầng",exact:true}).selectOption("3");
    const unit=tower+"0302";
    await site.getByRole("combobox",{name:/căn phù hợp/}).selectOption(unit);
    assert.equal(await site.getByRole("link",{name:"Xem căn "+unit}).getAttribute("href"),"/properties/"+unit);
    const galleryURLs = await site.locator(".project-gallery img").evaluateAll(images => images.map(image => image.getAttribute("src")));
    const studyURLs = galleryURLs.filter(url => url?.includes("district-studies"));
    if(id!=="stillwater") {
      assert.equal(studyURLs.length,2);
      for(const view of ["aerial","facade"]) {
        const expected="/images/district-studies/"+id+"-"+view+".webp";
        assert(studyURLs.some(url=>decodeURIComponent(url).includes(expected)));
        const response=await page.request.get(base+expected);
        assert.equal(response.status(),200);
        const meta=await sharp(await response.body()).metadata();
        assert(meta.width >= 600 && meta.height>=450);
      }
    }
    const info={project:id,total,unit,studyURLs,architecture:await canvas.getAttribute("data-architecture"),modelBytes:Number(await canvas.getAttribute("data-model-bytes")),triangles:Number(await canvas.getAttribute("data-triangles")),calls:Number(await canvas.getAttribute("data-draw-calls")),captures:[]};
    for(const width of [1440,390]){
      await page.setViewportSize({width,height:width===390?844:960}); await assembly.scrollIntoViewIfNeeded();
      const name=id+"-masterplan-"+width+".jpg";
      await assembly.screenshot({path:fileURLToPath(new URL(name,evidence)),quality:91,animations:"disabled",style:".public-header,.project-body > .tabs,nextjs-portal{visibility:hidden!important}"});
      const shot=await assembly.boundingBox(),frame=await canvas.boundingBox();
      assert(shot && frame && frame.width>=300 && frame.height>=300);
      info.captures.push({name,section:{width:shot.width,height:shot.height},canvas:{width:frame.width,height:frame.height}});
    }
    await page.setViewportSize({width:1440,height:960});
    await site.getByRole("link",{name:"Mở mô hình tương tác"}).click();
    assert.equal(await page.getByLabel("Chọn căn bằng bàn phím").inputValue(),unit);
    report.sites.push(info);
  }
  assert.deepEqual(report.errors,[]);
  if(!publish)await writeFile(new URL("district-checks.json",evidence),JSON.stringify(report,null,2)+"\n");
}finally{await browser.close()}
