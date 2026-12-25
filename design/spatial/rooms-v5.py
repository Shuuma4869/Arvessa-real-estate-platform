"""Render a stationary full sphere for the interactive showroom. From repository root:
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P design/spatial/rooms-v5.py -- proof|final kitchen|bedroom-1
"""
import hashlib
import json
import sys
import time
from pathlib import Path
import bpy
from mathutils import Vector

root = Path.cwd()
source = root / "assets/spatial-sources"
record = next(row for row in json.loads((source/"manifest.json").read_text()) if row["scene"]=="A0302")
path = source/record["file"]
with path.open("rb") as stream:
    if hashlib.file_digest(stream, "sha256").hexdigest() != record["sha256"]:
        raise ValueError("A0302 source changed")
mode = sys.argv[sys.argv.index("--")+1]
width, samples = {"proof": (1200, 5), "final": (4096, 32)}[mode]
room=sys.argv[sys.argv.index("--")+2]
out = root/".cache/spatial/v5"/mode
out.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.open_mainfile(filepath=str(path), use_scripts=False)
s = bpy.context.scene
s.render.engine = "CYCLES"
s.cycles.device = "CPU"
s.render.threads_mode = "FIXED"
s.render.threads = 10
s.cycles.samples = samples
s.cycles.max_bounces = 9
s.cycles.transmission_bounces = 6
s.cycles.use_adaptive_sampling = True
s.cycles.adaptive_threshold = 0.028
s.cycles.use_denoising = True
s.render.resolution_x, s.render.resolution_y = width, width//2
s.render.resolution_percentage = 100
s.render.image_settings.file_format = "WEBP"
s.render.image_settings.quality = 96
s.view_settings.view_transform = "AgX"
s.view_settings.look = "AgX - Medium High Contrast"
s.view_settings.exposure = 0.55
for o in s.objects:
    if o.name.startswith("Oak floorboard") and o.data.uv_layers.active:
        r = hashlib.sha256(o.name.encode()).digest()
        for loop in o.data.uv_layers.active.data:
            loop.uv.x += r[0]/255
            loop.uv.y += r[1]/255
    if o.type=="MESH" and o.active_material and any(k in o.name.lower() for k in ("rug","carpet","sofa","curtain")):
        mat=o.active_material
        if mat.node_tree:
            bsdf=mat.node_tree.nodes.get("Principled BSDF")
            if bsdf and not bsdf.inputs["Normal"].is_linked:
                nodes=mat.node_tree.nodes
                links=mat.node_tree.links
                wool=nodes.new("ShaderNodeTexNoise")
                wool.inputs["Scale"].default_value=360
                bump=nodes.new("ShaderNodeBump")
                bump.inputs["Distance"].default_value=.003
                bump.inputs["Strength"].default_value=.36
                links.new(wool.outputs["Fac"],bump.inputs["Height"])
                links.new(bump.outputs["Normal"],bsdf.inputs["Normal"])
    if o.type=="LIGHT" and o.data.type=="AREA":
        o.visible_camera = o.visible_transmission = o.visible_glossy = False
light = bpy.data.lights.new("Loggia bounce","AREA")
light.energy, light.size, light.color = 115, 3.8, (1, .90, .77)
fill = bpy.data.objects.new(light.name, light)
s.collection.objects.link(fill)
fill.location = (3.6,-8.4,2.45)
fill.rotation_euler = (Vector((3,-5,1))-fill.location).to_track_quat("-Z","Y").to_euler()
fill.visible_camera = fill.visible_glossy = fill.visible_transmission = False
cam = bpy.data.objects.new("Residence V5",bpy.data.cameras.new("Residence V5"))
s.collection.objects.link(cam)
cam.location = {"kitchen":(6.21,-7.83,1.51),"bedroom-1":(3.18,-3.24,1.45)}[room]
cam.rotation_euler = Vector((0,1,0)).to_track_quat("-Z","Y").to_euler()
cam.data.type = "PANO"
cam.data.panorama_type = "EQUIRECTANGULAR"
s.camera = cam
s.render.filepath = str(out/f"A0302-{room}-v5.webp")
start = time.perf_counter()
bpy.ops.render.render(write_still=True)
(out/f"{room}.json").write_text(json.dumps(dict(source=record, position=list(cam.location),
    version=bpy.app.version_string, seconds=time.perf_counter()-start, width=width, samples=samples,
    exposure=s.view_settings.exposure, engine=s.render.engine, device=s.cycles.device),indent=2))
