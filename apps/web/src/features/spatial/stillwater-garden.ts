import { createScannedCanopies, type CanopySite } from "./scanned-canopies";

// Coordinates in the Stillwater GLB's native metres. The scanned jacarandas
// in the foreground stay in 3D. Batch the perimeter in the distant canopy LOD.
export function stillwaterGarden(invalidate: () => void, layered = false) {
  const sites: CanopySite[] = [];
  const plant = (x: number, z: number, size: number) => {
    const seed = sites.length;
    sites.push({
      x,
      z,
      scale: size * (1 + 0.16 * Math.cos(seed * 1.73)),
      seed,
    });
  };
  for (let i = 0; i < 14; i++) {
    const z = -24 + i * 3.85;
    plant(-34 + Math.sin(i * 2.2), z, 1.45);
    plant(33 + Math.cos(i * 1.7), z, 1.24);
    plant(-39 + Math.cos(i * 2), z - 2, 1.68);
  }
  for (let i = 0; i < 19; i++) {
    const x = -35 + i * 3.7;
    plant(x, -23 + Math.cos(i * 1.6), 1.58);
    plant(x - 1, -28 + Math.sin(i), 2.02);
  }
  for (const x of [-30, -25, -19, -13, -8, -3, 3, 8, 13, 19, 24, 30]) {
    plant(x, 28.55, 0.65);
    plant(x + 0.85, 29.05, 0.39);
  }
  if (layered) {
    // Behind the existing boundary, leave the promenade and pool clear.
    // Distant vegetation shares the same atlas and draw call as the perimeter.
    for (let i = 0; i < 54; i++) {
      const z = -30 + i * 1.04;
      const side = i % 2 ? -1 : 1;
      plant(side * (37.8 + 2.7 * Math.sin(i * 1.13)), z, 1.21 + .65 * Math.cos(i * 1.3) ** 2);
      plant(side * (33 + .8 * Math.sin(i * 2.8)), z, .42 + .36 * Math.sin(i) ** 2);
    }
    for (let i = 0; i < 36; i++) {
      plant(-36 + i * 2.05, -30 + 1.9 * Math.sin(i), 1.85 + .65 * Math.sin(i * 3.7));
    }
    // Offset the two rows so their crowns read separately between the towers.
    for (let i = 0; i < 26; i++) {
      const x = -34 + i * 2.73;
      plant(x, -26.6 + Math.sin(i * 1.41), 1.07 + .74 * Math.sin(i * 2.7) ** 2);
    }
    for (let i = 0; i < 48; i++) {
      plant(-30 + i * 1.27, 28.8 + Math.sin(i) * .38, .24 + .12 * Math.cos(i * .71));
    }
  }
  const garden = createScannedCanopies(sites, invalidate);
  garden.mesh.material.emissiveMap = garden.mesh.material.map;
  garden.mesh.material.emissive.setHex(0x827c67);
  return garden;
}
