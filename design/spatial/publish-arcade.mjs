/** Combine both detail generations so the production viewer keeps the same two requests.
 * Recover the c182217 originals through Git rather than merging a previous output again.
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import {
  dedup,
  mergeDocuments,
  meshopt,
  prune,
  simplify,
  textureCompress,
  unpartition,
  weld,
} from "@gltf-transform/functions";
import {
  MeshoptDecoder,
  MeshoptEncoder,
  MeshoptSimplifier,
} from "meshoptimizer";
import sharp from "sharp";
import validator from "gltf-validator";
const root = fileURLToPath(new URL("../../", import.meta.url));
const out = path.join(root, ".cache/spatial/architectural-c182217/exterior");
const dir = "apps/web/public/spatial-flagships";
const light = process.argv.includes("--light");
const target = "estuary-details" + (light ? "-light" : "") + ".glb";
const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
const baseline = execFileSync(
  "git",
  ["show", "c182217:" + dir + "/" + target],
  { cwd: root, maxBuffer: 8e6 },
);
await Promise.all([
  MeshoptDecoder.ready,
  MeshoptEncoder.ready,
  MeshoptSimplifier.ready,
]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    "meshopt.encoder": MeshoptEncoder,
    "meshopt.decoder": MeshoptDecoder,
  });
const doc = await io.readBinary(baseline);
const addition = await io.read(
  path.join(out, light ? "arcade-light-raw.glb" : "arcade-raw.glb"),
);
for (const m of addition.getRoot().listMaterials()) {
  if (m.getName().includes("punched light"))
    m.setAlphaMode("MASK").setAlphaCutoff(0.43).setDoubleSided(true);
}
await addition.transform(
  weld(),
  simplify({
    simplifier: MeshoptSimplifier,
    ratio: light ? 0.31 : 0.63,
    error: light ? 0.003 : 0.0007,
  }),
  dedup(),
  textureCompress({
    encoder: sharp,
    targetFormat: "webp",
    quality: light ? 74 : 82,
  }),
);
const map = mergeDocuments(doc, addition);
const oldScene =
  doc.getRoot().getDefaultScene() || doc.getRoot().listScenes()[0];
const imported = map.get(addition.getRoot().listScenes()[0]);
for (const child of imported.listChildren()) oldScene.addChild(child);
imported.dispose();
await doc.transform(
  unpartition(),
  dedup(),
  prune(),
  meshopt({ encoder: MeshoptEncoder, level: "medium" }),
);
const bytes = await io.writeBinary(doc);
const validated = await validator.validateBytes(bytes, { maxIssues: 16 });
if (validated.issues.numErrors) throw Error(JSON.stringify(validated.issues));
await writeFile(path.join(root, dir, target), bytes);
const baseFile = light ? "Stillwater-light.glb" : "Stillwater.glb";
const primary = await readFile(path.join(root, dir, baseFile));
const record = {
  tier: light ? "light" : "high",
  file: target,
  previousBytes: baseline.length,
  bytes: bytes.length,
  combinedBytes: primary.length + bytes.length,
  sha256: digest(bytes),
  sourceSHA256: digest(await readFile(path.join(out, "Stillwater.blend"))),
  validation: validated.issues,
};
await writeFile(
  path.join(out, light ? "light.json" : "high.json"),
  JSON.stringify(record, null, 2),
);
console.log(JSON.stringify(record));
