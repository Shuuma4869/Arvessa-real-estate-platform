import { describe, expect, it } from "vitest";
import { canStand, clearSegment, walkStation } from "../src/features/spatial/walk-clearance";
import points from "../src/features/spatial/a0302-tour.json";

describe("A0302 · circulation", () => {
  it("keeps both camera sets clear of the shell and furniture", () => {
    for (const id of Object.keys(points)) {
      for (const wide of [false, true]) {
        const { blender: [x, y] } = walkStation(id, wide);
        expect(canStand(x, -y), id).toBe(true);
      }
    }
  });
  it("blocks crossing the glazing even with legal endpoints", () => {
    expect(canStand(5.3, 8.2)).toBe(true);
    expect(canStand(5.3, 9.51)).toBe(true);
    expect(clearSegment(5.3, 8.2, 0, 1.31)).toBe(false);
    expect(clearSegment(4.65, 5.9, -0.27, 0.17)).toBe(true);
  });
  it("rejects invalid inputs and a step outside the floor", () => {
    expect(canStand(-0.01, 3)).toBe(false);
    expect(canStand(5, NaN)).toBe(false);
    expect(clearSegment(4.65, 5.9, Infinity, 0)).toBe(false);
    expect(clearSegment(4.65, 5.9, -6, 0)).toBe(false);
  });
});
