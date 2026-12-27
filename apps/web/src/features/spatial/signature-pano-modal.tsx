"use client";
import { detailedLiving, livingSource, zoomDelta } from "./wheel";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { createInterior } from "./interior-model";
import { conceptStation, residenceLayout } from "./residence-layout";

export default function EquirectSphereView({
  src,
  yaw,
  pitch,
  fov,
  onFallback,
  onDrag,
  onZoom,
}: {
  onFallback: () => void;
  src: string;
  yaw: number;
  pitch: number;
  fov: number;
  onDrag: (deltaYaw: number, deltaPitch: number) => void;
  onZoom: (deltaFov: number) => void;
}) {
  const fingers=useRef(new Map<number,{x:number;y:number}>());
  const lastSpan=useRef(0);
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({ yaw, pitch, fov });
  const dragRef = useRef<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 0,
    y: 0,
  });
  const callbacksRef = useRef({ onDrag, onZoom, onFallback });
  const [status, setStatus] = useState<"loading" | "ready">("loading");

  useEffect(()=>{
    const node=hostRef.current;
    function wheel(e: WheelEvent){
      e.preventDefault();
      callbacksRef.current.onZoom(zoomDelta(e));
    }
    node?.addEventListener("wheel",wheel,{passive:false});
    return ()=>node?.removeEventListener("wheel",wheel);
  },[]);
  const requestDraw = useRef(() => {});
  useEffect(() => {
    stateRef.current = { yaw, pitch, fov };
    requestDraw.current();
  }, [yaw, pitch, fov]);
  callbacksRef.current = { onDrag, onZoom, onFallback };

  useEffect(() => {
    const el = canvasHostRef.current;
    if (!el) return;

    const isModel=src.startsWith("model:");
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({

        antialias: isModel,
        depth: isModel,
        powerPreference: "high-performance",
      });
    } catch {
      callbacksRef.current.onFallback();
      return;
    }

    const stillRatio = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(stillRatio);
    renderer.setSize(el.clientWidth || 1280, el.clientHeight || 720);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    const lost = () => callbacksRef.current.onFallback();
    renderer.domElement.addEventListener("webglcontextlost", lost);
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      stateRef.current.fov,
      (el.clientWidth || 1280) / Math.max(1, el.clientHeight || 720),
      0.1,
      100,
    );

    const geo = new THREE.SphereGeometry(40, 64, 48);
    geo.scale(-1, 1, 1);
    // Match panorama-canvas: the middle of the image faces camera yaw zero.
    geo.rotateY(-Math.PI/2);

    const loader = new THREE.TextureLoader();
    let tex: THREE.Texture | null = null;
    let mat: THREE.MeshBasicMaterial | null = null;
    let disposed = false;
    let releaseScene: (()=>void) | undefined;
    let modelReady=false;

    setStatus("loading");
    if(isModel){
      const [,unit,count,size,roomId]=src.split(":");
      const beds=Number(count);
      const layout=residenceLayout(beds,Number(size),beds===3?"terrace":"open",beds===1?1:2);
      const room=layout.rooms.find(r=>r.id===roomId)!;
      const station=conceptStation(room);
      camera.position.set(station.x-layout.width/2,1.52,station.z-layout.depth/2);
      const model=createInterior(layout,true,el.clientWidth<680,unit);
      scene.add(model.root);
      scene.background=new THREE.Color(0xc5d8df);
      const generator=new THREE.PMREMGenerator(renderer);
      const environment=new RoomEnvironment();
      const env=generator.fromScene(environment,.04,.1,100,{size:el.clientWidth<680?64:256});
      generator.dispose();environment.dispose();
      scene.environment=env.texture;scene.environmentIntensity=.7;
      renderer.toneMapping=THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure=1.15;
      const daylight=new THREE.DirectionalLight(0xffeed1,2.4);
      daylight.position.set(-5,6,9);
      scene.add(daylight, new THREE.HemisphereLight(0xffedd7,0xb7a78b,.8));
      const pendant=new THREE.PointLight(0xffd594,9,6);
      pendant.position.copy(camera.position);pendant.position.y=2.58;
      // The study is stationary. Bake its shadow map once after the furnishings load.
      renderer.shadowMap.enabled=true;
      renderer.shadowMap.type=THREE.PCFShadowMap;
      renderer.shadowMap.autoUpdate=false;
      renderer.shadowMap.needsUpdate=true;
      daylight.castShadow=true;
      daylight.position.set(-3,4,12);
      const edge=el.clientWidth<680?768:1536;
      daylight.shadow.mapSize.set(edge,edge);
      daylight.shadow.normalBias=.018;
      Object.assign(daylight.shadow.camera,{left:-9,right:9,top:8,bottom:-8,near:.2,far:30});
      daylight.shadow.camera.updateProjectionMatrix();
      scene.add(pendant);
      model.ready.then(()=>{
        if(disposed)return;
        modelReady=true;setStatus("ready");requestDraw.current();
      }).catch(()=>{if(!disposed)callbacksRef.current.onFallback()});
      releaseScene=()=>{daylight.shadow.dispose();model.dispose();env.dispose()};
    }else loader.load(
      src,
      (loaded) => {
        if (disposed) {
          loaded.dispose();
          return;
        }
        loaded.colorSpace = THREE.SRGBColorSpace;
        loaded.minFilter = THREE.LinearFilter;
        loaded.magFilter = THREE.LinearFilter;
        loaded.generateMipmaps = false;
        tex = loaded;
        mat = new THREE.MeshBasicMaterial({
          map: loaded,
          depthTest: false,
          depthWrite: false,
        });
        const sphere = new THREE.Mesh(geo, mat);
        scene.add(sphere);
        renderer.domElement.dataset.panoramaWidth=String(loaded.image.width);
        const detail=src===livingSource && detailedLiving(el.clientWidth,renderer.capabilities.maxTextureSize);
        if (detail) loader.load(detail,(next)=>{
          if (disposed || !mat) {next.dispose();return;}
          next.colorSpace=THREE.SRGBColorSpace;
          next.minFilter=THREE.LinearFilter;
          next.generateMipmaps=false;
          tex=next;
          mat.map=next;
          loaded.dispose();
          renderer.domElement.dataset.panoramaWidth=String(next.image.width);
          requestDraw.current();
        },undefined,()=>{ /* Retain the original panorama on a slow or interrupted download. */ });
        setStatus("ready");
        requestDraw.current();
      },
      undefined,
      () => {
        if (!disposed) callbacksRef.current.onFallback();
      },
    );

    const onResize = () => {
      if (!el || disposed) return;
      const w = Math.max(1, el.clientWidth);
      const h = Math.max(1, el.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestDraw.current();
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(el);

    let raf = 0;
    let curYaw = stateRef.current.yaw;
    let curPitch = stateRef.current.pitch;
    let curFov = stateRef.current.fov;

    let lastFrame = 0;
    let slowFrames = 0;
    let reduced = false;
    const renderLoop = (time: number) => {
      if (disposed) return;
      raf = 0;
      // Smooth spring damping toward target camera orientation
      const dYaw = ((stateRef.current.yaw - curYaw + 540) % 360) - 180;
      const elapsed = lastFrame ? time - lastFrame : 16;
      const moving =
        Math.max(
          Math.abs(dYaw),
          Math.abs(curPitch - stateRef.current.pitch),
          Math.abs(curFov - stateRef.current.fov),
        ) > 0.02;
      if (moving && elapsed > 33 && ++slowFrames >= 3) reduced = true;
      const ratio =
        moving && reduced ? Math.min(1, stillRatio * 0.72) : stillRatio;
      if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
      lastFrame = moving ? time : 0;
      const damping = moving
        ? 1 - Math.pow(0.68, Math.min(64, elapsed) / 16.67)
        : 1;
      curYaw = (curYaw + dYaw * damping + 360) % 360;
      curPitch += (stateRef.current.pitch - curPitch) * damping;
      curFov += (stateRef.current.fov - curFov) * damping;

      if (Math.abs(camera.fov - curFov) > 0.05) {
        camera.fov = curFov;
        camera.updateProjectionMatrix();
      }
      const phi = THREE.MathUtils.degToRad(90 - curPitch);
      const theta = THREE.MathUtils.degToRad(curYaw);
      camera.lookAt(
        camera.position.x + Math.sin(phi) * Math.sin(theta),
        camera.position.y + Math.cos(phi),
        camera.position.z - Math.sin(phi) * Math.cos(theta),
      );
      try {
        renderer.render(scene, camera);
      } catch {
        lost();
        return;
      }
      if (moving) requestDraw.current();
    };
    requestDraw.current = () => {
      if (!disposed && (tex || modelReady) && !raf) raf = requestAnimationFrame(renderLoop);
    };

    return () => {
      disposed = true;
      renderer.domElement.removeEventListener("webglcontextlost", lost);
      cancelAnimationFrame(raf);
      ro.disconnect();
      releaseScene?.();
      tex?.dispose();
      mat?.dispose();
      geo.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === el) {
        el.removeChild(renderer.domElement);
      }
    };
  }, [src]);

  return (
    <div
      className="sig-sphere-host"
      ref={hostRef}
      data-status={status}
      onPointerDown={(e) => {
        fingers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
        dragRef.current = { active: true, x: e.clientX, y: e.clientY };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if(!fingers.current.has(e.pointerId))return;
        fingers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
        if(fingers.current.size>=2){
          const [a,b]=Array.from(fingers.current.values());
          const span=Math.hypot(a.x-b.x,a.y-b.y);
          if(lastSpan.current)callbacksRef.current.onZoom((lastSpan.current-span)*.16);
          lastSpan.current=span;
          return;
        }
        if (!dragRef.current.active) return;
        const dx = e.clientX - dragRef.current.x;
        const dy = e.clientY - dragRef.current.y;
        dragRef.current.x = e.clientX;
        dragRef.current.y = e.clientY;
        callbacksRef.current.onDrag(-dx * 0.22, dy * 0.18);
      }}
      onPointerUp={(e) => {
        fingers.current.delete(e.pointerId);
        lastSpan.current=0;
        const remaining=Array.from(fingers.current.values())[0];
        if(remaining)dragRef.current={active:true,...remaining};
        else dragRef.current.active = false;
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      }}
      onPointerCancel={() => {
        fingers.current.clear();lastSpan.current=0;
        dragRef.current.active = false;
      }}
    >
      <div ref={canvasHostRef} style={{ position: "absolute", inset: 0 }} />
      {status === "loading" && (
        <div className="sig-sphere-status">
          Đang khởi tạo góc nhìn cầu 360°…
        </div>
      )}
    </div>
  );
}
