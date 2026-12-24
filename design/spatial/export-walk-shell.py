"""Export the parts removed for the dollhouse from the exact A0302 source."""
import hashlib
import json
from pathlib import Path
import bpy

root = Path(__file__).resolve().parents[2]
sources = root / "assets/spatial-sources"
record = next(r for r in json.loads((sources / "manifest.json").read_text()) if r["scene"] == "A0302")
source = sources / record["file"]
with source.open("rb") as stream:
    assert hashlib.file_digest(stream, "sha256").hexdigest() == record["sha256"]
bpy.ops.wm.open_mainfile(filepath=str(source))
bpy.ops.object.select_all(action="DESELECT")
parts = [obj for obj in bpy.context.scene.objects if obj.type == "MESH" and obj.get("cutaway")]
assert len(parts) == 8 and any("Ceiling" in obj.name for obj in parts)
# Close the open entry leaf against the lintel in the web derivative.
# There is no corridor model on the other side of the doorway.
door = bpy.data.objects["Apartment entrance open door"]
lintel = bpy.data.objects["Entry lintel"]
door.rotation_euler.z = 1.57079632679
door.location.xy = lintel.location.xy
door.scale.x *= lintel.dimensions.y / door.dimensions.x
door.scale.z *= 2.2 / door.dimensions.z
for obj in parts:
    obj.select_set(True)
# Rebind each surface to the existing web material by name. Do not pack a
# second copy of the oak texture or replace the materials on the source file.
target = root / "apps/web/public/spatial-flagships/A0302-shell.glb"
bpy.ops.export_scene.gltf(filepath=str(target), export_format="GLB", use_selection=True,
    export_image_format="NONE", export_yup=True, export_apply=True, export_extras=False)
assert target.read_bytes()[:4] == b"glTF"
print("Shell", target.stat().st_size, [o.name for o in parts])

# Capture the actual distant context from the loggia, excluding the apartment.
# The interactive geometry, rail, windows, chairs and plants remain in WebGL.
scene = bpy.context.scene
for obj in scene.objects:
    if obj.type in {'MESH', 'CURVE', 'LIGHT'}:
        obj.hide_render = not (obj.get("context_only") or obj.name == "Stillwater daylight sun")
cam = scene.camera
cam.location = (5.3, -9.51, 1.55)
cam.data.type = 'PANO'
cam.data.panorama_type = 'EQUIRECTANGULAR'
cam.rotation_euler = (1.57079632679, 0, 0)
scene.render.engine = 'CYCLES'
scene.cycles.samples = 24
scene.cycles.device = 'CPU'
scene.cycles.use_denoising = True
scene.render.resolution_percentage = 100
scene.render.resolution_x = 2048
scene.render.resolution_y = 1024
scene.render.image_settings.file_format = 'WEBP'
scene.render.image_settings.quality = 94
scene.render.filepath = str(target.with_name('A0302-garden.webp'))
bpy.ops.render.render(write_still=True)
