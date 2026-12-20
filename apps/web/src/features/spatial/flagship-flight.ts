import * as THREE from "three";
import type { OrbitControls } from "three/addons/controls/OrbitControls.js";

export type SavedOrbit = {
  key: string;
  eye: THREE.Vector3;
  aim: THREE.Vector3;
};

export type ShowroomJourney = {
  entering: boolean;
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
) {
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
    animate(time: number) {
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
      plane.constant = 1000;
      camera.position.copy(origin);
      controls.target.copy(focus);
      controls.minDistance = min;
      controls.enabled = true;
      controls.update();
    },
  };
}
