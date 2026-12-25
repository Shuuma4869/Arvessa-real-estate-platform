import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, meshopt, prune, simplify, textureCompress, weld } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import validator from "gltf-validator";

const root = new URL("../../", import.meta.url);
const folder = new URL(".cache/spatial/premium-93329f9/exterior/", root);
const light = process.argv.includes("--light");
const target = new URL(`apps/web/public/spatial-flagships/estuary-details${light ? "-light" : ""}.glb`, root);
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder,
});
const doc = await io.read(fileURLToPath(new URL(light ? "estuary-light-raw.glb" : "estuary-details.glb", folder)));
for (const mat of doc.getRoot().listMaterials()) {
  if (/scanned cutout/i.test(mat.getName()))
    mat.setDoubleSided(true).setAlphaMode("MASK").setAlphaCutoff(.38);
}
for (const texture of doc.getRoot().listTextures()) {
  if (texture.getName().includes("canopy-atlas")) {
    const atlas = sharp(fileURLToPath(new URL("canopies/canopy-atlas.png", folder)));
    if (light) atlas.resize(432, 288);
    texture.setImage(await atlas.png().toBuffer()).setMimeType("image/png");
  }
}
await doc.transform(weld(), dedup(), simplify({simplifier:MeshoptSimplifier,ratio:light ? .13 : .78,error:light ? .008 : .001}),
  prune(), textureCompress({encoder:sharp,targetFormat:"webp",quality:78}),
  meshopt({encoder:MeshoptEncoder,level:"medium"}));
const bytes = await io.writeBinary(doc);
const report = await validator.validateBytes(bytes, {maxIssues:30});
if (report.issues.numErrors) throw Error(JSON.stringify(report.issues.messages));
await writeFile(target,bytes);
const source = await readFile(new URL(light ? "estuary-light-raw.glb" : "estuary-details.glb", folder));
console.log(JSON.stringify({raw:source.length,published:bytes.length,validationErrors:report.issues.numErrors}));
