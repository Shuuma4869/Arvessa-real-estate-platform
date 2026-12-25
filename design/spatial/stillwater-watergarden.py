"""Build the Water Garden edition from the fingerprinted RC. All coordinates are metres."""
import hashlib
import json
import math
import pathlib
import random
import sys

import bpy

here = pathlib.Path(__file__).resolve().parent
root = here.parents[1]
edition = root / ".cache/spatial/closure-eebc5b8/exterior"
edition.mkdir(parents=True, exist_ok=True)
source = root / ".cache/spatial/definitive/exterior-v2/Stillwater.blend"
manifest = json.loads((root / "docs/frontend-definitive/evidence/restore-Stillwater.json").read_text())
with source.open("rb") as stream:
    assert hashlib.file_digest(stream, "sha256").hexdigest() == manifest["sourceSha256"]
bpy.ops.wm.open_mainfile(filepath=str(source))
sys.path.insert(0, str(here))
from production import area, box, cylinder, material, metric_uv

scene = bpy.context.scene
rng = random.Random(32786)
units = json.loads((source.parent / "stillwater-interaction.json").read_text())
assert len(units) == 48
for u in units:
    assert max(abs(x-y) for x,y in zip(scene.objects["UNIT_"+u["id"]].location, u["blender"])) < 0.0001
for im in bpy.data.images:
    if im.source == "FILE" and im.filepath and not im.packed_file:
        p = pathlib.Path(bpy.path.abspath(im.filepath))
        if not p.is_file(): raise FileNotFoundError(p)
        im.filepath = str(p)

oak = bpy.data.materials["oak_veneer_01"]
limestone = bpy.data.materials["marble_01"]
bronze = bpy.data.materials["Bronze aluminium"]
clear = bpy.data.materials["Architectural glazing"]
plaster = bpy.data.materials["Warm architectural plaster"]
foliage_soil = material("Planted humus", (.064,.045,.027), .94)
green = material("Meadow basalt and moss", (.135,.17,.088), .9)
sand = material("Sandblasted ivory limestone",(.61,.59,.49),.76)
clay = material("Fired umber terracotta",(.315,.145,.081),.67)
verdigris = material("Patinated parapet bronze",(.115,.174,.139),.33,.65)
linen = material("Linen solar roller",(.67,.62,.48),.86)
lamp = bpy.data.materials["Warm opaline glass"]

# Exterior glass has a neutral reflection at grazing angles. Balcony glass is
# thinner and clearer than the low-emissivity glazing enclosing the apartments.
coat = clear.node_tree.nodes.get("Principled BSDF")
coat.inputs["Roughness"].default_value = .068
coat.inputs["IOR"].default_value = 1.5
coat.inputs["Base Color"].default_value = (.82,.92,.91,1)
rail_glass = material("Low-iron balcony laminated glass", (.91,.98,.97),.033,0,1,1.5)
for obj in scene.objects:
    if obj.name.startswith(("Glass balcony guard","Return guard glass")):
        obj.data.materials[0] = rail_glass
    if obj.name == "Surrounding ground": obj.data.materials[0] = green

