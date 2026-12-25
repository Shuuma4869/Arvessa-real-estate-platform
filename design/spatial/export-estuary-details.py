"""Export the traceable detail layer with scanned rock and photographic canopy LODs."""
import bpy
import math
import sys
light = "--light" in sys.argv
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[2]
out=root/".cache/spatial/premium-93329f9/exterior"
bpy.ops.wm.open_mainfile(filepath=str(out/"Stillwater.blend"))
scene=bpy.context.scene
for obj in list(scene.objects):
    if not obj.get("estuary_detail"):bpy.data.objects.remove(obj,do_unlink=True)
rocks=[o for o in scene.objects if o.get("source_asset")=="coast_rocks_03"]
bpy.ops.object.select_all(action="DESELECT")
stone=rocks[0];bpy.context.view_layer.objects.active=stone;stone.select_set(True)
stone.data=stone.data.copy()
mod=stone.modifiers.new("District rock silhouette","DECIMATE");mod.ratio=.004 if light else .017
bpy.ops.object.modifier_apply(modifier=mod.name)
for obj in rocks[1:]:obj.data=stone.data
trees=[o for o in scene.objects if o.get("source_asset")=="tree_small_02"]
for im in bpy.data.images:
    if im.type!="IMAGE" or not im.size[0] or im.name.endswith(".hdr"):continue
    w,h=im.size
    if max(w,h)>256:im.scale(round(w*256/max(w,h)),round(h*256/max(w,h)))
atlas=bpy.data.images.load(str(out/"canopies/canopy-atlas.png"))
mat=bpy.data.materials.new("Tree canopy / scanned cutout");mat.use_nodes=True
mat.surface_render_method="DITHERED";mat.use_backface_culling=False
shader=mat.node_tree.nodes.get("Principled BSDF");shader.inputs["Roughness"].default_value=1
image=mat.node_tree.nodes.new("ShaderNodeTexImage");image.image=atlas
mat.node_tree.links.new(image.outputs["Color"],shader.inputs["Base Color"]);mat.node_tree.links.new(image.outputs["Alpha"],shader.inputs["Alpha"])
for obj in trees:
    coords=[Vector(c) for c in obj.bound_box];mid=sum(coords,Vector())/8
    span=max(max(c[i] for c in coords)-min(c[i] for c in coords) for i in range(3))*1.08
    h=span/2
    verts=[];faces=[];uv=[]
    for col in range(3):
        if col==0:points=[(0,-h,-h),(0,h,-h),(0,h,h),(0,-h,h)]
        elif col==1:points=[(h,0,-h),(-h,0,-h),(-h,0,h),(h,0,h)]
        else:points=[(-h,-h,h*.22),(h,-h,h*.22),(h,h,h*.22),(-h,h,h*.22)]
        start=len(verts)
        verts.extend([tuple(mid+Vector(p)) for p in points]);faces.append(tuple(range(start,start+4)))
        uv.extend([(col/3,.5),((col+1)/3,.5),((col+1)/3,1),(col/3,1)])
    mesh=bpy.data.meshes.new("Canopy / three survey views");mesh.from_pydata(verts,[],faces);mesh.update()
    mapping=mesh.uv_layers.new()
    for loop in mesh.loops:mapping.data[loop.index].uv=uv[loop.vertex_index]
    obj.data=mesh;mesh.materials.append(mat)
# Material batching avoids issuing a draw for every louvre or scupper.
if light:
    for obj in scene.objects:
        if obj.type == "CURVE":
            obj.data.bevel_resolution=0
            obj.data.resolution_u=2
        for modifier in list(obj.modifiers):
            if modifier.type=="BEVEL":
                if modifier.width < .016:obj.modifiers.remove(modifier)
                else:modifier.segments=1
bpy.ops.object.select_all(action="SELECT")
bpy.context.view_layer.objects.active=rocks[0]
bpy.ops.object.convert(target="MESH");bpy.ops.object.join()
bpy.context.object.name="Estuary Court / detail layer"
bpy.ops.export_scene.gltf(filepath=str(out/("estuary-light-raw.glb" if light else "estuary-details.glb")),export_format="GLB",use_selection=True,
    export_apply=True,export_extras=False,export_cameras=False,export_lights=False)
