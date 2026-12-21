import { MathUtils, Spherical, Vector3, type PerspectiveCamera } from "three";
import type { OrbitControls } from "three/addons/controls/OrbitControls.js";

// Eye-height route through the third glazed leaf (posts at x=2.58 and 3.84 m).
// This is an inspection camera, not a walkable opening in the collision grid.
export const arrivalSeat = { blender: [3.62, -8.18, 1.55], yaw: -.57 };
export type WindowPose = { eye: Vector3; aim: Vector3; fov: number; mix: number };

export function glazingApproach(camera: PerspectiveCamera, controls: OrbitControls,
  bay: Vector3, start: number, send: (pose?: WindowPose) => void) {
  const origin = camera.position.clone(), focus = controls.target.clone();
  const offset = bay.clone().sub(new Vector3(5.12, 1.42, 10.44));
  const entry = offset.clone().add(new Vector3(3.62, 1.55, 10.44));
  const arc = new Spherical().setFromVector3(origin.clone().sub(focus));
  const fov = camera.fov;
  const duration = 1860;
  const ease = MathUtils.smootherstep;
  const ray = new Vector3(), local = new Vector3(), aim = new Vector3();
  controls.enabled = false;
  return {
    origin, focus, start, duration,
    animate(time: number) {
      const t = MathUtils.clamp((time-start)/duration, 0, 1);
      const align = ease(t, 0, .52);
      const push = ease(t, .08, 1);
      // Logarithmic dolly keeps apparent speed under control near the façade.
      const radius = Math.exp(MathUtils.lerp(Math.log(arc.radius+6),Math.log(6-10.44-arrivalSeat.blender[1]),push))-6;
      const center = controls.target.lerpVectors(focus,entry,align);
      ray.setFromSphericalCoords(1,MathUtils.lerp(arc.phi,Math.PI/2,align),arc.theta*(1-align));
      camera.position.copy(center).addScaledVector(ray,radius);
      const turn = ease(t,.76,1);
      const yaw = arrivalSeat.yaw * turn;
      ray.negate().applyAxisAngle(up,-yaw);
      ray.y -= .22*turn;
      controls.target.copy(camera.position).addScaledVector(ray,.05);
      camera.lookAt(controls.target);
      camera.fov = MathUtils.lerp(fov,camera.aspect < 1 ? 83 : 68,ease(t,.32,.85));
      camera.updateProjectionMatrix();
      local.copy(camera.position).sub(offset);
      aim.copy(controls.target).sub(offset);
      send({eye:local,aim,fov:camera.fov,mix:1-ease(radius,.12,2.25)});
      return t === 1;
    },
    cancel() {
      send();
      camera.fov=fov;
      camera.position.copy(origin);
      controls.target.copy(focus);
      camera.updateProjectionMatrix();
      controls.enabled=true;
      controls.update();
    }
  };
}
const up = new Vector3(0,1,0);

