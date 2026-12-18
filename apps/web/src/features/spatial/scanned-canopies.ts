import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export type CanopySite = { x: number; z: number; scale: number; seed: number };

export function createScannedCanopies(sites: CanopySite[], invalidate: () => void) {
  const parts: THREE.BufferGeometry[] = [];
  const turn = new THREE.Matrix4();
  const origin = new THREE.Vector3();
  const series = ["tree_small_02", "island_tree_02"];
  for (const { x, z, scale, seed } of sites) {
    const species = seed % series.length;
    const size = (species ? 4.55 : 5.15) * scale;
    const heading = seed * 2.39996;
    for (let view = 0; view < 3; view++) {
      const card = new THREE.PlaneGeometry(size, size);
      const uv = card.getAttribute("uv");
      for (let i = 0; i < uv.count; i++)
        uv.setXY(i, (view + uv.getX(i)) / 3, (1 - species + uv.getY(i)) / 2);
      if (view === 2) card.rotateX(-Math.PI / 2);
      turn.makeRotationY(heading + (view === 1 ? Math.PI / 2 : 0));
      origin.set(x, size * (view === 2 ? 0.62 : 0.48) - 0.1, z);
      card.applyMatrix4(turn.setPosition(origin));
      parts.push(card);
    }
  }
  const geometry = mergeGeometries(parts, false);
  parts.forEach((part) => part.dispose());
  const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({
    side: THREE.DoubleSide, alphaTest: 0.39, color: 0xe4e8d3,
  }));
  mesh.name = "Poly Haven / plant survey";
  mesh.userData.canopy = true;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.visible = false;
  let disposed = false;
  const texture = new THREE.TextureLoader().load("/spatial-flagships/canopy-atlas.webp", () => {
    if (disposed) return;
    mesh.visible = true;
    invalidate();
  });
  texture.colorSpace = THREE.SRGBColorSpace;
  mesh.material.map = texture;
  return { mesh, dispose() {
    disposed = true;
    texture.dispose();
    mesh.geometry.dispose();
    mesh.material.dispose();
  } };
}
