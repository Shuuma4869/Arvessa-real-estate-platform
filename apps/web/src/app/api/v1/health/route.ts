import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json(
    {
      status: "ok",
      platform: "ARVESSA",
      version: "4.0.0",
      gateway: "hexagonal-ready",
      timestamp: new Date().toISOString(),
      capabilities: {
        spatial4k: true,
        equirectangular360: true,
        webglHighDetail: true,
        rbacRoles: 18,
        businessRoles: 17,
        technicalRoles: 1,
        pdpl2025: true,
        persistence: "client-simulation-ready-for-postgres",
      },
    },
    {
      headers: {
        "cache-control": "no-store",
        "x-arvessa-api-version": "4.0.0",
      },
    },
  );
}
