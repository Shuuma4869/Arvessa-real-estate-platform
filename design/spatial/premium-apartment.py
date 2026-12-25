"""Build the furnished A0302 source from the verified v3 scene. Requires Blender 4.5."""
import hashlib
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

here = Path(__file__).resolve().parent
root = here.parents[1]
work = root / '.cache/spatial/premium-93329f9/interior'
work.mkdir(parents=True, exist_ok=True)
source = root / '.cache/spatial/quality-closure/interior-v3/A0302.blend'
with source.open('rb') as stream:
    fingerprint = hashlib.file_digest(stream, 'sha256').hexdigest()
restore = json.loads((root / 'docs/quality-closure/evidence/restore-A0302.json').read_text())
assert fingerprint == restore['sourceSha256']
bpy.ops.wm.open_mainfile(filepath=str(source))
sys.path.insert(0, str(here))
from production import CONTRACT, LIBRARY, area, box, curve, cylinder, material, metric_uv, pbr

scene = bpy.context.scene
scale = CONTRACT['metresPerLayoutUnit']
width = CONTRACT['layout']['width'] * scale
depth = CONTRACT['layout']['depth'] * scale
bedroom_width = 4.4 * scale
records = []
linen = pbr('rough_linen')
jacquard = pbr('quatrefoil_jacquard_fabric')
for weave in (linen, jacquard):
    weave.node_tree.nodes['Principled BSDF'].inputs['Sheen Weight'].default_value = .32
    next(n for n in weave.node_tree.nodes if n.type == 'NORMAL_MAP').inputs['Strength'].default_value = .48
def dyed_weave(base, name):
    m = base.copy()
    m.name = name
    color = next(n for n in m.node_tree.nodes if n.label == 'Diffuse')
    color.image = bpy.data.images.load(str(work/'weaves'/(name+'.jpg')),check_existing=True)
    return m

sage = dyed_weave(linen,'sage-flax')
tobacco = dyed_weave(jacquard,'tobacco-jacquard')
sisal = dyed_weave(jacquard,'sisal-jacquard')
flax = dyed_weave(linen,'unbleached-flax')
brass = bpy.data.materials['Champagne anodised aluminium']
steel = material('Satin nickel sanitary fittings', (.56,.59,.60), .25,.93)
black = material('Graphite control marks', (.019,.022,.021),.48)
wood = bpy.data.materials['Fumed oak quarter cut']
milk = bpy.data.materials['Glazed ceramic']


def remove(obj):
    bpy.data.objects.remove(obj, do_unlink=True)


def replace_material(obj, textile, repeat):
    if obj.data.users > 1:
        obj.data = obj.data.copy()
    obj.data.materials.clear()
    obj.data.materials.append(textile)
    metric_uv(obj, repeat)


def add_furnishing(asset_id, position, width_m, angle):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(LIBRARY / asset_id / (asset_id + '.gltf')))
    created = set(bpy.data.objects) - before
    models = [obj for obj in created if obj.type == 'MESH']
    assert len(models) == 1
    obj = models[0]
    matrix = obj.matrix_world.copy()
    corners = [matrix @ Vector(c) for c in obj.bound_box]
    low, high = (Vector([fn(p[k] for p in corners) for k in range(3)]) for fn in (min,max))
    pivot = Vector(((low.x + high.x)/2, (low.y + high.y)/2, low.z))
    obj.parent = None
    obj.data.transform(Matrix.Translation(-pivot) @ matrix)
    for other in created - {obj}:
        remove(other)
    factor = width_m / (high.x - low.x)
    obj.matrix_world = Matrix.Translation(Vector(position)) @ Matrix.Rotation(angle,4,'Z') @ Matrix.Scale(factor,4)
    obj['source_asset'] = asset_id
    obj.data.calc_loop_triangles()
    records.append(dict(asset=asset_id, triangles=len(obj.data.loop_triangles), uvLayers=len(obj.data.uv_layers),
                        measuredDimensionsM=[round(d * factor, 3) for d in high-low]))


