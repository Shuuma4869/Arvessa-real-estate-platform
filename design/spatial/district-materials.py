"""Export the CC0 scan channels used by the real-time district architecture."""
import hashlib
import json
from pathlib import Path
from PIL import Image

root=Path(__file__).resolve().parents[2]
lib=root/".cache/spatial/photoreal/library"
out=root/"apps/web/public/images/district-studies/materials"
out.mkdir(exist_ok=True,parents=True)
sources=json.loads((Path(__file__).parent/"assets.lock.json").read_text())
records=[]
for key in ("oak_veneer_01","marble_01"):
    item=next(a for a in sources["assets"] if a["id"]==key)
    files=[]
    for channel,name,side in [("Diffuse","color",768),("nor_gl","normal",512),("Rough","roughness",384)]:
        f=lib/key/(channel+".jpg")
        pinned=next(v for v in item["files"] if v["path"].endswith(channel+".jpg"))
        checksum=hashlib.sha256(f.read_bytes()).hexdigest()
        assert checksum==pinned["sha256"]
        target=out/f"{key}-{name}.webp"
        with Image.open(f) as img:
            img.resize((side,side),Image.Resampling.LANCZOS).save(target,quality=86,method=6)
        files.append(dict(file=target.name,sourceSHA256=checksum,sha256=hashlib.sha256(target.read_bytes()).hexdigest(),bytes=target.stat().st_size))
    records.append(dict(id=key,source=item["source"],license="CC0-1.0",files=files))
(out/"manifest.json").write_text(json.dumps(records,indent=2)+"\n",encoding="utf8")

