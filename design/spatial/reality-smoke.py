"""Blender 5.3 preflight, no third party add-ons."""
from pathlib import Path
import bpy, json, struct, hashlib
root = Path(__file__).resolve().parents[2]
out = root / '.cache/spatial/reality'
out.mkdir(parents=True, exist_ok=True)
prefs = bpy.context.preferences.addons['cycles'].preferences
prefs.refresh_devices()
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 4
scene.render.resolution_x = 320
scene.render.resolution_y = 200
scene.render.resolution_percentage = 100
scene.render.filepath = str(out / 'smoke.png')
bpy.ops.wm.save_as_mainfile(filepath=str(out / 'smoke.blend'))
bpy.ops.render.render(write_still=True)
bpy.ops.export_scene.gltf(filepath=str(out / 'smoke.glb'), export_format='GLB')
raw = (out / 'smoke.glb').read_bytes()
assert struct.unpack_from('<4sII', raw) == (b'glTF', 2, len(raw))
doc = json.loads(raw[20:20+struct.unpack_from('<I',raw,12)[0]])
assert doc['meshes']
im = bpy.data.images.load(str(out / 'smoke.png'))
assert list(im.size) == [320,200] and max(im.pixels[::4]) > min(im.pixels[::4])
bpy.ops.wm.open_mainfile(filepath=str(out / 'smoke.blend'))
assert bpy.context.scene.render.engine == 'CYCLES'
record = dict(version=bpy.app.version_string, devices=[(d.name,d.type) for d in prefs.devices],
              executable=bpy.app.binary_path, engine='CYCLES', reopened=True,
              outputs={p.name:[p.stat().st_size,hashlib.sha256(p.read_bytes()).hexdigest()] for p in out.glob('smoke.*') if p.suffix in ('.blend','.glb','.png')})
(root / 'docs/reality/evidence/environment.json').write_text(json.dumps(record,indent=2),encoding='utf8')
