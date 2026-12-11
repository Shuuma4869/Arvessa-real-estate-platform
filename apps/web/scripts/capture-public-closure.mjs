/** Capture working public components and check occlusion, controls and gesture navigation. */
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
const root = new URL("../../../",import.meta.url);
process.env.PLAYWRIGHT_BROWSERS_PATH ||= fileURLToPath(new URL(".agent-work/browsers",root));
const { chromium } = await import("@playwright/test");
const evidence = new URL(process.env.ARVESSA_PUBLIC_EVIDENCE || "docs/quality-closure/evidence/spatial/",root);
const base = "http://127.0.0.1:"+(process.env.ARVESSA_TEST_PORT || "3053");
await mkdir(evidence,{recursive:true});
const browser = await chromium.launch();
const checks = {browser:browser.version(), viewportChecks:[],errors:[]};
const captureStyle = ".public-header{visibility:hidden!important}";
async function shot(element,name){
  await element.screenshot({type:"jpeg",quality:91,path:fileURLToPath(new URL(name+".jpg",evidence)),style:captureStyle});
}
try {
  for(const width of [1440,390]){
    const mobile=width===390;
    const context=await browser.newContext({viewport:{width,height:mobile?844:960},isMobile:mobile,hasTouch:mobile, deviceScaleFactor:1});
    const page=await context.newPage();
    page.on("pageerror",e=>checks.errors.push(e.message));
    await page.goto(base);
    await page.waitForFunction(()=>localStorage.getItem("arvessa.demo.v1"));
    await page.evaluate(()=>document.fonts.ready);
    const hero=page.locator(".atelier-hero");
    await hero.locator(".hero-scene-image img").evaluate(im => im.decode());
    await shot(hero,"landing-default-"+width);
    await hero.getByRole("button",{name:"Mô hình",exact:true}).click();
    await page.waitForFunction(()=>document.querySelector(".hero-scene-tabs [aria-pressed=true]")?.textContent==="Mô hình");
    await hero.locator(".scene-hotspot").click();
    assert.equal(await hero.locator(".scene-hotspot-panel a").getAttribute("href"),"/spatial-review?view=model");
    assert.equal(await hero.locator(".hero-residence-study").getAttribute("href"),"/properties/A0302");
    await hero.locator(".hero-scene-image img").evaluate(async im=>{await im.decode()});
    await shot(hero,"landing-"+width);

    const deck=page.locator(".flagship-coverflow");
    const stage=deck.locator(".coverflow-stage");
    const card=deck.locator(".coverflow-card.active");
    const title=card.locator("h3");
    await stage.scrollIntoViewIfNeeded();
    await deck.focus();await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(700);
    const startTitle=await title.innerText();
    const image=await card.locator(".coverflow-image").boundingBox();
    const x=image.x+image.width*.55,y=image.y+image.height*.52,dx=mobile?-96:-180;
    if(mobile){
      const session=await context.newCDPSession(page);
      await session.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y}]});
      for(let i=1;i<=8;i++){
        await session.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:x+dx*i/8,y}]});
        await page.waitForTimeout(20);
      }
      await session.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]}); await session.detach();
    }else{
      await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+dx,y,{steps:8});await page.mouse.up();
    }
    await page.waitForFunction(prev=>document.querySelector(".coverflow-card.active h3")?.textContent!==prev,startTitle);
    await page.waitForTimeout(800);
    const endTitle=await title.innerText();
    const central=card.locator(".coverflow-content");
    await central.scrollIntoViewIfNeeded();
    const visible=await central.screenshot({style:captureStyle});
    // A solid foreground card produces identical pixels when its neighbours are removed.
    const layerHidden=await central.screenshot({style:captureStyle+".coverflow-card:not(.active){visibility:hidden!important}"});
    // The content box includes two transparent rounded bottom corners. Compare the
    // actual typeset region inside the card edge and exclude its outside shadow.
    const {width: cardWidth, height: cardHeight} = await sharp(visible).metadata();
    const inset = 15;
    const [original,alone] = await Promise.all([visible,layerHidden].map(b=>sharp(b)
      .extract({left:inset,top:0,width:cardWidth-2*inset,height:cardHeight-inset})
      .removeAlpha().raw().toBuffer()));
    assert.equal(original.length,alone.length);
    let changed=0;for(let i=0;i<alone.length;i+=3) if(Math.max(Math.abs(alone[i]-original[i]),Math.abs(alone[i+1]-original[i+1]),Math.abs(alone[i+2]-original[i+2]))>4)changed++;
    const changedFraction=changed/(original.length/3);
    assert(changedFraction<.001,"Inactive card affects active text area: "+changedFraction);
    await shot(deck,"coverflow-"+width);

    await page.goto(base+"/properties/A0302");
    const residence=page.locator(".residence-experience"),plan=residence.locator(".residence-plan");
    const dimension=plan.getByRole("button",{name:"Kích thước"}); await dimension.click();
    assert.equal(await dimension.getAttribute("aria-pressed"),"true");
    const bedroom=plan.getByRole("button",{name:/Phòng ngủ 2 ·/});
    await bedroom.focus(); await page.keyboard.press("Enter");
    assert.equal(await residence.locator(".residence-room-info h3").innerText(),"Phòng ngủ 2");
    await shot(residence,"floorplan-"+width);
    const links = await page.locator(".residence-plan svg [role=button]").count();
    assert.equal(links,8);
    checks.viewportChecks.push({width,viewportEmulated:mobile,planRooms:links,planSelection:"bedroom-2",sourceSceneLink:"/spatial-review?view=model",collection:{startTitle,endTitle,gesture:mobile?"emulated Chromium touch swipe":"mouse drag",occlusionChangedPixels:changed,occlusionInspectedPixels:original.length/3}});
    await context.close();
  }
  assert.deepEqual(checks.errors,[]);
  await writeFile(new URL("public-checks.json",evidence),JSON.stringify(checks,null,2)+"\n");
}finally{await browser.close();}
