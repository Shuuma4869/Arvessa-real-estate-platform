"""Export scaled web derivatives of the CC0 furniture listed in assets.lock.json."""
from pathlib import Path
import subprocess
import bpy

root = Path(__file__).resolve().parents[2]
cache = root / '.cache/spatial/quality-spatial/furniture'
cache.mkdir(parents=True, exist_ok=True)
cli = root / 'design/spatial/node_modules/@gltf-transform/cli/bin/cli.js'
destination = root / 'apps/web/public/spatial-flagships/library'
for name in ['potted_plant_02', 'modern_arm_chair_01', 'dining_chair_02']:
    lib = root / '.cache/spatial/photoreal/library' / name
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with bpy.data.libraries.load(str(lib / (name + '.blend'))) as (available, imported):
        imported.objects = available.objects
    for obj in imported.objects:
        if obj and obj.type == 'MESH':
            bpy.context.scene.collection.objects.link(obj)
    for image in bpy.data.images:
        if image.source != 'FILE':
            continue
        matches = list(lib.rglob(Path(bpy.path.abspath(image.filepath)).name))
        if matches:
            image.filepath = str(matches[0])
            image.reload()
    raw = cache / (name + '.glb')
    bpy.ops.export_scene.gltf(filepath=str(raw), export_format='GLB', export_cameras=False,
                              export_lights=False, export_animations=False)
    resized = cache / (name + '-512.glb')
    subprocess.run(['node', str(cli), 'resize', str(raw), str(resized), '--width', '512', '--height', '512'], check=True)
    subprocess.run(['node', str(cli), 'webp', str(resized), str(destination / (name + '.glb')), '--quality', '90'], check=True)
