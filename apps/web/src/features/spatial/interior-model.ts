import * as THREE from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { ResidenceLayout } from "./residence-layout";

const lightFurniture = new Set([
  "potted_plant_02.glb", "dining_chair_02.glb", "modern_arm_chair_01.glb",
  "kitchen-joinery.glb", "clay-vanity.glb", "walnut-bed.glb", "fern-bed.glb",
]);

/** Original furnished geometry. The same scene supplies dollhouse and room panoramas. */
export function createInterior(layout: ResidenceLayout, enclosed = false, light = false, unit = "") {
  const root = new THREE.Group();
  root.position.set(-layout.width / 2, 0, -layout.depth / 2);
  const buckets = new Map<THREE.Material, THREE.BufferGeometry[]>(),
    materials = new Set<THREE.Material>(),
    geometries = new Set<THREE.BufferGeometry>();
  const mat = (color: number, roughness = 0.8, metalness = 0) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness });
    materials.add(m);
    return m;
  };
  const cream = mat(0xefe7d6),
    wall = mat(0xe9dfcc),
    oak = mat(0x967652),
    wood = mat(0x513e2e),
    bronze = mat(0x736348, 0.32, 0.65),
    stone = mat(0xc6b9a2),
    terracotta = mat(0xa76a4f),
    leaf = mat(0x53734a),
    black = mat(0x242724, 0.3, 0.3),
    rug = mat(0xbab09b),
    blue = mat(0x628b89, 0.15, 0.25);
  const library = "/spatial-flagships/library/";
  const textures = new Set<THREE.Texture>();
  let disposed = false;
  const loader = new THREE.TextureLoader();
  const finishes = [
    [oak, "oak_veneer_01"],
    [stone, "marble_01"],
    [rug, "fabric_pattern_05"],
  ] as const;
  const requests = finishes.flatMap(([surface, name]) => {
    surface.color.setHex(0xffffff);
    surface.normalScale.setScalar(0.55);
    return (
      [
        ["map", "Diffuse"],
        ["roughnessMap", "Rough"],
        ["normalMap", "nor_gl"],
      ] as const
    ).map(async ([slot, channel]) => {
      const texture = await loader.loadAsync(
        library + name + "-" + channel + ".webp",
      );
      if (disposed) {
        texture.dispose();
        return;
      }
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      if (slot === "map") texture.colorSpace = THREE.SRGBColorSpace;
      textures.add(texture);
      surface[slot] = texture;
      surface.needsUpdate = true;
    });
  });
  type Placement = { x: number; z: number; height: number; width?: number; angle?: number; elevation?: number };
  const furnitureLoader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  function furnish(file: string, placements: Placement[]) {
    const folder = light && lightFurniture.has(file) ? "light/" : "";
    requests.push(furnitureLoader.loadAsync(library + folder + file).then(({scene}) => {
      scene.traverse(node => {
        if (!(node instanceof THREE.Mesh)) return;
        node.castShadow = node.receiveShadow = true;
        if (disposed) node.geometry.dispose(); else geometries.add(node.geometry);
        for (const surface of Array.isArray(node.material) ? node.material : [node.material]) {
          for (const value of Object.values(surface)) {
            if (value instanceof THREE.Texture) {
              if (disposed) value.dispose(); else textures.add(value);
            }
          }
          if (disposed) surface.dispose(); else materials.add(surface);
        }
      });
      if (disposed) return;
      const bounds = new THREE.Box3().setFromObject(scene);
      const center = bounds.getCenter(new THREE.Vector3());
      for (const {x,z,height,width,angle=0,elevation=0.067} of placements) {
        const model = scene.clone(true);
        const pivot = new THREE.Group();
        model.position.sub(new THREE.Vector3(center.x,bounds.min.y,center.z));
        pivot.scale.setScalar(height / (bounds.max.y - bounds.min.y));
        if (width) pivot.scale.x = width / (bounds.max.x - bounds.min.x);
        pivot.rotation.y = angle;
        pivot.position.set(x,elevation,z);
        pivot.add(model); root.add(pivot);
      }
    }));
  }
  const tier = /^([AB])0[1-6]0[1-4]$/.test(unit) ? Number(unit[2]) : 0;
  const west = unit.startsWith("B");
  const living = layout.rooms.find(r => r.kind === "living")!;
  const kitchen = layout.rooms.find(r => r.kind === "kitchen")!;
  const tableX = kitchen.x + kitchen.w/2;
  furnish("velvet-sofa.glb", [{x:2.2,z:6.32,height:0.89}]);
  furnish("modern_arm_chair_01.glb", [{x:living.w-1.04,z:8.12,height:0.94,angle:-2.4}]);
  furnish("dining_chair_02.glb", [-0.72,0.72].flatMap(offset => [
    {x:tableX+offset,z:7.13,height:0.87,angle:Math.PI},
    {x:tableX+offset,z:8.91,height:0.87},
  ]));
  furnish("potted_plant_02.glb", [
    {x:living.w-0.48,z:5.88,height:1.32}, {x:0.6,z:8.94,height:0.9,angle:0.9},
    {x:layout.width-0.52,z:8.94,height:0.78}, {x:layout.width-1.2,z:layout.depth-0.52,height:1.41,angle:1.4},
  ]);
  // The two beds come from ARVESSA's fitted A0302 scene. Use family-specific
  // joinery in the primary bedroom and alternate it in secondary bedrooms.
  const bedrooms = layout.rooms.filter(room => room.kind === "bedroom");
  const primaryWalnut = tier ? (tier>=4)!==west : layout.family === "gallery" || layout.family === "terrace";
  for (const walnut of [false, true]) {
    const placements = bedrooms.flatMap((bedroom, index) => {
      if ((index % 2 === 0 ? primaryWalnut : !primaryWalnut) !== walnut) return [];
      return [{x: bedroom.x + bedroom.w/2, z: 1.77, height: walnut ? 1.65 : 1.42}];
    });
    if (placements.length) furnish(walnut ? "walnut-bed.glb" : "fern-bed.glb", placements);
  }
  furnish("modern_coffee_table_01.glb", [{x:2.3, z:7.78, height:.42}]);
  furnish("antique_ceramic_vase_01.glb", [
    {x:2.3, z:7.78, height:.22, elevation:.487},
    {x:tableX, z:8.05, height:.24, elevation:.866, angle:.7},
  ]);
  const bathrooms = layout.rooms.filter(room => room.kind === "bath");
  furnish("clay-vanity.glb", bathrooms.map(room => ({
    x: room.x + .74, z: room.z + .33, height: 1.53, elevation: .47,
  })));
  furnish("ceramic-wc.glb", bathrooms.map(room => ({
    x: room.x + .55, z: room.z + room.d - .53, height: .32, elevation: .13,
  })));
  furnish("kitchen-joinery.glb", [{
    x: tableX, z: 5.54, width: kitchen.w - .16, height: 2.77, elevation: .06,
  }]);
  furnish("appliance-column.glb", [{x: layout.width - .47, z: 6.43, height: 2.37}]);
  furnish("flax-curtain.glb", [
    {x: .55, z: 9.42, height: 2.68},
    {x: layout.width - .55, z: 9.42, height: 2.68, angle: Math.PI},
  ]);
  furnish("library-shelves.glb", [{x:.21, z:6.6, height:1.64, elevation:.5}]);
  furnish("reading-lamp.glb", bedrooms.flatMap(room => [-1,1].map(side => ({
    x: room.x + room.w / 2 + side * 1.3, z:.85, height:.48, elevation:.50,
  }))));
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xb8d7d3,
    roughness: 0.08,
    metalness: 0,
    envMapIntensity: 0.03,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  materials.add(glass);
  const emissive = mat(0xffe3b3);
  emissive.emissive.setHex(0xffd69b);
  emissive.emissiveIntensity = 0.45;
  const temp = new THREE.Object3D();
  const add = (
    g: THREE.BufferGeometry,
    m: THREE.Material,
    x: number,
    y: number,
    z: number,
    ry = 0,
    sx = 1,
    sy = 1,
    sz = 1,
  ) => {
    temp.position.set(x, y, z);
    temp.rotation.set(0, ry, 0);
    temp.scale.set(sx, sy, sz);
    temp.updateMatrix();
    const geo = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(
      temp.matrix,
    );
    // Apply material scale in floor-plan units after orienting each furniture part.
    if (m === oak || m === stone || m === rug) {
      const pos = geo.getAttribute("position"),
        norm = geo.getAttribute("normal"),
        uv = geo.getAttribute("uv");
      const repeat = m === rug ? 0.75 : 1.8;
      for (let i = 0; i < pos.count; i++) {
        const nx = Math.abs(norm.getX(i)),
          ny = Math.abs(norm.getY(i)),
          nz = Math.abs(norm.getZ(i));
        const u = nx > ny && nx > nz ? pos.getZ(i) : pos.getX(i);
        const v = ny >= nx && ny >= nz ? pos.getZ(i) : pos.getY(i);
        uv.setXY(i, u / repeat, v / repeat);
      }
    }
    g.dispose();
    const list = buckets.get(m) || [];
    list.push(geo);
    buckets.set(m, list);
  };
  const box = (
    w: number,
    h: number,
    d: number,
    m: THREE.Material,
    x: number,
    y: number,
    z: number,
    ry = 0,
  ) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z, ry);
  const round = (
    w: number,
    h: number,
    d: number,
    m: THREE.Material,
    x: number,
    y: number,
    z: number,
    r = 0.09,
  ) => add(new RoundedBoxGeometry(w, h, d, 2, r), m, x, y, z);
  const cyl = (
    r: number,
    h: number,
    m: THREE.Material,
    x: number,
    y: number,
    z: number,
  ) => add(new THREE.CylinderGeometry(r, r, h, 24), m, x, y, z);
  const ball = (
    x: number,
    y: number,
    z: number,
    m: THREE.Material,
    sx: number,
    sy = sx,
    sz = sx,
  ) => add(new THREE.SphereGeometry(1, 16, 10), m, x, y, z, 0, sx, sy, sz);
  const plant = (x: number, z: number, scale = 1) => {
    cyl(0.21 * scale, 0.5 * scale, stone, x, 0.25 * scale, z);
    cyl(0.025 * scale, 1.1 * scale, wood, x, 0.9 * scale, z);
    for (let i = 0; i < 8; i++) {
      const a = i * 2.4;
      ball(
        x + Math.cos(a) * 0.3 * scale,
        (0.8 + i * 0.09) * scale,
        z + Math.sin(a) * 0.3 * scale,
        leaf,
        0.24 * scale,
        0.1 * scale,
        0.4 * scale,
      );
    }
  };
  const chair = (x: number, z: number, angle = 0) => {
    round(0.55, 0.12, 0.55, terracotta, x, 0.47, z);
    box(0.55, 0.55, 0.1, terracotta, x, 0.78, z - 0.24);
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        box(
          0.045,
          0.42,
          0.045,
          bronze,
          x + a * 0.21,
          0.22,
          z + b * 0.21,
          angle,
        );
  };
  const doorWall = (x: number, z: number, length: number) => {
    const gap = 0.95,
      part = (length - gap) / 2;
    box(part, 2.8, 0.14, wall, x + part / 2, 1.4, z);
    box(part, 2.8, 0.14, wall, x + length - part / 2, 1.4, z);
    box(gap, 0.58, 0.14, wall, x + length / 2, 2.51, z);
    box(0.08, 2.22, 0.19, oak, x + part, 1.11, z);
    box(0.08, 2.22, 0.19, oak, x + part + gap, 1.11, z);
    box(gap, 0.08, 0.19, oak, x + length / 2, 2.2, z);
  };
  box(
    layout.width + 0.3,
    0.25,
    layout.depth + 0.3,
    stone,
    layout.width / 2,
    -0.15,
    layout.depth / 2,
  );
  // Crop each board at the perimeter and stagger adjacent rows, including the end grain.
  const board = 1.48;
  for (let row = 0; row < 40; row++) {
    for (let start = -(row % 3) * board / 3; start < layout.width; start += board) {
      const left = Math.max(0, start);
      const right = Math.min(layout.width, start + board);
      if (right-left > .01) box(right-left-.006, .025, .236, oak, (left+right)/2, .015, (row+.5)*.24);
    }
  }
  const terraceDepth = layout.depth - 9.6;
  const deckCentre = 9.6 + terraceDepth / 2;
  box(layout.width, 0.07, terraceDepth, oak, layout.width / 2, 0.02, deckCentre);
  for (let i = 0; i < Math.floor(layout.width / 0.15); i++)
    box(0.012, 0.01, terraceDepth, wood, i * 0.15, 0.06, deckCentre);
  box(2.4, 2.8, .18, wall, layout.width - 1.2, 1.4, 0);
  box(.18, 2.8, 4, wall, 0, 1.4, 2);
  if (enclosed) {
    box(.18, 2.8, 4.4, wall, 0, 1.4, 7.4);
    box(.18, .57, 1.2, wall, 0, 2.515, 4.6);
  }
  for (const z of [4.03, 5.17]) box(.22, 2.23, .055, oak, 0, 1.115, z);
  box(
    0.18,
    2.8,
    enclosed ? 9.6 : 4,
    wall,
    layout.width,
    1.4,
    enclosed ? 4.8 : 2,
  );
  if (enclosed) box(layout.width, 0.15, 9.6, cream, layout.width / 2, 2.9, 4.8);
  for (const r of layout.rooms) {
    const cx = r.x + r.w / 2,
      cz = r.z + r.d / 2;
    if (r.kind === "bedroom") {
      // A high ribbon window above the fitted headboard shares the opening on the plan.
      const opening = r.w - .96;
      box(r.w, 1.83, .18, wall, cx, .915, 0);
      box(r.w, .22, .18, wall, cx, 2.69, 0);
      for (const side of [-1,1]) {
        box(.48, .75, .18, wall, cx + side*(r.w-.48)/2, 2.205, 0);
        box(.043, .75, .08, bronze, cx + side*opening/2, 2.205, 0);
      }
      box(opening, .73, .022, glass, cx, 2.205, -.024);
      box(.035, .75, .075, bronze, cx, 2.205, 0);
      for (const y of [1.85,2.56]) box(opening, .035, .075, bronze, cx, y, 0);
      box(opening+.09, .045, .27, stone, cx, 1.83, .045);
      box(r.w-.28, 1.42, .048, oak, cx, .73, .11);
      for (let edge = r.x+.28; edge < r.x+r.w-.25; edge += .31)
        box(.008, 1.40, .012, wood, edge, .73, .139);
      if (r.x > 0) box(0.14, 2.8, 4, wall, r.x, 1.4, 2);
      doorWall(r.x, 4, r.w);
      round(2.4, 0.03, 2.9, rug, cx, 0.04, 2.4, 0.05);
      for (const side of [-1, 1]) {
        cyl(0.27, 0.45, wood, cx + side * 1.3, 0.27, 0.85);

      }
      box(0.6, 2.2, 1.5, oak, r.x + 0.38, 1.1, 2.7);
      box(0.035, 1.2, 0.035, bronze, r.x + 0.7, 1.2, 2.7);

    }
    if (r.kind === "bath") {
      const front = r.z + r.d;
      box(r.w, 0.04, r.d, stone, cx, 0.04, cz);
      if (r.z === 0 && r.d < 4) {
        box(0.14, 2.8, 0.5, wall, r.x, 1.4, r.z + 0.25);
        box(0.14, 2.8, 0.5, wall, r.x, 1.4, front - 0.25);
        box(0.14, 0.6, r.d - 1, wall, r.x, 2.5, cz);
        box(r.w, 2.8, 0.14, wall, cx, 1.4, front);
      } else {
        box(0.14, 2.8, r.d, wall, r.x, 1.4, cz);
        doorWall(r.x, front, r.w);
      }
      // Split large stone tiles with real recessed joints and a continuous shower channel.
      for (let z=r.z+.6; z<front; z+=.6) box(r.w-.02,.004,.008,wood,cx,.063,z);
      for (let x=r.x+.6; x<r.x+r.w; x+=.6) box(.008,.004,r.d-.02,wood,x,.063,cz);
      box(.65, .008, .04, bronze, r.x+1.83, .068, r.z+.21);
      box(0.035, 2.1, r.d - 0.2, glass, r.x + 1.35, 1.05, cz);
      cyl(0.025, 1.8, bronze, r.x + 2, 1.2, r.z + 0.2);
      ball(r.x + 2, 2.2, r.z + 0.4, bronze, 0.16, 0.025, 0.16);
    }
    if (r.kind === "living") {
      round(r.w - 1, 0.03, 3.25, rug, cx, 0.05, 7.35, 0.14);
      box(0.45, 0.45, 2.1, wood, 0.38, 0.35, 8.1);
      box(0.09, 0.9, 1.6, black, 0.19, 1.3, 8.1);

      cyl(0.035, 1.65, bronze, 4, 0.85, 5.6);
      ball(4, 1.8, 5.6, emissive, 0.25, 0.16, 0.25);
    }
    if (r.kind === "kitchen") {
      if (layout.family === "gallery") {
        // A flush oak slider leaves a clear walk from hall to dining bay.
        box(0.12, 2.75, 1.1, wall, r.x, 1.38, 5.75);
        box(0.12, 2.75, 1.95, wall, r.x, 1.38, 8.625);
        box(0.09, 2.2, 1.05, oak, r.x - 0.08, 1.1, 8.18);
        for (let rail = 0; rail < 6; rail++)
          box(0.045, 0.58, 0.075, bronze, r.x, 2.48, 6.4 + rail * 0.24);
        box(0.15, 0.08, 1.45, bronze, r.x, 2.2, 6.98);
      }
      round(2.4, 0.12, 1.1, wood, cx, 0.8, 8.05, 0.2);
      for (const side of [-1, 1]) {
        box(0.12, 0.74, 0.7, wood, cx + side * 0.85, 0.38, 8.05);

      }
      for (const side of [-1, 1]) {
        cyl(0.035, 1.1, bronze, cx + side * 0.55, 2.3, 8.05);
        ball(cx + side * 0.55, 1.7, 8.05, emissive, 0.2, 0.15, 0.2);
      }


    }
  }
  // Sliding glazing, curtains and an open-air loggia.
  for (let i = 0; i < Math.ceil(layout.width / 1.4); i++) {
    const x = Math.min(layout.width - 0.02, i * 1.4);
    box(0.045, 2.75, 0.07, bronze, x, 1.38, 9.6);
  }
  // One operable panel stacks to leave a real passage onto the loggia.
  const openingStart = 2.8, openingEnd = 4.2;
  box(openingStart, 2.65, .025, glass, openingStart/2, 1.4, 9.6);
  box(layout.width-openingEnd, 2.65, .025, glass, (layout.width+openingEnd)/2, 1.4, 9.6);
  box(1.4, 2.65, .025, glass, openingEnd+.7, 1.4, 9.54);
  box(.036, 2.65, .07, bronze, openingEnd+.025, 1.4, 9.54);
  box(layout.width, .028, .12, bronze, layout.width/2, .07, 9.6);
  box(layout.width, 0.06, 0.1, bronze, layout.width / 2, 2.76, 9.6);
  box(layout.width, 0.05, 0.08, bronze, layout.width / 2, 1.05, layout.depth - 0.05);
  box(layout.width, 0.9, 0.025, glass, layout.width / 2, 0.55, layout.depth - 0.05);
  for (let i = 0; i < Math.ceil(layout.width); i++)
    box(0.035, 1, 0.04, bronze, i, 0.54, layout.depth - 0.05);
  cyl(0.42, 0.06, stone, 2, 0.62, 10.5);
  cyl(0.06, 0.58, bronze, 2, 0.32, 10.5);
  chair(1.15, 10.5);
  chair(2.85, 10.5);

  if (layout.family === "terrace") {
    const end = layout.depth - 0.53;
    round(3.3, 0.4, 0.85, stone, layout.width * 0.53, 0.23, end);
    round(3.1, 0.14, 0.72, cream, layout.width * 0.53, 0.51, end);
    round(3.2, 0.49, 0.16, terracotta, layout.width * 0.53, 0.63, end + 0.31);
    for (const x of [1.2, layout.width - 1.2]) {
      box(1.75, 0.35, 0.68, stone, x, 0.23, end);
      for (let n = 0; n < 3; n++) plant(x - 0.54 + n * 0.51, end, 0.76 + n * 0.12);
    }
  }
  // Each scheme uses the same metric shell for its cutaway, orbit and camera.
  if (tier) {
    const fabrics=[0,0x8eae87,0xe0cfb1,0x57708d,0xbb8869,0x69605e,0xe4d9c8];
    const textile=mat(fabrics[tier]);
    rug.color.setHex(fabrics[tier]);
    const left=west ? layout.width-2.2 : 4.3;
    const z=deckCentre;
    if (tier===1) {
      round(1.85,.34,.56,stone,left,.24,z);
      for(const dx of [-.6,0,.6]) plant(left+dx,z,west?.8:1.04);
    } else if (tier===2) {
      round(1.65,.38,.68,oak,left,.25,z);
      round(1.66,.12,.68,textile,left,.5,z);
      cyl(.24,.5,wood,left+1.1,.31,z);
      cyl(.12,.024,cream,left+1.1,.57,z);
    } else if(tier===3){
      cyl(.5,.32,stone,left,.23,z);
      cyl(.49,.13,textile,left,.45,z);
      plant(left+.85,z,.83);
    } else if(tier===4) {
      for(const dx of [-.57,0,.57]){
        const h=1.05+dx*.46;
        box(.41,h,.41,stone,left+dx,h/2+.06,z);
        ball(left+dx,h+.27,z,dx===0?textile:bronze,.17,.22,.15);
      }
    } else if(tier===5) {
      box(1.48,.07,.5,wood,left,.81,z);
      for(const dx of [-.65,.65])box(.05,.72,.45,bronze,left+dx,.42,z);
      box(.52,.03,.29,black,left,.86,z);
      box(.52,.32,.025,black,left,1.02,z+.14);
      cyl(.22,.4,textile,left,.26,z-.5);
    } else {
      for(const dx of [-1,1]) for(const dz of [-.9,.9]) box(.055,2.42,.055,bronze,left+dx,1.25,z+dz);
      for(let i=-5;i<=5;i++)box(.1,.06,2.1,oak,left+i*.2,2.49,z);
      round(1.65,.4,.78,textile,left,.27,z);
    }
    // Composition differs by tower within each floor collection.
    if(west) {
      round(.65,.46,.65,textile,3.9,.31,8.96);
      plant(4.6,8.9,.8);
    } else {
      cyl(.25,.48,bronze,living.w-1.94,.3,8.8);
      cyl(.33,.055,stone,living.w-1.94,.56,8.8);
    }
  }
  // Surroundings appear through the real glazing in panorama mode.
  if (enclosed) {
    blue.envMapIntensity = 0.08;
    box(180, 0.1, 180, blue, layout.width / 2, -2, 60);
    box(160, 0.5, 8, stone, layout.width / 2, -1.6, 28);
    const foliage = new THREE.MeshLambertMaterial({side:THREE.DoubleSide, alphaTest:.41});
    materials.add(foliage);
    requests.push(loader.loadAsync("/spatial-flagships/canopy-atlas.webp").then(texture => {
      if (disposed) { texture.dispose(); return; }
      texture.colorSpace = THREE.SRGBColorSpace;
      foliage.map = texture;
      textures.add(texture);
      foliage.needsUpdate = true;
    }));
    // Three crossed crowns from the same CC0 tree scan. Keep their roots below eye level.
    for (const bank of [-1,1]) for (let i=0; i<27; i++) {
      const seed = 2.39996*i+bank, size = 3.7 + (1+Math.sin(seed))*1.3;
      const x = (i-13)*3.81, z = bank<0 ? -14-3*Math.cos(seed) : 24+3*Math.sin(seed);
      for (let view=0; view<2; view++) {
        const card = new THREE.PlaneGeometry(size, size);
        const uv = card.getAttribute("uv");
        for (let j=0;j<uv.count;j++) uv.setXY(j,(view+uv.getX(j))/3,((i%2)+uv.getY(j))/2);
        add(card,foliage,x,size/2-1.85,z,seed+view*Math.PI/2);
      }
    }
  }
  const ready = Promise.all(requests);
  const pickers: THREE.Mesh[] = [];
  for (const r of layout.rooms) {
    const g = new THREE.PlaneGeometry(r.w - 0.1, r.d - 0.1);
    geometries.add(g);
    const m = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    materials.add(m);
    const mesh = new THREE.Mesh(g, m);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(r.x + r.w / 2, 0.1, r.z + r.d / 2);
    mesh.userData.roomId = r.id;
    root.add(mesh);
    pickers.push(mesh);
  }
  for (const [m, list] of buckets) {
    const g = mergeGeometries(list, false);
    list.forEach((g) => g.dispose());
    if (g) {
      geometries.add(g);
      const mesh = new THREE.Mesh(g, m);
      mesh.castShadow = m !== glass;
      mesh.receiveShadow = true;
      root.add(mesh);
    }
  }
  return {
    root,
    pickers,
    ready,
    dispose() {
      disposed = true;
      textures.forEach((texture) => texture.dispose());
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
