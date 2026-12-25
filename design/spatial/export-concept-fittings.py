"""Export fitted furniture from the packed c182217 A0302 scene for the concept residences.

blender -b <packed A0302-db06c2edb5da.blend> -P design/spatial/export-concept-fittings.py
"""
import hashlib
import json
import subprocess
from pathlib import Path

import bpy
from mathutils import Vector

root = Path(__file__).resolve().parents[2]
dest = root / "apps/web/public/spatial-flagships/library"
work = root / ".cache/spatial/arch-experience/fittings"
work.mkdir(parents=True, exist_ok=True)
cli = root / "design/spatial/node_modules/@gltf-transform/cli/bin/cli.js"

# Centre and floor are normalized at placement, not written into source geometry.
# For the clay vanity choose the guest bathroom, for the chair and drape a single instance.
groups = [
    ("kitchen-joinery", ("Kitchen back panel", "Oak cabinet carcass", "Inset cabinet front", "Recessed pull",
        "Upper joinery", "Undercabinet", "Stone worktop", "Stone backsplash", "Toe kick", "Induction",
        "Undermount kitchen", "Basket waste", "Waste perforation", "Waste strainer", "Kitchen bridge tap",
        "Stoneware kitchen canister", "Oak canister lid", "Pantry"), lambda x,y: True),
    ("appliance-column", ("Integrated appliance cabinet", "Oven", "Appliance control", "Appliance indicator"), lambda x,y: True),
    ("clay-vanity", ("Floating bath shelf", "Vanity support bracket", "Thrown clay bowl", "Rolled cotton towel",
        "Oval looking glass", "Silvered oval glass", "Sconce arm", "Opaline reading glass", "Vanity pillar tap"), lambda x,y: y < -1.6),
    ("ceramic-wc", ("Wall hung vitreous china", "Seat surround"), lambda x,y: y > -1.8),
    ("flax-curtain", ("Linen curtain",), lambda x,y: x < 2),
    ("library-shelves", ("Library timber blade", "Library bound volume", "Celadon library vessel"), lambda x,y: True),
    ("reading-lamp", ("Turned limestone lamp", "Pleated silk shade"), lambda x,y: x < 1),
]
manifest = {"source": Path(bpy.data.filepath).name, "sourceSha256":hashlib.file_digest(open(bpy.data.filepath,"rb"),"sha256").hexdigest(), "assets":[]}
for name, prefixes, condition in groups:
    bpy.ops.object.select_all(action="DESELECT")
    count = 0
    for obj in bpy.context.scene.objects:
        if obj.type not in {"MESH","CURVE"} or not obj.name.startswith(prefixes):
            continue
        center = sum((obj.matrix_world @ Vector(v) for v in obj.bound_box), Vector()) / 8
        if condition(center.x, center.y):
            obj.select_set(True)
            count += 1
    if not count:
        raise ValueError(f"Empty selection: {name}")
    raw = work / (name + ".glb")
    final = dest / (name + ".glb")
    bpy.ops.export_scene.gltf(filepath=str(raw), use_selection=True, export_format="GLB",
        export_apply=True, export_cameras=False, export_lights=False, export_animations=False)
    subprocess.run(["node",str(cli),"optimize",str(raw),str(final),"--compress","quantize",
        "--texture-compress","webp","--texture-size","512","--simplify-ratio",".45",
        "--simplify-error",".001","--palette","false"],check=True)
    manifest["assets"].append({"name":name,"sourceObjects":count,"sha256":hashlib.sha256(final.read_bytes()).hexdigest(),
        "bytes":final.stat().st_size})
(root / "design/spatial/concept-fittings.json").write_text(json.dumps(manifest,indent=2)+"\n",encoding="utf-8")
