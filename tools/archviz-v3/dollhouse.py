"""A0302 editorial cutaway. From repo root run Blender in background with --disable-autoexec --python <file> -- draft or final. Never writes to asset roots."""
import bpy
import hashlib
import json
import math
import sys
import time
from pathlib import Path
from mathutils import Vector

ROOT = Path.cwd()
SOURCES = ROOT / 'assets/spatial-sources'
OUT = ROOT / '.cache/spatial/v3/art'
OUT.mkdir(parents=True, exist_ok=True)
key = sys.argv[sys.argv.index('--') + 1]
if key not in {'draft', 'final', 'top'}:
    raise ValueError(key)
if any(((OUT / (key + suffix)).exists() for suffix in ('.png', '.json'))):
    OUT = OUT / str(time.time_ns())
    OUT.mkdir()
original = next((row for row in json.loads((SOURCES / 'manifest.json').read_text()) if row['scene'] == 'A0302'))
source = SOURCES / original['file']
with source.open('rb') as file:
    if hashlib.file_digest(file, 'sha256').hexdigest() != original['sha256']:
        raise ValueError('Unexpected fingerprint for A0302')
bpy.ops.wm.open_mainfile(filepath=str(source), use_scripts=False)

s = bpy.context.scene
s.render.engine = 'CYCLES'
s.cycles.device = 'CPU'
s.render.threads_mode = 'FIXED'
s.render.threads = 9
s.cycles.samples = 28 if key == 'final' else 6
s.cycles.use_adaptive_sampling = True
s.cycles.adaptive_threshold = 0.02 if key == 'final' else 0.075
s.cycles.use_denoising = True
s.cycles.max_bounces = 9
s.cycles.diffuse_bounces = 4
s.cycles.glossy_bounces = 4
s.cycles.transmission_bounces = 6
s.cycles.sample_clamp_indirect = 8
s.render.resolution_percentage = 100
s.render.resolution_x = 2080 if key == 'final' else 1024
s.render.resolution_y = 1658 if key == 'final' else 1024 if key == 'top' else 816
s.render.image_settings.file_format = 'PNG'
s.render.image_settings.color_mode = 'RGB'
s.view_settings.view_transform = 'AgX'
s.view_settings.look = 'AgX - Medium High Contrast'
s.view_settings.exposure = 0.35
s.world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.37

def point(obj, pos, target):
    obj.location = pos
    obj.rotation_euler = (Vector(target) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()

def diffuse(name, col, rough):
    m = bpy.data.materials.new(name)
    if not m.node_tree:
        m.use_nodes = True
    shader = m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*col, 1)
    shader.inputs['Roughness'].default_value = rough
    return m

def fill(name, pos, power, size, color):
    data = bpy.data.lights.new(name, 'AREA')
    data.energy = power
    data.size = size
    data.color = color
    obj = bpy.data.objects.new(name, data)
    s.collection.objects.link(obj)
    point(obj, pos, (5, -5, 0))
    obj.visible_glossy = False


cap = diffuse('Section | graphite limestone', (0.094, 0.108, 0.115), 0.69)
ivory = diffuse('Studio | limestone white', (1, 1, 1), 0.8)
for o in s.objects:
    n = o.name
    if o.get('context_only') or n.startswith(('Ceiling /', 'Hall recessed', 'Curtain track', 'Linen curtain', 'Pendant ', 'Apartment entrance open', 'Low iron glass pane', 'Sliding window mullion')) or (n.startswith('Window frame') and o.location.z > 1):
        o.hide_render = True
        continue
    # Section nearest wall, keeping its footprint and all furnishings fixed.
    if n == 'East cutaway wall':
        o.dimensions.z = 0.74
        o.location.z = 0.37
    if o.type == 'MESH' and o.active_material and (o.active_material.name == 'Warm lime plaster') and (o.dimensions.z > 0.6):
        o.data.materials.append(cap)
        for face in o.data.polygons:
            if face.normal.z > 0.95:
                face.material_index = len(o.data.materials) - 1
    # Offset each oak board deterministically without changing the texel scale.
    if n.startswith('Oak floorboard') and o.data.uv_layers.active:
        r = hashlib.sha256(n.encode()).digest()
        for loop in o.data.uv_layers.active.data:
            loop.uv.x += r[0] / 255
            loop.uv.y += r[1] / 255
    if o.type == 'LIGHT':
        if o.data.type == 'AREA':
            o.visible_glossy = False
            o.visible_camera = False
            o.visible_transmission = False
            o.data.energy *= 0.34
        if o.data.type == 'SUN':
            o.data.energy = 1.95
            o.data.color = (1, 0.866, 0.716)
            o.data.angle = math.radians(4.4)
            point(o, (-4, -15, 13), (5, -5, 0))

