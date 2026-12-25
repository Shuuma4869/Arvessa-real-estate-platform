"""Tailored linen, joinery and glazed sanitary finishes for the authored A0302 scene.

Blender 4.5 LTS. Input is the portable c182217 archive with packed maps.
Run against a fresh copy so baseline photographs always remain reproducible.
"""
import argparse
import hashlib
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

here = Path(__file__).resolve().parent
root = here.parents[1]
parser = argparse.ArgumentParser()
parser.add_argument("--source", type=Path, default=root / ".cache/spatial/premium-93329f9/sources/A0302-db06c2edb5da.blend")
parser.add_argument("--out", type=Path, default=root / ".cache/spatial/archviz-c182217/interior/A0302.blend")
args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
manifest = json.loads((root / "docs/premium-upgrade/evidence/restore-A0302.json").read_text())
with args.source.open("rb") as stream:
    baseline = hashlib.file_digest(stream, "sha256").hexdigest()
if baseline != manifest["archiveSha256"]:
    raise ValueError("Expected the packed c182217 interior archive.")
bpy.ops.wm.open_mainfile(filepath=str(args.source.resolve()))
sys.path.insert(0, str(here))
from production import CONTRACT, box, curve, material, metric_uv

scene = bpy.context.scene
scene.render.threads_mode = "FIXED"
scene.render.threads = 3
unit = CONTRACT["metresPerLayoutUnit"]
span = 4.4 * unit
cotton = bpy.data.materials["unbleached-flax"]
flax = bpy.data.materials["sage-flax"]
jacquard = bpy.data.materials["tobacco-jacquard"]
brass = bpy.data.materials["Champagne anodised aluminium"]
bronze = bpy.data.materials["Brushed antique copper"]
stone = bpy.data.materials["ambientcg_marble014"]
silk = bpy.data.materials["Butter linen"]
satin = bpy.data.materials["Satin nickel sanitary fittings"]
milk = bpy.data.materials["Glazed ceramic"]
sin, cos, pi, tau = math.sin, math.cos, math.pi, math.tau


