import { NextRequest, NextResponse } from "next/server";
import { createSeed } from "@/services/mocks/seed";

export const dynamic = "force-dynamic";

export function GET(req: NextRequest) {
  const seed = createSeed(1794700800000);
  const { searchParams } = req.nextUrl;
  const projectId = searchParams.get("projectId");
  const tower = searchParams.get("tower");
  const floorParam = searchParams.get("floor");
  const availability = searchParams.get("availability");

  const items = seed.properties.filter((u) => {
    if (projectId && u.projectId !== projectId) return false;
    if (tower && u.tower !== tower) return false;
    if (floorParam && u.floor !== Number(floorParam)) return false;
    if (availability && u.availability !== availability) return false;
    return true;
  });

  return NextResponse.json(
    {
      count: items.length,
      filters: { projectId, tower, floor: floorParam ? Number(floorParam) : null, availability },
      data: items.map((u) => ({
        id: u.id,
        name: u.name,
        projectId: u.projectId,
        tower: u.tower,
        floor: u.floor,
        area: u.area,
        beds: u.beds,
        baths: u.baths,
        type: u.type,
        direction: u.direction,
        view: u.view,
        price: u.price,
        availability: u.availability,
      })),
    },
    { headers: { "x-arvessa-api-version": "4.0.0" } },
  );
}
