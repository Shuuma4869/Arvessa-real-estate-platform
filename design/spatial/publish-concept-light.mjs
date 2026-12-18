/** Derive the light furniture texture set without simplifying silhouettes or removing rooms. */
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { fileURLToPath } from "node:url";
import { mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { MeshoptEncoder } from "meshoptimizer";
import { EXTMeshoptCompression } from "@gltf-transform/extensions";

const library = new URL("../../apps/web/public/spatial-flagships/library/", import.meta.url);
const out = new URL("light/", library);
await mkdir(out, {recursive:true});
const names = ["potted_plant_02", "dining_chair_02", "modern_arm_chair_01", "kitchen-joinery", "clay-vanity", "walnut-bed", "fern-bed"];
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({"meshopt.encoder":MeshoptEncoder});
const records = [];
for (const name of names) {
  const doc = await io.read(fileURLToPath(new URL(name+".glb",library)));
  for (const texture of doc.getRoot().listTextures()) {
    const bytes = texture.getImage();
    if (!bytes) continue;
    const image = await sharp(bytes).resize({width:256,height:256,fit:"inside",withoutEnlargement:true})
      .webp({quality:82,alphaQuality:96}).toBuffer();
    texture.setImage(image).setMimeType("image/webp");
  }
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.FILTER});
  const model = await io.writeBinary(doc);
  await writeFile(new URL(name+".glb",out),model);
  records.push({name,bytes:model.length,sha256:createHash("sha256").update(model).digest("hex")});
}
await writeFile(new URL("concept-light.json",import.meta.url),JSON.stringify(records,null,2)+"\n");
