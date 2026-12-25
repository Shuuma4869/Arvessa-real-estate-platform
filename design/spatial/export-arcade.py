"""Extract only the on-site arcade additions. Keep landscape context off the gallery plinth."""
from pathlib import Path
import bpy
import math
import sys

root=Path(__file__).resolve().parents[2]
out=root/".cache/spatial/architectural-c182217/exterior"
bpy.ops.wm.open_mainfile(filepath=str(out/"Stillwater.blend"))
scene=bpy.context.scene
light="--light" in sys.argv
bpy.ops.object.select_all(action="DESELECT")
items=[o for o in scene.objects if o.get("arcade_edition") and not o.get("context_only")]
tiles=[o for o in items if o.name.startswith("Clerestory / pierced clay")]
if light:
    # From the Light camera a 9 mm eased stone edge is below one pixel.
    # A two-sided cutout retains each clay opening while omitting the tapered
    # internal reveal only on Light. Balanced and High preserve real thickness.
    mesh=bpy.data.meshes.new("Perforated screen / light")
    mesh.from_pydata([(-.184,-.08,-.184),(.184,-.08,-.184),(.184,-.08,.184),(-.184,-.08,.184)],[],[(0,1,2,3)])
    mesh.update()
    uv=mesh.uv_layers.new()
    for i,pos in enumerate(((0,0),(1,0),(1,1),(0,1))): uv.data[i].uv=pos
    image=bpy.data.images.new("Pierced clay / transmission mask",128,128,alpha=True)
    pixels=[]
    for j in range(128):
        for i in range(128):
            x=2*((i+.5)%64)/64-1
            z=2*((j+.5)%64)/64-1
            distance=math.hypot(x/(.75*(1+.21*z)),z/.77)
            alpha=min(1,max(0,(distance-1)*20))
            pixels.extend((.31,.143,.078,alpha))
    image.pixels[:]=pixels
    image.pack()
    mat=bpy.data.materials.new("Clay / punched light")
    mat.use_nodes=True
    mat.surface_render_method="DITHERED"
    shader=mat.node_tree.nodes["Principled BSDF"]
    tex=mat.node_tree.nodes.new("ShaderNodeTexImage")
    tex.image=image
    mat.node_tree.links.new(tex.outputs["Color"],shader.inputs["Base Color"])
    mat.node_tree.links.new(tex.outputs["Alpha"],shader.inputs["Alpha"])
    shader.inputs["Roughness"].default_value=.72
    mesh.materials.append(mat)
    for obj in tiles: obj.data=mesh

for obj in items:
    obj.select_set(True)
    for mod in list(obj.modifiers):
        if mod.type=="BEVEL":
            if light: obj.modifiers.remove(mod)
            else: mod.segments=1
bpy.context.view_layer.objects.active=items[0]
bpy.ops.object.convert(target="MESH")
bpy.ops.object.join()
bpy.context.object.name="Stillwater / sun courts"
used={m for m in bpy.context.object.data.materials if m}
for mat in used:
    for node in mat.node_tree.nodes:
        tex=getattr(node,"image",None)
        if tex and max(tex.size)>512:
            tex.scale(256 if light else 512,256 if light else 512)
            tex.pack()
bpy.ops.export_scene.gltf(filepath=str(out/("arcade-light-raw.glb" if light else "arcade-raw.glb")),
  export_format="GLB",use_selection=True,export_apply=True,export_extras=False,export_cameras=False,export_lights=False)
