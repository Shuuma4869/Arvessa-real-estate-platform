import type { Property } from "@/domain/types";

export type PlanFamily = "open" | "gallery" | "terrace";

type ResidenceRecord = Pick<Property, "id" | "projectId" | "type" | "beds" | "baths" | "area" | "direction" | "view">;

// Dimensions of the packed survey used by both the GLB and the panorama anchors.
export const stillwaterResidence = {id:"A0302", projectId:"stillwater", beds:2, baths:2, area:107} as const;
export function registeredLayout(){
  const {beds,area,baths}=stillwaterResidence;
  return residenceLayout(beds,area,"open",baths);
}
/** Assign a design study from the inventory brief. Surveyed plans are unavailable. */
export function residenceCoverage(p: ResidenceRecord) {
  const registered = p.id === stillwaterResidence.id && p.projectId === stillwaterResidence.projectId && p.beds === stillwaterResidence.beds && p.baths === stillwaterResidence.baths && p.area === stillwaterResidence.area;
  const family: PlanFamily = p.type === "Penthouse" && p.beds === 3 ? "terrace"
    : p.beds === 2 && ["Sông", "Hồ Tây", "Biển Sơn Trà"].includes(p.view) && p.direction === "Đông Nam" ? "gallery" : "open";
  const layout = residenceLayout(p.beds, p.area, family, p.baths);
  const match = p.beds === layout.beds && p.baths === (p.beds === 1 ? 1 : 2);
  const tourAsset = registered ? "A0302" : !match ? null
    : family === "open" ? `${layout.beds}br` : `${layout.beds}br-${family}`;
  const architecturalStyle =
    registered ? "river-signature"
    : p.type === "Penthouse" ? "crown-penthouse"
    : p.projectId === "cedar" ? "courtyard-villa"
    : p.projectId === "horizon" ? "ocean-terrace"
    : p.id.slice(1, 3) === "01" ? "garden-suite"
    : p.id.slice(1, 3) === "04" ? "corner-dual"
    : p.id.slice(1, 3) === "05" ? "sky-duplex"
    : family === "gallery" ? "river-gallery"
    : "river-signature";
  const description = registered ? "Mặt bằng theo cảnh Blender A0302"
    : architecturalStyle === "crown-penthouse" ? "Mặt bằng Penthouse hiên 3 mặt thoáng & Jacuzzi trên không"
    : architecturalStyle === "courtyard-villa" ? "Mặt bằng biệt thự sân trong gỗ óc chó & vườn thiền Tây Hồ"
    : architecturalStyle === "ocean-terrace" ? "Mặt bằng căn hộ sóng biển ban công kính cong Sơn Trà"
    : architecturalStyle === "garden-suite" ? "Mặt bằng tầng trệt kèm sân vườn riêng tư trước hiên"
    : architecturalStyle === "corner-dual" ? "Mặt bằng căn góc 2 mặt thoáng chữ L tối ưu ánh sáng"
    : architecturalStyle === "sky-duplex" ? "Mặt bằng tầng cao phong cách Gallery & phòng đọc riêng"
    : family === "gallery" ? "Phương án bếp có vách và lối riêng từ sảnh"
    : "Phương án phòng khách và bếp liên thông";
  return { layout, registered, tourAsset, description, architecturalStyle };
}
export type RoomKind =
  "living" | "kitchen" | "bedroom" | "bath" | "hall" | "balcony";
export interface ResidenceRoom {
  id: string;
  name: string;
  kind: RoomKind;
  x: number;
  z: number;
  w: number;
  d: number;
  area: number;
}
/** One spatial source for SVG, WebGL and panorama cameras. Areas are illustrative allocations. */
export function residenceLayout(beds: number, area: number, family: PlanFamily = "open", bathrooms?: number) {
  const count = Math.min(3, Math.max(1, Math.round(beds))),
    width = 5.6 + count * 2.8 + (family === "gallery" ? 0.8 : 0),
    terraceDepth = family === "terrace" ? 3.15 : 1.8,
    depth = 9.6 + terraceDepth;
  const rooms: ResidenceRoom[] = [];
  const push = (
    id: string,
    name: string,
    kind: RoomKind,
    x: number,
    z: number,
    w: number,
    d: number,
  ) => rooms.push({ id, name, kind, x, z, w, d, area: 0 });
  for (let i = 0; i < count; i++)
    push(
      `bedroom-${i + 1}`,
      `Phòng ngủ ${i + 1}`,
      "bedroom",
      (i * (width - 2.4)) / count,
      0,
      (width - 2.4) / count,
      4,
    );
  const baths = bathrooms === undefined ? (count === 1 ? 1 : 2) : Math.max(1, Math.min(3, Math.round(bathrooms)));
  for (let i = 0; i < baths; i++)
    push(
      `bath-${i + 1}`,
      `Phòng tắm ${i + 1}`,
      "bath",
      width - 2.4,
      (i * 4) / baths,
      2.4,
      4 / baths,
    );
  push("hall", "Sảnh / lưu thông", "hall", 0, 4, width, 1.2);
  const split = width * (family === "gallery" ? 0.55 : 0.6);
  push("living", "Phòng khách", "living", 0, 5.2, split, 4.4);
  push(
    "kitchen",
    "Bếp & phòng ăn",
    "kitchen",
    split,
    5.2,
    width - split,
    4.4,
  );
  push("balcony", family === "terrace" ? "Hiên ngoài trời" : "Loggia", "balcony", 0, 9.6, width, terraceDepth);
  const total = rooms.reduce((sum, r) => sum + r.w * r.d, 0);
  let assigned = 0;
  rooms.forEach((r, i) => {
    r.area =
      i === rooms.length - 1
        ? Math.round((area - assigned) * 10) / 10
        : Math.round(((area * r.w * r.d) / total) * 10) / 10;
    assigned += r.area;
  });
  return { beds: count, width, depth, area, rooms, family };
}
export type ResidenceLayout = ReturnType<typeof residenceLayout>;

/** Standing eye positions in the plan's local coordinates, shared by rendering and hotspot projection. */
export function conceptStation(room: ResidenceRoom) {
  if (room.kind === "bedroom") return {x:room.x+room.w*.76,z:room.z+room.d-.57,yaw:-.57};
  if (room.kind === "living") return {x:room.x+room.w*.72,z:8.86,yaw:-.68};
  if (room.kind === "kitchen") return {x:room.x+room.w*.43,z:7.02,yaw:.14};
  return {x:room.x+room.w*.54,z:room.z+room.d*.56,yaw:0};
}
