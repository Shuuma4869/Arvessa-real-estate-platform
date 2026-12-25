"""Build the v3 interior from the verified v2 scene. Units are metres in Blender Z-up."""
from pathlib import Path
import hashlib
import json
import math
import random
import sys

import bpy
from mathutils import Vector

here = Path(__file__).resolve().parent
root = here.parents[1]
source = root / '.cache/spatial/definitive/interior-v2/A0302.blend'
target = root / '.cache/spatial/quality-closure/interior-v3/A0302.blend'
target.parent.mkdir(parents=True, exist_ok=True)
previous = json.loads((root / 'docs/frontend-definitive/evidence/restore-A0302.json').read_text())
with source.open('rb') as stream:
    assert hashlib.file_digest(stream, 'sha256').hexdigest() == previous['sourceSha256']
bpy.ops.wm.open_mainfile(filepath=str(source))
sys.path.insert(0, str(here))
from production import CONTRACT, area, box, curve, cylinder, material, metric_uv

scene = bpy.context.scene
scene.render.threads_mode = 'FIXED'
scene.render.threads = 6
rng = random.Random(302)
tau = 2 * math.pi
scale = CONTRACT['metresPerLayoutUnit']
bed_span = 4.4 * scale
W = CONTRACT['layout']['width'] * scale
D = CONTRACT['layout']['depth'] * scale
old = list(scene.objects)
oak = bpy.data.materials['oak_veneer_01']
metal = bpy.data.materials['Champagne anodised aluminium']
linen = bpy.data.materials['Cotton bedding']
stone = bpy.data.materials['ambientcg_marble014']
milk = bpy.data.materials['Glazed ceramic']
opal = bpy.data.materials['Satin opal diffuser']
mirror = bpy.data.materials['Mirror silver']
ink = bpy.data.materials['Deep forest joinery']

def dye(base, name, color):
    m = base.copy()
    m.name = name
    p = m.node_tree.nodes.get('Principled BSDF')
    for link in list(p.inputs['Base Color'].links):
        m.node_tree.links.remove(link)
    p.inputs['Base Color'].default_value = (*color, 1)
    return m

moss = dye(linen, 'Fern washed linen', (.11,.18,.115))
copper = dye(linen, 'Paprika washed linen', (.40,.115,.056))
cream = dye(linen, 'Butter linen', (.86,.70,.46))
blue = dye(linen, 'Indigo ticking', (.062,.105,.15))
clay = material('Smoked terracotta slip', (.275,.10,.061), .3)
walnut = dye(oak, 'Fumed oak quarter cut', (.13,.069,.033))
cane = material('Unbleached cane reed', (.48,.31,.17), .62)
jade = material('Glazed celadon ceramic', (.115,.23,.22), .2)
green = material('Mineral green grout', (.086,.13,.11), .78)
bone = material('Limestone grout', (.59,.49,.36), .85)
copper_metal = material('Brushed antique copper', (.51,.24,.105), .29,.84)
tiles = [material(f'Kiln green {n}',(.068*k,.175*k,.149*k),.23+.012*n)
         for n,k in enumerate((.78,.88,.94,1,1.12,1.21))]
plaster = bpy.data.materials['Warm lime plaster']
book_mats = [moss,blue,clay,cream,walnut]
def center(obj):
    if obj.type == 'LIGHT':
        return obj.location
    return obj.matrix_world @ (sum((Vector(c) for c in obj.bound_box),Vector()) / 8)

def finish(obj,mat):
    if obj.data.users>1: obj.data=obj.data.copy()
    obj.data.materials.clear()
    obj.data.materials.append(mat)

def mesh(name, verts, faces, mat, smooth=True):
    data=bpy.data.meshes.new(name)
    data.from_pydata(verts,[],faces)
    data.update()
    obj=bpy.data.objects.new(name,data)
    scene.collection.objects.link(obj)
    data.materials.append(mat)
    metric_uv(obj, .48)
    if smooth:
        for face in data.polygons: face.use_smooth=True
    return obj

