import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
const root = new URL("../../../", import.meta.url);
const out = new URL("docs/reality/evidence/", root);
process.env.PLAYWRIGHT_BROWSERS_PATH ||= fileURLToPath(new URL(".agent-work/browsers",root));
const {chromium} = await import("playwright");
const port = process.env.ARVESSA_TEST_PORT || "3098";
assert.match(port,/^\d+$/);
const browser = await chromium.launch({args:process.platform === "win32" ? ["--use-angle=d3d11","--ignore-gpu-blocklist"] : []});
const inventory = JSON.parse(await readFile(new URL("../public/spatial-flagships/stillwater-interaction.json",import.meta.url)));
assert.equal(new Set(inventory.map(row => row.id)).size, 48);
const checked = [];
const errors = [];
try {
  for (const width of [1440,390]) {
    const page = await browser.newPage({viewport:{width,height:width===390 ? 844 : 960},baseURL:"http://127.0.0.1:"+port});
    page.on("pageerror",error=>errors.push(error.message));
    const capture = async (name) => {
      assert(await page.evaluate(()=> document.documentElement.scrollWidth<=innerWidth));
      await sharp(await page.locator(".flagship-stage").screenshot({animations:"disabled"}))
        .webp({quality:90}).toFile(fileURLToPath(new URL(name+"-"+width+".webp",out)));
    };
    if (width === 1440) {
      await page.goto("/showroom?unit=A0302&camera=facade");
      await page.locator(".flagship-model[data-loaded=true]").waitFor();
      await page.locator(".flagship-loading").waitFor({state:"hidden"});
      const canvas = page.locator(".flagship-model canvas");
      await page.emulateMedia({reducedMotion:"reduce"});
      for (const row of inventory) {
        assert.equal(row.id, row.tower + String(row.floor).padStart(2,"0") + row.id.slice(-2));
        await page.getByLabel("Tháp",{exact:true}).selectOption(row.tower);
        await page.getByLabel("Tầng",{exact:true}).selectOption(String(row.floor));
        await page.locator(".flagship-unit-list button").filter({hasText:row.id}).click();
        await page.waitForFunction(id => document.querySelector(".flagship-model")?.dataset.selection === id,row.id);
        assert.equal(await page.locator(".flagship-cta").getAttribute("href"),"/properties/"+row.id);
        // Start at the neighbouring bay so a missing click cannot pass.
        const peer = inventory.find(r => r.tower === row.tower && r.floor === row.floor &&
          r.blender[1] === row.blender[1] && r.id !== row.id);
        await page.locator(".flagship-unit-list button").filter({hasText:peer.id}).click();
        const side = -Math.sign(peer.blender[1]);
        await page.waitForFunction(([id, x, z]) => {
          const model = document.querySelector(".flagship-model").dataset;
          const eye = model.camera.split(",").map(Number);
          return model.selection === id && Math.abs(eye[0]-x)<0.02 && Math.abs(eye[2]-z)<0.02;
        },[peer.id, peer.blender[0], side * 47 - peer.blender[1]]);
        await canvas.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
        const box = await canvas.boundingBox();
        const focalPx = Math.min(box.width, 1.5*box.height)*40/36;
        const x = box.x + box.width/2 + side*(row.blender[0]-peer.blender[0])*focalPx/Math.hypot(47,3);
        const y = box.y + box.height/2;
        await page.mouse.move(x,y);
        assert.equal(await canvas.getAttribute("title"), "Căn "+row.id, "hover "+row.id);
        await page.mouse.click(x,y);
        await page.waitForFunction(id=>document.querySelector(".flagship-model").dataset.selection===id,row.id);
        assert.equal(await page.locator(".flagship-cta").getAttribute("href"),"/properties/"+row.id);
        checked.push(row.id);
      }
      await page.locator(".inventory-availability input").check();
      await capture("facade");
      await writeFile(new URL("inventory.json",out), JSON.stringify({checked,method:"Tower, floor, unit list, adjacent bay, projected front/rear pointer hover and click on WebGL, selection and property link."},null,2));
    }
    await page.goto("/showroom?scene=A0302&view=furnished");
    await page.locator(".furnished-sheet img").evaluate(img=>img.decode());
    assert.equal(await page.locator(".furnished-sheet button").count(),8);
    await page.locator(".furnished-sheet button").nth(1).click();
    await capture("furnished");
    await page.getByRole("button",{name:"Diện tích",exact:true}).click();
    await page.locator(".flagship-room-list button").filter({hasText:"Phòng khách"}).click();
    await page.getByRole("button",{name:"Mô hình 3D",exact:true}).click();
    await page.locator('[data-loaded=true]').waitFor();
    await page.locator(".flagship-loading").waitFor({state:"hidden"});
    for (const preset of ["room","walk"]) {
      await page.getByLabel("Điểm nhìn").selectOption(preset);
      await page.waitForURL(url=>url.searchParams.get("camera")===preset);
      await page.waitForFunction(expected => {
        const eye = document.querySelector(".flagship-model")?.dataset.camera?.split(",").map(Number);
        return eye && (expected === "walk" ? Math.abs(eye[1]-1.55) < .02 : Math.abs(eye[1]-7.38) < .02);
      }, preset);
      if (preset === "walk")
        await page.locator('.flagship-model[data-shell-bytes][data-walk-sky="ready"]').waitFor();
      await capture(preset);
    }
    await page.locator(".flagship-room-preview").click();
    await page.locator("canvas[data-room=living][data-panorama-width]").waitFor();
    await page.locator(".tour-loading").waitFor({state:"hidden"});
    await capture("tour");
    await page.close();
  }
  assert.deepEqual(errors,[]);
} finally {await browser.close();}