def cloth_grid(name, nx, ny, surface, widths, fabric, thickness=0):
    """UV coordinates are continuous in cutting-pattern space, even across returns."""
    verts = [surface(i/nx, j/ny) for j in range(ny+1) for i in range(nx+1)]
    faces = [(a, a+1, a+nx+2, a+nx+1)
             for j in range(ny) for i in range(nx) for a in (j*(nx+1)+i,)]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    mesh.materials.append(fabric)
    uv = mesh.uv_layers.new()
    for face in mesh.polygons:
        face.use_smooth = True
        for li in face.loop_indices:
            vi = mesh.loops[li].vertex_index
            uv.data[li].uv = (vi%(nx+1)/nx*widths[0], vi//(nx+1)/ny*widths[1])
    if thickness:
        hem = obj.modifiers.new("Turned textile edge", "SOLIDIFY")
        hem.thickness = thickness
    return obj


def turned(name, pos, profile, finish, flutes=0):
    """Actual material section of a slip-cast pump bottle, including its shoulder."""
    count = 80
    vertices = []
    for radius, z in profile:
        for i in range(count):
            angle = i*tau/count
            r = radius*(1 + (.025*cos(angle*flutes) if flutes else 0))
            vertices.append((r*cos(angle), r*sin(angle), z))
    faces = [(j*count+i, j*count+(i+1)%count, (j+1)*count+(i+1)%count, (j+1)*count+i)
             for j in range(len(profile)-1) for i in range(count)]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    obj.location = pos
    mesh.materials.append(finish)
    metric_uv(obj, .24)
    for face in mesh.polygons:
        face.use_smooth = True
    return obj


def dress_bed(center, index):
    # Bedquilt is tailored to the actual 1.90 x 2.10 mattress. A sewn box channel
    # compresses the fill. The folded-back top panel has its own face and return.
    tone = flax if index == 0 else jacquard
    def quilt(u, v):
        x = (u-.5)*2.38
        y = -3.18 + 2.35*v + .032*sin(x*3.9)
        side = max(0, abs(x)-.92)
        foot = max(0, .11-v)
        dx = .94 + .06*math.tanh((abs(x)-.94)/.06) if abs(x)>.94 else abs(x)
        px = math.copysign(dx, x)
        phase_x = 7*u + .06*sin(v*9+index)
        phase_y = 5*v + .04*sin(u*11+index)
        fill = .026*(abs(sin(pi*phase_x))*abs(sin(pi*phase_y)))**.65
        gather = .011*sin(29*x+v*3.5)*sin(pi*v) + .005*sin(40*v+u*12)
        drop = side*1.48 + foot*1.65
        return (center+px, y+.13*foot, .797+fill+gather-drop)
    cloth_grid("Chambre | stitched box quilt", 100, 70, quilt, (9.4,6.2), cotton, .008)
    def turnback(u, v):
        x,y,z = quilt(u, .59+.18*v)
        lift = .008 + .011*sin(pi*v) + .003*sin(u*14+v*2)
        return (x, y+.025*sin(u*7+index), z+lift)
    cloth_grid("Chambre | folded linen facing", 80, 18, turnback, (9.4,1.2), tone, .014)
    for v in (.10,.19):
        curve("Chambre | facing cord", [turnback(i/94,v) for i in range(95)], .003, cotton)

    # The contrasting jacquard coverlet is dressed across the footboard.
    # Sampling the quilt surface at the same pattern coordinates keeps contact
    # with the down filling and carries the side returns through the same fold.
    def coverlet(u,v):
        t=.155 + .222*v + .020*sin(u*2*pi+.4*index) + .010*u
        x,y,z=quilt(u,t)
        return (x,y,z+.008+.007*sin(pi*v)**2)
    cover = jacquard if index == 0 else flax
    cloth_grid("Chambre | jacquard coverlet",90,22,coverlet,(6.9,1.55),cover,.004)
    for edge in (.04,.078,.92,.96):
        curve("Chambre | pick stripe", [coverlet(i/86,edge) for i in range(87)],.002, cotton)
    # Leave a portion of the bronze clerestory visible through a half-open,
    # balanced Roman shade. Stitched transverse pockets carry each rod.
    full_width = span-.89
    top = 2.595
    amplitude = .12 if index == 0 else .105
    for rank in range(3):
        def shade(u, v):
            slack = sin(pi*u)*.026 + .005*sin(u*9+index)
            return (center+(u-.5)*full_width,
                    -.045-.065*sin(pi*v)-.008*slack,
                    top-.064*rank-amplitude*v-slack*(rank+v)/3)
        cloth_grid("Clerestory | linen cascade", 32, 12, shade, (full_width/.27,.6), cotton, .003)
        curve("Clerestory | stitched rod pocket", [shade(i/48,.94) for i in range(49)], .003, silk)
    # Turned travertine tops retain a visible return underneath. An ebonized
    # shadow line separates the stone from the solid timber pedestal.
    for side in (-1,1):
        night_x=center+side*1.33
        turned("Night table | honed stone top",(night_x,-.95,.491),
               [(.219,0),(.241,.004),(.26,.012),(.265,.021),(.26,.029),(.249,.034),(.002,.034)],stone)
        turned("Night table | bronze ring",(night_x,-.95,.475),
               [(.22,0),(.244,.003),(.244,.012),(.219,.016)],bronze)
        box("Night table | shadow plinth",(center+side*1.33,-.95,.062),(.32,.32,.075),bronze,.018)
    # Two cut panels meet in a narrow Oxford flange. Geometry follows the
    # compressed corners and the pinches of each sewn envelope, including back.
    for side in (-1, 1):
        theta = .48 + .075*side
        yaw = side*(.055 if index else .034)
        def pillow(u, v, face):
            a,b = u*2-1,v*2-1
            env_x = max(0,1-a*a)
            env_z = max(0,1-b*b)
            loft = (env_x*env_z)**.51
            x = a*.414*(1-.048*abs(b)**6) + .009*sin(b*9+side)*(abs(a)**3)
            up = b*.215*(1-.095*abs(a)**6) + .017*sin(a*5.4+side)*abs(b)**2
            up += side*.019*a - .018*math.exp(-((a-.35*side)/.27)**2)*b*b
            near_seam = max(abs(a),abs(b))
            pucker = (.018*sin(24*a-4*b*b+side)+.014*sin(21*b+5*a*a))*near_seam**3
            deep = face*(.004+.153*loft+pucker*loft) - .014*env_x
            y = deep*cos(theta)+up*sin(theta)
            z = up*cos(theta)-deep*sin(theta)
            return (center+side*.431 + x*cos(yaw)-y*sin(yaw),
                    -1.13 + y*cos(yaw)+x*sin(yaw), .946+z)
        for face in (-1,1):
            cloth_grid("Chambre | Oxford sleeping pillow",38,26,
                       lambda u,v: pillow(u,v,face), (3.4,1.8),cotton,.0025)
        perimeter = ([(i/48,0) for i in range(48)]+[(1,j/28) for j in range(28)]
                    +[(1-i/48,1) for i in range(48)]+[(0,1-j/28) for j in range(28)])
        for inset in (0,.053):
            border=[pillow(inset+u*(1-2*inset), inset+v*(1-2*inset),-1) for u,v in perimeter]
            curve("Chambre | flange stitching",border,.003 if inset==0 else .0018,cotton,True)

for old in list(scene.objects):
    if old.name.startswith(("Indigo linen throw","Jacquard bedspread","Rolled cotton towel","Flax pillow / sewn envelope","Draped cotton duvet","Bronze towel bracket")):
        bpy.data.objects.remove(old,do_unlink=True)
for i in range(2):
    dress_bed((i+.5)*span,i)

def roll_towel(label, x, y, z, phase):
    # Open spiral with a loose free tail. Each end exposes real concentric
    # layers, and the jacquard border follows the continuous unwrapped mesh.
    def loop(u,v):
        t = u*tau*3.38 + phase
        radius = .026 + .050*u + .002*cos(t*3+v*4)
        return (x+radius*cos(t), y+(v-.5)*.30+.004*sin(t+.7)*v, z+radius*sin(t))
    cloth_grid(label,110,12,loop,(4.0,1.2),cotton,.0045)
    for v in (.065,.09,.91,.935):
        curve("Bath linen | woven border", [loop(i/105,v) for i in range(106)], .0019, flax)

bowl_x = 2*span+.48
for k in range(3):
    roll_towel("Guest bath | rolled bath linen",bowl_x-.23+k*.23,-2*unit-.37,.604,.34+k*.65)

celadon = bpy.data.materials["Glazed celadon ceramic"]
for i, wall in enumerate((0,-2*unit)):
    
    accessory_x = bowl_x + (.35 if i == 0 else .31)
    y = wall-.36
    top = .942 if i == 0 else .93
    body = celadon if i == 0 else milk
    turned("Vanity | refillable dispenser",(accessory_x,y,top),
           [(.028,.001),(.035,.003),(.037,.008),(.037,.119),(.034,.129),(.019,.140),(.014,.142)],body,16)
    turned("Vanity | threaded pump",(accessory_x,y,top),
           [(.015,.140),(.016,.143),(.016,.155),(.006,.156),(.006,.17),(.012,.172),(.012,.179)],satin)
    curve("Vanity | cast pump lever",[(accessory_x,y,top+.177),(accessory_x+.038,y,top+.177),
                                     (accessory_x+.043,y,top+.172)],.005,satin)
    # Match real vessel sink waste diameters and keep the drain inside the bowl.
    drain_x = bowl_x
    drain_y = wall-.35
    turned("Vanity | slotted drain flange",(drain_x,drain_y,top+.023),
           [(.022,0),(.025,.002),(.024,.004),(.016,.005)],brass if i == 0 else satin)
    turned("Vanity | pop-up plug",(drain_x,drain_y,top+.024),
           [(.001,.002),(.018,.002),(.018,.004),(.015,.006),(.001,.007)],satin)

# Loop a guest towel over the front vanity rail, including both ends, actual
# thickness and narrow woven selvages. The rail sits clear of the cabinet.
rail_z = .813
rail_y = -.661
for xx in (bowl_x-.28,bowl_x+.03):
    curve("Guest rail | return",[(xx,-.599,rail_z),(xx,rail_y,rail_z)],.009,brass)
curve("Guest rail | hand towel",[(bowl_x-.28,rail_y,rail_z),(bowl_x+.03,rail_y,rail_z)],.010,brass)
def hung_towel(u,v):
    # A continuous centre fold wraps the bar through half a turn.
    a=(u-.5)
    if v<.46:
        t=v/.46
        y,z=rail_y+.015,rail_z-.24*(1-t)
    elif v<.55:
        angle=(v-.46)/.09*pi
        y,z=rail_y+.015*cos(angle),rail_z+.017*sin(angle)
    else:
        t=(v-.55)/.45
        y,z=rail_y-.015-.018*t,rail_z-.35*t
    loose=abs(2*v-1)**.8
    return (bowl_x-.126+.251*a,y+.009*sin(3*tau*u+.34)*loose,z+.008*sin(2*tau*u+.5)*loose)
cloth_grid("Guest rail | woven hand towel",35,48,hung_towel,(1,2.4),cotton,.003)
for stripe in (.91,.928,.946):
    curve("Guest towel | pinstripe", [hung_towel(i/45,stripe) for i in range(46)],.0015,flax)

# A new ceramic finish uses a meter-scale, baked glaze field, so the web
# shader gets the same roughness and undulating highlights as the Cycles stills.
for idx in range(6):
    mat = bpy.data.materials.get(f"Kiln green {idx}")
    if mat is None:
        continue
    mat.node_tree.nodes["Principled BSDF"].inputs["Coat Weight"].default_value=.58
    mat.node_tree.nodes["Principled BSDF"].inputs["Coat Roughness"].default_value=.235
    for label,socket in (("glaze-normal","Normal"),("glaze-roughness","Roughness")):
        path=args.out.parent/(label+".png")
        image=bpy.data.images.load(str(path.resolve()),check_existing=True)
        image.colorspace_settings.name="Non-Color"
        image.pack()
        tex=mat.node_tree.nodes.new("ShaderNodeTexImage")
        tex.label=label
        tex.image=image
        if socket=="Normal":
            normal=mat.node_tree.nodes.new("ShaderNodeNormalMap")
            normal.inputs["Strength"].default_value=.28
            mat.node_tree.links.new(tex.outputs["Color"],normal.inputs["Color"])
            mat.node_tree.links.new(normal.outputs["Normal"],mat.node_tree.nodes["Principled BSDF"].inputs["Normal"])
        else:
            mat.node_tree.links.new(tex.outputs["Color"],mat.node_tree.nodes["Principled BSDF"].inputs[socket])
for obj in scene.objects:
    if obj.name.startswith("Kiln glazed finger tile"):
        metric_uv(obj, .37)
        # Vary the cut from the same repeatable fired-glaze normal field.
        for coord in obj.data.uv_layers.active.data:
            coord.uv.x += .37*sin(obj.location.x*47+obj.location.z*19)
            coord.uv.y += .23*cos(obj.location.x*30+obj.location.z*23)

scene["parent_archive_sha256"]=baseline
scene["revision"]="A0302 / Chambre et Bain / tailored box quilt, Roman linen shades and fired glaze"
args.out.parent.mkdir(parents=True,exist_ok=True)
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(args.out.resolve()), compress=True)

(args.out.parent / 'premium-interior.json').write_text(json.dumps({
    'parentArchiveSha256':baseline,'author':'ARVESSA','externalAssetsAdded':[],
    'sourceGeometry':['Oxford sleeping pillows','box-stitched quilts','linen coverlets',
                      'Roman shades','rolled bath linen','hand towel on rail','pump dispensers','honed stone night tables'],
    'originalMaps':['glaze-normal.png','glaze-roughness.png']
},indent=2)+'\n',encoding='utf8')