def vessel(name, pos, profile, mat, elliptic=1, ring_ribs=0, ribs=.0, sides=64):
    """Revolve an explicit potter's section, including the interior return and lip."""
    vertices=[]
    for radius,height in profile:
        for k in range(sides):
            angle=tau*k/sides
            r=radius*(1+ribs*math.cos(ring_ribs*angle))
            vertices.append((r*math.cos(angle),r*math.sin(angle)*elliptic,height))
    faces=[(j*sides+i,j*sides+(i+1)%sides,(j+1)*sides+(i+1)%sides,(j+1)*sides+i)
           for j in range(len(profile)-1) for i in range(sides)]
    obj=mesh(name,vertices,faces,mat)
    obj.location=pos
    return obj

def oval(name,pos,rx,rz,depth,mat):
    v=[(rx*math.cos(tau*i/80),y,rz*math.sin(tau*i/80))
       for y in [depth/2,-depth/2] for i in range(80)]
    f=[tuple(reversed(range(80))),tuple(range(80,160))]+[(i,(i+1)%80,(i+1)%80+80,i+80) for i in range(80)]
    obj=mesh(name,v,f,mat,False);obj.location=pos
    return obj

def cushion(name,cx,cy,cz,width,height,depth,cloth,tilt=0):
    """Sewn envelope with pinched corners, inward seams and a crowned two-sided fill."""
    n=26
    vertices=[];faces=[]
    for side in (1,-1):
        for j in range(n+1):
            v=2*j/n-1
            for i in range(n+1):
                u=2*i/n-1
                fade=max(0,(1-u*u)*(1-v*v))**.54
                edge=max(abs(u),abs(v))
                pinch=(.04*math.cos(17*u+4*v)+.035*math.cos(22*v-3*u))*edge**4
                vertices.append((u*width/2*(1-.08*v*v), -side*depth*(.09+.91*fade)*(1+pinch), v*height/2*(1-.09*u*u)))
    layer=(n+1)**2
    for j in range(n):
        for i in range(n):
            a=j*(n+1)+i;f=(a,a+1,a+n+2,a+n+1);faces.extend((f,tuple(layer+k for k in reversed(f))))
    boundary=list(range(n+1))+[j*(n+1)+n for j in range(1,n+1)]+[n*(n+1)+i for i in reversed(range(n))]+[j*(n+1) for j in reversed(range(1,n))]
    for i,a in enumerate(boundary):
        b=boundary[(i+1)%len(boundary)];faces.append((a,a+layer,b+layer,b))
    obj=mesh(name,vertices,faces,cloth)
    obj.location=(cx,cy,cz);obj.rotation_euler.x=tilt
    seam=curve(name+' welt',[(vertices[a][0],0,vertices[a][2]) for a in boundary],.004,cloth,True)
    seam.parent=obj

def throw(name,cx,cy,cz,width,length,mat,variant):
    nx,ny=68,52;verts=[];faces=[]
    for j in range(ny+1):
        v=j/ny
        for i in range(nx+1):
            u=i/nx
            edge=max(0,(abs(2*u-1)-.84)/.16)
            # Long gravity fold with isolated fan-shaped puckers at the two hems.
            shoulder = math.exp(-((u-.19)/.18)**2) + .7*math.exp(-((u-.83)/.15)**2)
            fold = .014*math.sin(12*u+2*v+variant) + .023*shoulder*math.sin(27*u+4*v)
            verts.append((cx+width*(u-.5),cy+length*(v-.5)+.045*math.sin(4*u+v),cz+fold-edge*edge*.23))
            if i and j:
                a=j*(nx+1)+i;faces.append((a-nx-2,a-nx-1,a,a-1))
    obj=mesh(name,verts,faces,mat)
    obj.modifiers.new('Rolled fabric edge','SOLIDIFY').thickness=.009
    # Actual selvage and stitch rows follow the distorted cloth rather than a planar decal.
    for j in (2,4,ny-3):
        curve(name+' border',[verts[j*(nx+1)+i] for i in range(nx+1)],.003,cream)
    for i in range(2,nx,2):
        x,y,z=verts[i]
        curve(name+' fringe',[(x,y,z),(x+.003,y-.024,z-.007),(x+.009,y-.042,z-.022)],.0025,mat)

