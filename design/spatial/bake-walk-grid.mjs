// Conservative swept-body clearance over A0302 including its closed shell.
// Run from repository root. Coordinates in metres, array order z then x.
import fs from "node:fs";
import { GLTFLoader } from "../../apps/web/node_modules/three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "../../apps/web/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js";
import { Vector3, Box3, Triangle } from "../../apps/web/node_modules/three/build/three.module.js";
globalThis.self = globalThis;
globalThis.createImageBitmap = async () => ({width:1,height:1,close(){}});
const side=220, cell=.05, flags=new Uint8Array(side*side);
const triangle=new Triangle(), box=new Box3();
const clamp=n=>Math.min(side-1,Math.max(0, Math.floor(n/cell)));
for(const model of ["balanced","shell"]) {
  const file=fs.readFileSync("apps/web/public/spatial-flagships/A0302-"+model+".glb");
  const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(
    file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),"");
  scene.updateMatrixWorld();
  scene.traverse(node=>{
    if(!node.isMesh) return;
    const {index,attributes:{position}}=node.geometry;
    const vertex=(v,i)=>v.fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(node.matrixWorld);
    const {a,b,c}=triangle;
    for(let i=0;i<(index?.count??position.count);i+=3) {
      vertex(a,i);vertex(b,i+1);vertex(c,i+2);
      const low=Math.min(a.y,b.y,c.y),high=Math.max(a.y,b.y,c.y);
      if(low>1.85 || high<-.06) continue;
      const floor=high<.115;
      const left=clamp(Math.min(a.x,b.x,c.x)), right=clamp(Math.max(a.x,b.x,c.x));
      const near=clamp(Math.min(a.z,b.z,c.z)), far=clamp(Math.max(a.z,b.z,c.z));
      for(let z=near;z<=far;z++)for(let x=left;x<=right;x++){
        const k=z*side+x;
        if(flags[k]===2 || (floor && flags[k]))continue;
        box.min.set(x*cell,floor?-.06:.115,z*cell);
        box.max.set((x+1)*cell,floor?.115:1.85,(z+1)*cell);
        if(box.intersectsTriangle(triangle)) flags[k]=floor?1:2;
      }
    }
  });
}
const free=[];
for(let z=0;z<side;z++)for(let x=0;x<side;x++){
  let blocked=false;
  for(let dz=-4;dz<=4;dz++)for(let dx=-4;dx<=4;dx++){
    if(dx*dx+dz*dz<=16 && flags[(z+dz)*side+x+dx]!==1)blocked=true;
  }
  if(!blocked)free.push(z*side+x);
}
const grid=new Set(free);
const rows=Array.from({length:side},(_,z)=>{
 const spans=[];
 for(let x=0;x<side;x++){
  if(!grid.has(z*side+x))continue;
  const start=x;while(grid.has(z*side+x+1))x++;
  spans.push(start,x);
 }
 return spans;
});
const stations=JSON.parse(fs.readFileSync("apps/web/src/features/spatial/a0302-tour.json","utf8"));
for(const [name,{blender:[x,y]}] of Object.entries(stations))console.log(name,x,-y,grid.has(clamp(-y)*side+clamp(x)));
console.log(free.length,"cells");
if(!grid.has(clamp(6.8)*side+clamp(3.8))) throw Error("Living room entry obstructed");
fs.writeFileSync("apps/web/src/features/spatial/a0302-clearance.json", JSON.stringify({cell,side,rows})+"\n");

