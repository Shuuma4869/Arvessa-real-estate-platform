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
  bridge?: { model?: THREE.Group };
  onReady?: () => void;
  tracking?: boolean;
  returning?: boolean;
  returned?: () => void;
  arrive: () => void;
  tour: (room: string) => void;
  memory: Partial<Record<"Stillwater" | "A0302", SavedOrbit>>;
};

// Stillwater and A0302 are independent GLBs. The section is in tower world
// coordinates. Match the descending shot in apartment space at the cut.
export function sectionFlight(
  camera: THREE.PerspectiveCamera,
  controls: OrbitControls,
  bay: THREE.Vector3,
  plane: THREE.Plane,
  now: number,
  upper?: THREE.Group,
) {
  // Unit metadata is centred on the glazing. Half a storey down is the slab.
  const cut = bay.y - 1.54;
  const reveal = upper
    ? new THREE.Vector3(bay.x, cut + 0.42, bay.z - 5.22)
    : null;
  const eye = new THREE.Vector3(8.2, 13.5, 10.4);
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
    duration: upper ? 2170 : 1470,
    animate(time: number) {
      if (upper && reveal) {
        const t = time - now;
        const push = ease(t, 0, 1150);
        const rise = ease(t, 830, 2170);
        upper.position.y = ease(t, 400, 1450) * 32;
        const cap = upper.userData.cap as THREE.Plane;
        cap.constant = -cut - upper.position.y;
        controls.target.lerpVectors(focus, bay, push).lerp(reveal, rise);
        const near = THREE.MathUtils.lerp(orbit.radius, 29, push);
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
        const fov = THREE.MathUtils.radToDeg(
          2 * Math.atan(0.48 / Math.min(camera.aspect, 1.18)),
        );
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
      if (upper) upper.visible = false;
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
