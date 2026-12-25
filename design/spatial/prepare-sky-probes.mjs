// Precompute lower mip levels of the licensed linear HDR lighting probes.
// RGBE is kept in file scanline order for Three's HDRLoader.
import { readFileSync, writeFileSync } from "node:fs";
import { FloatType } from "../../apps/web/node_modules/three/build/three.module.js";
import { HDRLoader } from "../../apps/web/node_modules/three/examples/jsm/loaders/HDRLoader.js";

for (const id of ["belfast_sunset_puresky", "kloofendal_48d_partly_cloudy_puresky"]) {
  const src = readFileSync(".cache/spatial/photoreal/library/" + id + "/environment.hdr");
  const { width, height, data } = new HDRLoader().setDataType(FloatType)
    .parse(src.buffer.slice(src.byteOffset, src.byteOffset + src.byteLength));
  for (const w of id.startsWith("belfast") ? [512,1024] : [1024]) {
    const h = w/2, step = width/w;
    if (!Number.isInteger(step) || height !== h*step) throw Error("Unexpected HDR dimensions");
    const pixels = Buffer.alloc(w*h*4);
    for (let y=0; y<h; y++) for (let x=0; x<w; x++) {
      let r=0, g=0, b=0;
      for(let dy=0; dy<step; dy++) for(let dx=0; dx<step; dx++){
        const i = ((y*step+dy)*width+x*step+dx)*4;
        r+=data[i]; g+=data[i+1]; b+=data[i+2];
      }
      const peak = Math.max(r,g,b)/(step*step);
      if (peak < 1e-30) continue;
      const exponent = Math.floor(Math.log2(peak))+1;
      const scale = 255 * 2**(-exponent)/(step*step);
      const k=(y*w+x)*4;
      pixels[k]=Math.round(r*scale);
      pixels[k+1]=Math.round(g*scale);
      pixels[k+2]=Math.round(b*scale);
      pixels[k+3]=128+exponent;
    }
    const out = Buffer.concat([Buffer.from(`#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${h} +X ${w}\n`), pixels]);
    const decoded = new HDRLoader().parse(out.buffer.slice(out.byteOffset,out.byteOffset+out.byteLength));
    if(decoded.width !== w || decoded.height !== h) throw Error("Probe failed to decode");
    writeFileSync(`apps/web/public/spatial-flagships/${id}-${w}.hdr`,out);
  }
}
