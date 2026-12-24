import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

export type EstuaryAnchor = { id: string; tower: string; floor: number; blender: [number, number, number]; size: [number, number, number] };
export async function fetchEstuaryDetailBytes(light: boolean, signal: AbortSignal) {
  const file = light ? "estuary-details-light.glb" : "estuary-details.glb";
  const res = await fetch("/spatial-flagships/" + file, { signal });
  if (!res.ok) throw Error("Estuary Court: " + res.status);
  return res.arrayBuffer();
}

export async function parseEstuaryDetails(bytes: ArrayBuffer) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  return { scene: (await loader.parseAsync(bytes, "/spatial-flagships/")).scene, bytes: bytes.byteLength };
}

export async function readEstuaryDetails(light: boolean, signal: AbortSignal) {
  return parseEstuaryDetails(await fetchEstuaryDetailBytes(light, signal));
}

export function disposeEstuary(root: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>(), maps = new Set<THREE.Texture>();
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    geometries.add(o.geometry);
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      materials.add(m);
      for (const v of Object.values(m)) if (v instanceof THREE.Texture) maps.add(v);
    }
  });
  geometries.forEach(g => g.dispose());
  materials.forEach(m => m.dispose());
  maps.forEach(t => t.dispose());
}

export async function readEstuaryDistrict(signal: AbortSignal) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [geometry, inventory] = await Promise.all([
    fetch("/spatial-flagships/Stillwater-light.glb", { signal }),
    fetch("/spatial-flagships/stillwater-interaction.json", { signal }),
  ]);
  if (!geometry.ok || !inventory.ok) throw Error("Không tải được mô hình hoặc tọa độ căn.");
  const [bytes, anchors] = await Promise.all([geometry.arrayBuffer(), inventory.json() as Promise<EstuaryAnchor[]>]);
  if (anchors.length !== 48 || new Set(anchors.map(a => a.id)).size !== 48) throw Error("Tọa độ căn chưa đầy đủ.");
  const gltf = await loader.parseAsync(bytes, "/spatial-flagships/");
  try {
    const details = await readEstuaryDetails(true, signal);
    gltf.scene.add(details.scene);
    gltf.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      o.castShadow = true;
      o.receiveShadow = true;
      for (const m of mats) {
        if (!(m instanceof THREE.MeshPhysicalMaterial) || !m.transmission) continue;
        o.castShadow = false;
        const water = /water/i.test(m.name);
        m.transmission = 0; m.transparent = true; m.depthWrite = false;
        m.opacity = water ? .7 : .29; m.roughness = water ? .12 : .16; m.metalness = water ? .52 : .45;
        m.color.setHex(water ? 0x32605b : 0x79918a);
      }
    });
    return { root: gltf.scene, anchors, bytes: bytes.byteLength + details.bytes };
  } catch (error) {
    disposeEstuary(gltf.scene);
    throw error;
  }
}
