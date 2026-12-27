"use client";
import { detailedLiving, livingSource, zoomDelta } from "./wheel";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import stationData from "./a0302-tour.json";
import { conceptStation, type ResidenceLayout } from "./residence-layout";
import {council} from "@/lib/council";
export const tourRooms = ["living", "kitchen", "bedroom-1", "balcony"] as const;
type Station = {
  blender: number[];
  portals: Record<string, number[]>;
  yaw: number;
};
const stations: Record<string, Station> = stationData;
let hires: Promise<string[]> | undefined;
function exactHires() {
  return (hires ??= fetch("/spatial-flagships/tour/hires/rooms.json")
    .then((response) =>
      response.ok ? (response.json() as Promise<string[]>) : [],
    )
    .catch(() => []));
}
export default function PanoramaCanvas({
  layout,
  room,
  onRoom,
  onFallback,
  reset,
  apartmentTour = false,
  tourAsset,
  onHeading,
  onReady,
  zoomSignal = 0,
  reducedMotion = false,
  editorial = false,
}: {
  layout: ResidenceLayout;
  room: string;
  onRoom: (id: string) => void;
  onFallback: () => void;
  reset: number;
  apartmentTour?: boolean;
  tourAsset?: string;
  onReady?: () => void;
  onHeading?: (degrees: number) => void;
  zoomSignal?: number;
  reducedMotion?: boolean;
  editorial?: boolean;
}) {
  const host = useRef<HTMLDivElement>(null),
    select = useRef(onRoom);
  const zoomAction = useRef<((step: number) => void) | null>(null);
  const poses=useRef(new Map<string,{yaw:number;pitch:number;fov:number}>());
  const lastZoom = useRef(zoomSignal);
  const motion = useRef(reducedMotion);
  motion.current = reducedMotion;
  const heading = useRef(onHeading);
  heading.current = onHeading;
  const navigate = useRef<((id: string) => void) | null>(null);
  select.current = onRoom;
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      onFallback();
      return;
    }
    let disposed = false,
      frame = 0,
      texture: THREE.Texture | undefined,
      outgoing: THREE.Texture | undefined,
      started = 0,
      generation = 0;
    const loader = new THREE.TextureLoader();
    let yaw = 0,
      pitch = 0,
      previousYaw = 0;
    let upgrade: (() => void) | undefined;
    const dots: { button: HTMLButtonElement; direction: THREE.Vector3 }[] = [];
    const invalidate = () => {
      if (!disposed && !frame) frame = requestAnimationFrame(animate);
    };
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.setSize(el.clientWidth, el.clientHeight);
    el.append(renderer.domElement);
    const scene = new THREE.Scene(),
      camera = new THREE.PerspectiveCamera(
        72,
        el.clientWidth / el.clientHeight,
        0.1,
        100,
      );
    const geo = new THREE.SphereGeometry(30, 48, 32);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {
        panorama: { value: null },
        previous: { value: null },
        blend: { value: 1 },
        offset: { value: 0 },
      },
      vertexShader:
        "varying vec3 direction; void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
      fragmentShader:
        "uniform sampler2D panorama, previous; uniform float blend, offset; varying vec3 direction; void main(){vec3 d=normalize(direction);vec2 uv=vec2(atan(d.x,-d.z)/6.28318530718+0.5,1.0-acos(clamp(d.y,-1.0,1.0))/3.14159265359);gl_FragColor=mix(texture2D(previous,vec2(fract(uv.x+offset),uv.y)),texture2D(panorama,uv),blend); #include <colorspace_fragment> }"
          .replace(" #include", "\n#include")
          .replace("> }", ">\n}"),
    });
    scene.add(new THREE.Mesh(geo, mat));
    let detailTimer = 0;
    const openRoom = (room: string) => {
      clearTimeout(detailTimer);
      const stamp = ++generation;
      if(editorial){setLoading(true);renderer.domElement.style.visibility="hidden";delete renderer.domElement.dataset.room}
      const current = layout.rooms.find((r) => r.id === room);
      if (!current) return;
      const newLiving=apartmentTour&&editorial&&room==="living";
      const revised=council&&apartmentTour&&editorial&&(room==="kitchen"||room==="bedroom-1");
      const station = revised?{...stations[room],blender:room==="kitchen"?[6.21,-7.83,1.51]:[3.18,-3.24,1.45]}:newLiving?{...stations.living,blender:[5.46,-7.06,1.42]}:apartmentTour ? stations[room] : undefined;
      const originStation = conceptStation(current);
      const origin = new THREE.Vector3(originStation.x, 1.55, originStation.z);
      const name = tourAsset || `${layout.beds}br`;
      const full = revised?`/spatial-flagships/tour/v5/A0302-${room}-360.webp`:newLiving?livingSource:apartmentTour
        ? `/spatial-flagships/tour/A0302-${room}-360.webp`
        : `/images/tours/${name}-${room}.webp`;
      const atelier = council && apartmentTour && editorial && !!station;
      const preview = apartmentTour
        ? (atelier ? `/spatial-flagships/atelier-51/visit-${room}.webp` : full)
        : `/images/tours/preview/${name}-${room}.webp`;
      const nextYaw = station?.yaw ?? originStation.yaw;
      let detailed = false,
        ready = false;
      const display = (incoming: THREE.Texture, initial: boolean) => {
        if (disposed || generation !== stamp) {
          incoming.dispose();
          return;
        }
        incoming.colorSpace = THREE.SRGBColorSpace;
        incoming.wrapS = THREE.RepeatWrapping;
        outgoing?.dispose();
        outgoing = texture;
        texture = incoming;
        previousYaw = yaw;
        if (initial) {
          const framing: Record<string, number> = { living: el.clientWidth<600 ? -1.22 : -1.59, kitchen: revised?.79:-.39, "bedroom-1": revised?-.56:-.16, balcony: -1.46 };
          yaw = editorial ? (framing[room] ?? nextYaw) : nextYaw;
          pitch = editorial ? -0.16 : 0;
          camera.fov = newLiving?78:72;
          if(editorial){
            const last=poses.current.get(room);
            if(last){yaw=last.yaw;pitch=last.pitch;camera.fov=last.fov}
          }
          camera.updateProjectionMatrix();
        }
        started = performance.now();
        mat.uniforms.previous.value = outgoing || incoming;
        mat.uniforms.panorama.value = incoming;
        mat.uniforms.offset.value = (previousYaw - yaw) / (Math.PI * 2);
        mat.uniforms.blend.value =
          outgoing && !editorial &&
          !motion.current &&
          !matchMedia("(prefers-reduced-motion: reduce)").matches
            ? 0
            : 1;
        renderer.domElement.style.visibility="";
        renderer.domElement.dataset.yaw=String(yaw);
        renderer.domElement.dataset.room = room;
        renderer.domElement.dataset.panoramaWidth = String(
          (incoming.image as HTMLImageElement).naturalWidth,
        );
        setLoading(false);
        if (initial) onReady?.();
        ready = true;
        invalidate();
        if (
          initial &&
          el.clientWidth >= 760 &&
          !(navigator as Navigator & { connection?: { saveData?: boolean } })
            .connection?.saveData
        )
          detailTimer = window.setTimeout(() => upgrade?.(), 550);
        if (
          initial &&
          (el.clientWidth > 1024 ||
            document.fullscreenElement ||
            camera.fov < 60)
        )
          upgrade?.();
      };
      upgrade = () => {
        if (atelier || revised || !ready || detailed || renderer.capabilities.maxTextureSize < 4096)
          return;
        if (newLiving) {
          const detail=detailedLiving(el.clientWidth,renderer.capabilities.maxTextureSize);
          if(!detail)return;
          detailed=true;
          loader.load(detail,t=>display(t,false),undefined,()=>{ /* Keep the 4K source. */ });
          return;
        }
        detailed = true;
        if (!apartmentTour) {
          loader.load(
            full,
            (t) => display(t, false),
            undefined,
            () => {
              detailed = false;
            },
          );
          return;
        }
        void exactHires().then((rooms) => {
          if (!disposed && stamp === generation && rooms.includes(room))
            loader.load(
              `/spatial-flagships/tour/hires/A0302-${room}-360.webp`,
              (t) => display(t, false),
              undefined,
              () => {
                detailed = false;
              },
            );
        });
      };
      const failed = () => {
        if (!disposed && generation === stamp) onFallback();
      };
      loader.load(
        preview,
        (t) => display(t, true),
        undefined,
        () => {
          if (disposed || generation !== stamp) return;
          if (preview === full) failed();
          else
            loader.load(
              full,
              (t) => {
                detailed = true;
                display(t, true);
              },
              undefined,
              failed,
            );
        },
      );
      for (const dot of dots) dot.button.remove();
      dots.length = 0;
      const destinations = station ? Object.keys(station.portals) : tourRooms;
      dots.push(
        ...destinations
          .filter((id) => id !== room)
          .map((id) => {
            const r = layout.rooms.find((r) => r.id === id)!;
            const direction = station
              ? new THREE.Vector3(
                  station.portals[id][0] - station.blender[0],
                  -0.28,
                  station.blender[1] - station.portals[id][1],
                )
              : new THREE.Vector3(
                  conceptStation(r).x,
                  1.1,
                  conceptStation(r).z,
                ).sub(origin);
            direction.normalize().multiplyScalar(10);
            const button = document.createElement("button");
            button.className = "tour-hotspot";
            button.textContent = `↗ ${r.name}`;
            button.setAttribute("aria-label", `Đi tới ${r.name}`);
            button.onclick = () => select.current(id);
            el.append(button);
            return { button, direction };
          }),
      );
    };
    navigate.current = openRoom;
    let down: { x: number; y: number; pointer: number } | null = null;
    const pointers = new Map<number, { x: number; y: number }>();
    let pinch = 0;
    const press = (e: PointerEvent) => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      renderer.domElement.setPointerCapture(e.pointerId);
      if (pointers.size === 1)
        down = { x: e.clientX, y: e.clientY, pointer: e.pointerId };
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        pinch = Math.hypot(a.x - b.x, a.y - b.y);
        down = null;
      }
    };
    const move = (e: PointerEvent) => {
      if (!pointers.has(e.pointerId)) return;
      invalidate();
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        camera.fov = THREE.MathUtils.clamp(
          camera.fov + (pinch - d) * 0.15,
          35,
          95,
        );
        camera.updateProjectionMatrix();
        pinch = d;
      } else if (down) {
        yaw -= (e.clientX - down.x) * 0.005;
        pitch = THREE.MathUtils.clamp(
          pitch + (e.clientY - down.y) * 0.005,
          -1.35,
          1.35,
        );
        down = { x: e.clientX, y: e.clientY, pointer: e.pointerId };
      }
    };
    const up = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      down = null;
    };
    let targetFov:number | undefined;
    let lastZoom=0;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      targetFov = THREE.MathUtils.clamp((targetFov ?? camera.fov) + zoomDelta(e), 35, 95);
      invalidate();
    };
    zoomAction.current = (step) => {
      targetFov=undefined;
      camera.fov = THREE.MathUtils.clamp(camera.fov - step * 12, 35, 95);
      camera.updateProjectionMatrix();
      invalidate();
    };
    const key = (e: KeyboardEvent) => {
      if (
        !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "+", "-"].includes(
          e.key,
        )
      )
        return;
      e.preventDefault();
      if (e.key === "ArrowLeft") yaw += 0.15;
      if (e.key === "ArrowRight") yaw -= 0.15;
      if (e.key === "ArrowUp") pitch = Math.min(1.35, pitch + 0.12);
      if (e.key === "ArrowDown") pitch = Math.max(-1.35, pitch - 0.12);
      if (e.key === "+") camera.fov = Math.max(35, camera.fov - 5);
      if (e.key === "-") camera.fov = Math.min(95, camera.fov + 5);
      camera.updateProjectionMatrix();
      invalidate();
    };
    const lost = (e: Event) => {
      e.preventDefault();
      onFallback();
    };
    const canvas = renderer.domElement;
    canvas.tabIndex = 0;
    canvas.setAttribute(
      "aria-label",
      "Tour 360°; phím mũi tên để nhìn quanh, cộng trừ để zoom",
    );
    canvas.addEventListener("pointerdown", press);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("wheel", wheel, { passive: false });
    canvas.addEventListener("keydown", key);
    canvas.addEventListener("webglcontextlost", lost);
    const resize = new ResizeObserver(() => {
      if (!el.clientWidth || !el.clientHeight) return;
      renderer.setSize(el.clientWidth, el.clientHeight);
      camera.aspect = el.clientWidth / el.clientHeight;
      camera.updateProjectionMatrix();
      invalidate();
    });
    resize.observe(el);
    let renderCount = 0;
    function animate() {
      frame = 0;
      if (!el || disposed) return;
      if (targetFov !== undefined) {
        const t=performance.now();
        const gain=1-Math.exp(-Math.min(48,lastZoom?t-lastZoom:16)/46);
        lastZoom=t;
        camera.fov+=(targetFov-camera.fov)*gain;
        if(Math.abs(targetFov-camera.fov)<.035){camera.fov=targetFov;targetFov=undefined;lastZoom=0;}
        else invalidate();
        camera.updateProjectionMatrix();
      }
      camera.lookAt(
        Math.sin(yaw) * Math.cos(pitch),
        Math.sin(pitch),
        -Math.cos(yaw) * Math.cos(pitch),
      );
      camera.updateMatrixWorld();
      if (!texture) return;
      if (mat.uniforms.blend.value < 1) {
        mat.uniforms.blend.value = Math.min(
          1,
          (performance.now() - started) / 320,
        );
        invalidate();
      }
      if (mat.uniforms.blend.value === 1 && outgoing) {
        outgoing.dispose();
        outgoing = undefined;
        mat.uniforms.previous.value = texture;
      }
      if (
        camera.fov < 60 ||
        document.fullscreenElement ||
        el.clientWidth > 1024
      )
        upgrade?.();
      if(editorial&&canvas.dataset.room)poses.current.set(canvas.dataset.room,{yaw,pitch,fov:camera.fov});
      canvas.dataset.yaw=String(yaw);
      canvas.dataset.pitch=String(pitch);
      canvas.dataset.fov = String(camera.fov);
      heading.current?.((yaw * 180) / Math.PI);
      renderer.render(scene, camera);
      canvas.dataset.renderCount = String(++renderCount);
      const forward = new THREE.Vector3();
      camera.getWorldDirection(forward);
      for (const dot of dots) {
        const p = dot.direction.clone().project(camera);
        dot.button.hidden =
          forward.dot(dot.direction) < 0 ||
          Math.abs(p.x) > 0.87 ||
          Math.abs(p.y) > 0.83;
        const center = `${(p.x + 1) * 50}%`;
        dot.button.style.left = apartmentTour && editorial ? `clamp(80px, ${center}, 100% - 80px)` : center;
        dot.button.style.top = `${(1 - p.y) * 50}%`;
      }
    }
    invalidate();
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      outgoing?.dispose();
      texture?.dispose();
      clearTimeout(detailTimer);
      zoomAction.current = null;
      navigate.current = null;
      geo.dispose();
      mat.dispose();
      canvas.removeEventListener("webglcontextlost",lost);
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      dots.forEach((d) => d.button.remove());
    };
  }, [layout, onFallback, apartmentTour, tourAsset, editorial, onReady]);
  useEffect(() => {
    navigate.current?.(room);
  }, [room, reset, layout, onFallback, apartmentTour, tourAsset]);
  useEffect(() => {
    const step = zoomSignal - lastZoom.current;
    lastZoom.current = zoomSignal;
    if (step) zoomAction.current?.(step);
  }, [zoomSignal]);
  return (
    <div className="panorama-canvas" ref={host}>
      {loading && (
        <span className="tour-loading" role="status">
          Đang mở không gian…
        </span>
      )}
    </div>
  );
}
