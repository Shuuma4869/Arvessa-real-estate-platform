import * as THREE from "three";

/** Structural additions to the conceptual districts, measured in scene metres. */
export function createDistrictCraft(
  projectId: string,
  material: {
    oak: THREE.Material;
    stone: THREE.Material;
    bronze: THREE.Material;
    edge: THREE.Material;
  },
  add: (
    g: THREE.BufferGeometry,
    m: THREE.Material,
    x: number,
    y: number,
    z: number,
    ry?: number,
  ) => void,
) {
  const { oak, stone, bronze, edge } = material;
  function beam(
    a: THREE.Vector3,
    b: THREE.Vector3,
    width: number,
    depth: number,
    m: THREE.Material,
  ) {
    const delta = b.clone().sub(a);
    const middle = a.clone().lerp(b, 0.5);
    const geo = new THREE.BoxGeometry(width, delta.length(), depth);
    geo.applyQuaternion(
      new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        delta.normalize(),
      ),
    );
    add(geo, m, middle.x, middle.y, middle.z);
  }
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  function cedarHall(x: number, y: number, z: number) {
    // A folded roof drains into a central valley; the diagonal braces and
    // columns line up with each pair of rafters. Both ends remain open.
    for (const side of [-1, 1]) {
      const center = x + side * 4.25;
      const roof = new THREE.BoxGeometry(8.78, 0.22, 7.7);
      roof.rotateZ(side * 0.23);
      add(roof, oak, center, y + 3.58, z);
      for (let row = 0; row < 5; row++) {
        const dz = z - 3.35 + row * 1.67;
        beam(
          v(x, y + 2.41, dz),
          v(x + side * 8.37, y + 4.41, dz),
          0.17,
          0.15,
          oak,
        );
        beam(
          v(x + side * 5.78, y, dz),
          v(x + side * 5.78, y + 3.81, dz),
          0.18,
          0.19,
          bronze,
        );
        beam(
          v(x + side * 5.78, y + 2.67, dz),
          v(x + side * 7.37, y + 4.15, dz),
          0.12,
          0.12,
          oak,
        );
      }
    }
    add(new THREE.BoxGeometry(0.21, 0.14, 7.92), bronze, x, y + 2.57, z);
  }
  function cedarBalcony(x: number, y: number, z: number, floor: number) {
    // A projecting timber reading bay moves between alternate sides.
    const cx = x + (floor % 2 === 0 ? -4.3 : 4.3);
    for (const dx of [-2.1, 2.1]) {
      beam(
        v(cx + dx, y + 0.21, z + 7.65),
        v(cx + dx, y + 2.76, z + 8.88),
        0.16,
        0.2,
        oak,
      );
      add(
        new THREE.BoxGeometry(0.13, 2.44, 0.13),
        bronze,
        cx + dx,
        y + 1.43,
        z + 7.63,
      );
    }
    for (let i = 0; i < 11; i++)
      add(
        new THREE.BoxGeometry(0.15, 0.17, 2.42),
        oak,
        cx - 2.15 + i * 0.43,
        y + 2.78,
        z + 7.91,
      );
    add(
      new THREE.BoxGeometry(4.52, 0.24, 0.16),
      bronze,
      cx,
      y + 2.73,
      z + 8.94,
    );
  }
  function horizonLanai(x: number, y: number, z: number, floor: number) {
    // Crescent-shaped return, formed from body thickness, a rounded nose and a
    // recessed drip. The outer glass follows the same curved rail centreline.
    const side = floor % 2 === 0 ? -1 : 1;
    const cx = x + side * 4.75,
      cz = z + 7.35;
    const ring = new THREE.Shape();
    ring.moveTo(-4.33, 0);
    ring.bezierCurveTo(-4.12, 1.31, -2.0, 2.22, 0.15, 2.28);
    ring.bezierCurveTo(2.61, 2.34, 4.21, 1.45, 4.33, 0);
    ring.lineTo(-4.33, 0);
    const floorPlate = new THREE.ExtrudeGeometry(ring, {
      depth: 0.22,
      bevelEnabled: true,
      bevelSize: 0.05,
      bevelThickness: 0.035,
      bevelSegments: 2,
      curveSegments: 12,
    });
    floorPlate.rotateX(Math.PI / 2);
    add(floorPlate, stone, cx, y + 0.21, cz);
    const curve = ring.getPoints(12).slice(0, -2);
    const railPoints = curve.map((p) => v(cx + p.x, y + 1.25, cz + p.y));
    const rail = new THREE.CatmullRomCurve3(railPoints);
    add(new THREE.TubeGeometry(rail, 28, 0.034, 6, false), bronze, 0, 0, 0);
    for (let i = 0; i < 11; i++) {
      const pos = rail.getPoint(i / 10);
      add(
        new THREE.CylinderGeometry(0.027, 0.032, 1.02, 6),
        bronze,
        pos.x,
        y + 0.74,
        pos.z,
      );
    }
    const skirtPositions: number[] = [],
      indices: number[] = [];
    for (let i = 0; i <= 24; i++) {
      const p = rail.getPoint(i / 24);
      skirtPositions.push(p.x, y + 0.21, p.z, p.x, y + 0.97, p.z);
      if (i < 24)
        indices.push(
          2 * i,
          2 * i + 1,
          2 * i + 2,
          2 * i + 2,
          2 * i + 1,
          2 * i + 3,
        );
    }
    const screen = new THREE.BufferGeometry();
    screen.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(skirtPositions, 3),
    );
    screen.setIndex(indices);
    screen.computeVertexNormals();
    // Continuous white enamel rail screen is open at the top for the view.
    const uv = new Float32Array((skirtPositions.length / 3) * 2);
    screen.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    add(screen, edge, 0, 0, 0);
  }
  function horizonCrown(x: number, y: number, z: number) {
    // A low undulating waterfront canopy spans the sea-facing roof terrace.
    for (let i = 0; i < 26; i++) {
      const dx = -8.2 + i * 0.655;
      const lift = 0.65 + 1.18 * ((dx + 8.2) / 16.4) ** 1.65;
      const profile = new THREE.CatmullRomCurve3([
        v(x + dx, y + 2.15, z - 0.5),
        v(x + dx, y + 2.55 + lift * 0.26, z + 1.7),
        v(x + dx, y + 2.34 + lift, z + 4.1),
        v(x + dx, y + 1.94 + lift, z + 6.91),
      ]);
      add(new THREE.TubeGeometry(profile, 10, 0.098, 7, false), edge, 0, 0, 0);
    }
    for (const dx of [-7.65, -0.3, 7.55]) {
      const lift = 0.65 + 1.18 * ((dx + 8.2) / 16.4) ** 1.65;
      beam(
        v(x + dx, y + 0.36, z + 5.4),
        v(x + dx, y + 2.06 + lift, z + 6.8),
        0.14,
        0.15,
        bronze,
      );
      beam(
        v(x + dx, y + 0.36, z - 0.7),
        v(x + dx, y + 2.15, z - 0.5),
        0.16,
        0.15,
        bronze,
      );
    }
  }
  return {
    balcony: projectId === "cedar" ? cedarBalcony : horizonLanai,
    roof: projectId === "cedar" ? cedarHall : horizonCrown,
  };
}

/** Meter-scale UVs on scanned wood and stone keep texel size independent of beam length. */
export function metricDistrictUV(geometry: THREE.BufferGeometry) {
  const positions = geometry.getAttribute("position"),
    normals = geometry.getAttribute("normal");
  const mapped = new Float32Array(positions.count * 2);
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i),
      y = positions.getY(i),
      z = positions.getZ(i);
    const nx = Math.abs(normals.getX(i)),
      ny = Math.abs(normals.getY(i)),
      nz = Math.abs(normals.getZ(i));
    mapped[i * 2] = (nx > ny && nx > nz ? z : x) / 1.83;
    mapped[i * 2 + 1] = (ny > nx && ny > nz ? z : y) / 1.83;
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(mapped, 2));
}
