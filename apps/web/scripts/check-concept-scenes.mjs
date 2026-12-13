/** Measure the model bytes actually requested on the customer route for both viewport tiers. */
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../../", import.meta.url));
process.env.PLAYWRIGHT_BROWSERS_PATH ||= path.join(root, ".agent-work/browsers");
const { chromium } = await import("@playwright/test");
const base = process.env.ARVESSA_TEST_URL || "http://127.0.0.1:3079";
const output = path.join(root, "docs/architectural-excellence/evidence/residences");
await mkdir(output, {recursive:true});
const kit = JSON.parse(await readFile(path.join(root,"design/spatial/concept-fittings.json"),"utf8"));
const browser = await chromium.launch({args:process.platform==="win32"?["--use-angle=d3d11"]:[]});
const rows = [], errors = [];
try {
  for (const width of [1440,390]) {
    for (const unit of ["A0101","A0102","A0103","A0104"]) {
      const context = await browser.newContext({viewport:{width,height:width===390?844:960},reducedMotion:"reduce"});
      const page = await context.newPage();
      page.on("pageerror",error=>errors.push(error.message));
      const glbs = new Set();
      page.on("response",r=>{
        const pathname = new URL(r.url()).pathname;
        if (r.status()===200 && pathname.startsWith("/spatial-flagships/library/") && pathname.endsWith(".glb")) glbs.add(pathname);
      });
      await page.goto(base+"/properties/"+unit);
      const area = page.locator(".residence-experience"), stage = area.locator(".residence-stage");
      const button = name=>area.getByRole("button",{name,exact:true});
      const shot = name=>stage.screenshot({path:path.join(output,unit+"-"+width+"-"+name+".jpg"),quality:85});
      await button("Kích thước").click();
      await area.getByLabel("Chú giải mặt bằng").waitFor();
      await shot("plan");
      await button("Dollhouse 3D").click();
      const canvas = area.locator('canvas[data-furniture-ready="true"]');
      await canvas.waitFor({timeout:60000});
      const metrics = await canvas.evaluate(c=>({...c.dataset}));
      assert.equal(metrics.quality,width===390?"light":"detail");
      for (const asset of kit.assets) assert([...glbs].some(url=>url.endsWith("/"+asset.name+".glb")),asset.name);
      assert.equal([...glbs].some(url=>url.includes("/light/")),width===390);
      await shot("dollhouse");
      await area.locator(".room-navigation").getByRole("button",{name:"Phòng ngủ 1"}).click();
      await area.locator(".residence-room-info h3").filter({hasText:"Phòng ngủ 1"}).waitFor();
      await button("Tour 360°").click();
      await area.locator('canvas[data-room="bedroom-1"]').waitFor();
      await page.waitForTimeout(450);
      await shot("bedroom");
      await area.locator(".room-navigation").getByRole("button",{name:"Bếp & phòng ăn"}).click();
      await area.locator('canvas[data-room="kitchen"]').waitFor();
      await page.waitForTimeout(450);
      await shot("kitchen");
      const models=await Promise.all([...glbs].sort().map(async url=>({url, bytes:(await readFile(path.join(root,"apps/web/public",url))).length})));
      rows.push({unit,viewport:width,quality:metrics.quality,drawCalls:Number(metrics.drawCalls),rooms:Number(metrics.rooms),
        uniqueGlbBytes:models.reduce((n,m)=>n+m.bytes,0),models});
      console.log(unit,width,rows.at(-1).uniqueGlbBytes);
      await context.close();
    }
  }
  assert.deepEqual(errors,[]);
  await writeFile(path.join(output,"concept-tiers.json"),JSON.stringify({base,browser:browser.version(),rows,errors},null,2)+"\n");
} finally { await browser.close(); }
