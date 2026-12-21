import { test, expect } from "vitest";
import { Vector3, PerspectiveCamera } from "three";
import type { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { glazingApproach, arrivalSeat } from "@/features/spatial/glazing-approach";
import { canStand } from "@/features/spatial/walk-clearance";

test("Đi qua kính giữ trục, khớp tầm mắt, có thể hủy về đúng tư thế",()=>{
  const camera = new PerspectiveCamera(42,1.6,.1,600);
  const bay = new Vector3(-9.75,8.35,9.8);
  const start = new Vector3(7,15,52);
  camera.position.copy(start);
  const controls = {target:bay.clone(),enabled:true,update:()=>camera.lookAt(controls.target)} as OrbitControls;
  let mix=0;
  const flight=glazingApproach(camera,controls,bay,0,pose=>{
    if(!pose)return;
    expect(pose.mix).toBeGreaterThanOrEqual(mix);
    mix=pose.mix;
    if (pose.mix) {
      expect(pose.eye.x).toBeCloseTo(3.62);
      expect(pose.eye.y).toBeCloseTo(1.55);
    }
  });
  for(let i=0;i<=100;i++)flight.animate(i*flight.duration/100);
  expect(mix).toBe(1);
  const [x,y,z]=arrivalSeat.blender;
  expect(canStand(x,-y)).toBe(true);
  expect(camera.position.distanceTo(bay.clone().add(new Vector3(x-5.12,z-1.42,-y-10.44)))).toBeLessThan(.001);
  flight.cancel();
  expect(controls.enabled).toBe(true);
  expect(camera.position.equals(start)).toBe(true);
  expect(camera.fov).toBe(42);
  expect(controls.target.equals(bay)).toBe(true);
});
