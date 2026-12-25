"""Build the Stillwater arcade study on the fingerprinted, packed c182217 scene.

The loggias, bent-wood furniture and rain-garden basins carry no inventory IDs.
Metric mesh prototypes are shared between instances and between runtime and Cycles.
"""
import hashlib
import json
import math
from pathlib import Path
import random
import sys

import bpy
from mathutils import Vector

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUT = ROOT / ".cache/spatial/architectural-c182217/exterior"
BASE = ROOT / ".cache/spatial/premium-93329f9/sources/Stillwater-9649df0f4adf.blend"
EXPECTED = "958754b2139b2d9abd54a6ce5f1681fb20edd7f360e74a371e437a66af4a5b36"
with BASE.open("rb") as source:
    assert hashlib.file_digest(source, "sha256").hexdigest() == EXPECTED
bpy.ops.wm.open_mainfile(filepath=str(BASE))
sys.path.insert(0, str(HERE))
from production import metric_uv, material

scene = bpy.context.scene
source_map = ROOT / "apps/web/public/spatial-flagships/stillwater-interaction.json"
anchors = json.loads(source_map.read_text())
assert len(anchors) == 48
for a in anchors:
    assert (scene.objects["UNIT_" + a["id"]].location - Vector(a["blender"])).length < .0001

rng = random.Random(1955)
stone = bpy.data.materials["marble_01"]
oak = bpy.data.materials["oak_veneer_01"]
metal = bpy.data.materials["Patinated parapet bronze"]
linen = bpy.data.materials["Outdoor woven cushions"]
cord = material("Outdoor flax piping", (.52,.396,.24), .88)
lining = material("Recess / oxidised brass", (.13,.095,.061), .49, .69)
soil = material("Planted silt", (.082,.060,.044), .96)
collection = bpy.data.collections.new("Stillwater / Arcade and tidal garden")
scene.collection.children.link(collection)

def mesh_object(name, verts, faces, mat, bevel=0):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    mesh.materials.append(mat)
    metric_uv(obj)
    if bevel:
        mod = obj.modifiers.new("Eased edge", "BEVEL")
        mod.width = bevel
        mod.segments = 2
        obj.modifiers.new("Face normals", "WEIGHTED_NORMAL")
    return obj

def block(name, x, y, z, w, d, h, mat):
    return mesh_object(name, [(x+u*w/2,y+v*d/2,z+t*h/2)
        for t in (-1,1) for u,v in ((-1,-1),(1,-1),(1,1),(-1,1))],
        [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)], mat,.012)

def sweep(name, path, radius, mat, count=8):
    # Rotation-minimizing frames along the bent wood or cord centerline.
    path = [Vector(p) for p in path]
    verts = []
    tangent_axis = Vector((1,0,0))
    for i, p in enumerate(path):
        tangent = (path[min(i+1,len(path)-1)]-path[max(0,i-1)]).normalized()
        axis = tangent.cross(tangent_axis)
        if axis.length < .001:
            axis = tangent.cross(Vector((0,1,0)))
        axis.normalize()
        normal = tangent.cross(axis)
        for j in range(count):
            theta = math.tau*j/count
            verts.append(tuple(p + radius*(axis*math.cos(theta) + normal*math.sin(theta))))
    faces = [(i*count+j,i*count+(j+1)%count,(i+1)*count+(j+1)%count,(i+1)*count+j)
             for i in range(len(path)-1) for j in range(count)]
    faces.extend([tuple(reversed(range(count))),tuple((len(path)-1)*count+j for j in range(count))])
    obj = mesh_object(name, verts, faces, mat)
    for f in obj.data.polygons[:-2]: f.use_smooth=True
    return obj

def move_set(parts, locations):
    for i,(x,y,z,angle) in enumerate(locations):
        for part in parts:
            obj=part if i==0 else part.copy()
            if i: collection.objects.link(obj)
            obj.location=(x,y,z)
            obj.rotation_euler.z=angle

