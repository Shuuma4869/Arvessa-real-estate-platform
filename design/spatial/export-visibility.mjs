import fs from 'node:fs';
import {GLTFLoader} from '../../apps/web/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from '../../apps/web/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js';
import * as T from '../../apps/web/node_modules/three/build/three.module.js';
// Geometry-only extraction. Skip decoding embedded maps in this Node process.
fs.mkdirSync(".cache/spatial/v5", {recursive:true});
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
for(const name of ['Stillwater-balanced','A0302-balanced','A0302-shell']){
 const file=fs.readFileSync('apps/web/public/spatial-flagships/'+name+'.glb');
 const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'');
 scene.updateMatrixWorld(); const data=[],index=[];let start=0;
 scene.traverse(node=>{
 if(!node.isMesh)return;const mat=node.material; if(mat.transparent||mat.transmission>0||mat.alphaTest||/leaves|grass|tree|water|glass|glazing|shrub|canopy/i.test(mat.name))return;
 let geo=node.geometry,attr=geo.attributes.position,array=new Float32Array(attr.count*3),v=new T.Vector3();
 for(let i=0;i<attr.count;i++){v.fromBufferAttribute(attr,i).applyMatrix4(node.matrixWorld);v.toArray(array,i*3)}

 data.push(Buffer.from(array.buffer));let indices=new Uint32Array(geo.index?.count||attr.count);for(let i=0;i<indices.length;i++)indices[i]=start+(geo.index?geo.index.getX(i):i);index.push(Buffer.from(indices.buffer));start+=attr.count;
 });
 for(let [key,val] of [['v',data],['i',index]])fs.writeFileSync('.cache/spatial/v5/'+name+'.'+key,Buffer.concat(val))
}
