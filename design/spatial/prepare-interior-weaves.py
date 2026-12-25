"""Dye captured reflectance maps for A0302 while retaining the photographed weave."""
from pathlib import Path

from PIL import Image, ImageStat

root = Path(__file__).resolve().parents[1].parent
library = root / '.cache/spatial/photoreal/library'
target = root / '.cache/spatial/premium-93329f9/interior/weaves'
target.mkdir(parents=True, exist_ok=True)
for texture, name, dye in (
    ('rough_linen','sage-flax',(143,148,119)),
    ('quatrefoil_jacquard_fabric','tobacco-jacquard',(154,117,85)),
    ('quatrefoil_jacquard_fabric','sisal-jacquard',(151,135,114)),
    ('rough_linen','unbleached-flax',(208,195,170)),
):
    with Image.open(library / texture / 'Diffuse.jpg') as original:
        luma = original.convert('L')
        mean = ImageStat.Stat(luma).mean[0]
        rgb = [luma.point([round(min(255,c*(v/mean)**1.2)) for v in range(256)]) for c in dye]
        Image.merge('RGB',rgb).save(target / (name+'.jpg'),quality=96,subsampling=0)

