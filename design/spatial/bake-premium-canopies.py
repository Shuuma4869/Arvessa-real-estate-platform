"""Bake orthographic foliage cutouts from licensed, full three-dimensional specimens."""
import bpy
import math
from pathlib import Path
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / ".cache/spatial/premium-93329f9/exterior/canopies"
OUT.mkdir(parents=True, exist_ok=True)
for specimen in ["tree_small_02", "island_tree_02"]:
    asset = ROOT / ".cache/spatial/photoreal/library" / specimen / (specimen+".blend")
    bpy.ops.wm.open_mainfile(filepath=str(asset))
    tree = bpy.data.objects[specimen+"_LOD1"]
    # The vendor files carry multiple LODs at the same origin.
    for layer in bpy.context.scene.collection.children:
        layer.hide_render = False
    for obj in list(bpy.context.scene.objects):
        if obj != tree: bpy.data.objects.remove(obj, do_unlink=True)
    tree.hide_render = False
    bpy.context.scene.collection.objects.link(tree) if not tree.users_collection else None
    # Vendor LODs are arranged for inspection. Normalize each copy around its actual base.
    for img in bpy.data.images:
        if img.source=="FILE" and img.filepath and not img.packed_file:
            path=asset.parent/"textures"/img.filepath.replace(chr(92), "/").rsplit("/", 1)[-1]
            if not path.is_file(): raise FileNotFoundError(path)
            img.filepath=str(path)
    # For cutouts, read the licensed albedo/opacity explicitly. Some vendor
    # presentation scenes include a compositing or viewport override.
    for mat in tree.data.materials:
        nodes=mat.node_tree.nodes
        imgs=[n.image for n in nodes if n.type=="TEX_IMAGE" and n.image]
        albedo=next(i for i in imgs if "diff" in i.name.lower())
        alpha=next((i for i in imgs if "alpha" in i.name.lower()),None)
        nodes.clear()
        color=nodes.new("ShaderNodeTexImage");color.image=albedo;albedo.reload()
        shader=nodes.new("ShaderNodeBsdfPrincipled")
        shader.inputs["Roughness"].default_value=.86
        output=nodes.new("ShaderNodeOutputMaterial")
        links=mat.node_tree.links
        links.new(color.outputs["Color"],shader.inputs["Base Color"])
        if alpha:
            opacity=nodes.new("ShaderNodeTexImage");opacity.image=alpha;alpha.reload()
            links.new(opacity.outputs["Color"],shader.inputs["Alpha"])
        elif "leaves" in mat.name:
            links.new(color.outputs["Alpha"],shader.inputs["Alpha"])
        links.new(shader.outputs["BSDF"],output.inputs["Surface"])
    scene=bpy.context.scene
    scene.render.use_compositing=False
    scene.render.use_sequencer=False
    scene.view_settings.view_transform="AgX"
    for layer in scene.view_layers:layer.material_override=None
    corners=[tree.matrix_world @ Vector(c) for c in tree.bound_box]
    mid=(Vector(tuple(min(p[i] for p in corners) for i in range(3)))+Vector(tuple(max(p[i] for p in corners) for i in range(3))))/2
    height=max(p.z for p in corners)-min(p.z for p in corners)
    scene.world=bpy.data.worlds.new("Diffuse skylight")
    scene.world.use_nodes=True
    scene.world.node_tree.nodes["Background"].inputs["Color"].default_value=(.86,.91,1,1)
    scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value=.78
    light=bpy.data.lights.new("Directional sky","SUN");light.energy=2.3;light.angle=math.radians(18)
    sun=bpy.data.objects.new("Sun",light);scene.collection.objects.link(sun);sun.rotation_euler=(.62,-.32,-.4)
    lens=bpy.data.cameras.new("Ortho");cam=bpy.data.objects.new("Camera",lens);scene.collection.objects.link(cam);scene.camera=cam
    lens.type="ORTHO";lens.ortho_scale=max(height,tree.dimensions.x,tree.dimensions.y)*1.08
    scene.render.engine="CYCLES";scene.cycles.device="CPU";scene.cycles.samples=12;scene.cycles.use_denoising=True
    scene.render.resolution_x=scene.render.resolution_y=384;scene.render.resolution_percentage=100
    scene.render.film_transparent=True;scene.render.image_settings.file_format="PNG";scene.render.image_settings.color_mode="RGBA"
    for angle in [0,90,89.9]:
        overhead=angle==89.9
        vec=Vector((.001,.001,15)) if overhead else Vector((math.cos(math.radians(angle))*15,math.sin(math.radians(angle))*15,0))
        cam.location=mid+vec;cam.rotation_euler=(-vec).to_track_quat("-Z","Y").to_euler()
        scene.render.filepath=str(OUT/(specimen+("-crown" if overhead else "-"+str(angle))+".png"))
        bpy.ops.render.render(write_still=True)