def fit_throw(cx, index, textile):
    # Let the blanket fall over a collision buck with the actual bed footprint.
    # Deformation is frozen after the solver settles, so export and Cycles agree.
    collider = box('Temporary mattress buck',(cx,-1.95,.41),(2.01,2.29,.655),milk,.085)
    collider.modifiers.new('Mattress collision','COLLISION')
    collider.collision.thickness_outer = .015
    collider.collision.cloth_friction = 7
    nx, ny = 65, 28
    verts, faces = [], []
    for j in range(ny+1):
        v = j/ny
        for i in range(nx+1):
            u = i/nx
            x = (u-.5) * (2.74 if index == 0 else 2.58)
            y = (v-.5) * (.90 if index == 0 else 1.17)
            skew = .11 if index == 0 else -.075
            verts.append((cx+x-y*skew, -2.62+y+x*skew, .85+.075*math.sin(v*7+u*6)+.025*math.sin(u*21+v*9)))
            if j and i:
                a = j*(nx+1)+i
                faces.append((a-nx-2,a-nx-1,a,a-1))
    data = bpy.data.meshes.new('Tailored rectangular textile')
    data.from_pydata(verts,[],faces)
    data.update()
    obj = bpy.data.objects.new(('Indigo linen throw','Jacquard bedspread')[index],data)
    scene.collection.objects.link(obj)
    data.materials.append(textile)
    uv = data.uv_layers.new()
    for face in data.polygons:
        face.use_smooth = True
        for li in face.loop_indices:
            vi = data.loops[li].vertex_index
            uv.data[li].uv = (vi%(nx+1)/nx*7, vi//(nx+1)/ny*2.8)
    cloth = obj.modifiers.new('Gravity drape on dressed mattress','CLOTH')
    cloth.settings.quality = 7
    cloth.settings.mass = .22
    cloth.settings.bending_stiffness = .13
    cloth.settings.air_damping = 2.5
    cloth.collision_settings.distance_min = .009
    cloth.collision_settings.use_self_collision = True
    cloth.collision_settings.self_distance_min = .009
    scene.frame_set(1)
    graph = bpy.context.evaluated_depsgraph_get()
    for frame in range(2,41):
        scene.frame_set(frame)
        obj.evaluated_get(graph)
    baked = bpy.data.meshes.new_from_object(obj.evaluated_get(graph), preserve_all_data_layers=True, depsgraph=graph)
    obj.modifiers.clear()
    obj.data = baked
    remove(collider)
    scene.frame_set(1)
    bounds = [v.co.z for v in baked.vertices]
    assert .10 < min(bounds) < .68 and .73 < max(bounds) < .92, (obj.name,min(bounds),max(bounds))
    records.append(dict(asset=obj.name, solver='Blender cloth', frames=40, points=len(baked.vertices),
                        minimumZ=round(min(bounds),3),maximumZ=round(max(bounds),3)))
    smooth = obj.modifiers.new('Cloth surface','SUBSURF')
    smooth.levels = 1
    solid = obj.modifiers.new('Bound textile hem','SOLIDIFY')
    solid.thickness = .0045
    return obj


for name in list(scene.objects.keys()):
    obj = scene.objects.get(name)
    if obj is None: continue
    if obj.name.startswith(('Olive merino end blanket','Paprika folded quilt','Guest reading globe','Fluted opal lamp','Euro pillow','Welting and pinch pleat','Bolster accent')):
        remove(obj)
    elif obj.name.startswith('Handwoven living rug'):
        replace_material(obj, sisal,.56)
    elif obj.name.startswith('Linen curtain') and obj.type == 'MESH':
        replace_material(obj, flax,.29)
    elif obj.name.startswith('modern_arm_chair_01 assembly') and abs(obj.location.x-4.95)<.02:
        for component in list(obj.children_recursive):
            remove(component)
        remove(obj)

add_furnishing('mid_century_lounge_chair',(4.50,-7.35,.047),.76,math.radians(249))
add_furnishing('desk_lamp_arm_01',(1.5*bedroom_width+1.32,-.94,.53),.155,math.radians(-34))
for i, textile in enumerate((sage,tobacco)):
    fit_throw((i+.5)*bedroom_width, i, textile)

# Restyle the capture of an actual slumped pillow as scale-correct
# rectangular bed pillows; keep its sewn edge and asymmetric folds.
pillow = next(o for o in scene.objects if o.get('source_asset') == 'throw_pillows_01' and o.location.x < bedroom_width)
for i in range(2):
    cx = (i+.5)*bedroom_width
    for side in (-1,1):
        obj = pillow.copy()
        obj.data = pillow.data.copy()
        obj.name = 'Flax pillow / sewn envelope'
        scene.collection.objects.link(obj)
        box_size = [max(c[k] for c in obj.bound_box)-min(c[k] for c in obj.bound_box) for k in range(3)]
        dimension = (.81,.35,.57) if i==0 else (.77,.31,.52)
        sizing = Matrix.Diagonal(Vector(tuple(d/b*(-1 if k==0 and side<0 else 1) for k,(d,b) in enumerate(zip(dimension,box_size)))+(1,)))
        yaw = Matrix.Rotation(side*(.065 if i==0 else -.09),4,'Z')
        obj.matrix_world = Matrix.Translation(Vector((cx+side*.423,-.99,.705))) @ yaw @ sizing
        obj.data.materials.clear()
        obj.data.materials.append(flax)
        metric_uv(obj,.25)
# Pierce the counter and cabinet tops. A taper, rolled lip and recessed waste
# form the interior cavity visible from both the tour camera and dollhouse.
sink_x, sink_y = width-.65, -5.22
for obj in list(scene.objects):
    if obj.name.startswith(('Sink recess','Kitchen mixer','Basin mixer','Shower rose','Shower diverter')):
        remove(obj)

for obj in list(scene.objects):
    if not obj.name.startswith(('Stone worktop','Oak cabinet carcass')):
        continue
    if obj.name.startswith('Oak cabinet') and abs(obj.location.x-sink_x) > obj.dimensions.x/2+.30:
        continue
    cutter = box('Temporary sink cutout',(sink_x,sink_y,1.04),(.536,.344,.73),steel,.044)
    boolean = obj.modifiers.new('Tap and sink cutout','BOOLEAN')
    boolean.object = cutter
    boolean.operation = 'DIFFERENCE'
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=boolean.name)
    remove(cutter)


