import stations from "./a0302-tour.json";
import grid from "./a0302-clearance.json";

// Give the window, seating and dining table enough space in a rectilinear lens.
// Leave the locations used for the panoramic viewer untouched.
export function walkStation(id: string, wide: boolean) {
  if (wide && id === "living") return { blender: [4.65, -5.90, 1.55], yaw: -2.13 };
  if (wide && id === "kitchen") return { blender: [5.42, -8.15, 1.55], yaw: 0.91 };
  return Object.hasOwn(stations, id) ? stations[id as keyof typeof stations] : stations.living;
}

// Every admitted cell has floor support and at least 20 cm of surrounding
// clearance, computed from the closed GLB rather than the room rectangles.
export function canStand(x: number, z: number) {
  const i = Math.floor(x / grid.cell);
  const spans = grid.rows[Math.floor(z / grid.cell)];
  if (!spans || i < 0 || i >= grid.side) return false;
  for (let n=0; n<spans.length; n+=2)
    if (i >= spans[n] && i <= spans[n+1]) return true;
  return false;
}

// Traverse the grid in sub-cell increments. A long tap must never teleport
// between disjoint walkable islands or squeeze through diagonal corners.
export function clearSegment(x:number,z:number,dx:number,dz:number) {
  if (!canStand(x,z) || !Number.isFinite(dx+dz) || Math.hypot(dx,dz)>16) return false;
  const steps=Math.ceil(Math.hypot(dx,dz)/(grid.cell*.35));
  let lastX=x, lastZ=z;
  for(let n=1;n<=steps;n++) {
    const u=x+dx*n/steps, v=z+dz*n/steps;
    if (!canStand(u,v) || !canStand(lastX,v) || !canStand(u,lastZ)) return false;
    lastX=u;
    lastZ=v;
  }
  return true;
}

