import * as THREE from "three";

// Keep the original world coordinates and pick volumes. Furniture, planting and
// trim can cost more than the towers themselves on a software rasterizer.
const structure =
  /marble_01|pool ceramic|water \/|grass_ground|bronze aluminium|architectural plaster|balcony laminated|architectural glazing|limestone|asphalt|planted humus|terracotta|parapet bronze|linen solar/i;

export function orbitDetail(root: THREE.Group) {
  const shell = new THREE.Group();
  const finishes = new Map<
    THREE.MeshStandardMaterial,
    THREE.MeshLambertMaterial
  >();
  root.updateWorldMatrix(true, true);
  root.traverseVisible((mesh) => {
    if (!(mesh instanceof THREE.Mesh) || mesh instanceof THREE.InstancedMesh)
      return;
    const source = mesh.material;
    if (
      !(source instanceof THREE.MeshStandardMaterial) ||
      !structure.test(source.name)
    )
      return;
    let finish = finishes.get(source);
    if (!finish) {
      finish = new THREE.MeshLambertMaterial({
        color: source.color,
        map: source.map,
        side: source.side,
        transparent: source.transparent,
        opacity: source.opacity,
        depthWrite: source.depthWrite,
      });
      finishes.set(source, finish);
    }
    const part = new THREE.Mesh(mesh.geometry, finish);
    part.matrixAutoUpdate = false;
    part.matrix.copy(mesh.matrixWorld);
    shell.add(part);
  });
  shell.visible = false;
  return {
    shell,
    // Geometry and maps still belong to the full model.
    dispose() {
      shell.removeFromParent();
      finishes.forEach((finish) => finish.dispose());
    },
  };
}
