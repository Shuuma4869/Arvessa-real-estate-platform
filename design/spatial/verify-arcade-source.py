import bpy
import json
import hashlib
from pathlib import Path
root=Path(__file__).resolve().parents[2]
src=root/".cache/spatial/architectural-c182217/exterior/Stillwater.blend"
bpy.ops.wm.open_mainfile(filepath=str(src))
external=[i.name for i in bpy.data.images if i.source=="FILE" and i.filepath and not i.packed_file]
assert not external and not list(bpy.data.libraries)
anchors=json.loads((root/"apps/web/public/spatial-flagships/stillwater-interaction.json").read_text())
assert len(anchors)==48
for row in anchors:
    obj=bpy.context.scene.objects["UNIT_"+row["id"]]
    assert all(abs(x-y)<.0001 for x,y in zip(obj.location,row["blender"]))
objects=list(bpy.context.scene.objects)
with src.open("rb") as f: sha=hashlib.file_digest(f,"sha256").hexdigest()
record=dict(blender=bpy.app.version_string,source=src.relative_to(root).as_posix(),sourceSHA256=sha,sourceBytes=src.stat().st_size,
  packedImages=sum(bool(i.packed_file) for i in bpy.data.images),unpackedFiles=external,externalLibraries=len(bpy.data.libraries),sceneObjects=len(objects),
  additions=sum(bool(o.get("arcade_edition")) for o in objects),contextAdditions=sum(bool(o.get("arcade_edition") and o.get("context_only")) for o in objects),matchingInventory=len(anchors))
out=root/"docs/architectural-excellence/evidence/exterior"
(out/"restore-Stillwater.json").write_text(json.dumps(record,indent=2)+"\n")
print(json.dumps(record),flush=True)
