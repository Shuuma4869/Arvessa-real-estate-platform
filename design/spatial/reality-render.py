"""Run in Blender 5.3 background mode. Packed originals are opened read-only."""
import bpy
import hashlib
import json
import math
import sys
import time
from pathlib import Path
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
FILES = ROOT / 'assets/spatial-sources'
EVIDENCE = ROOT / 'docs/reality/evidence'
args = sys.argv[sys.argv.index('--')+1:]
draft = '--draft' in args
out = ROOT / '.cache/spatial/reality' if draft else EVIDENCE
manifest = json.loads((FILES/'manifest.json').read_text())
shots = {
    'exterior': ((28,-78,13), (0,-3,9), 42),
    'aerial': ((42,-64,63), (0,-7,6), 34),
    'blue': ((28,-78,13), (0,-3,9), 42),
    'dollhouse': ((14,-17,19), (5.13,-5.22,0.6), 48),
    'plan': ((5.13,-5.22,20), (5.13,-5.22,0), 48),
    'panorama': ((3.8,-6.8,1.55), (3.8,-5.8,1.55), 25),
    'living': ((5.68,-8.39,1.49), (2.28,-5.70,1.10), 25),
    'kitchen': ((5.87,-8.33,1.58), (8.47,-5.15,1.27), 26),
}
def aim(obj, pos, target):
    obj.location = pos
    obj.rotation_euler = (Vector(target)-Vector(pos)).to_track_quat('-Z','Y').to_euler()

def light(scene, pos, target, energy, size, color):
    data = bpy.data.lights.new('Courtyard bounce','AREA')
    data.energy, data.size, data.color = energy, size, color
    source = bpy.data.objects.new(data.name,data)
    scene.collection.objects.link(source)
    aim(source,pos,target)

def capture(name):
    exterior = name in ('exterior','blue','aerial')
    record = next(r for r in manifest if r['scene']==('Stillwater' if exterior else 'A0302'))
    source = FILES / record['file']
    with source.open('rb') as f:
        assert hashlib.file_digest(f,'sha256').hexdigest() == record['sha256']
    bpy.ops.wm.open_mainfile(filepath=str(source))
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.render.threads_mode = 'FIXED'
    scene.render.threads = 12
    scene.cycles.samples = 4 if draft else 32
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 6
    scene.render.resolution_percentage = 100
    scene.render.resolution_x = 640 if draft else 1440
    scene.render.resolution_y = scene.render.resolution_x if name in ('plan','dollhouse') else int(scene.render.resolution_x*0.625)
    scene.render.image_settings.file_format = 'WEBP'
    scene.render.image_settings.quality = 94
    camera = bpy.data.objects.new('Review '+name,bpy.data.cameras.new(name))
    scene.collection.objects.link(camera)
    scene.camera = camera
    pos, target, camera.data.lens = shots[name]
    aim(camera,pos,target)
    if name in ('plan','dollhouse'):
        camera.data.type = 'ORTHO'
        camera.data.ortho_scale = 11.8 if name=='plan' else 15.8
        if name=='plan': camera.rotation_euler=(0,0,0)
        for obj in scene.objects:
            if obj.get('cutaway') or obj.get('context_only'):
                obj.hide_render = not obj.name.startswith(('West living cutaway wall','West bedroom cutaway wall'))
        light(scene,(4,-6,9),(5,-5,0),1100,8,(1,.94,.85))
    if exterior:
        inventory = json.loads((ROOT/'apps/web/public/spatial-flagships/stillwater-interaction.json').read_text())
        assert len({u['id'] for u in inventory}) == 48
        for unit in inventory:
            lamp = scene.objects['UNIT_LIGHT_'+unit['id']]
            lamp.data.energy = (35,140,85,200)[int(unit['id'][-1])-1] if name=='blue' else 15
        sun = scene.objects['Architectural sunlight']
        sun.data.angle = math.radians(2.2)
        sun.data.energy = 0.15 if name=='blue' else 2.4
        sun.rotation_euler=(math.radians(58),0,math.radians(37))
        scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value = .18 if name=='blue' else .65
        if name == 'blue':
            sun.data.color = (.46,.62,1)
            sun.data.energy = .48
            scene.view_settings.exposure += .5
            light(scene,(0,-30,18),(0,0,9),1600,28,(.58,.72,1))
    if not exterior:
        for mat in bpy.data.materials:
            if not mat.node_tree or not mat.name.startswith(('Cotton bedding','Butter linen','Fern washed linen','GlamVelvetSofa_fabric')):
                continue
            shader = mat.node_tree.nodes.get('Principled BSDF')
            if not shader:
                continue
            shader.inputs['Sheen Weight'].default_value = .24
            shader.inputs['Sheen Roughness'].default_value = .64
            if not shader.inputs['Normal'].is_linked:
                nodes, links = mat.node_tree.nodes, mat.node_tree.links
                weave = nodes.new('ShaderNodeTexNoise')
                weave.inputs['Scale'].default_value = 350
                bump = nodes.new('ShaderNodeBump')
                bump.inputs['Distance'].default_value = .00055
                bump.inputs['Strength'].default_value = .32
                links.new(weave.outputs['Fac'],bump.inputs['Height'])
                links.new(bump.outputs['Normal'],shader.inputs['Normal'])
    if name in ('living','kitchen','panorama'):
        light(scene,(4.9,-8.4,2.4),(4,-5,1),75,3.5,(1,.93,.82))
    if name == 'panorama':
        for obj in scene.objects:
            if obj.type == 'LIGHT' and obj.data.type == 'AREA':
                obj.visible_glossy = False
                obj.visible_transmission = False
                obj.visible_camera = False
        camera.data.type = 'PANO'
        camera.data.panorama_type = 'EQUIRECTANGULAR'
        scene.render.resolution_x = 1024 if draft else 2048
        scene.render.resolution_y = scene.render.resolution_x // 2
    scene.render.filepath=str(out/(name+'.webp'))
    start=time.monotonic()
    bpy.ops.render.render(write_still=True)
    info=dict(shot=name,sha256=record['sha256'],version=bpy.app.version_string,engine=scene.render.engine,device=scene.cycles.device,
        seconds=round(time.monotonic()-start,2),samples=scene.cycles.samples,view=scene.view_settings.view_transform,denoise=True,
        camera=shots[name],type=camera.data.type,scale=camera.data.ortho_scale,exposure=scene.view_settings.exposure)
    (out/(name+'.json')).write_text(json.dumps(info,indent=2))
    print('DONE',name,info['seconds'],flush=True)

for shot in args:
    if shot in shots: capture(shot)