def book(name,x,y,z,w,h,d,mat):
    box(name+' paper',(x,y,z),(w*.97,d*.96,h*.68),cream,.001)
    for side in (-1,1):
        box(name+' cover',(x,y,z+side*h*.43),(w,d,h*.1),mat,.001)

for obj in old:
    if obj.type not in ('MESH','CURVE','LIGHT'): continue
    point=center(obj)
    second=point.x>bed_span
    if obj.name.startswith(('Headboard','Cotton pillow','Pillow piping','Flax runner','Linen lampshade','Lamp stem','Opal reading lamp throat','Opal lamp room bounce','Warm bedside')):
        bpy.data.objects.remove(obj,do_unlink=True)
    elif second and obj.name.startswith(('Solid oak headboard reeding','Wardrobe reveal')):
        bpy.data.objects.remove(obj,do_unlink=True)
    elif obj.name.startswith(('Vanity mirror','WC ceramic')):
        bpy.data.objects.remove(obj,do_unlink=True)
    elif obj.name.startswith('Draped cotton duvet') and point.x>bed_span:
        finish(obj,cream)
    elif obj.name.startswith('Built in wardrobe') and second:
        finish(obj,walnut)

for index in range(2):
    cx=bed_span*(index+.5)
    if index==0:
        # Nine stitched channels, side wings and stone nightstands in the garden bedroom.
        for j in range(9):
            z=1.50+.1*math.cos((j-4)*math.pi/8)
            box('Fern channeled headboard',(cx+(j-4)*.247,-.53,z/2+.13),(.248,.22,z),moss,.095)
        for sign in (-1,1):
            wing=box('Foam wrapped wing',(cx+sign*1.17,-.67,.94),(.15,.34,1.38),moss,.073)
            wing.rotation_euler.z=sign*.24
            vessel('Turned limestone lamp',(cx+sign*1.33,-.95,.52),[(.10,0),(.093,.025),(.067,.055),(.047,.16),(.05,.20),(.09,.225)],stone)
            vessel('Pleated silk shade',(cx+sign*1.33,-.95,.738),[(.20,0),(.205,.01),(.105,.255),(.102,.258)],cream,ring_ribs=24,ribs=.024,sides=120)
            area('Bedside reading pool',(cx+sign*1.33,-.95,.755),(cx+sign*.93,-1.35,.65),9,.14,(1,.78,.52))
        throw('Olive merino end blanket',cx,-2.58,.775,2.20,.75,moss,.2)
    else:
        # A joiner's four-post bed. Cross rails are kept below the clerestory.
        for sign in (-1,1):
            cylinder('Walnut pencil post',(cx+sign*1.035,-.63,.95),.035,1.87,walnut,24)
            cylinder('Bedpost brass ferrule',(cx+sign*1.035,-.63,1.89),.038,.035,metal,32)
            suspension = cylinder('Canopy suspension',(cx+sign*1.035,-2.99,2.37),.008,1.00,metal,20)
            suspension['cutaway'] = True
            box('Four poster side rail',(cx+sign*1.035,-1.81,1.853),(.056,2.42,.067),walnut)
        for y in (-.63,-2.99):
            box('Four poster end rail',(cx,y,1.853),(2.12,.054,.067),walnut)
        box('Inset rattan frame',(cx,-.53,.90),(2.07,.11,1.43),walnut,.03)
        box('Rattan upholstered backing',(cx,-.60,.92),(1.91,.02,1.22),cane)
        for n in range(49):
            x=cx-.9+n*.0375
            curve('Split cane warp',[(x,-.621+.004*math.sin(j*.63),.37+j*.038) for j in range(30)],.005,cane)
        for n in range(32):
            z=.36+n*.035
            curve('Rattan weft',[(cx-.92+j*.04,-.622+.004*math.sin(j*.72),z) for j in range(47)],.004,walnut)
        for k in range(3):
            book('Bedside monograph',cx-1.32,-.94,.57+k*.037,.29,.036,.19,book_mats[k])
        vessel('Guest reading globe',(cx+1.33,-.94,.55),[(.07,0),(.075,.035),(.035,.05),(.025,.22),(.045,.24)],copper_metal)
        vessel('Fluted opal lamp',(cx+1.33,-.94,.79),[(.065,0),(.14,.04),(.165,.13),(.14,.22),(.05,.25)],opal,ring_ribs=18,ribs=.025,sides=90)
        area('Opal bedside spill',(cx+1.33,-1.02,.94),(cx+.7,-1.8,.55),11,.22,(1,.73,.45))
        throw('Paprika folded quilt',cx,-2.46,.78,2.2,.99,copper,1.7)
        # Traditional inset-panel wardrobe with two long loop pulls.
        for yy in (-2.43,-3.05):
            box('Wardrobe framed door',(bed_span+.608,yy,1.23),(.045,.59,2.38),walnut,.012)
            box('Inset textile door panel',(bed_span+.633,yy,1.35),(.009,.455,1.96),cane,.006)
            curve('Cast wardrobe handle',[(bed_span+.64,yy+.17,1.05),(bed_span+.69,yy+.17,1.07),(bed_span+.69,yy+.17,1.30),(bed_span+.64,yy+.17,1.32)],.009,metal)
    for sign in (-1,1):
        cushion('Euro pillow',cx+sign*.47,-.88,1.04,.90,.56,.155,linen,-.16)
        cushion('Welting and pinch pleat',cx+sign*.43,-1.14,.91,.83,.40,.14,cream if index else linen,-.27)
    if index == 0:
        cushion('Bolster accent',cx,-1.34,.88,.81,.30,.115,moss,-.08)

