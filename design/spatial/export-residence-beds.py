"""Extract the two furnished beds from the existing ARVESSA artisan apartment.
Run Blender with -b /path/to/A0302.blend -P design/spatial/export-residence-beds.py.
Duvet and pillow meshes can have world-space vertices and an origin at (0,0,0).
"""
from pathlib import Path
import bpy
import subprocess
from mathutils import Vector

root = Path(__file__).resolve().parents[2]
library = root / 'apps/web/public/spatial-flagships/library'
common = ('Upholstered bed base', 'Mattress', 'Draped cotton duvet', 'Euro pillow',
          'Welting and pinch pleat', 'Bolster accent')
fern = ('Fern channeled headboard', 'Foam wrapped wing', 'Olive merino end blanket')
walnut = ('Walnut pencil post', 'Bedpost brass ferrule', 'Four poster',
          'Inset rattan frame', 'Rattan upholstered backing', 'Paprika folded quilt',
          'Split cane warp', 'Rattan weft')
beds = sorted((obj for obj in bpy.context.scene.objects if obj.name.startswith('Mattress')),
              key=lambda obj: obj.matrix_world.translation.x)
assert len(beds) == 2, 'The source must be the fitted A0302 bedroom scene'
mid = sum(obj.matrix_world.translation.x for obj in beds) / 2
for guest, (name, prefixes) in enumerate([('fern-bed', fern), ('walnut-bed', walnut)]):
    bpy.ops.object.select_all(action='DESELECT')
    selected = []
    for obj in bpy.context.scene.objects:
        if obj.type not in ('MESH','CURVE') or not obj.name.startswith(common + prefixes):
            continue
        cx = sum((obj.matrix_world @ Vector(corner)).x for corner in obj.bound_box) / 8
        if (cx > mid) != bool(guest):
            continue
        obj.select_set(True)
        selected.append(obj)
    assert any(obj.name.startswith('Draped cotton duvet') for obj in selected)
    raw = root / '.cache/spatial' / (name + '-raw.glb')
    bpy.ops.export_scene.gltf(filepath=str(raw),
                             use_selection=True, export_format='GLB', export_apply=True,
                             export_cameras=False, export_lights=False, export_animations=False)
    cli = root / 'design/spatial/node_modules/@gltf-transform/cli/bin/cli.js'
    subprocess.run(['node',str(cli),'optimize',str(raw),str(library/(name+'.glb')),
                    '--compress','quantize','--texture-compress','webp','--texture-size','512',
                    '--simplify-ratio','.26','--simplify-error','.001','--palette','false'],check=True)
    print(name, len(selected))
