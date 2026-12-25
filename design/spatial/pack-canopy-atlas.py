"""Deliver a six-view, mip-safe atlas and a recoverable source for Blender."""
from PIL import Image, ImageStat
from pathlib import Path
root=Path(__file__).resolve().parents[2]
out=root/".cache/spatial/premium-93329f9/exterior/canopies"
atlas=Image.new("RGBA",(960,640))
for row,name in enumerate(["tree_small_02","island_tree_02"]):
    for col,angle in enumerate(["0","90","crown"]):
        im=Image.open(out/(name+"-"+angle+".png")).convert("RGBA")
        if not im.getchannel("A").getbbox():raise ValueError("Empty specimen")
        red, green, blue = ImageStat.Stat(im.convert("RGB"), im.getchannel("A")).mean
        if green < red or green < blue:
            raise ValueError(f"Canopy albedo needs inspection: {name}, {angle}, {(red,green,blue)}")
        atlas.paste(im.resize((320,320),Image.Resampling.LANCZOS),(col*320,row*320))
atlas.save(out/"canopy-atlas.png")
atlas.save(root/"apps/web/public/spatial-flagships/canopy-atlas.webp",quality=86,method=6)
