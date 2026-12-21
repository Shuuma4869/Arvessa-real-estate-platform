import * as T from "three";

// Same metre-space bounds and byte order as design/spatial/bake-visibility.py.
// Data is linear. The asset is a field, independent of the active camera or sun.
export async function visibilityProbe(interior: boolean, signal: AbortSignal, lampPower: { value: number }, sceneScale = 1) {
  const name = interior ? "A0302" : "Stillwater";
  const response = await fetch("/spatial-flagships/" + name + "-visibility.bin", { signal });
  if (!response.ok || !response.body) throw Error("Missing baked field");
  const decoded = response.body.pipeThrough(new DecompressionStream("gzip"));
  const data = new Uint8Array(await new Response(decoded).arrayBuffer());
  const height = interior ? 40 : 48;
  const depth = interior ? 128 : 112;
  if (data.length !== 128 * height * depth * 4) throw Error("Invalid visibility extent");
  const texture = new T.Data3DTexture(data, 128, height, depth);
  texture.magFilter = texture.minFilter = T.LinearFilter;
  texture.needsUpdate = true;
  const low = interior ? new T.Vector3(-.36,-.32,-.36) : new T.Vector3(-38,-1,-33);
  const span = interior ? new T.Vector3(11.12,3.48,11.12) : new T.Vector3(76,26,66);
  low.multiplyScalar(sceneScale);
  span.multiplyScalar(sceneScale);
  const attached = new WeakSet<T.Material>();
  function attach(surface: T.MeshStandardMaterial) {
    if (attached.has(surface) || surface.transparent || surface.alphaTest > 0) return;
    attached.add(surface);
    surface.onBeforeCompile = (shader) => {
      shader.uniforms.lampPower = lampPower;
      shader.uniforms.localVisibility = {value:texture};
      shader.uniforms.probeMin = {value:low};
      shader.uniforms.probeSpan = {value:span};
      shader.fragmentShader = `uniform highp sampler3D localVisibility;
uniform float lampPower;
uniform vec3 probeMin, probeSpan;
` + shader.fragmentShader.replace("#include <aomap_fragment>", `
#include <aomap_fragment>
vec3 wn = normalize((vec4(normal,0.) * viewMatrix).xyz);
vec3 p = cameraPosition - (vec4(vViewPosition,0.) * viewMatrix).xyz;
vec3 cell = probeSpan / vec3(textureSize(localVisibility,0));
vec3 coord = (p - probeMin + .84 * wn * cell) / probeSpan;
if(all(greaterThanEqual(coord,vec3(0.))) && all(lessThanEqual(coord,vec3(1.)))) {
  vec4 f = texture(localVisibility,coord);
  // First-order cosine lobe. Rays behind the receiving plane should
  // contribute very little, even if the sample is close to the wall.
  float block = clamp(f.a + 2.*dot((f.rgb-.5)/1.85,wn),0.,.90);
  reflectedLight.indirectDiffuse *= 1. - block*.93;
  reflectedLight.indirectSpecular *= 1. - block*.65;
  ${interior ? "" : `
  // Closest point on the GLB ceiling strips. Tower B is set back 1.5 m.
  // One local lobe per bay, attenuated within its storey, plus the lobby.
  if (lampPower > 0. && p.y < 19.6) {
    vec3 q = vec3(abs(p.x),p.y,p.z + (p.x > 0. ? 1.5 : 0.));
    float level = clamp(floor((q.y-.35)/3.2),0.,5.);
    float axis = q.x < 16.5 ? 9.75 : 23.25;
    float lit = .23+.77*smoothstep(.14,.55,fract(sin(dot(vec3(axis,level,sign(q.z)), vec3(4.7,5.1,8.9))+sign(p.x))*415.7));
    vec3 bulb = vec3(clamp(q.x,axis-1.36,axis+1.36),3.20+3.2*level,sign(q.z)*9.5);
    if (level == 0. && q.x>12.5 && q.x<20.5 && q.z>10.) {
      bulb = vec3(clamp(q.x,13.9,19.1),2.94,13.85);
      lit = 1.;
    }
    vec3 delta = bulb-q;
    delta.x *= sign(p.x);
    float d2 = dot(delta,delta);
    float wrap = .26+.74*max(0.,dot(wn,delta)*inversesqrt(.05+d2));
    float falloff = (1.-smoothstep(5.,24.,d2))/(.55+d2);
    reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.,.474,.177)
      * (lampPower * lit * 7.2 * wrap * falloff * (1.-.58*block));
  }`}
}
`);
    };
  }
  return {texture, attach};
}
