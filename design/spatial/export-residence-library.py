"""Build shared living-room furniture for the four ARVESSA concept plans."""
from pathlib import Path
import subprocess, bpy
root = Path(__file__).resolve().parents[2]
cache = root / '.cache/spatial/photoreal/library'
output = root / 'apps/web/public/spatial-flagships/library'
cli = root / 'design/spatial/node_modules/@gltf-transform/cli/bin/cli.js'
for name, extension in [('modern_coffee_table_01', 'blend'), ('antique_ceramic_vase_01', 'gltf')]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    source = cache / name
    if extension == 'gltf':
        bpy.ops.import_scene.gltf(filepath=str(source / (name+'.gltf')))
    else:
        with bpy.data.libraries.load(str(source / (name+'.blend'))) as (available, data):
            data.objects = available.objects
        for obj in data.objects:
            if obj and obj.type == 'MESH':
                bpy.context.scene.collection.objects.link(obj)
        for image in bpy.data.images:
            if image.source == 'FILE':
                images = list(source.rglob(Path(bpy.path.abspath(image.filepath)).name))
                if images:
                    image.filepath = str(images[0])
                    image.reload()
    raw = root / '.cache/spatial' / (name+'-concept-raw.glb')
    bpy.ops.export_scene.gltf(filepath=str(raw), export_cameras=False, export_lights=False, export_animations=False)
    subprocess.run(['node',str(cli),'optimize',str(raw),str(output/(name+'.glb')),
                    '--compress','quantize','--texture-compress','webp','--texture-size','512',
                    '--simplify-ratio','.45','--simplify-error','.001','--palette','false'],check=True)
