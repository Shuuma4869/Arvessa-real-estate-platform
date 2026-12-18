import * as THREE from "three";
import { GroundedSkybox } from "three/addons/objects/GroundedSkybox.js";

/** Architectural display table and bronze rail in model coordinates. */
export function modelStudio(interior: boolean) {
  const group = new THREE.Group();
  const factor = interior ? 0.22 : 1;
  group.position.set(
    interior ? 5.1 : 0,
    interior ? -0.31 : -1.05,
    interior ? 5.2 : 0,
  );
  group.scale.setScalar(factor);
  const slate = new THREE.MeshStandardMaterial({
    color: 0x292d2c,
    roughness: 0.63,
    metalness: 0.12,
  });
  const bronze = new THREE.MeshStandardMaterial({
    color: 0x9b7750,
    roughness: 0.34,
    metalness: 0.78,
  });
  const limestone = new THREE.MeshStandardMaterial({
    color: 0x999786,
    roughness: 0.86,
  });
  const width = interior ? 55 : 80,
    depth = interior ? 56 : 64;
  function slab(
    width: number,
    height: number,
    depth: number,
    y: number,
    material: THREE.Material,
  ) {
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      material,
    );
    slab.position.y = y;
    slab.receiveShadow = true;
    group.add(slab);
  }
  slab(width, 0.75, depth, -0.39, limestone);
  slab(width - 0.8, 0.13, depth - 0.8, -0.82, bronze);
  slab(width - 1.2, 2.4, depth - 1.2, -2.08, slate);
  // The recessed pedestal sits below the two visible stone and bronze reveals.
  slab(width * 0.76, 26, depth * 0.7, -16.29, slate);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(440, 440),
    new THREE.ShadowMaterial({ opacity: 0.24, depthWrite: false }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -29.28;
  floor.receiveShadow = true;
  group.add(floor);
  return group;
}

/** Project a photographed room onto the floor around the scale model. */
export function galleryRoom(environment: THREE.DataTexture, interior: boolean) {
  const scale = interior ? 0.22 : 1;
  const height = 67 * scale;
  const room = new GroundedSkybox(environment, height, 300 * scale, 40);
  room.position.set(interior ? 5.1 : 0, height - 29.4 * scale + (interior ? -0.31 : -1.05), interior ? 5.2 : 0);
  room.rotation.y = -1.06;
  room.material.color.setScalar(0.45);
  room.material.fog = false;
  room.renderOrder = -1;
  return room;
}

/** Bake the displayed assembly's overhead silhouette once. The padded receiver
 * samples neighboring texels to soften the footprint on the presentation table. */
export function contactFootprint(
  renderer: THREE.WebGLRenderer,
  root: THREE.Object3D,
  bounds: THREE.Box3,
  planeY: number,
  interior: boolean,
) {
  const size = bounds.getSize(new THREE.Vector3()),
    center = bounds.getCenter(new THREE.Vector3());
  const span = Math.max(size.x, size.z) * (interior ? 1.32 : 1.18);
  const top = bounds.max.y + 2;
  const camera = new THREE.OrthographicCamera(
    -span / 2,
    span / 2,
    span / 2,
    -span / 2,
    0.1,
    size.y + 10,
  );
  camera.position.set(center.x, top, center.z);
  camera.up.set(0, 0, -1);
  camera.lookAt(center.x, planeY, center.z);
  const target = new THREE.WebGLRenderTarget(256, 256, { depthBuffer: true });
  const mask = new THREE.MeshBasicMaterial({
    color: 0x000000,
    side: THREE.DoubleSide,
  });
  // Render the actual model on a temporary scene, preserving its transforms.
  const parent = root.parent;
  const scene = new THREE.Scene();
  scene.overrideMaterial = mask;
  scene.background = new THREE.Color(0xffffff);
  scene.add(root);
  const previous = renderer.getRenderTarget();
  try {
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
  } finally {
    renderer.setRenderTarget(previous);
    scene.remove(root);
    parent?.add(root);
    mask.dispose();
  }
  const material = new THREE.ShaderMaterial({
    uniforms: {
      maskMap: { value: target.texture },
      spread: { value: interior ? 0.007 : 0.009 },
    },
    vertexShader: `varying vec2 vUV; void main(){vUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform sampler2D maskMap;uniform float spread;varying vec2 vUV;
      void main(){float coverage=0.;for(int i=-2;i<=2;i++){for(int j=-2;j<=2;j++){
        vec2 o=vec2(float(i),float(j));coverage+=(1.-texture2D(maskMap,vUV+o*spread).r)*(3.-abs(o.x))*(3.-abs(o.y));}}
        gl_FragColor=vec4(.018,.014,.012,.49*coverage/81.);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(span, span), material);
  plane.rotation.x = -Math.PI / 2;
  plane.position.set(center.x, planeY, center.z);
  return { plane, target };
}

/** Capture the two tall studio windows together with the licensed daylight HDRI. */
export function studioReflections(
  generator: THREE.PMREMGenerator,
  sky: THREE.DataTexture,
  size: number,
) {
  const env = new THREE.Scene();
  sky.mapping = THREE.EquirectangularReflectionMapping;
  env.background = sky;
  env.backgroundIntensity = 0.52;
  const panel = new THREE.PlaneGeometry(1, 1);
  const daylight = new THREE.MeshBasicMaterial({
    color: new THREE.Color(3.5, 3.8, 4.1),
    side: THREE.DoubleSide,
  });
  const warm = new THREE.MeshBasicMaterial({
    color: new THREE.Color(3.2, 2.5, 1.8),
    side: THREE.DoubleSide,
  });
  for (const [x, z, width, material] of [
    [-6, 3, 1.8, daylight],
    [-6, 5, 1.2, daylight],
    [5, -5, 3, warm],
  ] as const) {
    const source = new THREE.Mesh(panel, material);
    source.position.set(x, 2, z);
    source.scale.set(width, 6, 1);
    source.lookAt(0, 1, 0);
    env.add(source);
  }
  try {
    return generator.fromScene(env, 0.015, 0.1, 80, { size });
  } finally {
    panel.dispose();
    daylight.dispose();
    warm.dispose();
  }
}
