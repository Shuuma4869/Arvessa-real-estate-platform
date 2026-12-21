import * as T from "three";
import { solarPresets, type SolarPeriod } from "./solar-presets";

// Distant water and atmospheric scatter only. The site, shadows and reservoir
// are still physical geometry. All vectors here are in GLB world coordinates.
export function estuaryHorizon() {
  const uniforms = {
    sun: { value: new T.Vector3() },
    sky: { value: new T.Color() },
    haze: { value: new T.Color() },
    glint: { value: new T.Color() },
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
 float ridge=.01+.045*noise(d.xz*11.)+.012*noise(d.xz*52.);
 if(d.y<ridge)c=mix(haze,sky*.34,.24+.13*noise(d.xz*55.));
 if(d.y<.0){
 vec2 w=cameraPosition.xz+(cameraPosition.y+.75)*d.xz/(-d.y);
 float n=noise(w*vec2(.61,4.))-.5;
 vec3 refl=reflect(d,normalize(vec3(.08*n,1.,.14*n)));
 float gloss=pow(max(dot(refl,sun),0.),46.);
 vec3 water=mix(sky*vec3(.16,.32,.32),haze,.37*pow(1.+d.y,5.));
 c=mix(haze,water*(1.+.3*n)+glint*gloss,smoothstep(.0,.08,-d.y));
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
    uniforms.sky.value.setHex(dusk ? 0x394b79 : gold ? 0x668ba9 : 0x639fcc);
    uniforms.haze.value.setHex(dusk ? 0xe39474 : gold ? 0xffdbac : 0xe3f2ff);
    uniforms.glint.value.setHex(dusk ? 0xff8456 : gold ? 0xffc286 : 0xfff5df);
  }
  return { mesh, set };
}