# Guest and ensuite share plumbing locations. Glazed tile, stone and bronze are distinct assemblies.
bath_x=2*bed_span
for bath_index,wall_y in enumerate((0,-2*scale)):
    cx=bath_x+.48
    if bath_index==0:
        tile_w=.17; tile_h=.29
        box('Ensuite grout bed',((bath_x+W)/2,wall_y-.047,1.44),(W-bath_x,.049,2.88),green)
        for j in range(10):
            for i in range(math.ceil((W-bath_x-.02)/tile_w)):
                start=bath_x+.01+i*tile_w
                end=min(start+tile_w,W-.012)
                if end>start+.009:
                    box('Kiln glazed finger tile',((start+end)/2,wall_y-.080,(j+.5)*tile_h),(end-start-.004,.026,tile_h-.006),rng.choice(tiles),.006)
        oval('Spun brass mirror rim',(cx,wall_y-.111,1.66),.405,.423,.025,metal)
        oval('Round polished mirror',(cx,wall_y-.132,1.66),.38,.399,.012,mirror)
        box('Bronze towel bracket',(bath_x+.15,wall_y-.53,.80),(.03,.32,.025),metal)
    else:
        for obj in list(scene.objects):
            pt=center(obj)
            if (obj.name.startswith(('Vessel basin with open drain','Vanity oak flute','Vanity stone','Vanity','Mirror side sconce','Mirror face light')) and
                pt.y<wall_y+.02 and pt.y>wall_y-.87):
                bpy.data.objects.remove(obj,do_unlink=True)
        # Travertine shelf is carried by two real steel rods; open towel storage below.
        for z in (.50,.90):
            box('Floating bath shelf',(cx,wall_y-.35,z),(.91,.53,.06),stone if z>.6 else walnut,.014)
            for offset in (-.28,.28):
                box('Vanity support bracket',(cx+offset,wall_y-.27,z-.055),(.030,.40,.042),copper_metal)
        vessel('Thrown clay bowl',(cx,wall_y-.35,.93),[(.037,0),(.155,.008),(.22,.05),(.30,.12),(.302,.132),(.287,.135),(.245,.093),(.17,.045),(.029,.023)],clay,.8,ring_ribs=32,ribs=.012,sides=96)
        for j in range(16):
            x=bath_x+.02+j*.137
            if x<W-.02:
                box('Reeded stone wall',(x,wall_y-.094,.77),(.095,.055,1.54),bone,.023)
        oval('Oval looking glass',(cx,wall_y-.145,1.69),.43,.335,.028,copper_metal)
        oval('Silvered oval glass',(cx,wall_y-.168,1.69),.403,.308,.014,mirror)
        for k in range(3):
            roll=cylinder('Rolled cotton towel',(cx-.24+k*.23,wall_y-.37,.59),.076,.29,linen)
            roll.rotation_euler.x=math.pi/2
        for x in (bath_x+1.10,):
            curve('Sconce arm',[(x,wall_y-.09,1.61),(x,wall_y-.23,1.61),(x,wall_y-.23,1.68)],.012,copper_metal)
            vessel('Opaline reading glass',(x,wall_y-.23,1.66),[(.07,0),(.075,.02),(.068,.29),(.036,.31)],opal)
            area('Vanity side wash',(x,wall_y-.29,1.8),(cx,wall_y-.73,1.29),16,.2,(1,.78,.53))
    cy=wall_y-2*scale+.47
    vessel('Wall hung vitreous china',(cx,cy,.12),[(.08,0),(.16,.036),(.192,.17),(.213,.24),(.211,.26),(.185,.275),(.177,.255),(.147,.22),(.104,.13),(.034,.105)],milk,1.36)
    ring=[(cx+.194*math.cos(k*tau/72),cy+.258*math.sin(k*tau/72),.403) for k in range(72)]
    curve('Seat surround',ring,.014,milk,True)
    for offset in (-.045,.045):
        cylinder('Shower diverter',(W-.19+offset,wall_y-.155,1.04),.024,.043,metal).rotation_euler.x=math.pi/2

