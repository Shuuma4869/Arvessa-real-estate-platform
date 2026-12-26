import * as T from "three";

// Optional on older devices. One filtered sample for the two diffuse sources
// and their first bounces. See design/spatial/bake-apartment-light.py.
async function roomLight(signal: AbortSignal) {
  const response = await fetch("/spatial-flagships/A0302-light-field.bin", {signal});
  if (!response.ok || !response.body) throw Error("Missing apartment light field");
  const bytes = await new Response(response.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  if (bytes.byteLength !== 96*32*96*4) throw Error("Invalid light field");
  const texture = new T.Data3DTexture(new Uint8Array(bytes),96,32,96);
  texture.magFilter = texture.minFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

async function contactMap(signal: AbortSignal) {
  const response = await fetch("/spatial-flagships/A0302-contact.bin", {signal});
  if (!response.ok || !response.body) throw Error("Missing floor contact field");
  const bytes = await new Response(response.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  if (bytes.byteLength !== 768*768) throw Error("Invalid contact extent");
  const texture = new T.DataTexture(new Uint8Array(bytes),768,768,T.RedFormat);
  texture.magFilter = texture.minFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

// Same metre-space bounds and byte order as design/spatial/bake-visibility.py.
// Data is linear. The asset is a field, independent of the active camera or sun.
export async function visibilityProbe(interior: boolean, signal: AbortSignal, lampPower: { value: number }, sceneScale = 1, lightJoinery = { value: false }) {
  const name = interior ? "A0302" : "Stillwater";
  const response = await fetch("/spatial-flagships/" + name + "-visibility.bin", { signal });
  if (!response.ok || !response.body) throw Error("Missing baked field");
  const decoded = response.body.pipeThrough(new DecompressionStream("gzip"));
  const data = new Uint8Array(await new Response(decoded).arrayBuffer());
  const height = interior ? 40 : 48;
  const depth = interior ? 128 : 112;
  if (data.length !== 128 * height * depth * 4) throw Error("Invalid visibility extent");
  const [bounce, contact] = interior ? await Promise.all([
    roomLight(signal).catch(()=>null), contactMap(signal).catch(()=>null)
  ]) : [null,null];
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
    const floor = !!contact && /oak_veneer|sisal-jacquard|marble_01|fabric_pattern|AV51 wool/i.test(surface.name);
    const pile = /GlamVelvetSofa_fabric|sisal-jacquard|Cotton bedding/i.test(surface.name);
    surface.customProgramCacheKey = () => "transfer-" + name + "-" + !!bounce + "-" + pile + "-" + !!floor;
    surface.onBeforeCompile = (shader,renderer) => {
      if (floor) shader.uniforms.floorMask = {value:contact};
      if (bounce) shader.uniforms.diffuseTransfer = {value:bounce};
      // The apartment geometry is instanced in the selected bay during approach.
      // Both renderers share materials, but each has its own shader uniforms.
      const inserted = interior && renderer.domElement.closest(".tower");
      shader.uniforms.insertOrigin = {value: inserted
        ? new T.Vector3(-9.75-5.12,8.35-1.42,9.8-10.44) : new T.Vector3()};
      shader.uniforms.lampPower = lampPower;
      shader.uniforms.lightJoinery = lightJoinery;
      shader.uniforms.localVisibility = {value:texture};
      shader.uniforms.probeMin = {value:low};
      shader.uniforms.probeSpan = {value:span};
      shader.fragmentShader = `uniform highp sampler3D localVisibility;
uniform float lampPower;
uniform bool lightJoinery;
uniform vec3 insertOrigin;
${floor ? "uniform sampler2D floorMask;" : ""}
${bounce ? "uniform highp sampler3D diffuseTransfer;" : ""}
uniform vec3 probeMin, probeSpan;
` + shader.fragmentShader.replace("#include <aomap_fragment>", `
#include <aomap_fragment>
vec3 wn = normalize((vec4(normal,0.) * viewMatrix).xyz);
vec3 p = cameraPosition - (vec4(vViewPosition,0.) * viewMatrix).xyz;
vec3 cell = probeSpan / vec3(textureSize(localVisibility,0));
vec3 coord = (p - insertOrigin - probeMin + .84 * wn * cell) / probeSpan;
if(all(greaterThanEqual(coord,vec3(0.))) && all(lessThanEqual(coord,vec3(1.)))) {
  vec4 f = texture(localVisibility,coord);
  // First-order cosine lobe. Rays behind the receiving plane should
  // contribute very little, even if the sample is close to the wall.
  float block = clamp(f.a + 2.*dot((f.rgb-.5)/1.85,wn),0.,.90);
  reflectedLight.indirectDiffuse *= 1. - block*.93;
  reflectedLight.indirectSpecular *= 1. - block*.65;
  ${bounce ? `
  vec4 energy = texture(diffuseTransfer,coord);
  energy = energy*energy*vec4(.65,4.,.24,1.);
  float skyAccess = clamp(.38 + 2.55*energy.r + 2.25*energy.b, .38, 1.24);
  reflectedLight.indirectDiffuse *= skyAccess;
  reflectedLight.indirectSpecular *= .62 + .42*skyAccess;
  vec3 albedo = diffuseColor.rgb*(1.-metalnessFactor);
  float up = clamp(.5 + .5*wn.y,0.,1.);
  float ceilingCatch = clamp(.5 - .5*wn.y, 0., 1.);
  // Warm bounce from oak floor onto plaster walls & ceilings, balanced by cool sky bounce from window wall.
  vec3 windowBounce = mix(vec3(.88,.94,1.), vec3(1.,.85,.66), ceilingCatch * .75 + .25) * energy.b * (1.28-.82*lampPower);
  vec3 localBulbs = vec3(1.,.54,.24) * lampPower *
    (.96*energy.a + 1.48*energy.g*(.18+.82*up));
  reflectedLight.indirectDiffuse += albedo*(windowBounce+localBulbs)*(1.-block*.74);
  ${pile ? `
  float grazing = pow(1.-abs(dot(normal,normalize(vViewPosition))),2.8);
  reflectedLight.indirectSpecular += vec3(.11,.098,.088)*grazing*skyAccess*(1.-block*.85);
  ` : ""}
  ` : ""}
  ${floor ? `
  vec3 finished = p-insertOrigin;
  if (finished.y < .056 && wn.y > .6) {
    float occlusion = texture(floorMask,finished.xz/10.6).r;
    float visibility = max(.12, 1.-1.27*occlusion);
    reflectedLight.indirectDiffuse *= visibility;
    reflectedLight.indirectSpecular *= visibility;
    reflectedLight.directDiffuse *= mix(1.,visibility,.72);
  }
  ` : ""}
  ${interior ? `
  // Attenuated light from the two new ceiling washers and vertical
  // channels only. The existing probe already accounts for window light.
  if (lightJoinery && lampPower > 0. && p.y > insertOrigin.y) {
    vec3 q = p - insertOrigin;
    float across = min(abs(q.x-3.35),abs(q.x-.91));
    vec3 delta = vec3(across,2.79-q.y,4.13-q.z);
    float range = dot(delta, delta);
    float wash = max(0.,wn.z) * smoothstep(3.71,3.76,q.z)
      * (1.-smoothstep(3.78,4.19,q.z)) * (1.-smoothstep(.8,2.3,across));
    float edge = min(abs(q.x-2.55),abs(q.x-3.921));
    float linearLamp = .064 / (.025 + edge*edge + pow(abs(q.z-3.77),2.));
    float flux = wash * (3.6/(range+.42) + linearLamp);
    float side = max(0.,wn.x) * (1.-smoothstep(.04,.36,q.x))
      * (1.-smoothstep(.72,1.26,abs(q.z-7.2)));
    flux += side * 1.6 / (.45 + dot(q.yz-vec2(2.72,7.12),q.yz-vec2(2.72,7.12)));
    // Continuous strips over each vanity, with a finite length along X.
    float vanityZ = q.z < 1.83 ? .248 : 2.079;
    vec3 task = vec3(clamp(q.x,8.19,8.88),2.16,vanityZ) - q;
    float taskDistance = dot(task,task);
    float taskCone = smoothstep(.0,.38,task.y) * (1.-smoothstep(.42,.92,abs(q.z-vanityZ)));
    float bounce = (max(0.,dot(wn,task)) * inversesqrt(taskDistance+.03) + .21) * taskCone;
    float service = bounce * (1.-smoothstep(.47,.75,abs(q.x-8.53))) * 1.32 / (.32+taskDistance);
    float bedX = q.x < 4.03 ? 2.014 : 6.042;
    vec3 cove = vec3(clamp(q.x,bedX-1.57,bedX+1.57),1.75,.19)-q;
    float bed = (1.-smoothstep(1.61,1.92,abs(q.x-bedX))) * smoothstep(.0,.42,cove.y);
    service += bed * max(.0,dot(wn,cove))*.82 / (.24 + dot(cove,cove));
    reflectedLight.directDiffuse += diffuseColor.rgb * (lampPower * vec3(1.,.54,.24) * flux
        + (.23+.77*lampPower) * vec3(1.,.79,.57) * service);
  }
  ` : `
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
  return {texture, bounce, contact, attach};
}
