"""Hemispherical contact visibility, sampled on finish and rug planes.
Use export-visibility.mjs before running. No dependency on camera or sunlight.
"""
from pathlib import Path
import gzip
import numpy as np
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh
from scipy.ndimage import gaussian_filter

scene = EmbreeScene()
meshes = []
for asset in ("A0302-balanced","A0302-shell"):
    prefix = Path(".cache/spatial/v5") / asset
    meshes.append(TriangleMesh(scene, np.fromfile(prefix.with_suffix(".v"), "<f4").reshape(-1,3),
                               np.fromfile(prefix.with_suffix(".i"), "<i4").reshape(-1,3)))
side = 768
samples = 72
idx = np.arange(samples)
# Cosine-weighted distribution on the upper hemisphere.
angle = np.pi*(3-np.sqrt(5))*idx
r = np.sqrt((idx+.5)/samples)
directions = np.stack([r*np.cos(angle),np.sqrt(1-r*r),r*np.sin(angle)],axis=-1).astype("f")
vis = np.empty((side,side),dtype="f")
for row in range(0,side,8):
    z,x = ((np.indices((8,side)).reshape(2,-1)+np.array([[row],[0]])+.5)*10.6/side).astype("f")
    p = np.column_stack([x,np.full_like(x,.058),z])
    d = scene.run(np.repeat(p,samples,axis=0),np.tile(directions,(len(x),1)),query="DISTANCE")
    falloff = np.exp(-d.reshape(-1,samples)/.36)
    vis[row:row+8] = falloff.mean(axis=1).reshape(8,side)
payload = np.rint(255*gaussian_filter(vis,.78)).astype("u1").tobytes()
target=Path("apps/web/public/spatial-flagships/A0302-contact.bin")
target.write_bytes(gzip.compress(payload,mtime=0))
print(side*side*samples,target.stat().st_size)
