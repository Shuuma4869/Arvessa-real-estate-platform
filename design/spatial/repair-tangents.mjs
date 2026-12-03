/* MikkTSpace can emit zero vectors on degenerate UV islands.
 * Repair only these vertices, choosing an axis orthogonal to the surface normal. */
export function repairTangents(meshDocument) {
  for (const mesh of meshDocument.getRoot().listMeshes())
    for (const primitive of mesh.listPrimitives()) {
      const tangent = primitive.getAttribute("TANGENT"),
        normal = primitive.getAttribute("NORMAL");
      if (!tangent || !normal) continue;
      const t = [],
        n = [];
      for (let i = 0; i < tangent.getCount(); i++) {
        tangent.getElement(i, t);
        if (Math.hypot(t[0], t[1], t[2]) > 0.5) continue;
        normal.getElement(i, n);
        const axis = Math.abs(n[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0];
        const dot = axis[0] * n[0] + axis[1] * n[1] + axis[2] * n[2];
        const vector = axis.map((v, j) => v - dot * n[j]);
        const length = Math.hypot(...vector);
        tangent.setElement(i, [...vector.map((v) => v / length), 1]);
      }
    }
}
