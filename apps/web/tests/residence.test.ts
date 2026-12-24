import { describe, it, expect } from "vitest";
import { createSeed } from "../src/services/mocks/seed";
import { residenceCoverage, residenceLayout } from "../src/features/spatial/residence-layout";
describe("residence spatial contract", () => {
  for (const beds of [1, 2, 3])
    it(`${beds} bedroom layout conserves area and has no overlapping rooms`, () => {
      const p = residenceLayout(beds, 107);
      expect(p.rooms.filter((r) => r.kind === "bedroom")).toHaveLength(beds);
      expect(p.rooms.filter((r) => r.kind === "bath")).toHaveLength(
        beds === 1 ? 1 : 2,
      );
      expect(p.rooms.reduce((s, r) => s + r.area, 0)).toBeCloseTo(107, 5);
      for (const r of p.rooms) {
        expect(r.area).toBeGreaterThan(0);
        expect(r.x + r.w).toBeLessThanOrEqual(p.width + 1e-6);
        expect(r.z + r.d).toBeLessThanOrEqual(p.depth + 1e-6);
        for (const other of p.rooms) {
          if (r === other) continue;
          const overlapX =
              Math.min(r.x + r.w, other.x + other.w) - Math.max(r.x, other.x),
            overlapZ =
              Math.min(r.z + r.d, other.z + other.d) - Math.max(r.z, other.z);
          expect(overlapX > 1e-6 && overlapZ > 1e-6).toBe(false);
        }
      }
      for (const id of ["living", "kitchen", "bedroom-1", "balcony"])
        expect(p.rooms.some((r) => r.id === id)).toBe(true);
    });
});

describe("inventory to spatial assets", () => {
  const { properties } = createSeed();
  const unit = (id: string) => properties.find((p) => p.id === id)!;
  it("preserves the registered A0302 plan and eight selectable rooms", () => {
    const registered = residenceCoverage(unit("A0302"));
    expect(registered.registered).toBe(true);
    expect(registered.tourAsset).toBe("A0302");
    expect(registered.layout).toEqual(residenceLayout(2, 107));
    const otherProject = residenceCoverage({ ...unit("A0302"), projectId: "cedar" });
    expect(otherProject.registered).toBe(false);
    expect(otherProject.tourAsset).not.toBe("A0302");
  });
  it("two-bedroom briefs produce distinct kitchen divisions and circulation studies", () => {
    const garden = residenceCoverage(unit("C0302"));
    const river = residenceCoverage(unit("C0303"));
    expect(garden.layout.beds).toBe(river.layout.beds);
    expect(garden.tourAsset).toBe("2br");
    expect(river.tourAsset).toBe("2br-gallery");
    expect(garden.layout.rooms.find(r => r.kind === "kitchen")?.x)
      .not.toEqual(river.layout.rooms.find(r => r.kind === "kitchen")?.x);
    expect(river.layout.family).toBe("gallery");
  });
  it("uses a deeper terrace for the recorded penthouse brief", () => {
    const p = unit("D0504");
    const terrace = residenceCoverage(p);
    const standard = residenceCoverage({ ...p, type: "Căn hộ" });
    expect(terrace.tourAsset).toBe("3br-terrace");
    expect(standard.tourAsset).toBe("3br");
    expect(terrace.layout.rooms.find(r => r.kind === "balcony")!.d)
      .toBeGreaterThan(standard.layout.rooms.find(r => r.kind === "balcony")!.d);
  });
  it("keeps the actual bathroom count and withholds mismatched panoramas", () => {
    const coverage = residenceCoverage({ ...unit("C0302"), baths: 1 });
    expect(coverage.tourAsset).toBeNull();
    expect(coverage.layout.rooms.filter(r => r.kind === "bath")).toHaveLength(1);
  });
});
