import * as THREE from "three";
import type { OrbitControls } from "three/addons/controls/OrbitControls.js";

export type SavedOrbit = {
  key: string;
  eye: THREE.Vector3;
  aim: THREE.Vector3;
};

export type ShowroomJourney = {
  entering: boolean;
  cinema?: boolean;
  describe?:(id:string)=>string;
  portal?: boolean;
  onShell?: (ready: boolean) => void;
  bridge?: {
    model?: THREE.Group;
    shell?: THREE.Group;
    project?: (pose?: import("./glazing-approach").WindowPose) => void;
  };
  onReady?: () => void;
  tower?: string;
  floor?: string;
  onFocus?: () => void;
  returning?: boolean;
  returned?: () => void;
  arrive: () => void;
  tour: (room: string) => void;
  memory: Partial<Record<"Stillwater" | "A0302", SavedOrbit>>;
};

// Stillwater and A0302 are independent GLBs. The section is in tower world
// coordinates. Match the descending shot in apartment space at the cut.
export const apartmentTarget = new THREE.Vector3(5.12, 0.3, 5.22);
export const apartmentEye = new THREE.Vector3(8.2, 13.5, 10.4);
export const apartmentFov = (aspect: number) =>
  THREE.MathUtils.radToDeg(
    2 * Math.atan(Math.max(0.43 / Math.min(aspect, 1.18), 0.42)),
  );
export function sectionFlight(
  camera: THREE.PerspectiveCamera,
  controls: OrbitControls,
  bay: THREE.Vector3,
  plane: THREE.Plane,
  now: number,
  upper?: THREE.Group,
  length=1480,
) {
  // Unit metadata is centred on the glazing. Half a storey down is the slab.
  const cut = bay.y - 1.54;
  const reveal = upper
    ? new THREE.Vector3(bay.x, cut + 0.42, bay.z - 5.22)
    : null;
  const eye = apartmentEye;
  const aim = new THREE.Spherical().setFromVector3(eye);
  const startFov = camera.fov;
  if (upper) {
    upper.visible = true;
    plane.constant = cut;
  }
  const origin = camera.position.clone();
  const focus = controls.target.clone();
  const orbit = new THREE.Spherical().setFromVector3(origin.clone().sub(focus));
  const delta = Math.atan2(-Math.sin(orbit.theta), Math.cos(orbit.theta));
  const ease = THREE.MathUtils.smootherstep;
  const extent = Math.max(1, 1 / camera.aspect);
  const min = controls.minDistance;
  controls.enabled = false;
  controls.minDistance = 8;
  return {
    origin,
    focus,
    start: now,
    duration: upper ? length : 1470,
    animate(time: number) {
      if (upper && reveal) {
        const t = ((time - now) * 2170) / length;
        const push = ease(t, 0, 1150);
        const rise = ease(t, 590, 2170);
        upper.position.y = ease(t, 400, 1450) * 32;
        const cap = upper.userData.cap as THREE.Plane;
        cap.constant = -cut - upper.position.y;
        controls.target.lerpVectors(focus, bay, push).lerp(reveal, rise);
        const near = THREE.MathUtils.lerp(orbit.radius, 19.5, push);
        camera.position
          .setFromSphericalCoords(
            THREE.MathUtils.lerp(near, aim.radius, rise),
            THREE.MathUtils.lerp(
              THREE.MathUtils.lerp(orbit.phi, 1.35, push),
              aim.phi,
              rise,
            ),
            orbit.theta + delta * push + aim.theta * rise,
          )
          .add(controls.target);
        const fov = apartmentFov(camera.aspect);
        camera.fov = THREE.MathUtils.lerp(startFov, fov, rise);
        camera.updateProjectionMatrix();
        controls.update();
        return rise === 1;
      }
      const approach = ease(time - now, 0, 790);
      const lift = ease(time - now, 680, 1470);
      plane.constant = THREE.MathUtils.lerp(
        32,
        bay.y + 0.45,
        ease(time - now, 690, 1290),
      );
      controls.target.lerpVectors(focus, bay, approach);
      controls.target.z -= lift * 4.5;
      camera.position
        .setFromSphericalCoords(
          THREE.MathUtils.lerp(orbit.radius, 21 * extent, approach) - lift * 4,
          THREE.MathUtils.lerp(orbit.phi, 1.43, approach) - lift * 1.19,
          orbit.theta + delta * approach + lift * 0.59,
        )
        .add(controls.target);
      controls.update();
      return lift === 1;
    },
    cancel() {
      if (upper) { upper.visible = false; upper.position.y = 0; }
      plane.constant = 1000;
      camera.fov = startFov;
      camera.updateProjectionMatrix();
      camera.position.copy(origin);
      controls.target.copy(focus);
      controls.minDistance = min;
      controls.enabled = true;
      controls.update();
    },
  };
}

