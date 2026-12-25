import * as T from "three";
import { roomTrack } from "./walk-route";
import { clearSegment } from "./walk-clearance";

export function walkControls(canvas: HTMLCanvasElement, camera:T.PerspectiveCamera,
  aim:T.Vector3, enabled:()=>boolean, invalidate:()=>void, software=false) {
  const keys = new Set<string>();
  let destination:T.Vector3 | null=null;
  let previous=0;
  let travel: ReturnType<typeof roomTrack>;
  let elapsed=0;
  const forward=new T.Vector3(), motion=new T.Vector3(), hit=new T.Vector3();
  const ground=new T.Plane(new T.Vector3(0,1,0),-.04);
  function cancel() {
    destination=null;
    travel=undefined;
    delete canvas.dataset.transfer;
    keys.clear();
    previous=0;
  }
  function down(event:KeyboardEvent) {
    if (!enabled() || event.metaKey || event.ctrlKey || event.altKey ||
        !["KeyW","KeyA","KeyS","KeyD"].includes(event.code)) return;
    event.preventDefault();
    if (travel) cancel();
    destination=null;
    keys.add(event.code);
  }
  const up=(event:KeyboardEvent)=>keys.delete(event.code);
  canvas.addEventListener("keydown",down);
  canvas.addEventListener("keyup",up);
  canvas.addEventListener("blur",cancel);
  window.addEventListener("blur",cancel);
  document.addEventListener("visibilitychange",cancel);
  return {
    cancel,
    moveTo(end:T.Vector3, target:T.Vector3) {
      if (!enabled()) return false;
      cancel();
      travel = roomTrack(camera.position.clone(),end.clone(),aim.clone(),target.clone());
      elapsed = 0;
      return !!travel;
    },
    step(sign: number) {
      if (!enabled()) return;
      cancel();
      const p=camera.position;
      forward.subVectors(aim,p).setY(0).normalize().multiplyScalar(sign*0.32);
      if (clearSegment(p.x,p.z,forward.x,forward.z)) destination=p.clone().add(forward);
      else canvas.dataset.walkBlocked="true";
    },
    point(ray:T.Ray) {
      if (!enabled() || !ray.intersectPlane(ground,hit)) return;
      const p=camera.position;
      if (clearSegment(p.x,p.z,hit.x-p.x,hit.z-p.z)) destination=hit.clone();
      else canvas.dataset.walkBlocked="true";
    },
    tick(now:number) {
      if (!enabled() || document.hidden) {cancel();return;}
      const p=camera.position;
      if (travel) {
        // A software frame may take several hundred ms. Keep the same collision-checked
        // path and duration while bounding how far a single presented frame can advance.
        if (previous) elapsed += Math.min(software ? Math.min(480, travel.duration / 3) : 55, now-previous);
        previous=now;
        const t=elapsed/travel.duration;
        travel.sample(t,p,aim);
        camera.lookAt(aim);
        canvas.dataset.transfer = t.toFixed(3);
        invalidate();
        if (t>=1) cancel();
        return;
      }
      const stride=previous ? Math.min(0.065,(now-previous)*.00145) : 0;
      previous=now;
      if (destination) {
        motion.subVectors(destination,p).setY(0);
        if(motion.length()<=stride)destination=null;
      } else {
        if(!keys.size) return;
        forward.subVectors(aim,p).setY(0).normalize();
        const along=Number(keys.has("KeyW"))-Number(keys.has("KeyS"));
        const cross=Number(keys.has("KeyD"))-Number(keys.has("KeyA"));
        motion.set(forward.x*along-forward.z*cross,0,forward.z*along+forward.x*cross);
      }
      motion.clampLength(0,stride);
      if (!clearSegment(p.x,p.z,motion.x,motion.z)){
        destination=null;
        canvas.dataset.walkBlocked="true";
        return;
      }
      delete canvas.dataset.walkBlocked;
      p.add(motion);
      aim.add(motion);
      invalidate();
    },
    dispose(){
      canvas.removeEventListener("keydown",down);
      canvas.removeEventListener("keyup",up);
      canvas.removeEventListener("blur",cancel);
      window.removeEventListener("blur",cancel);
      document.removeEventListener("visibilitychange",cancel);
    }
  };
}
