"""Build the Estuary Court edition from the audited Stillwater, without moving inventory."""
import bpy
import hashlib
import json
import math
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUT = ROOT / ".cache/spatial/premium-93329f9/exterior"
BASE = ROOT / ".cache/spatial/closure-eebc5b8/exterior/Stillwater.blend"
assert hashlib.file_digest(BASE.open("rb"), "sha256").hexdigest() == "7fb07ad1c34a00639bcadbdc929a7d7481780d3ec0a391fc67efd4fe04027349"
bpy.ops.wm.open_mainfile(filepath=str(BASE))
sys.path.insert(0,str(HERE))
from production import box, material, curve
scene = bpy.context.scene
anchors = json.loads((BASE.parent / "stillwater-interaction.json").read_text())
for anchor in anchors:
    assert (scene.objects["UNIT_"+anchor["id"]].location - __import__("mathutils").Vector(anchor["blender"])).length < .0001
initial = set(scene.objects)
for img in bpy.data.images:
    if img.source == "FILE" and img.filepath and not img.packed_file:
        path = Path(bpy.path.abspath(img.filepath))
        if not path.is_file(): raise FileNotFoundError(path)
        img.filepath = str(path)
stone = bpy.data.materials["marble_01"]
oak = bpy.data.materials["oak_veneer_01"]
bronze = bpy.data.materials["Bronze aluminium"]
lamp = bpy.data.materials["2700K architectural diffuser"]
copper = bpy.data.materials["Patinated parapet bronze"]
dark = material("Blackened slot bronze",(.063,.048,.031),.33,.76)

# Folded entry walk. The bronzed tapered outriggers support an oak lattice and
# create changing slivers of light over the approaches at each hour.
for tx, ty, sign in [(-16.5,0,-1),(16.5,1.5,1)]:
    for end in [-1,1]:
        xx=tx+end*3.85
        box("Arrival blade / base",(xx,ty-14.8,.13),(.46,.65,.30),stone,.035)
        box("Arrival blade / fluted pillar",(xx,ty-14.8,1.62),(.20,.30,3.15),bronze,.023)
        curve("Arrival knee",( (xx,ty-14.8,2.17),(xx,ty-15.52,3.00),(xx,ty-16.52,3.1)),.063,bronze)
        curve("Water chain",( (xx,ty-16.1,3.02),(xx,ty-16.1,.10)),.011,copper)
        box("Entry / luminous reveal",(xx,ty-14.96,1.93),(.045,.022,1.38),lamp,.006)
    for yy in [-16.25,-13.35]:
        box("Floating canopy / rim",(tx,ty+yy,3.13),(8.35,.14,.18),bronze,.025)
    for i in range(21):
        xx=tx-4+i*.4
        blade=box("Arrival / timber lamella",(xx,ty-14.82,3.16),(.13,3.12,.21),oak,.023)
        blade.rotation_euler.y=math.radians(26)
    # A folded roof trellis is open overhead, set back behind the parapet.
    for i in range(23):
        t=i/22
        xx=tx+sign*(-9.5+t*12.5)
        zz=21.45+math.sin(t*math.pi)*1.22
        curve("Roof sail / eucalyptus batten",[(xx,ty+2.8,20.55),(xx,ty+3.74,zz-.36),(xx,ty+6.5,zz),(xx,ty+8,zz-.28)],.071,oak)
    for xend in [-9.5,3]:
        box("Roof portico / stanchion",(tx+sign*xend,ty+7.88,20.65),(.17,.17,2.14),bronze,.018)
    for level in range(6):
        zz=.35+level*3.2
        # Shadow slot on each exposed slab end separates coping from soffit.
        for side in [-1,1]:
            box("Loggia soffit / bronze drip",(tx+side*12.72,ty,zz-.045),(.055,22.55,.065),bronze,.009)
        box("Terrace return / riveted flashing",(tx-7.0,ty-11.95,zz+.075),(8.48,.09,.07),copper,.01)

def specimen(asset, mesh):
    library=ROOT/".cache/spatial/photoreal/library"/asset
    with bpy.data.libraries.load(str(library/(asset+".blend")),link=False) as (_,loaded):
        loaded.objects=[mesh]
    data=loaded.objects[0].data
    for mat in data.materials:
        for node in mat.node_tree.nodes:
            img=getattr(node,"image",None)
            if img and img.filepath and not img.packed_file:
                candidate=library/"textures"/img.filepath.replace(chr(92), "/").rsplit("/", 1)[-1]
                if not candidate.is_file():raise FileNotFoundError(candidate)
                img.filepath=str(candidate)
    return data

# All instances keep their scanned topology, UVs, albedo, normals and roughness.
canopy=specimen("tree_small_02","tree_small_02_LOD1")
rocks=specimen("coast_rocks_03","coast_rocks_03_LOD3")
placements=[(-30.1,-28,.31,1.02,.31),(-11.2,-28.5,.31,.81,2.54),(28,-28.1,.31,1.16,1.8),
            (32.4,3.7,.31,1.31,4.18),(-33.2,5.3,.31,1.1,3.5),(-3.6,23.8,.32,1.12,4.84)]
for x,y,z,s,r in placements:
    o=bpy.data.objects.new("Estuary court / forked specimen",canopy);scene.collection.objects.link(o)
    o.location=(x,y,z);o.scale=(s,)*3;o.rotation_euler.z=r;o["source_asset"]="tree_small_02";o["garden_instance"]=True
for x,y,s,r in [(-28.8,-22.4,.16,.2),(-27.3,-22.1,.12,1.6),(27.7,-21.5,.18,2.1),(30.0,-23,.135,3.3)]:
    o=bpy.data.objects.new("Reflecting pool / tidal rock",rocks);scene.collection.objects.link(o)
    o.location=(x,y,-.27);o.rotation_euler.z=r;o.scale=(s,s,s*1.20);o["source_asset"]="coast_rocks_03"
# Linear coping scuppers and a water-level shadow line expose the pool depth.
for x in [-24,-12,0,12,24]:
    for i in range(9): box("Weir / bronze grille",(x+i*.09,-17.76,.062),(.031,.25,.025),dark,.003)
scene["source_edition"]="Estuary Court / 93329f9"
scene["creation_note"]="Twin entrance loggias, folded roof trellises, tide stones and scanned forecourt planting."
OUT.mkdir(exist_ok=True,parents=True)
(OUT/"stillwater-interaction.json").write_text(json.dumps(anchors,indent=2))
additions=[o for o in scene.objects if o not in initial]
for o in additions:o["estuary_detail"]=True
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/"Stillwater.blend"),compress=True,relative_remap=True)
print("ESTUARY",len(additions),"new objects",len(anchors),"inventory anchors",flush=True)