def rounded_loop(cx,cy,z,w,d,radius):
    pts = []
    for corner, (sx,sy) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))):
        for k in range(9):
            a = (corner+k/8)*math.pi/2
            pts.append((cx+sx*(w/2-radius)+radius*math.cos(a),cy+sy*(d/2-radius)+radius*math.sin(a),z))
    return pts

profiles = [(0,0,.894,.575,.383,.051),(0,0,.893,.529,.337,.043),(0,0,.876,.512,.320,.040),
            (0,0,.734,.494,.307,.044),(0,.018,.707,.439,.258,.050),(0,.025,.692,.083,.083,.041)]
rings = [rounded_loop(sink_x+dx,sink_y+dy,z,w,d,rad) for dx,dy,z,w,d,rad in profiles]
vertices = [p for ring in rings for p in ring]
faces = [(j*36+i,j*36+(i+1)%36,(j+1)*36+(i+1)%36,(j+1)*36+i) for j in range(len(rings)-1) for i in range(36)]
mesh = bpy.data.meshes.new('Pressed steel basin shell')
mesh.from_pydata(vertices,[],faces)
mesh.update()
sink = bpy.data.objects.new('Undermount kitchen sink',mesh)
scene.collection.objects.link(sink)
mesh.materials.append(steel)
metric_uv(sink,.20)
for f in mesh.polygons: f.use_smooth=True
cylinder('Basket waste flange',(sink_x,sink_y+.025,.691),.044,.004,steel)
cylinder('Waste perforation inset',(sink_x,sink_y+.025,.692),.032,.004,black)
for j in range(4):
    a=j*math.pi/4
    curve('Waste strainer bar',[(sink_x+side*.029*math.cos(a),sink_y+.025+side*.029*math.sin(a),.695) for side in (-1,1)],.002,steel)


