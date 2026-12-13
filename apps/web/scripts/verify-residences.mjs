/** Visit each seeded property and navigate every actual A0302 tour station. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";

import { mkdir, writeFile, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const root = new URL("../../../", import.meta.url);
process.env.PLAYWRIGHT_BROWSERS_PATH ||= fileURLToPath(new URL(".agent-work/browsers",root));
const { chromium } = await import("@playwright/test");
const evidence = new URL(process.env.ARVESSA_RESIDENCE_EVIDENCE || "docs/quality-closure/evidence/spatial/",root);
await mkdir(evidence,{recursive:true});
const base = "http://127.0.0.1:"+(process.env.ARVESSA_TEST_PORT || "3042");
const browser = await chromium.launch({headless:true,args:process.platform==="win32"?["--use-angle=d3d11"]:[]});
const page = await browser.newPage({viewport:{width:1440,height:960}});
const roomLabels = {living:"Phòng khách",kitchen:"Bếp & phòng ăn",hall:"Sảnh / lưu thông",balcony:"Loggia",
    "bedroom-1":"Phòng ngủ 1","bedroom-2":"Phòng ngủ 2","bath-1":"Phòng tắm 1","bath-2":"Phòng tắm 2"};
const topologies = new Map();
const report = {browser:browser.version(), viewport:[1440,960], properties:[], rooms:[], errors:[]};
page.on("pageerror", e=>report.errors.push(e.message));
try {
  await page.goto(base);
  await page.waitForFunction(()=>localStorage.getItem("arvessa.demo.v1"));
  const units = await page.evaluate(()=>JSON.parse(localStorage.getItem("arvessa.demo.v1")).properties);
  assert.equal(units.length,84);
  assert.equal(new Set(units.map(p=>p.id)).size,84);
  for (const unit of units) {
    const response = await page.goto(base+"/properties/"+unit.id,{waitUntil:"domcontentloaded"});
    assert.equal(response.status(),200);
    await page.getByRole("heading",{level:1,name:unit.name,exact:true}).waitFor();
    const plan = page.locator(".residence-plan svg").first();
    assert.equal(await plan.getAttribute("aria-label"),`Mặt bằng ${unit.beds} phòng ngủ, ${unit.area} mét vuông`);
    const experience = page.locator(".residence-experience");
    const family = await experience.getAttribute("data-plan-family");
    const tour = await experience.getAttribute("data-tour-asset");
    const source = await experience.getAttribute("data-source");
    const cells = await plan.locator("g[role=button]").evaluateAll(nodes => nodes.map(node => {
      const rect = node.querySelector(".room-footprint");
      return { label: node.getAttribute("aria-label"),
        x: +rect.getAttribute("x"), z: +rect.getAttribute("y"),
        w: +rect.getAttribute("width"), d: +rect.getAttribute("height") };
    }));
    assert.equal(cells.filter(c=>c.label.startsWith("Phòng ngủ ")).length,unit.beds);
    assert.equal(cells.filter(c=>c.label.startsWith("Phòng tắm ")).length,unit.baths);
    assert.equal(cells.length, unit.beds + unit.baths + 4);
    assert.equal(await experience.getByRole("button",{name:"Tour 360°",exact:true}).isEnabled(),Boolean(tour));
    const topology = tour || family+"-no-tour-"+unit.beds+"-"+unit.baths;
    const signature = JSON.stringify(cells.map(({x,z,w,d})=>[x,z,w,d]));
    if (!topologies.has(topology)) {
      const before = new Set(await page.evaluate(()=>performance.getEntriesByType("resource").map(e=>e.name)));
      await experience.getByRole("button",{name:/dollhouse|mô hình 3d/i}).click();
      const modelCanvas = experience.locator("canvas[data-rooms]");
      await modelCanvas.waitFor();
      assert.equal(Number(await modelCanvas.getAttribute("data-rooms")),cells.length);
      if(source==="registered") await experience.locator('[data-loaded="true"][data-first-frame-ms]').waitFor();
      else await experience.locator('canvas[data-furniture-ready="true"]').waitFor();
      const glbs = await page.evaluate(()=>performance.getEntriesByType("resource").map(e=>e.name).filter(n=>new URL(n).pathname.endsWith(".glb")));
      const modelURLs = [...new Set(glbs.filter(n=>!before.has(n)).map(n=>new URL(n).pathname))].sort();
      assert(modelURLs.length>0, topology+" has no loaded model assets");
      const panoramaURLs = [];
      if(tour) {
        await experience.getByRole("button",{name:"Tour 360°",exact:true}).click();
        for (const [room,label] of Object.entries(roomLabels)) {
          if(source!=="registered" && !["living","kitchen","bedroom-1","balcony"].includes(room)) continue;
          const name = family==="terrace" && room==="balcony" ? "Hiên ngoài trời" : label;
          await experience.locator(".room-navigation").getByRole("button",{name}).click();
          await experience.locator('canvas[data-room="'+room+'"]').waitFor();
          const path = source==="registered" ? "/spatial-flagships/tour/A0302-"+room+"-360.webp" : "/images/tours/preview/"+tour+"-"+room+".webp";
          assert(await page.evaluate(path=>performance.getEntriesByType("resource").some(e=>new URL(e.name).pathname===path),path),path+" did not load");
          panoramaURLs.push(path);
        }
      }
      topologies.set(topology,{representative:unit.id,roomShapes:signature, rooms:cells.length,
        geometry:source==="registered"?"Blender GLB with registered room picking":"Three.js furnished study generated from layout",
        modelURLs,panoramaURLs});
    }
    assert.equal(topologies.get(topology).roomShapes,signature);
    report.properties.push({unit:unit.id,project:unit.projectId,tower:unit.tower,floor:unit.floor,type:unit.type,
      area:unit.area,beds:unit.beds,baths:unit.baths,direction:unit.direction,view:unit.view,availability:unit.availability,
      plan:family,source,topology,modelURLs:topologies.get(topology).modelURLs,panoramaURLs:topologies.get(topology).panoramaURLs,
      facade:"/projects/"+unit.projectId+"#masterplan",unitWindowView:"unavailable",registeredViewSurvey:false});
  }
  assert.equal(report.properties.filter(row=>row.source==="registered").length,1);
  assert.equal(report.properties.find(row=>row.source==="registered").unit,"A0302");
  assert.deepEqual([...topologies.keys()].sort(),["1br","2br","2br-gallery","3br-terrace","A0302"]);
  const catalog = JSON.parse(await readFile(new URL("assets/residence-tours/catalog.json",root),"utf8"));
  for(const entry of catalog) {
    const bytes=await readFile(new URL("apps/web/public/images/tours/"+entry.name+".webp",root));
    assert.equal(createHash("sha256").update(bytes).digest("hex"),entry.sha256);
  }
  report.catalogAssetsVerified=catalog.length;
  report.topologies=Object.fromEntries(topologies);
  await page.goto(base+"/properties/A0302");
  const experience = page.getByRole("region",{name:"Khám phá không gian căn A0302"});
  await experience.getByRole("button",{name:"Tour 360°",exact:true}).click();
  await experience.locator('canvas[data-room="living"]').waitFor();
  const stations = JSON.parse(await readFile(new URL("apps/web/src/features/spatial/a0302-tour.json",root),"utf8"));
  for(const [id,station] of Object.entries(stations)) {
    await experience.locator(".room-navigation").getByRole("button",{name:roomLabels[id]}).click();
    const canvas = experience.locator('canvas[data-room="'+id+'"]');
    await canvas.waitFor();
    const exits = experience.locator(".tour-hotspot");
    assert.equal(await exits.count(),Object.keys(station.portals).length);
    const destination = Object.keys(station.portals)[0];
    const portal = experience.getByRole("button",{name:"Đi tới "+roomLabels[destination],exact:true,includeHidden:true});
    await canvas.focus();
    for(let turn=0; turn<45 && !(await portal.isVisible());turn++){
      await page.keyboard.press("ArrowLeft");
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    }
    await portal.click({timeout:1500});
    await experience.locator('canvas[data-room="'+destination+'"]').waitFor();
    report.rooms.push({id,adjacent:Object.keys(station.portals),navigatedTo:destination});
  }
  for (const width of [390,1440]) {
    await page.setViewportSize({width,height:width===390?844:960});
    await experience.locator(".room-navigation").getByRole("button",{name:"Phòng ngủ 1"}).click();
    await experience.locator('canvas[data-room="bedroom-1"]').waitFor();
    await experience.locator(".residence-view").screenshot({path:fileURLToPath(new URL("tour-"+width+".jpg",evidence)),quality:90});
  }
  assert.deepEqual(report.errors,[]);
  await writeFile(new URL("residence-coverage.json",evidence),JSON.stringify(report,null,2)+"\n");
} catch (error) {
  console.error("Residence check", {
    url: page.url(), verifiedRoutes:report.properties.length, verifiedPortals:report.rooms.length,
    mode: await page.locator(".residence-tabs [aria-pressed=true]").allTextContents(),
    message:await page.locator(".residence-experience [role=status]").allTextContents(),
    errors:report.errors,
  });
  throw error;
} finally {
  await browser.close();
}
console.log(report.properties.length,"property routes;",report.rooms.length,"room transitions");
