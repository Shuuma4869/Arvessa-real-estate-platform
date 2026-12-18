"""Bake a seamless clay and glaze roughness/normal pair; original ARVESSA material."""
import argparse
from pathlib import Path
import numpy as np
from PIL import Image

p=argparse.ArgumentParser()
p.add_argument("output",type=Path)
dest=p.parse_args().output
dest.mkdir(parents=True,exist_ok=True)
u,v=np.meshgrid(np.arange(256)/256,np.arange(256)/256)
rng=np.random.default_rng(302)
field=np.zeros_like(u)
# Periodic Fourier components allow bilinear sampling across the UV seam.
for low, high, amplitude in ((1,4,.00029),(5,12,.000042),(19,48,.000004)):
    for _ in range(11):
        a,b=rng.integers(low,high,size=2)*rng.choice([-1,1],2)
        field+=amplitude*np.sin(2*np.pi*(a*u+b*v)+rng.uniform(0,2*np.pi))
dx=(np.roll(field,-1,axis=1)-np.roll(field,1,axis=1))*128/.37
dy=(np.roll(field,-1,axis=0)-np.roll(field,1,axis=0))*128/.37
norm=np.stack((-dx,dy,np.ones_like(field)),axis=-1)
norm/=np.linalg.norm(norm,axis=-1,keepdims=True)
Image.fromarray(np.rint((.5+.5*norm)*255).astype("uint8")).save(dest/"glaze-normal.png")
value=(field-field.min())/np.ptp(field)
Image.fromarray(np.rint((.16+.17*value)*255).astype("uint8")).save(dest/"glaze-roughness.png")