// The GLB batches trees, courtyards and both towers by material. Clip planes
// alone still submit every triangle twice. Build a sparse draw index for the
// lift, retaining crossing triangles for exact per-fragment clipping.
// Compact the moving clone only. Test all eight corners in tower space and
// keep straddling instances for the exact per-fragment bay cut.
export function trimLiftInstances(mesh: THREE.InstancedMesh, slab: number) {
  if (mesh.morphTexture || Object.values(mesh.geometry.attributes).some(a =>
    a instanceof THREE.InstancedBufferAttribute || (a instanceof THREE.InterleavedBufferAttribute &&
      a.data instanceof THREE.InstancedInterleavedBuffer))) return;
  if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
  const bounds = mesh.geometry.boundingBox;
  if (!bounds) return;
  const matrix = new THREE.Matrix4(), world = new THREE.Matrix4();
  const box = new THREE.Box3(), color = new THREE.Color();
  let count = 0;
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, matrix);
    box.copy(bounds).applyMatrix4(world.multiplyMatrices(mesh.matrixWorld, matrix));
    if (box.min.x > .001 || box.max.y < slab - .001) continue;
    if (count !== i) {
      mesh.setMatrixAt(count, matrix);
      if (mesh.instanceColor) {
        mesh.getColorAt(i, color);
        mesh.setColorAt(count, color);
      }
    }
    count++;
  }
  mesh.count = count;
  mesh.visible &&= count !== 0;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.boundingSphere = null;
  mesh.boundingBox = null;
}

export function liftGeometry(mesh: THREE.Mesh, slab: number) {
  const source = mesh.geometry;
  if (
    mesh instanceof THREE.InstancedMesh ||
    mesh instanceof THREE.SkinnedMesh ||
    source.groups.length ||
    !source.index ||
    source.morphAttributes.position
  )
    return source;
  const pos = source.getAttribute("position");
  const index = source.index;
  const side = new Uint8Array(pos.count);
  const point = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    point.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    side[i] = (point.x > 0.001 ? 1 : 0) | (point.y < slab - 0.001 ? 2 : 0);
  }
  const ids = new Uint32Array(index.count);
  let count = 0;
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i),
      b = index.getX(i + 1),
      c = index.getX(i + 2);
    if (side[a] & side[b] & side[c]) continue;
    ids[count++] = a;
    ids[count++] = b;
    ids[count++] = c;
  }
  if (!count) return null;
  if (count === index.count) return source;
  const cut = new THREE.BufferGeometry();
  for (const [name, attribute] of Object.entries(source.attributes))
    cut.setAttribute(name, attribute);
  cut.setIndex(new THREE.BufferAttribute(ids.slice(0, count), 1));
  return cut;
}

// A0302 is the only furnished insert. Preserve the surveyed portion of the
// third storey outside its bay instead of taking the entire slab with it.
// Both slices use the same program. The moving half is tested in rest space.
export function sectionalBay(
  material: THREE.MeshStandardMaterial,
  anchor: THREE.Vector3,
  displacement: THREE.Vector3,
  moving: boolean,
  openBay: { value: boolean },
) {
  const modify = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + "-bay-section";
  material.onBeforeCompile = function(shader, renderer) {
    modify.call(this, shader, renderer);
    shader.uniforms.bayOrigin = { value: new THREE.Vector3(
      anchor.x - 5.12, anchor.y - 1.54, anchor.z - 10.44,
    ) };
    shader.uniforms.floorTranslation = { value: displacement };
    shader.uniforms.openBay = openBay;
    shader.uniforms.movingSlice = { value: moving };
    shader.fragmentShader = `
uniform vec3 bayOrigin, floorTranslation;
uniform bool movingSlice, openBay;
` + shader.fragmentShader.replace("#include <clipping_planes_fragment>", `
  if (movingSlice && floorTranslation.y <= 0.) discard;
  if (openBay || floorTranslation.y > 0.) {
    vec3 rest = cameraPosition - (vec4(vViewPosition,0.) * viewMatrix).xyz;
    if (movingSlice) rest -= floorTranslation;
    vec3 bayLocal = rest - bayOrigin;
    bool inBay = bayLocal.x > -.16 && bayLocal.x < 10.40 &&
                 bayLocal.z > -.15 && bayLocal.z < 10.60;
    // Remove only the coarse display suite from the original tower GLB.
    // Keep the slab and the architectural frame around the furnished insert.
    if (openBay) {
      if (inBay && bayLocal.y > .08 && bayLocal.y < 3.12) discard;
    } else {
    // Leave the lower walls, balcony rails and original furniture in place.
    bool aboveCut = rest.x < 0. && bayLocal.y > (inBay ? 0. : 1.63);
    if (aboveCut != movingSlice) discard;
    }
  }
`);
  };
}
