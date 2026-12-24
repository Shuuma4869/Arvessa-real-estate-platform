import * as T from "three";
import { solarPresets, type SolarPeriod } from "./solar-presets";

// Distant water and atmospheric scatter only. The site, shadows and reservoir
// are still physical geometry. All vectors here are in GLB world coordinates.
export function estuaryHorizon() {
  const uniforms = {
    radiance: { value: null as T.Texture | null },
    azimuth: { value: 0 },
    stops: { value: 0 },
    sun: { value: new T.Vector3() },
    sky: { value: new T.Color() },
    haze: { value: new T.Color() },
    glint: { value: new T.Color() },
    duskGlow: { value: 0 },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    depthWrite: false,
    side: T.BackSide,
    vertexShader: `varying vec3 positionWS;
 void main(){
 vec4 ws=modelMatrix*vec4(position,1.);
 positionWS=ws.xyz;
 gl_Position=projectionMatrix*viewMatrix*ws;
 }`,
    fragmentShader: `varying vec3 positionWS;
 uniform vec3 sun,sky,haze,glint;
 uniform sampler2D radiance;
 uniform float azimuth, stops, duskGlow;
 vec3 probe(vec3 ray){
  vec2 q=vec2(fract(atan(ray.z,ray.x)*.15915494+.5+azimuth),asin(clamp(ray.y,-1.,1.))*.31830989+.5);
  return min(texture2D(radiance,q).rgb*stops,vec3(12.));
 }
 float hash(vec2 p){return fract(sin(dot(mod(p,1024.),vec2(127.1,311.7)))*43758.545);}
 float noise(vec2 p){
 vec2 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
 }
 void main(){
 vec3 d=normalize(positionWS-cameraPosition);
 float halo=pow(max(dot(d,sun),0.),7.);
 vec2 uv=d.xz/max(.06,d.y+.18);
 float mist=noise(uv*1.6)*.6+noise(uv*3.2)*.3+noise(uv*6.4)*.1;
 vec3 c=mix(haze,sky,smoothstep(-.025,.23,d.y));
 c=mix(c,haze,.5*smoothstep(.45,.83,mist));
 c+=glint*(halo*.5+pow(max(dot(d,sun),0.),900.)*4.);
 if(stops>0.) c=mix(haze*.64,probe(d),.60+.40*smoothstep(.01,.11,d.y));
 float ridge=.008+.025*noise(d.xz*11.)+.007*noise(d.xz*52.)+.003*noise(d.xz*133.);
 float farRidge=.012+.032*noise(d.xz*7.)+.007*noise(d.xz*34.);
 if(d.y<farRidge)c=mix(c,sky*.56,.38);
 if(d.y<ridge)c=mix(haze*.58,sky*.19,.47+.15*noise(d.xz*55.));
 if(duskGlow>0. && d.y>-.002 && d.y<.028){
  float city=step(.62,noise(d.xz*vec2(88.,14.)))*step(.002,d.y)*smoothstep(.028,.006,d.y);
  c+=vec3(1.,.78,.52)*city*duskGlow*.42;
 }
 if(d.y<.0){
 vec2 w=cameraPosition.xz+(cameraPosition.y+.75)*d.xz/(-d.y);
 float n=noise(w*vec2(.61,4.))-.5;
 vec3 refl=reflect(d,normalize(vec3(.08*n,1.,.14*n)));
 float gloss=pow(max(dot(refl,sun),0.),46.);
 vec3 water=mix(sky*vec3(.16,.32,.32),haze,.37*pow(1.+d.y,5.));
 float ripples=noise(w*vec2(1.6,12.))-.5;
 refl=reflect(d,normalize(vec3(.042*n,1.,.11*n+.04*ripples)));
 float fresnel=.023+.977*pow(1.-abs(d.y),5.);
 if(stops>0.)water=mix(sky*vec3(.07,.14,.15),probe(refl),fresnel*.86);
 c=mix(haze*.61,water*(1.+.19*n)+glint*gloss*.72,smoothstep(.0,.045,-d.y));
 }
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  });
  const mesh = new T.Mesh(new T.SphereGeometry(400, 32, 16), material);
  mesh.renderOrder = -5;
  mesh.frustumCulled = false;
  function set(period: SolarPeriod) {
    const dusk = period === "evening",
      gold = period === "golden";
    uniforms.sun.value.fromArray(solarPresets[period].direction).normalize();
    uniforms.sky.value.setHex(dusk ? 0x2c3c68 : gold ? 0x5c82a3 : 0x639fcc);
    uniforms.haze.value.setHex(dusk ? 0xd98768 : gold ? 0xf8d2a2 : 0xe3f2ff);
    uniforms.glint.value.setHex(dusk ? 0xff925e : gold ? 0xffc68c : 0xfff5df);
    uniforms.duskGlow.value = dusk ? 1.0 : gold ? 0.35 : 0.0;
  }
  // Align the measured solar azimuth of each map with the key light.
  // Elevation remains illustrative, never a georeferenced solar study.
  function bind(texture: T.Texture | null, period: SolarPeriod) {
    const daylight = period === "morning" || period === "midday";
    const peak = daylight ? .594727 : .609375;
    const [x,,z] = solarPresets[period].direction;
    uniforms.azimuth.value = peak - .5 - Math.atan2(z,x)/(2*Math.PI);
    uniforms.radiance.value = texture;
    uniforms.stops.value = !texture ? 0 : daylight ? 1.17 : period === "evening" ? .12 : .72;
  }
  function reflect(surface: T.MeshStandardMaterial, water: boolean) {
    // A separate Fresnel term preserves the local room reflection on the
    // lower hemisphere. The same HDR azimuth is used by sky and glazing.
    surface.customProgramCacheKey = () => water ? "v5-pool" : "v5-glass";
    surface.onBeforeCompile = shader => {
      shader.uniforms.probeSky = uniforms.radiance;
      shader.uniforms.probeAngle = uniforms.azimuth;
      shader.uniforms.probeExposure = uniforms.stops;
      shader.fragmentShader = `uniform sampler2D probeSky;
uniform float probeAngle, probeExposure;
` + shader.fragmentShader.replace("#include <opaque_fragment>", `
vec3 wsNormal = normalize((vec4(normal,0.) * viewMatrix).xyz);
vec3 incident = -(vec4(vViewPosition,0.) * viewMatrix).xyz;
vec3 at = cameraPosition + incident;
${water ? `
vec2 ripple = vec2(sin(dot(at.xz,vec2(4.75,14.))) + .57*sin(at.z*26.7),
                   sin(dot(at.xz,vec2(-7.3,21.1))) + .46*cos(at.x*13.));
wsNormal = normalize(wsNormal + vec3(ripple.x,0.,ripple.y)*.029);
` : ""}
${water ? "" : `
 // Minute curvature in full-height glazing, stationary in pane space.
 float along = dot(at.xz, vec2(wsNormal.z,-wsNormal.x));
 float warp = sin(along * 4.7 + .06*sin(at.y*3.)) * sin(at.y*1.06);
 wsNormal = normalize(wsNormal + .006 * vec3(wsNormal.z*warp,cos(along*4.7)*sin(at.y*2.1),-wsNormal.x*warp));
`}
vec3 rd = reflect(normalize(incident),wsNormal);
float grazing = pow(1. - abs(dot(wsNormal,normalize(incident))),5.);
vec2 uvSky = vec2(fract(atan(rd.z,rd.x)*.15915494+.5+probeAngle),asin(clamp(rd.y,-1.,1.))*.31830989+.5);
vec3 radianceSky = min(texture2D(probeSky, uvSky).rgb * probeExposure,vec3(5.));
float k = smoothstep(-.09,.1,rd.y)*step(.001,probeExposure);
outgoingLight = mix(outgoingLight, radianceSky,k * mix(${water ? ".095" : ".14"},.84,grazing));
${water ? "" : "diffuseColor.a *= mix(.65,1.,smoothstep(.12,.6,probeExposure));"}
diffuseColor.a = mix(diffuseColor.a,.94,grazing);
#include <opaque_fragment>`);
    };
  }
  return { mesh, set, bind, reflect };
}