def arcade(width=4.4, height=5.92):
    """Paired, two-storey sprung arches. The intrados has a real deep reveal."""
    parts=[]
    spring=height-1.25
    inner=width/2-.25
    # Fourteen individually cut voussoirs with an open mortar joint at each interface.
    for j in range(14):
        a=math.pi*j/14+.0025
        b=math.pi*(j+1)/14-.0025
        verts=[]
        for depth in (-.39,.39):
            for t in (a,(2*a+b)/3,(a+2*b)/3,b):
                verts.extend([(inner*math.cos(t),depth,spring+1.04*math.sin(t)),
                              ((inner+.23)*math.cos(t),depth,spring+1.32*math.sin(t))])
        faces=[]
        for k in (0,2,4):
            faces.extend([(k,k+2,k+3,k+1),(8+k+1,8+k+3,8+k+2,8+k),
                          (k+1,k+3,8+k+3,8+k+1),(8+k,8+k+2,k+2,k)])
        faces.extend([(0,1,9,8),(7,6,14,15)])
        parts.append(mesh_object("Cut limestone arch / radial joint",verts,faces,stone,.009))
    for sign in (-1,1):
        x=sign*(inner+.115)
        for j in range(3):
            parts.append(block("Dressed jamb / bed joint",x,0,(j+.5)*spring/3,.23,.78,spring/3-.014,stone))
        parts.append(block("Loggia / bronze side reveal",sign*(inner-.02),.325,spring/2,.052,.15,spring,lining))
    return parts

# Loggia and solar veil respond differently to west and south light. Leave the
# room windows and lobby doors clear, and carry every new pier to the sill.
for tx,ty,angle in ((-16.5,0,0),(16.5,1.5,0)):
    xx=tx+(4.65 if tx<0 else -6.55)
    move_set(arcade(),[(xx+offset,ty-11.92,.51+pair*6.4,angle)
                        for pair in range(3) for offset in (-2.12,2.12)])
    for pair in range(3):
        block("Stone spring course",xx,ty-11.90,.39+pair*6.4,8.65,.94,.20,stone)

def clerestory_tile():
    # A pierced terracotta tile: front and back faces meet four tapered rims.
    # Each quadrant is a full annulus with a square perimeter and scalloped void.
    verts=[]
    faces=[]
    for ix in (-1,1):
        for iz in (-1,1):
            start=len(verts)
            for depth,radius in ((-.079,.91),(.079,.72)):
                for ring in ("outside","inside"):
                    for j in range(16):
                        t=math.tau*j/16
                        c,s=math.cos(t),math.sin(t)
                        if ring=="outside":
                            dx=.092*c/max(abs(c),abs(s))
                            dz=.092*s/max(abs(c),abs(s))
                        else:
                            dx=.076*radius*c*(1+.23*s)
                            dz=.078*radius*s
                        verts.append((ix*.092+dx,depth,iz*.092+dz))
            for j in range(16):
                k=(j+1)%16
                for face in ((j,k,k+16,j+16),(32+j,48+j,48+k,32+k),
                             (16+j,16+k,48+k,48+j),(k,j,32+j,32+k)):
                    faces.append(tuple(start+n for n in face))
    return mesh_object("Clerestory / pierced clay",verts,faces,bpy.data.materials["Fired umber terracotta"])

# Each screen shades the service spine. An open sill above the entrance
# preserves the walk from the pool deck to the reception.
tile=clerestory_tile()
positions=[]
for tx,ty in ((-16.5,0),(16.5,1.5)):
    for floor in range(1,6):
        z=.35+floor*3.2
        block("Clerestory / stone sub-sill",tx,ty-10.54,z+.30,2.58,.52,.14,stone)
        for row in range(6):
            for col in range(6):
                positions.append((tx+(col-2.5)*.38,ty-10.65,z+.57+row*.38,0))
move_set([tile],positions)

# Reuse the existing upholstered base and add a full three-dimensional back
# and steam-bent rails. The original cushions already determine seat height.
chair = []
for side in (-1,1):
    x=side*.36
    chair.append(sweep("Steam bent ash / front leg and arm",
        [(x,-.26,-.42),(x,-.30,-.23),(x,-.34,.08),(x,-.28,.21),
         (x,-.16,.235),(x,.30,.23),(x,.36,.30)],.031,oak))
    chair.append(sweep("Steam bent ash / rear leg and stile",
        [(x,.38,-.42),(x,.27,-.08),(x,.29,.19),(x,.38,.52)],.034,oak))
