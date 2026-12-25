import { NextResponse } from "next/server";
import { createSeed } from "@/services/mocks/seed";

export const dynamic = "force-dynamic";

export function GET() {
  const seed = createSeed(1794700800000);
  const projects = seed.projects.map((p) => {
    const units = seed.properties.filter((u) => u.projectId === p.id);
    return {
      id: p.id,
      name: p.name,
      location: p.location,
      towers: p.towers,
      floors: p.floors,
      published: p.published,
      totalUnits: units.length,
      availableUnits: units.filter((u) => u.availability === "AVAILABLE").length,
      heldUnits: units.filter((u) => u.availability === "HELD").length,
    };
  });

  return NextResponse.json(
    {
      organizationId: seed.organizationId,
      count: projects.length,
      data: projects,
    },
    { headers: { "x-arvessa-api-version": "4.0.0" } },
  );
}