def mixer(name,cx,cy,base,reach,height,metal):
    radius=reach/2
    center=base+height-radius
    points=[(cx,cy,base+.019),(cx,cy,center)]
    for i in range(1,34):
        theta=i*math.pi/33
        points.append((cx,cy-radius+radius*math.cos(theta),center+radius*math.sin(theta)))
    points.append((cx,cy-reach,center-.027))
    cylinder(name+' escutcheon',(cx,cy,base+.007),.038,.014,metal)
    cylinder(name+' valve cartridge',(cx,cy,base+.062),.026,.112,metal)
    curve(name+' return spout',points,.014,metal)
    cylinder(name+' aerator',(cx,cy-reach,center-.032),.016,.019,metal)
    cylinder(name+' aerator insert',(cx,cy-reach,center-.043),.011,.002,black)
    curve(name+' lever',[(cx+.019,cy,base+.066),(cx+.052,cy,base+.066),(cx+.052,cy,base+.146)],.007,metal)

mixer('Kitchen bridge tap',sink_x,-4.985,.883,.225,.379,steel)
bath_x=2*bedroom_width
for i,wall_y in enumerate((0,-2*scale)):
    metal=(brass,steel)[i]
    mixer('Vanity pillar tap',bath_x+.63,wall_y-.12,.947,.205,.37,metal)
    rose_x,rose_y=width-.24,wall_y-.45
    cylinder('Rain shower backplate',(rose_x,rose_y,2.233),.132,.022,metal)
    cylinder('Rain shower spray face',(rose_x,rose_y,2.218),.125,.010,steel)
    for radius,count in ((.033,8),(.064,14),(.094,19)):
        for j in range(count):
            a=2*math.pi*j/count
            cylinder('Silicone shower jet',(rose_x+radius*math.cos(a),rose_y+radius*math.sin(a),2.211),.0029,.005,black,8)
    for x in (width-.32,width-.20):
        plate=cylinder('Thermostatic escutcheon',(x,wall_y-.128,1.07),.042,.012,metal)
        plate.rotation_euler.x=math.pi/2
        knob=cylinder('Thermostatic valve',(x,wall_y-.158,1.07),.029,.052,metal)
        knob.rotation_euler.x=math.pi/2
        box('Valve index',(x,wall_y-.186,1.092),(.003,.003,.009),black,.001)

# Physical transitions at the two bedrooms and loggia door. Narrow inset
# strips lie on the floor, outside the registered camera and circulation path.
for i in range(2):
    box('Bedroom flush transition',((i+.5)*bedroom_width,-4*scale,.026),(.87,.039,.006),brass,.001)
for x in (.19,width-.19):
    box('Curtain track end bracket',(x,-9.6*scale+.105,2.81),(.16,.046,.038),brass,.004)
box('Loggia sliding sill',(width/2,-9.6*scale,.052),(width,.119,.031),steel,.005)
for offset in (-.036,.035):
    box('Inset sliding track',(width/2,-9.6*scale+offset,.07),(width-.04,.009,.012),black,.002)
scene['revision']='A0302 premium atelier · captured linen, walnut lounge chair and nickel fixtures'
scene['parent_scene_sha256']=fingerprint
scene['premium_asset_records']=json.dumps(records)
bpy.ops.wm.save_as_mainfile(filepath=str(work/'A0302.blend'),compress=True,relative_remap=True)
(work/'premium-interior.json').write_text(json.dumps(records,indent=2)+'\n')
print('PREMIUM_A0302',records,flush=True)