for z in (.18,.50):
    chair.append(sweep("Back rail / curved ash",
        [(-.38,.32,z),(-.19,.365,z+.025),(0,.38,z+.035),(.19,.365,z+.025),(.38,.32,z)],.030,oak))
for j in range(19):
    x=-.33+j*.66/18
    bow=1-(x/.38)**2
    chair.append(sweep("Woven back / tensioned flax",
        [(x,.32+.06*bow,.18+.035*bow),(x,.327+.07*bow,.34+.04*bow),
         (x,.32+.06*bow,.50+.035*bow)],.009,cord,5))
chairs=sorted((o for o in scene.objects if o.name.startswith("Balcony seat")),key=lambda o:o.name)
assert len(chairs)==48
move_set(chair,[(s.location.x,s.location.y,s.location.z,math.pi if s.location.y<0 else 0) for s in chairs])

# Extended context: winding wetland strips front and west, with visible soil,
# bank top, reeds and mixed canopies. These are illustrative off-site planting.
def bank(cx,cy,rx,ry,angle):
    contour=[]
    for i in range(72):
        t=math.tau*i/72
        u=rx*math.cos(t)
        v=ry*math.sin(t)*(.85+.16*math.cos(2*t))
        contour.append((cx+u*math.cos(angle)-v*math.sin(angle),
                        cy+u*math.sin(angle)+v*math.cos(angle)))
    n=len(contour)
    verts=[(cx,cy,-.6)]
    for scale,z in ((.72,-.75),(1,-1.14)):
        verts.extend([(cx+(x-cx)*scale,cy+(y-cy)*scale,z) for x,y in contour])
    faces=[(0,1+j,1+(j+1)%n) for j in range(n)]
    faces.extend([(1+j,1+n+j,1+n+(j+1)%n,1+(j+1)%n) for j in range(n)])
    obj=mesh_object("Rain garden / planted berm",verts,faces,soil)
    obj["context_only"]=True
    return contour

existing={}
for obj in scene.objects:
    key=obj.get("source_asset")
    if obj.type=="MESH" and key in {"fern_02","shrub_02","grass_medium_01","island_tree_02","tree_small_02"}:
        existing.setdefault(key,{})[obj.data.name]=obj.data
for i,(cx,cy,rx,ry,angle) in enumerate([(-24,-39,15,3,-.19),(13,-40,19,3,.085),
    (-44,-17,13,4,1.2),(-42,17,15,4,1.5),(26,37,14,4,-.1),(-20,37,14,4,-.06)]):
    bank(cx,cy,rx,ry,angle)
    for j in range(105):
        t=rng.random()*math.tau
        radial=math.sqrt(rng.random())*.93
        u=rx*radial*math.cos(t)
        v=ry*radial*math.sin(t)*(.85+.16*math.cos(2*t))
        x=cx+u*math.cos(angle)-v*math.sin(angle)
        y=cy+u*math.sin(angle)+v*math.cos(angle)
        key=("tree_small_02" if j<2 and i!=0 else "island_tree_02" if j==2 else
             "shrub_02" if j%5==0 else "fern_02" if j%4==0 else "grass_medium_01")
        mesh=rng.choice(list(existing[key].values()))
        obj=bpy.data.objects.new("Rain garden / "+key,mesh)
        collection.objects.link(obj)
        s=rng.uniform(.72,1.25)*(3.9 if key=="grass_medium_01" else 1)
        obj.scale=(s,s,s*rng.uniform(.9,1.12))
        obj.location=(x,y,-.68-.38*radial**2)
        obj.rotation_euler.z=rng.uniform(0,math.tau)
        obj["source_asset"]=key
        obj["context_only"]=True
scene["source_edition"]="Stillwater / arcade and tidal garden"
for obj in collection.objects:
    obj["arcade_edition"]=True
OUT.mkdir(parents=True,exist_ok=True)
(OUT/"stillwater-interaction.json").write_text(json.dumps(anchors,indent=2))
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/"Stillwater.blend"),compress=True)
print("ARCADE", len(collection.objects), len(anchors), flush=True)
