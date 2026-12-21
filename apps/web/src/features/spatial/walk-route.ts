import { MathUtils, Vector3 } from "three";
import { clearSegment, canStand } from "./walk-clearance";
import grid from "./a0302-clearance.json";

const clear = (a: Vector3, b: Vector3) => clearSegment(a.x, a.z, b.x-a.x, b.z-a.z);

// Search the measured floor, then remove only bends with clear sight along
// the entire new segment. Never bridge a door or a window absent from the grid.
export function waypoints(start: Vector3, end: Vector3) {
  const {side, cell} = grid;
  if (!canStand(start.x,start.z) || !canStand(end.x,end.z)) return [];
  if (clear(start,end)) return [start,end];
  const index = (p: Vector3) => Math.floor(p.z/cell)*side + Math.floor(p.x/cell);
  const from = index(start), to = index(end);
  const parents = new Int32Array(side*side).fill(-1);
  parents[from] = from;
  const queue = [from];
  for (let i=0; i<queue.length && parents[to] === -1; ++i) {
    const here = queue[i];
    for (const next of [here+side, here-side, here+1, here-1]) {
      if (parents[next] !== -1 || Math.abs(next%side - here%side)>1) continue;
      if (!canStand((next%side+.5)*cell, (Math.floor(next/side)+.5)*cell)) continue;
      parents[next] = here;
      queue.push(next);
    }
  }
  if (parents[to] === -1) return [];
  const reverse = [end];
  for (let i=to; i!==from; i=parents[i])
    reverse.push(new Vector3((i%side+.5)*cell,start.y,(Math.floor(i/side)+.5)*cell));
  const route = [start];
  while (reverse.length) {
    const i = reverse.findIndex(p=>clear(route[route.length-1],p));
    if (i<0) return [];
    route.push(reverse[i]);
    reverse.length = i;
  }
  return route;
}

// Round the bend only when its chords also fit within the clearance field.
export function roomTrack(start:Vector3, end:Vector3, look:Vector3, target:Vector3) {
  const route = waypoints(start,end);
  if (!route.length) return;
  const points = [start];
  for (let i=1; i<route.length-1; i++) {
    const corner = route[i];
    const inset = (p:Vector3) => corner.clone().lerp(p,Math.min(.4,.32/corner.distanceTo(p)));
    const a = inset(route[i-1]), b = inset(route[i+1]);
    const samples = Array.from({length:13},(_,n)=>{
      const t = n/12;
      return a.clone().lerp(corner,t).lerp(corner.clone().lerp(b,t),t);
    });
    if (samples.every((v,k)=>!k || clear(samples[k-1],v))) points.push(...samples);
    else points.push(corner);
  }
  points.push(end);
  const lengths = [0];
  for (let i=1;i<points.length;i++) {
    if (!clear(points[i-1], points[i])) return;
    lengths.push(lengths[i-1]+points[i].distanceTo(points[i-1]));
  }
  const length = lengths[lengths.length-1];
  const yaw = (a:Vector3,b:Vector3)=>Math.atan2(b.x-a.x,a.z-b.z);
  const initial = yaw(start,look), delta = yaw(end,target)-initial;
  const turn = Math.atan2(Math.sin(delta),Math.cos(delta));
  const pitch = Math.atan2(look.y-start.y,Math.hypot(look.x-start.x,look.z-start.z));
  const duration = MathUtils.clamp(Math.max(650*length,800*Math.abs(turn)),650,3650);
  return {
    duration,
    sample(t:number, eye:Vector3, aim:Vector3) {
      if (t>=1) { eye.copy(end); aim.copy(target); return; }
      const distance = length*MathUtils.smoothstep(t,0,1);
      let i=1;
      while (i<lengths.length-1 && lengths[i]<distance) i++;
      eye.lerpVectors(points[i-1],points[i],(distance-lengths[i-1])/Math.max(1e-8,lengths[i]-lengths[i-1]));
      const angle = initial+turn*MathUtils.smoothstep(t,0,1);
      const tilt = MathUtils.lerp(pitch,-Math.atan(.22),MathUtils.smootherstep(t,0,1));
      aim.set(Math.sin(angle),Math.tan(tilt),-Math.cos(angle)).multiplyScalar(.05).add(eye);
    }
  };
}
