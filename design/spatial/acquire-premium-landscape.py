"""Restore the scanned specimens used for the premium landscape editions."""
import hashlib
import json
import pathlib
import urllib.request
from concurrent.futures import ThreadPoolExecutor

ROOT = pathlib.Path(__file__).resolve().parents[2]
LIBRARY = ROOT / ".cache/spatial/photoreal/library"
MANIFEST = ROOT / "design/spatial/premium-landscape.lock.json"
ASSETS = ["tree_small_02", "coast_rocks_03"]

def fetch(url):
    request = urllib.request.Request(url, headers={"User-Agent": "ARVESSA asset recovery (Powered by Poly Haven)"})
    with urllib.request.urlopen(request, timeout=150) as response:
        return response.read()

def restore(record):
    path = LIBRARY / record["path"]
    raw = path.read_bytes() if path.exists() else fetch(record["url"])
    if len(raw) != record["bytes"] or hashlib.md5(raw).hexdigest() != record["md5"]:
        raise ValueError(f"Unverified download: {path}")
    digest = hashlib.sha256(raw).hexdigest()
    if "sha256" in record and digest != record["sha256"]:
        raise ValueError(f"Unexpected archive revision: {path}")
    path.parent.mkdir(exist_ok=True, parents=True)
    if not path.exists(): path.write_bytes(raw)
    record["sha256"] = digest
    return record

def acquire():
    if MANIFEST.exists(): return json.loads(MANIFEST.read_text("utf8"))
    catalog = json.loads(fetch("https://api.polyhaven.com/assets?t=models"))
    result = []
    for name in ASSETS:
        blend = json.loads(fetch("https://api.polyhaven.com/files/" + name))["blend"]["1k"]["blend"]
        entries = [(name + ".blend", blend), *blend["include"].items()]
        result.append(dict(id=name, authors=catalog[name]["authors"],
            source="https://polyhaven.com/a/" + name, license="CC0-1.0",
            licenseURL="https://polyhaven.com/license",
            files=[dict(path=name+"/"+path,url=d["url"],md5=d["md5"],bytes=d["size"]) for path,d in entries]))
    return result

assets = acquire()
with ThreadPoolExecutor(max_workers=4) as pool:
    list(pool.map(restore, (f for asset in assets for f in asset["files"])))
MANIFEST.write_text(json.dumps(assets, indent=2, ensure_ascii=False) + "\n", encoding="utf8")
print([(a["id"], sum(f["bytes"] for f in a["files"])) for a in assets])
