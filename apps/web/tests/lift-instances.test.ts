import { expect, it } from "vitest";
import { BoxGeometry, Color, InstancedMesh, Matrix4, MeshBasicMaterial } from "three";
import { trimLiftInstances } from "@/features/spatial/flagship-flight";

it("keeps intersecting plants and their colours in world space, without touching the static tower", () => {
  const base = new InstancedMesh(new BoxGeometry(2,2,2), new MeshBasicMaterial(), 4);
  base.position.set(-4, 2, 0);
  [[6,8],[1,3],[4.5,5],[2,9]].forEach(([x,y],i) => {
    base.setMatrixAt(i,new Matrix4().makeTranslation(x,y,0));
    base.setColorAt(i,new Color(i/4,0,0));
  });
  base.updateMatrixWorld();
  const lift = base.clone();
  trimLiftInstances(lift, 7);
  expect(lift.count).toBe(2);
  const color = new Color();
  lift.getColorAt(0,color);
  expect(color.r).toBe(.5);
  expect(base.count).toBe(4);
  base.getColorAt(0,color);
  expect(color.r).toBe(0);
  trimLiftInstances(lift, 15);
  expect(lift.visible).toBe(false);
});