# Media wall has a shallow open gallery with real shelves and staggered volumes.
for z in (.58,1.05,1.57,2.16):
    box('Library timber blade',(.21,-5.74,z),(.33,.96,.034),walnut,.006)
for z in (.61,1.08):
    for j in range(7):
        h=rng.uniform(.18,.32)
        box('Library bound volume',(.20,-6.09+j*.09,z+h/2),(.18,.05,h),book_mats[j%5],.002)
vessel('Celadon library vessel',(.19,-5.69,1.60),[(.047,0),(.10,.036),(.115,.12),(.088,.22),(.049,.235),(.052,.27),(.043,.271),(.04,.245)],jade)
book('Stone table folio',2.40,-7.05,.706,.31,.036,.23,moss)
# Crockery and appliances make the cabinet run readable without changing the work triangle.
for j in range(3):
    x=W-1.64-j*.13
    vessel('Stoneware kitchen canister',(x,-5.03,.89),[(.049,0),(.058,.014),(.056,.17-j*.02),(.049,.18-j*.02),(.047,.19-j*.02)],jade if j else clay)
    cylinder('Oak canister lid',(x,-5.03,1.087-j*.02),.054,.018,walnut)
for i in range(2):
    x=W-.57+i*.34
    dial=cylinder('Appliance control',(x,-6.503,1.405),.029,.026,copper_metal)
    dial.rotation_euler.x=math.pi/2
box('Appliance indicator',(W-.4,-6.509,1.40),(.12,.009,.035),ink)
for dx in (-.45,.45):
    vessel('Dining charger',(W-2.04+dx,-7.35,.832),[(.053,0),(.13,.005),(.148,.018),(.147,.023),(.136,.017),(.04,.007)],milk)
vessel('Dining centerpiece',(W-2.04,-7.35,.84),[(.048,0),(.079,.028),(.097,.12),(.074,.178),(.034,.188),(.034,.25),(.027,.255)],clay)
# A shallow hall relief of overlapping woven linen and carved timber fits between the openings.
for k in range(3):
    oval('Hall ceramic relief',(3.16+.19*k,-4*scale-.177,1.42+.095*k),.17,.27,.033,book_mats[k])
