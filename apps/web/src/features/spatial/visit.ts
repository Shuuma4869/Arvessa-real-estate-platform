import type { Property } from "@/domain/types";
import { registeredLayout, residenceCoverage } from "./residence-layout";

export const interactive = process.env.NEXT_PUBLIC_ARVESSA_V4 !== "0";
export const layout = registeredLayout();
export const site = "/projects/stillwater?view=district";
export const showroom = "/showroom?view=cinema";
type Query = Pick<URLSearchParams, "get" | "getAll" | "has">;

export function readVisit(params: Query, properties: Property[]) {
  const units = properties.filter((p) => p.projectId === "stillwater");
  const tower = params.get("tower");
  const floor = params.get("floor");
  const id = params.get("unit");
  const unit = units.find((p) => p.id === id);
  const scene = params.get("scene");
  const room = layout.rooms.find((r) => r.id === params.get("room"));
  const interior =
    scene === "A0302" || params.get("level") === "home" || params.has("room");
  const legacy =
    scene === "A0302" && !params.has("unit") && params.get("view") !== "cinema";
  const sample = units.find((p) => residenceCoverage(p).registered);
  const selected = legacy ? sample : unit;
  const matches = units.filter(
    (p) =>
      (tower === null || p.tower === tower) &&
      (floor === null || String(p.floor) === floor),
  );
  const invalid =
    ["project", "tower", "floor", "unit", "scene", "level", "room"].some(
      (k) => params.getAll(k).length > 1,
    ) ||
    (params.has("project") && params.get("project") !== "stillwater") ||
    (scene !== null && scene !== "Stillwater" && scene !== "A0302") ||
    (params.has("level") && params.get("level") !== "home") ||
    !matches.length ||
    (params.has("unit") && !unit) ||
    !!(selected && !matches.includes(selected)) ||
    (params.has("room") && !room) ||
    (params.has("entry") && (params.getAll("entry").length !== 1 || params.get("entry") !== "glass" ||
      params.get("walk") !== "living" || !interior)) ||
    (params.has("walk") && (!interior || params.getAll("walk").length !== 1 ||
      !layout.rooms.some((spot) => spot.id === params.get("walk")))) ||
    (interior && (!sample || selected !== sample));
  return {
    units,
    unit: selected,
    tower: tower ?? selected?.tower,
    floor: floor ?? selected?.floor.toString(),
    matches,
    room,
    interior,
    sample,
    invalid,
  };
}

export function roomReturn(room: string, light: string) {
  return (
    showroom +
    "&unit=A0302&level=home&room=" +
    encodeURIComponent(room) +
    "&light=" +
    encodeURIComponent(light)
  );
}
