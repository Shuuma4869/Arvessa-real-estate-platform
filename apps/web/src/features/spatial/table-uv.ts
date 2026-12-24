import { BufferAttribute, Mesh, type Group } from "three";

// The packed table atlas survives export but its baked UV set collapsed to (0,1).
// Never apply by name alone. High and balanced share the same indexed primitive.
export async function tableAtlas(model: Group, size: number, signal: AbortSignal) {
  const light = size === 4988792;
  if (!light && size !== 24995152 && size !== 12779140) return 0;
  const mesh = model.getObjectsByProperty("type", "Mesh").find(
    m => m instanceof Mesh && m.material.name === "modern_coffee_table_01",
  );
  if (!(mesh instanceof Mesh)) return 0;
  const g = mesh.geometry;
  const uv = g.getAttribute("uv");
  if (uv?.count !== (light ? 1220 : 3643) || g.index?.count !== (light ? 3240 : 13512)) return 0;
  for (let i = 0; i < uv.count; i++)
    if (uv.getX(i) !== 0 || uv.getY(i) !== 1) return 0;
  const tier = light ? "light" : "balanced";
  const response = await fetch(`/spatial-flagships/A0302-table-v1-${tier}.bin`, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(1200)]),
  });
  if (!response.ok) return 0;
  const bytes = await response.arrayBuffer();
  if (bytes.byteLength !== uv.count * 4 || signal.aborted) return 0;
  g.setAttribute("uv", new BufferAttribute(new Uint16Array(bytes), 2, true));
  // Derive the tangent frame from the restored UV gradients.
  g.deleteAttribute("tangent");
  return bytes.byteLength;
}