# A ceramic crock and cover make the loggia arrangement visible at eye level.
vessel('Loggia tea carafe',(2.03,-D+.8,.48),[(.059,0),(.074,.014),(.08,.13),(.052,.20),(.04,.215),(.036,.255)],jade)
for dx in (-.18,.20):
    vessel('Loggia ceramic cup',(2+dx,-D+.84,.48),[(.027,0),(.049,.008),(.052,.07),(.047,.075),(.04,.066),(.03,.014)],milk)
# Artist-authored objects retain their UVs, baked color, normals and roughness.
# Position individually from the imported world-space bounds, including asset scale.
def collector_piece(asset_id, xyz, width, rotation, variant=None):
    old_objects = set(bpy.data.objects)
    path = root/'.cache/spatial/photoreal/library'/asset_id/(asset_id+'.gltf')
    bpy.ops.import_scene.gltf(filepath=str(path))
    imported = set(bpy.data.objects)-old_objects
    meshes = [o for o in imported if o.type=='MESH' and (not variant or variant in o.name)]
    assert len(meshes)==1,(asset_id, [o.name for o in meshes])
    obj = meshes[0]
    matrix = obj.matrix_world.copy()
    obj.parent = None
    obj.matrix_world = matrix
    for other in imported-{obj}:
        bpy.data.objects.remove(other,do_unlink=True)
    bpy.context.view_layer.update()
    bounds=[obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
    lo=Vector(tuple(min(v[k] for v in bounds) for k in range(3)))
    hi=Vector(tuple(max(v[k] for v in bounds) for k in range(3)))
    pivot=Vector(((lo.x+hi.x)/2,(lo.y+hi.y)/2,lo.z))
    obj.data.transform(matrix)
    from mathutils import Matrix
    obj.data.transform(Matrix.Translation(-pivot))
    obj.matrix_world = Matrix.Translation(Vector(xyz)) @ Matrix.Rotation(rotation,4,'Z') @ Matrix.Scale(width/(hi.x-lo.x),4)
    obj['source_asset']=asset_id
    return obj

# Slumped upholstery on the sofa and the guest bed brings legible folds at reading distance.
collector_piece('throw_pillows_01',(2.30,-5.69,.45),.52,.10,'pillow01')
collector_piece('throw_pillows_01',(bed_span*1.5+.22,-1.39,.75),.46,.26,'pillow02')
collector_piece('antique_ceramic_vase_01',(.32,-7.82,.544),.225,.87)
collector_piece('wicker_basket_01',(W-1.65,-5.36,.893),.43,.15)
collector_piece('wicker_basket_01',(2.63,-D+.43,.035),.35,-.23)
# Layer a narrow kitchen rail below two glazed upper fronts.
kx=6.72*scale
kw=W-kx
for i in (1,2):
    xx=kx+(i+.5)*kw/6
    box('Pantry reveal',(xx,-5.165,2.11),(kw/6-.09,.018,.68),walnut,.012)
    for h in (1.90,2.18):
        box('Pantry oak shelf',(xx,-5.208,h),(kw/6-.10,.11,.016),oak,.005)
        for k in (-1,1):
            vessel('Pantry ceramic cup',(xx+k*.11,-5.21,h+.013),[(.034,0),(.047,.012),(.046,.082),(.038,.082),(.034,.073)],jade if k<0 else milk)
    for side in (-1,1):
        box('Pantry glazed light',(xx+side*(kw/6-.105)/2,-5.232,2.11),(.020,.029,.71),metal,.002)
    box('Pantry clear glazing',(xx,-5.279,2.11),(kw/6-.125,.004,.69),bpy.data.materials['Low iron architectural glass'],.001)

scene['revision']='A0302 interior 3 · fern bedroom and walnut guest suite'
scene['source_v2_sha256']=previous['sourceSha256']
bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True,relative_remap=True)
print('A0302_V3_SAVED',target, len(scene.objects), flush=True)
