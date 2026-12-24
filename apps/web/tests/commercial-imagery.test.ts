import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { residenceVisualProfile } from "../src/lib/visual-assets";
import { createSeed } from "../src/services/mocks/seed";

describe("commercial imagery coverage", () => {
  const seed = createSeed();
  it("provides a commercial image and the correct spatial destination for every unit", () => {
    expect(seed.properties).toHaveLength(84);
    for (const unit of seed.properties) {
      const project = seed.projects.find(project => project.id === unit.projectId)!;
      const profile = residenceVisualProfile(unit, project.image);
      expect(profile.cardImage).toMatch(/^\/images\/library\//);
      for (const src of [...profile.interiorGallery, ...profile.exteriorGallery, ...profile.renderGallery, ...profile.lifestyleGallery]) {
        expect(existsSync("public" + src)).toBe(true);
      }
      if (unit.projectId !== "stillwater") {
        expect(profile.cardImage).toContain(unit.projectId);
        expect(profile.interiorGallery).toHaveLength(0);
      }
      expect(profile.panorama).toContain("/properties/" + unit.id + "?");
      expect(profile.renderGallery.length).toBe(unit.id === "A0302" ? 8 : 0);
    }
  });
  it("keeps a custom image supplied by the inventory editor", () => {
    const unit = {...seed.properties[0], image: "/approved/custom.webp"};
    expect(residenceVisualProfile(unit, seed.projects[0].image).cardImage).toBe(unit.image);
  });
});