for m in list(bpy.data.materials):
    if not m.node_tree:
        continue
    bs = m.node_tree.nodes.get('Principled BSDF')
    if not bs:
        continue
    inputs = bs.inputs
    if any((w in m.name.lower() for w in ['linen', 'flax', 'jacquard', 'velvetsofa_fabric', 'cotton', 'ticking'])):
        inputs['Sheen Weight'].default_value = 0.25
        inputs['Sheen Roughness'].default_value = 0.55
    if m.name.startswith('Champagne anodised'):
        for pin in ('Anisotropic', 'Anisotropic IOR Level'):
            if pin in inputs:
                inputs[pin].default_value = 0.45
    if m.name == 'Warm lime plaster':
        nodes = m.node_tree.nodes
        coord = nodes.new('ShaderNodeTexCoord')
        noise = nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value = 142
        bump = nodes.new('ShaderNodeBump')
        bump.inputs['Distance'].default_value = 0.0004
        bump.inputs['Strength'].default_value = 0.35
        links = m.node_tree.links
        links.new(coord.outputs['Object'], noise.inputs['Vector'])
        links.new(noise.outputs['Fac'], bump.inputs['Height'])
        links.new(bump.outputs['Normal'], inputs['Normal'])
    if m.name == 'Low iron architectural glass':
        inputs['IOR'].default_value = 1.49
        inputs['Roughness'].default_value = 0.026

# A seamless floor receives shadows from the full apartment.
bpy.ops.mesh.primitive_plane_add(size=500, location=(5, -5, -0.3))
stage = bpy.context.object
stage.name = 'V3 | seamless studio receiver'
stage.data.materials.append(ivory)
fill('V3 | overhead skylight', (4, 1, 12), 1650, 12, (0.86, 0.939, 1))
fill('V3 | open east', (15, -6, 6), 850, 8, (1, 0.965, 0.91))
cam = bpy.data.objects.new('V3 | A0302 perspective', bpy.data.cameras.new('V3 | 90mm'))
s.collection.objects.link(cam)
s.camera = cam
cam.data.lens = 90
target = Vector((5.13, -5.22, 0.73))
point(cam, target + Vector((0.41, -0.695, 0.892)).normalized() * 46.3, target)
if key == 'top':
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = 11.8
    cam.location = (5.13, -5.22, 22)
    cam.rotation_euler = (0, 0, 0)

s.render.filepath = str(OUT / (key + '.png'))
if key == 'final':
    dest = OUT / 'A0302-v3-cutaway.blend'
    if dest.exists():
        raise FileExistsError(dest)
    bpy.ops.wm.save_as_mainfile(filepath=str(dest), compress=True, copy=True, relative_remap=False)
start = time.monotonic()
bpy.ops.render.render(write_still=True)

evidence = {
    'source': original,
    'blender': bpy.app.version_string,
    'device': s.cycles.device,
    'world': s.world.name,
    'engine': s.render.engine,
    'view': s.view_settings.view_transform,
    'contrast': s.view_settings.look,
    'exposure': s.view_settings.exposure,
    'camera': list(cam.location),
    'lens': cam.data.lens,
    'projection': cam.data.type,
    'rotation': list(cam.rotation_euler),
    'seconds': round(time.monotonic() - start, 2),
    'samples': s.cycles.samples,
    'denoise': s.cycles.use_denoising,
    'adaptive_threshold': s.cycles.adaptive_threshold,
    'size': [s.render.resolution_x, s.render.resolution_y],
    'sha256': hashlib.sha256(Path(s.render.filepath).read_bytes()).hexdigest(),
}
(OUT / (key + '.json')).write_text(json.dumps(evidence, indent=2), encoding='utf8')
