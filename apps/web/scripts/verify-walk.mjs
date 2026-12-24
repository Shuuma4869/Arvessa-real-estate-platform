import { chromium } from "playwright";
import sharp from "sharp";
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const stations = JSON.parse(await readFile(new URL("../src/features/spatial/a0302-tour.json", import.meta.url)));
const out = new URL("../../../docs/reality/evidence/", import.meta.url);
const port = process.env.ARVESSA_TEST_PORT || "3098";
assert.match(port, /^\d+$/);
const browser = await chromium.launch({ args: process.platform === "win32" ? ["--use-angle=d3d11","--ignore-gpu-blocklist"] : [] });
try {
  const page = await browser.newPage({ viewport:{width:1440,height:960}, reducedMotion:"reduce", baseURL:"http://127.0.0.1:" + port });
  const errors = [], images = [], results = [];
  page.on("pageerror", error => errors.push(error.message));
  for (const mode of ["model&camera=walk","tour"]) {
    await page.goto("/showroom?scene=A0302&room=living&view=" + mode);
    const walk = mode !== "tour";
    if (walk) await page.locator(".flagship-model[data-shell-visible=true][data-walk-sky=ready]").waitFor();
    const buttons = page.locator(".flagship-room-list button");
    await buttons.first().waitFor();
    for (const button of await buttons.all()) {
      const title = await button.textContent();
      await button.click();
      await page.waitForFunction(text => document.querySelector(".flagship-room-list button[aria-pressed=true]")?.textContent === text, title);
      const room = new URL(page.url()).searchParams.get("room");
      const [x,y,z] = stations[room].blender;
      const canvas = walk ? page.locator(".flagship-model canvas") : page.locator('canvas[data-room="' + room + '"][data-panorama-width]');
      await canvas.waitFor();
      if (walk) {
        await page.waitForFunction(({room,eye})=>{
          const data = document.querySelector(".flagship-model").dataset;
          return data.selection === room && data.camera.split(",").every((n,i)=>Math.abs(+n-eye[i]) < .03);
        }, { room, eye:[x,z,-y] });
      } else {
        await page.locator(".tour-loading").waitFor({state:"hidden"});
      }
      const shot = await canvas.screenshot();
      const i = results.length;
      images.push({input:await sharp(shot).resize(360,246,{fit:"contain"}).png().toBuffer(),left:i%4*360,top:Math.floor(i/4)*246});
      results.push({room, mode:walk?"walk":"tour", value:walk ? await page.locator(".flagship-model").getAttribute("data-camera") : await canvas.getAttribute("data-panorama-width")});
    }
    assert.deepEqual(results.slice(-8).map(row=>row.room).sort(),Object.keys(stations).sort());
  }
  assert.equal(results.length,16);
  await page.route("**/A0302-garden.webp", route=>route.abort(),{times:1});
  await page.goto("/showroom?scene=A0302&room=kitchen&view=model&camera=walk");
  await page.getByRole("button",{name:"Thử lại",exact:true}).click();
  await page.locator('.flagship-model[data-selection=kitchen][data-shell-visible=true][data-walk-sky=ready]').waitFor();
  assert.deepEqual(errors,[]);
  await sharp({create:{width:1440,height:984,channels:3,background:"white"}}).composite(images).webp({quality:94}).toFile(fileURLToPath(new URL("stations.webp",out)));
  await writeFile(new URL("stations.json",out),JSON.stringify({browser:browser.version(), method:"WebGL eye coordinates (metres) and tour panorama width (pixels)",results, gardenRetry:"kitchen",errors},null,2)+"\n");
} finally {
  await browser.close();
}
