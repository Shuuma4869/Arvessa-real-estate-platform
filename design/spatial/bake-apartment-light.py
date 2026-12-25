"""A0302 diffuse transfer. After export-visibility.mjs, run from repo root.
Values model the closed shell, even while its roof is hidden for inspection.
Channels: directional sky access, lamp flux, skylight bounce, lamp bounce.
No footage, photographs or camera-dependent data.
"""
from pathlib import Path
import gzip
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh

source = Path(".cache/spatial/v5")
output = Path("apps/web/public/spatial-flagships/A0302-light-field.bin")
scene = EmbreeScene()
meshes = []
for name in ("A0302-balanced", "A0302-shell"):
    v = np.fromfile(source / (name+".v"), "<f4").reshape(-1, 3)
    i = np.fromfile(source / (name+".i"), "<i4").reshape(-1, 3)
    meshes.append(TriangleMesh(scene, v, i))
dims = (96, 32, 96)
low = np.array([-.36, -.32, -.36], dtype="f")
step = np.array([11.12, 3.48, 11.12], dtype="f") / dims
grid = np.indices(dims).reshape(3, -1).T
p = (low + (grid+.5)*step).astype("f")
# Photometric proxies in metres, below the opal surfaces and brass pendants.
lamps = [(7.76,1.87,7.35,.37), (8.56,1.87,7.35,.37),
         (9.28,2.76,.95,.26), (9.28,2.76,2.80,.26),
         (7.45,1.04,.84,.09), (1.1,1.28,1.1,.15),
         (2.6,2.75,6.5,.8), (4.7,2.76,4.0,.35)]
lamps.extend((x,1.62,5.11,.058) for x in np.linspace(6.25,10.12,24))
flux = np.zeros(len(p), dtype="f")
for x,y,z,power in lamps:
    delta = np.array([x,y,z],dtype="f") - p
    dist = np.linalg.norm(delta,axis=1)
    rays = delta / dist[:,None]
    clear = scene.run(p, rays, query="DISTANCE") > dist-.02
    flux += power*clear*(.12+.88*np.maximum(0,rays[:,1]))/(.072+dist**2)
def smooth(a):
    return gaussian_filter(a.reshape(dims),.68)
radiance = smooth(flux)
n = 96
idx = np.arange(n)
h = (idx+.5)*2/n-1
a = idx*np.pi*(3-np.sqrt(5))
r = np.sqrt(1-h*h)
dirs = np.column_stack((r*np.cos(a),h,r*np.sin(a))).astype("f")
sky = np.zeros(len(p),dtype="f")
def batches():
    for start in range(0,len(p),4096):
        sub = slice(start,start+4096)
        rays = np.tile(dirs,(len(p[sub]),1))
        origins = np.repeat(p[sub],n,axis=0)
        hit = scene.run(origins,rays,query="DISTANCE")
        yield sub,rays,origins,hit
for sub,rays,origins,hit in batches():
    sky[sub] = ((hit>22)*(.55+np.maximum(0,rays[:,1]))).reshape(-1,n).mean(1)
window = smooth(sky)
# Sample incident light just in front of the first opaque surface, not
# through it. Approximate one uncoloured Lambert bounce, no further bounces.
bounce = np.zeros((len(p),2),dtype="f")
for sub,rays,origins,hit in batches():
    near = hit<16
    points = origins[near]+rays[near]*np.maximum(hit[near,None]-.09,0)
    coords = ((points-low)/step-.5).T
    for channel,lattice in enumerate((window,radiance)):
        values = np.zeros(len(hit),dtype="f")
        values[near] = map_coordinates(lattice,coords,order=1)
        bounce[sub,channel] = values.reshape(-1,n).mean(1)
out = np.stack([window, radiance, smooth(bounce[:,0]), smooth(bounce[:,1])], axis=-1)
# Square-root transfer. GPU order is Z, Y, X, RGBA.
encoded = np.rint(255*np.sqrt(np.clip(out/[.65,4,.24,1],0,1))).astype("u1")
output.write_bytes(gzip.compress(encoded.transpose(2,1,0,3).tobytes(),mtime=0))
print(len(p),len(p)*(2*n+len(lamps)),output.stat().st_size,np.percentile(out,[50,90,99],axis=(0,1,2)))
