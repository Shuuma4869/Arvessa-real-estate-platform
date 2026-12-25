"use client";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

export default function EquirectSphereView({
  src,
  yaw,
  pitch,
  fov,
  onDrag,
  onZoom,
}: {
  src: string;
  yaw: number;
  pitch: number;
  fov: number;
  onDrag: (deltaYaw: number, deltaPitch: number) => void;
  onZoom: (deltaFov: number) => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({ yaw, pitch, fov });
  const dragRef = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });
  const callbacksRef = useRef({ onDrag, onZoom });
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  stateRef.current = { yaw, pitch, fov };
  callbacksRef.current = { onDrag, onZoom };

  useEffect(() => {
    const el = canvasHostRef.current;
    if (!el) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    } catch {
      setStatus("error");
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(el.clientWidth || 1280, el.clientHeight || 720);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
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

    const loader = new THREE.TextureLoader();
    let tex: THREE.Texture | null = null;
    let mat: THREE.MeshBasicMaterial | null = null;
    let disposed = false;

    setStatus("loading");
    loader.load(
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
        mat = new THREE.MeshBasicMaterial({ map: loaded });
        const sphere = new THREE.Mesh(geo, mat);
        scene.add(sphere);
        setStatus("ready");
      },
      undefined,
      () => {
        if (!disposed) setStatus("error");
      },
    );

    const onResize = () => {
      if (!el || disposed) return;
      const w = Math.max(1, el.clientWidth);
      const h = Math.max(1, el.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(el);

    let raf = 0;
    let curYaw = stateRef.current.yaw;
    let curPitch = stateRef.current.pitch;
    let curFov = stateRef.current.fov;

    const renderLoop = () => {
      if (disposed) return;
      raf = requestAnimationFrame(renderLoop);
      // Smooth spring damping toward target camera orientation
      let dYaw = ((stateRef.current.yaw - curYaw + 540) % 360) - 180;
      if (Math.abs(dYaw) < 0.02) dYaw = stateRef.current.yaw - curYaw;
      curYaw += dYaw * 0.16;
      curPitch += (stateRef.current.pitch - curPitch) * 0.16;
      curFov += (stateRef.current.fov - curFov) * 0.16;

      if (Math.abs(camera.fov - curFov) > 0.05) {
        camera.fov = curFov;
        camera.updateProjectionMatrix();
      }
      const phi = THREE.MathUtils.degToRad(90 - curPitch);
      const theta = THREE.MathUtils.degToRad(curYaw);
      camera.lookAt(
        Math.sin(phi) * Math.sin(theta),
        Math.cos(phi),
        -Math.sin(phi) * Math.cos(theta),
      );
      renderer.render(scene, camera);
    };
    renderLoop();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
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
        dragRef.current = { active: true, x: e.clientX, y: e.clientY };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!dragRef.current.active) return;
        const dx = e.clientX - dragRef.current.x;
        const dy = e.clientY - dragRef.current.y;
        dragRef.current.x = e.clientX;
        dragRef.current.y = e.clientY;
        callbacksRef.current.onDrag(-dx * 0.22, dy * 0.18);
      }}
      onPointerUp={(e) => {
        dragRef.current.active = false;
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      }}
      onPointerCancel={() => {
        dragRef.current.active = false;
      }}
      onWheel={(e) => {
        e.preventDefault();
        callbacksRef.current.onZoom(Math.sign(e.deltaY) * 4);
      }}
    >
      <div ref={canvasHostRef} style={{ position: "absolute", inset: 0 }} />
      {status === "loading" && (
        <div className="sig-sphere-status">Đang khởi tạo góc nhìn cầu 360°…</div>
      )}
      {status === "error" && (
        <div className="sig-sphere-status">Đang chuyển sang phối cảnh 4K…</div>
      )}
    </div>
  );
}