def ribbon(name,points,height,mat,bevel=.025):
    n=len(points)
    vertices=[(x,y,z) for z in [0,height] for x,y in points]
    faces=[tuple(reversed(range(n))),tuple(range(n,n*2))]
    faces += [(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(vertices,[],faces);mesh.update()
    obj=bpy.data.objects.new(name,mesh);scene.collection.objects.link(obj)
    mesh.materials.append(mat);metric_uv(obj)
    if bevel:
        mod=obj.modifiers.new("Hand-finished arris","BEVEL");mod.width=bevel;mod.segments=2
        obj.modifiers.new("Weighted face corners","WEIGHTED_NORMAL")
    return obj

def bed(name,cx,cy,a,b,z,rotation):
    # Asymmetric taper permits stepping around staggered garden islands.
    contour=[]
    for j in range(48):
        t=j*math.tau/48
        x=a*math.cos(t);y=b*math.sin(t)*(.83+.2*math.cos(t))
        contour.append((cx+x*math.cos(rotation)-y*math.sin(rotation),cy+x*math.sin(rotation)+y*math.cos(rotation)))
    curbing=ribbon(name,contour,.35, sand);curbing.location.z=z
    top=ribbon(name+" soil",[(cx+(x-cx)*.972,cy+(y-cy)*.91) for x,y in contour],.035,foliage_soil,.005)
    top.location.z=z+.35

library=root/".cache/spatial/photoreal/library"
forms={
    "island_tree_02":["island_tree_02_LOD1"],
    "shrub_02":[f"shrub_02_{letter}_LOD2" for letter in "abcd"],
    "fern_02":[f"fern_02_{letter}" for letter in "abcd"],
    "grass_medium_01":[f"grass_medium_01_geonodes_tall_{letter}_LOD1" for letter in "abc"],
}
specimens={}
for aid,names in forms.items():
    asset_file=library/aid/(aid+".blend")
    with bpy.data.libraries.load(str(asset_file),link=False) as (available, loaded):
        assert set(names)<=set(available.objects)
        loaded.objects=names
    specimens[aid]=[obj.data for obj in loaded.objects]
    for mesh in specimens[aid]:
        for mat in mesh.materials:
            for node in mat.node_tree.nodes:
                im=getattr(node,"image",None)
                if im and im.filepath and not im.packed_file:
                    # Appended images may remain relative to the source library.
                    expected=library/aid/"textures"/pathlib.Path(im.filepath).name
                    if expected.is_file(): im.filepath=str(expected)

def plant(aid,point,scale,context=False):
    mesh=rng.choice(specimens[aid])
    obj=bpy.data.objects.new(mesh.name,mesh)
    scene.collection.objects.link(obj)
    obj.location=point;obj.scale=(scale,scale,scale*rng.uniform(.9,1.1))
    obj.rotation_euler.z=rng.uniform(0,math.tau)
    obj["source_asset"]=aid;obj["garden_instance"]=True
    if context:obj["context_only"]=True
    return obj

# Replace the five identical raised beds, their buried nursery pots and the
# avenue of identical cassettes with mixed coastal planting and paths.
for object_name in list(scene.objects.keys()):
    obj=scene.objects.get(object_name)
    if obj is None: continue
    if obj.name.startswith(("Garden seat wall","Garden planting top")):
        bpy.data.objects.remove(obj,do_unlink=True)
    elif obj.name.startswith("potted_plant_02 assembly") and obj.location.y < -26:
        for child in list(obj.children):bpy.data.objects.remove(child,do_unlink=True)
        bpy.data.objects.remove(obj,do_unlink=True)

for i,(x,y,a,b) in enumerate([(-29,-28,5.8,1.45),(-13,-28.7,7.4,1.15),(4,-28.4,6.9,1.43),(23,-28.3,8.1,1.35),
    (-33,3,2.1,7),(32.5,-.7,2.4,7.7),(-5,23.5,5.8,2.4),(11,24.3,5.2,2.1)]):
    bed("Coastal garden coping",x,y,a,b,-.045,0)
    if i in (0,2,4,6):plant("island_tree_02",(x+.18*a,y,.34),rng.uniform(.93,1.18))
    for j in range(49):
        t=rng.uniform(0,math.tau);radius=math.sqrt(rng.random())*.78
        xx=x+a*math.cos(t)*radius;yy=y+b*math.sin(t)*radius
        aid=rng.choice(["shrub_02","fern_02","grass_medium_01","grass_medium_01"])
        plant(aid,(xx,yy,.34),rng.uniform(.82,1.18)*(3.8 if aid=="grass_medium_01" else 1))

for tx,ty,tower in ((-16.5,0,"A"),(16.5,1.5,"B")):
    # Articulate each tower separately: a stepped cream loggia on A, and a
    # tall terracotta screen beside B's eastern corner. The unit windows stay put.
    for level in range(6):
        z=.35+level*3.2
        if tower=="A":
            xx=tx-7.9+(level//2)*2.0;front=ty-12.10-(level%2)*.25
            box("West loggia bullnose",(xx,front,z+.035),(8.5,1.08,.22),sand,.09)
            for end in (-1,1):
                box("Loggia profile leg",(xx+end*4.03,front,z+1.52),(.24,.8,2.98),sand,.052)
            if level in (1,3,5):
                box("Loggia planter sill",(xx,front-.25,z+.34),(6.15,.58,.52),verdigris,.045)
                for j in range(5):plant("fern_02",(xx-2.28+j*1.13,front-.22,z+.60),rng.uniform(.67,.93))
        else:
            for j in range(12):
                xx=tx+5.75+j*.45
                fin=box("Terracotta airfoil baguette",(xx,ty-11.84,z+1.52),(.105,.51,2.94),clay,.042)
                fin.rotation_euler.z=math.radians(15+4*j+level*2)
            box("Terracotta screen transom",(tx+8.22,ty-11.84,z+.03),(5.6,.68,.19),clay,.048)
        # Roman blinds at different drops behind selected panes create real
        # occupied/empty patterns and visible shadows without changing inventory.
        for k in range(4):
            if (k*3+level+(tower=="B"))%3==0:continue
            xx=tx+(-6.75 if k%2==0 else 6.75)
            yy=ty+(-9.65 if k<2 else 9.65)
            drop=[.48,1.05,.68,1.59][(level*3+k)%4]
            box("Interior linen shade",(xx+1.05,yy,z+2.91-drop/2),(2.02,.025,drop),linen,.005)
    box("Terrace copper drip",(tx,ty-12.03,19.66),(26.65,.065,.10),verdigris,.014)
    for j in range(8):
        dx=-8.3+j*2.35
        plant("grass_medium_01",(tx+dx,ty-9,20.42),rng.uniform(1.8,2.5))
    # Two shaded landings bracket a completely clear path to the lobby.
    for side in (-1,1):
        for d in range(3):
            zz=.12+d*.11
            box("Limestone landing return",(tx+side*3.3,ty-14.0+d*.46,zz/2),(1.4,.48,zz),sand,.025)
        box("Bronze wall lantern",(tx+side*2.88,ty-14.5,1.9),(.18,.17,.74),bronze,.018)
        box("Fluted glass light",(tx+side*2.88,ty-14.596,1.9),(.11,.035,.59),lamp,.008)

# A slender stone walk crosses the south-west end of the basin, leaving the
# majority of the water mirror open. Its reflected underside reads at eye level.
for i in range(12):
    box("Pool crossing oak slat",(-23+(i-5.5)*.13,-21.8,.14),(.124,8.48,.13),oak,.012)
for side in (-1,1):
    box("Bridge bronze stringer",(-23+side*.7,-21.8,.038),(.085,8.9,.15),bronze,.018)
pool=bpy.data.materials["Water / IOR 1.333"]
shader=pool.node_tree.nodes["Principled BSDF"];shader.inputs["Roughness"].default_value=.055
noise=pool.node_tree.nodes.new("ShaderNodeTexNoise");noise.inputs["Scale"].default_value=5.2
coord=pool.node_tree.nodes.new("ShaderNodeTexCoord")
bump=pool.node_tree.nodes.new("ShaderNodeBump");bump.inputs["Strength"].default_value=.18;bump.inputs["Distance"].default_value=.018
pool.node_tree.links.new(coord.outputs["Object"],noise.inputs["Vector"])
pool.node_tree.links.new(noise.outputs["Fac"],bump.inputs["Height"])
pool.node_tree.links.new(bump.outputs["Normal"],shader.inputs["Normal"])

# Distant illustrative riverbank, a gravel towpath, and a staggered neighbourhood.
# Context is excluded from inventory and from showroom/GLB framing.
water=material("Estuary water",(.11,.22,.235),.24,.28)
def context(obj):obj["context_only"]=True;return obj
context(box("Illustrative estuary",(0,86,-.78),(430,29,.20),water,.02))
context(box("Far bank promenade",(0,103,-.76),(430,4,.22),sand,.02))
for j in range(15):
    xx=-97+(j%8)*25+rng.uniform(-2,2);yy=108+(j//8)*17+rng.uniform(0,4)
    width=rng.uniform(10,18);depth=rng.uniform(6,10);height=rng.choice((4.5,7.2,10))
    context(box("Context residential wing",(xx,yy,height/2-1),(width,depth,height),plaster,.07))
    for floor in range(round(height/3)):
        context(box("Context shaded window band",(xx,yy-depth/2-.03,.3+floor*3),(width*.87,.09,1.12),bronze,.02))
    context(box("Context broken roofline",(xx+width*.1,yy,height-.68),(width*.73,depth*.8,.64),sand,.035))
for i in range(27):
    plant("island_tree_02",(-98+i*7.6+rng.uniform(-2,2),68+rng.uniform(-1.5,1.5),-1.1),rng.uniform(.7,1.48),True)
# Layered outer bank frames the wide-angle plate. Mixed groves flank the
# unbuilt path along the edge, maintaining clear sightlines to both lobbies.
for xx,yy,span in [(-47,-34,13),(-16,-41,10),(12,-42,11),(42,-36,11),(-46,19,15),(56,23,16),(4,42,13)]:
    for j in range(4):
        plant("island_tree_02",(xx+rng.uniform(-span,span),yy+rng.uniform(-3,3),-1.14),rng.uniform(.93,1.85),True)
    for j in range(25):
        plant("shrub_02",(xx+rng.uniform(-span,span),yy+rng.uniform(-3,3),-1.1),rng.uniform(.77,1.59),True)
context(box("Waterfront promenade",(0,-34,-.99),(109,2.8,.36),sand,.075))
# Texture the meadow in metre-space; keep a lower contrast than the building.
meadow=bpy.data.materials["grass_ground"].copy()
meadow.name="Meadow soil and grass"
principled=meadow.node_tree.nodes.get("Principled BSDF")
old_color=principled.inputs["Base Color"].links[0].from_socket
tint=meadow.node_tree.nodes.new("ShaderNodeMixRGB")
tint.blend_type="MULTIPLY"
tint.inputs[0].default_value=.77
tint.inputs[2].default_value=(.41,.61,.30,1)
meadow.node_tree.links.new(old_color,tint.inputs[1])
meadow.node_tree.links.new(tint.outputs[0],principled.inputs["Base Color"])
scene.objects["Surrounding ground"].data.materials[0]=meadow
scene["art_direction"]="Water Garden: pale tiered west loggias, terracotta east veil, dark bronze trim, layered coastal planting."
scene["context_description"]="Illustrative estuary and massing study; no asserted real-world geography or sale inventory."
scene["source_edition"]="Water Garden / eebc5b8"
(edition/"stillwater-interaction.json").write_text(json.dumps(units,indent=2))
bpy.ops.wm.save_as_mainfile(filepath=str(edition/"Stillwater.blend"),compress=True,relative_remap=True)
print("WATER_GARDEN",len(scene.objects),len(units),"anchors",flush=True)
