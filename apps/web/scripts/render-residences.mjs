// Offline frontend artwork. Run from apps/web, with the Playwright Chromium binary installed.
import { chromium } from "playwright";
import sharp from "sharp";
import ts from "typescript";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve, sep } from "node:path";

const output="public/images/residences";
await mkdir(output,{recursive:true});
const pinFile="src/features/spatial/variant-pins.json";
const allPins=process.argv.length>2?JSON.parse(await readFile(pinFile,"utf8")):{};
const origin="http://localhost:39521";
const browser=await chromium.launch({args:["--enable-unsafe-swiftshader"]});
const collection={
 A0102:[2,103], A0202:[2,105], A0302:[2,107], A0402:[2,109], A0502:[2,111], A0604:[3,149],
 B0102:[2,103], B0201:[1,87], B0302:[2,107], B0402:[2,109], B0501:[1,93], B0604:[3,149]
};
try {
for(const [unit,[beds,area]] of Object.entries(collection)){
 if(process.argv.length>2 && !process.argv.includes(unit))continue;
 const page=await browser.newPage();
 page.on("pageerror",e=>console.error(e.message));
 const script=async name=>ts.transpileModule(await readFile("src/features/spatial/"+name+".ts","utf8"),{
  compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}
 }).outputText;
 await page.route("**/*", async route=>{
  const url=new URL(route.request().url());
  if(url.origin!==origin)return route.abort();
  const path=url.pathname;
  if(path==="/")return route.fulfill({contentType:"text/html",body:'<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>'});
  if(path==="/interior-model"||path==="/residence-layout")return route.fulfill({contentType:"application/javascript",body:await script(path.slice(1))});
  const root=resolve(path.startsWith("/three/")?"node_modules/three":"public");
  const file=resolve(root,path.replace(/^\/(three\/)?/,""));
  if(!file.startsWith(root+sep))return route.abort();
  return route.fulfill({path:file});
 });
 await page.goto(origin);
 const out=await page.evaluate(async ({unit,beds,area})=>{
  const T=await import("three");
  const {RoomEnvironment}=await import("three/addons/environments/RoomEnvironment.js");
  const {createInterior}=await import("/interior-model");
  const {residenceLayout}=await import("/residence-layout");
  const layout=residenceLayout(beds,area,beds===3?"terrace":"open",beds===1?1:2);
  const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  r.setSize(3840,2160);
  r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.13;
  r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;
  const scene=new T.Scene(),room=new RoomEnvironment();
  scene.environment=new T.PMREMGenerator(r).fromScene(room,.05).texture;
  const model=createInterior(layout,false,false,unit);scene.add(model.root);await model.ready;
  const camera=new T.OrthographicCamera(-16,16,9,-9,.1,150);
  camera.position.set(unit[0]==="B"?-6:6,22,11);camera.lookAt(0,.9,0);
  const points=new T.Box3().setFromObject(model.root);
  camera.updateMatrixWorld();
  const bb=points.clone().applyMatrix4(camera.matrixWorldInverse);
  camera.zoom=16.25/(bb.max.y-bb.min.y);
  camera.updateProjectionMatrix();
  const sun=new T.DirectionalLight(0xffe3bc,2.8);
  sun.position.set(-5,10,4);sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-12,right:12,bottom:-12,top:12,near:.1,far:40});
  sun.shadow.normalBias=.018;
  scene.add(sun,new T.HemisphereLight(0xffefe2,0xdccbb2,.62));
  const ground=new T.Mesh(new T.PlaneGeometry(90,90),new T.MeshStandardMaterial({color:0x333a3b}));
  ground.rotation.x=-Math.PI/2;ground.position.y=-.3;ground.receiveShadow=true;scene.add(ground);
  const pins={};
  for(const m of model.pickers){
   const a=m.getWorldPosition(new T.Vector3());a.y=.72;a.project(camera);
   pins[m.userData.roomId]=[+(50+50*a.x).toFixed(2),+(50-50*a.y).toFixed(2)];
  }
  const snapshot=()=>{r.render(scene,camera);return r.domElement.toDataURL("image/webp",.94).split(",")[1]};
  scene.environmentIntensity=.64;
  const day=snapshot();
  scene.environmentIntensity=.15;sun.color.setHex(0x7495d8);sun.intensity=.43;
  for(const m of model.pickers){
   const l=new T.PointLight(0xffb772, m.userData.roomId==="hall"?4:13,5,2);
   m.getWorldPosition(l.position);l.position.y=2.25;scene.add(l);
  }
  const night=snapshot();
  return {pins,day,night};
 },{unit,beds,area});
 for(const key of ["day","night"]){
   const file=output+"/"+unit+"-"+key;
   const artwork=Buffer.from(out[key],"base64");
   await writeFile(file+".webp",artwork);
   await sharp(artwork).resize(1440).webp({quality:90}).toFile(file+"-mobile.webp");
 }
 allPins[unit]=out.pins;
 console.log(unit,out.day.length,out.night.length);
 await page.close();
}
} finally {await browser.close()}

await writeFile(pinFile,JSON.stringify(allPins,null,2)+"\n");
