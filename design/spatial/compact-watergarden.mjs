/** Deliver the Stillwater LOD built from its silhouette-preserving Blender export. */
import { repairTangents } from "./repair-tangents.mjs";
import { createHash } from "node:crypto";
import { readFile, writeFile, stat, rename } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import validator from "gltf-validator";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../..");
const folder = resolve(root, ".cache/spatial/closure-eebc5b8/exterior/mobile-raw");
const published = resolve(root, "apps/web/public/spatial-flagships/Stillwater-light.glb");
const cli = resolve(here, "node_modules/@gltf-transform/cli/bin/cli.js");
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const raw = resolve(folder, "Stillwater.glb");
const document = await io.read(raw);
for (const material of document.getRoot().listMaterials()) {
  if (/leaves|shrub|fern|grass_medium/i.test(material.getName())) {
    material.setDoubleSided(true);
    if (material.getAlphaMode() === "BLEND") material.setAlphaMode("MASK").setAlphaCutoff(.34);
  } else if (!/linen/i.test(material.getName())) {
    material.setDoubleSided(false);
  }
}
let current = resolve(folder, "materials.glb");
await io.write(current, document);
for (const [step,args] of [
  ["dedup",[]], ["weld",[]], ["simplify",["--ratio",".45","--error",".002"]],
  ["tangents",[]], ["prune",[]], ["instance",[]], ["resize",["--width","256","--height","256"]],
  ["webp",["--quality","86"]], ["meshopt",["--level","medium"]],
]) {
  if (step === "meshopt") {
    const geometry = await io.read(current);
    repairTangents(geometry);
    current = resolve(folder, "tangent-repaired.glb");
    await io.write(current, geometry);
  }
  const dest = resolve(folder, step + ".glb");
  execFileSync(process.execPath,[cli,step,current,dest,...args],{stdio:"inherit"});
  current=dest;
}
const bytes=await readFile(current);
const validation=await validator.validateBytes(new Uint8Array(bytes),{uri:"Stillwater-light.glb",maxIssues:100});
if(validation.issues.numErrors) throw Error(JSON.stringify(validation.issues.messages.slice(0,4)));
const encodedLength=bytes.readUInt32LE(12);
const gltf=JSON.parse(bytes.subarray(20,20+encodedLength).toString("utf8"));
const images=gltf.images.reduce((total,image)=>total+gltf.bufferViews[image.bufferView].byteLength,0);
const geometry=gltf.bufferViews.reduce((total,v)=>total+(v.extensions?.EXT_meshopt_compression?.byteLength || 0),0);
const previous={bytes:18707860, images:194534, geometry:18457675};
const measurement={baseline:previous,closure:{bytes:bytes.length,images,geometry,
  rawBytes:(await stat(raw)).size,sha256:createHash("sha256").update(bytes).digest("hex")}};
await writeFile(resolve(folder,"transfer.json"),JSON.stringify(measurement,null,2)+"\n");
await writeFile(published+".tmp",bytes);
await rename(published+".tmp",published);
console.log(JSON.stringify(measurement));
