"""Bake low-order directional visibility from the shipped meshes using Embree.
Run from the repository root after export-visibility.mjs. No online input.
"""
from pathlib import Path
from time import perf_counter
import gzip
import numpy as np
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh

source = Path(".cache/spatial/v5")
target = Path("apps/web/public/spatial-flagships")
for model, dims, lo, hi, radius in [
    ("A0302", (128,40,128), (-.36,-.32,-.36), (10.76,3.16,10.76), .58),
    ("Stillwater", (128,48,112), (-38,-1,-33), (38,25,33), 3.8),
]:
    start = perf_counter()
    vertices = np.fromfile(source/(model+"-balanced.v"), dtype="<f4").reshape((-1,3))
    triangles = np.fromfile(source/(model+"-balanced.i"), dtype="<i4").reshape((-1,3))
    scene = EmbreeScene()
    mesh = TriangleMesh(scene, vertices, triangles)
    nx,ny,nz = dims
    # Evenly distribute ray directions on the sphere. Encode the zeroth and
    # first angular moments of local occlusion in one RGBA8 texture sample.
    samples = 48
    n = np.arange(samples)
    y = (n+.5)*2/samples-1
    a = n*np.pi*(3-np.sqrt(5))
    r = np.sqrt(1-y*y)
    directions = np.column_stack((r*np.cos(a),y,r*np.sin(a))).astype("f")
    weights = np.column_stack((directions,np.ones(samples))).astype("f")/samples
    out = np.empty((nz,ny,nx,4),dtype=np.uint8)
    for z in range(0,nz,4):
        grid = np.indices((4,ny,nx)).reshape(3,-1).T[:,::-1]
        points = lo + ((grid+[.5,.5,z+.5])/dims)*(np.array(hi)-lo)
        origins = np.repeat(points.astype("f"),samples,axis=0)
        rays = np.tile(directions,(len(points),1))
        hit = scene.run(origins,rays,query="DISTANCE")
        falloff = np.maximum(0,1-hit/radius)**2
        moments = falloff.reshape(-1,samples) @ weights
        moments[:,:3] = .5 + moments[:,:3]*1.85
        out[z:z+4] = np.round(moments.clip(0,1)*255).astype("u1").reshape(4,ny,nx,4)
    payload = gzip.compress(out.tobytes(),compresslevel=6,mtime=0)
    (target/(model+"-visibility.bin")).write_bytes(payload)
    print(model, len(triangles), samples*nx*ny*nz, len(payload), perf_counter()-start,flush=True)
