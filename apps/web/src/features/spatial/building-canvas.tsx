"use client";
import { useEffect, useRef } from "react";
import { council } from "@/lib/council";
import { estuaryHorizon } from "./estuary-horizon";
import { visibilityProbe } from "./directional-visibility";
import { stillwaterGarden } from "./stillwater-garden";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { graphicsAdapter, interactionResolution } from "./interaction-resolution";
import { readEstuaryDistrict, disposeEstuary } from "./estuary-model";
import { createArchitecturalModel } from "./architectural-model";
import {
  CSS2DRenderer,
  CSS2DObject,
} from "three/addons/renderers/CSS2DRenderer.js";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { statusNames } from "@/domain/reservation";
import { Property, Project } from "@/domain/types";
export default function BuildingCanvas({
  project,
  properties,
  selected,
  floor,
  tower,
  eligible,
  availableOnly,
  night,
  cameraView,
  resetView=0,
  district = false,
  showLabels = true,
  compact,
  reducedMotion,
  onPick,
  onTowerPick,
  onPreview,
  onFallback,
  onProgress,
}: {
  project: Project;
  properties: Property[];
  selected: string;
  floor: number;
  tower: string;
  eligible?: ReadonlySet<string>;
  availableOnly: boolean;
  night: boolean;
  cameraView: string;
  resetView?: number;
  district?: boolean;
  showLabels?: boolean;
  compact?: boolean;
  reducedMotion: boolean;
  onPick: (id: string) => void;
  onPreview?:(tower:string)=>void;
  onTowerPick?: (tower: string) => void;
  onFallback: () => void;
  onProgress: (n: number) => void;
}) {
  const host = useRef<HTMLDivElement>(null),
    selection = useRef(selected),
    floorRef = useRef(floor),
    towerRef = useRef(tower),
    filter = useRef(availableOnly),
    picker = useRef(onPick);
  const allowed = useRef(eligible);
  allowed.current = eligible;
  const preview=useRef(onPreview);
  preview.current=onPreview;
  const towerPicker = useRef(onTowerPick);
  const labelsVisible = useRef(showLabels);
  labelsVisible.current = showLabels;
  towerPicker.current = onTowerPick;
  const resets=useRef(resetView);
  resets.current=resetView;
  const viewRef = useRef(cameraView),
    motionRef = useRef(reducedMotion);
  viewRef.current = cameraView;
  motionRef.current = reducedMotion;
  selection.current = selected;
  floorRef.current = floor;
  towerRef.current = tower;
  filter.current = availableOnly;
  picker.current = onPick;
  useEffect(() => {
    const container = host.current;
    if (!container) return;
    const lowDetail =
      compact ?? window.matchMedia("(max-width: 700px)").matches;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "low-power",
      });
    } catch {
      onFallback();
      return;
    }
    onProgress(20);
    const softwareGl = graphicsAdapter(renderer).software;
    const softwareDistrict = district && softwareGl;
    // Keep the same pickable geometry. CPU rasterizers cannot sustain a
    // multi-frame camera tween over the entire district.
    renderer.setPixelRatio(
      softwareDistrict ? 1 : Math.min(window.devicePixelRatio, container.clientWidth < 600 ? 1 : 1.5),
    );
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = night ? 1.1 : 1;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    // Geometry and lights stay fixed within this scene; camera movement does
    // not require rebuilding the shadow atlas (especially costly on software GL).
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    container.appendChild(renderer.domElement);
    const scene = new THREE.Scene(),
      camera = new THREE.PerspectiveCamera(
        38,
        container.clientWidth / container.clientHeight,
        0.1,
        250,
      );
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const environment = pmrem.fromScene(room, 0.04);
    scene.environment = environment.texture;
    scene.environmentIntensity = night ? 0.35 : 0.78;
    room.dispose();
    // Upgrade reflections to real architectural sky HDRI when GPU is available
    let hdrEnv: THREE.WebGLRenderTarget | null = null;
    let hdrDisposed = false;
    if (!softwareGl) {
      const hdrLoader = new HDRLoader();
      const hdrFile = night
        ? "/spatial-flagships/belfast_sunset_puresky-1024.hdr"
        : "/spatial-flagships/daylight.hdr";
      hdrLoader.load(
        hdrFile,
        (tex) => {
          if (hdrDisposed) {
            tex.dispose();
            return;
          }
          const envPmrem = new THREE.PMREMGenerator(renderer);
          tex.mapping = THREE.EquirectangularReflectionMapping;
          hdrEnv = envPmrem.fromEquirectangular(tex);
          scene.environment = hdrEnv.texture;
          scene.environmentIntensity = night ? 0.55 : 0.92;
          tex.dispose();
          envPmrem.dispose();
        },
        undefined,
        () => {
          // Keep RoomEnvironment fallback cleanly
        },
      );
    }
    pmrem.dispose();
    camera.position.set(45, 34, 57);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, project.floors * 1.4, 0);
    const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    controls.enableDamping = !reducedQuery.matches && !motionRef.current;
    controls.minDistance = 22;
    controls.maxDistance = 200;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.update();
    scene.add(
      new THREE.AmbientLight(night ? 0xa6c6da : 0xd9eaf2, night ? 0.45 : 0.65),
    );
    const sun = new THREE.DirectionalLight(
      night ? 0xadc7df : 0xffedce,
      night ? 1 : 2.3,
    );
    sun.position.set(-25, 42, 25);
    sun.castShadow = true;
    const shadowSize = softwareDistrict ? 512 : container.clientWidth < 600 ? 1024 : 2048;
    sun.shadow.mapSize.set(shadowSize, shadowSize);
    Object.assign(sun.shadow.camera, {
      left: -55,
      right: 55,
      top: 55,
      bottom: -55,
      near: 1,
      far: 160,
    });
    sun.shadow.normalBias = 0.08;
    scene.add(sun);
    let resolutionDirty = false;
    const invalidate = () => { resolutionDirty = true; renderer.shadowMap.needsUpdate = true; };
    const model = createArchitecturalModel(project, properties, night, {
      compact: lowDetail,
      invalidate,
      district,
    });
    renderer.domElement.dataset.geometryTier = lowDetail
      ? "compact"
      : "standard";
    scene.add(model.root);
    const unitMeshes = model.units;
    const labels = new CSS2DRenderer();
    labels.setSize(container.clientWidth, container.clientHeight);
    Object.assign(labels.domElement.style, {
      position: "absolute",
      inset: "0",
      pointerEvents: "none",
    });
    container.appendChild(labels.domElement);
    let highlightTower="";
    const labelsByTower=new Map<string,HTMLButtonElement>();
    const highlightLabel=(name:string)=>{
      highlightTower=name;
      preview.current?.(name);
    };
    const towerLabels = new Map<string, THREE.Object3D>();
    for (const [tower, position] of model.towerPositions) {
      const button = document.createElement("button");
      button.className = "tower-scene-label";
      button.textContent = `Tháp ${tower} · ${properties.filter((p) => p.tower === tower && p.availability === "AVAILABLE").length} căn trống`;
      button.setAttribute("aria-label", `Khám phá tháp ${tower}`);
      button.style.pointerEvents = "auto";
      labelsByTower.set(tower,button);
      button.onpointerenter=button.onfocus=()=>highlightLabel(tower);
      button.onpointerleave=button.onblur=()=>highlightLabel("");
      button.onclick = () => towerPicker.current?.(tower);
      if (!towerPicker.current) {
        button.disabled = true;
        button.style.pointerEvents = "none";
      }
      const label = new CSS2DObject(button);
      towerLabels.set(tower, label);
      label.position.copy(position);
      scene.add(label);
    }
    const tooltip = document.createElement("span");
    tooltip.className = "unit-scene-tooltip";
    tooltip.hidden = true;
    container.appendChild(tooltip);
    const awaitDistrict=district && project.id === "stillwater";
    onProgress(awaitDistrict?50:90);
    const raycaster = new THREE.Raycaster(),
      pointer = new THREE.Vector2();
    let hover = "",
      down = { x: 0, y: 0 },
      frame = 0,
      disposed = false;
    const abort = new AbortController();
    let outdoorLight: THREE.Texture | undefined;
    const scale = .73;
    const immersive = awaitDistrict && council && !softwareDistrict && !night;
    const horizon = immersive ? estuaryHorizon() : null;
    let localField: THREE.Data3DTexture | undefined;
    if (horizon) {
      horizon.set("midday");
      scene.add(horizon.mesh);
      camera.far = 720;
      camera.updateProjectionMatrix();
      sun.position.set(-32,47,-12);
      sun.shadow.normalBias = .042;
      sun.shadow.bias = -.00022;
      renderer.toneMappingExposure = 1.05;
    }
    if (district && !night) {
      new HDRLoader().load("/spatial-flagships/daylight.hdr", (texture) => {
        if (disposed) { texture.dispose(); return; }
        texture.mapping=THREE.EquirectangularReflectionMapping;
        outdoorLight=texture;
        scene.environment=texture;
        scene.environmentIntensity=.57;
        scene.environmentRotation.y=.85;
        if (horizon) {
          horizon.bind(texture,"midday");
          scene.environmentIntensity = .83;
          invalidate();
          return;
        }
        scene.background=texture;
        scene.backgroundRotation.y=.85;
        scene.backgroundBlurriness=.17;
        scene.backgroundIntensity=.82;
        invalidate();
      }, undefined, () => { /* The studio reflection and sun remain available. */ });
    }
    let scannedSite: THREE.Object3D | undefined;
    let garden: ReturnType<typeof stillwaterGarden> | undefined;
    if (awaitDistrict) {
      void readEstuaryDistrict(abort.signal).then(({ root, anchors, bytes }) => {
        if (disposed) { disposeEstuary(root); return; }
        if (horizon) {
          const opaque = new Set<THREE.MeshStandardMaterial>();
          root.traverse(node => {
            if (!(node instanceof THREE.Mesh)) return;
            for (const surface of Array.isArray(node.material) ? node.material : [node.material]) {
              if (!(surface instanceof THREE.MeshStandardMaterial)) continue;
              if (/water|architectural glazing/i.test(surface.name)) {
                const water = /water/i.test(surface.name);
                horizon.reflect(surface,water);
                surface.opacity = water ? .68 : .62;
              } else {
                if (/Sandblasted ivory limestone|Honed limestone aggregate|marble_01/i.test(surface.name)) surface.flatShading = true;
                opaque.add(surface);
              }
            }
          });
          if (typeof DecompressionStream !== "undefined") {
            void visibilityProbe(false,abort.signal,{value:0},scale).then(probe=>{
              if(disposed){ probe.texture.dispose(); return; }
              localField = probe.texture;
              for (const material of opaque) {
                probe.attach(material);
                material.needsUpdate = true;
              }
              renderer.domElement.dataset.visibility = "baked";
              invalidate();
            }).catch(()=>{ /* The fully selectable base mesh remains available. */ });
          }
        }
        root.scale.setScalar(scale);
        scene.add(root);
        garden = stillwaterGarden(invalidate, immersive);
        garden.mesh.scale.setScalar(scale);
        scene.add(garden.mesh);
        scannedSite = root;
        model.site.visible = false;
        const byId = new Map(anchors.map(a => [a.id, a]));
        for (const m of unitMeshes) {
          const a = byId.get(m.userData.propertyId);
          if (!a) continue;
          const [x, y, z] = a.blender, side = a.id.endsWith("01") || a.id.endsWith("02") ? 1 : -1;
          m.position.set(x*scale, z*scale, -y*scale + side*.035);
          m.rotation.y = side < 0 ? Math.PI : 0;
          m.scale.set(a.size[0]*scale/7.55, a.size[2]*scale/2.42, 1);
        }
        for (const [name, label] of towerLabels) {
          const pts=anchors.filter(a => a.tower === name);
          if (pts.length) label.position.set(
            pts.reduce((sum,a)=>sum+a.blender[0],0)/pts.length*scale,
            Math.max(...pts.map(a => a.blender[2]))*scale+3,
            -pts.reduce((sum,a)=>sum+a.blender[1],0)/pts.length*scale);
        }
        renderer.domElement.dataset.architecture = "estuary-court";
        renderer.domElement.dataset.modelBytes = String(bytes);
        onProgress(100);
        invalidate();
      }).catch(() => { if (!disposed) onFallback(); });
    }
    const hit = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        (-(e.clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(pointer, camera);
      const unitHit = raycaster.intersectObjects(
        unitMeshes.filter(
          (m) =>
            (!allowed.current || allowed.current.has(m.userData.propertyId)) &&
            (!floorRef.current || m.userData.floor === floorRef.current) &&
            (!towerRef.current || m.userData.tower === towerRef.current) &&
            (!filter.current || m.userData.availability === "AVAILABLE"),
        ),
      )[0];
      if (!unitHit) return undefined;
      const opaque = raycaster.intersectObject(model.root, true).find((hit) => {
        const mesh = hit.object as THREE.Mesh<
          THREE.BufferGeometry,
          THREE.Material
        >;
        return (
          !mesh.userData.propertyId && !mesh.userData.canopy &&
          !(scannedSite && mesh.parent === model.site) &&
          mesh.material &&
          !mesh.material.transparent
        );
      });
      if (opaque && opaque.distance < unitHit.distance - 0.03) return undefined;
      // For the surveyed buildings both fronts are occupied. The closest facade
      // blocks selection through the tower even when a floor/status filter is active.
      if (scannedSite) {
        const nearest = raycaster.intersectObjects(unitMeshes)[0];
        if (nearest && nearest.distance < unitHit.distance - .04) return undefined;
      }
      return unitHit.object.userData.propertyId as string;
    };
    const move = (e: PointerEvent) => {
      if(e.buttons && Math.hypot(e.clientX-down.x,e.clientY-down.y)>=7)down.x=Infinity;
      if (e.buttons) return; // Orbit dragging does not need a full occlusion raycast.
      hover = hit(e) || "";
      renderer.domElement.style.cursor = hover ? "pointer" : "grab";
      const p = properties.find((p) => p.id === hover);
      if(district)highlightLabel(p?.tower??"");
      tooltip.hidden = !p;
      if (p)
        tooltip.textContent = `${p.id} · ${p.beds} PN · ${p.area} m² · ${statusNames[p.availability]}`;
    };
    const leave=()=>{hover="";tooltip.hidden=true;highlightLabel("");down.x=Infinity};
    const press = (e: PointerEvent) => {
      leave();
      if(!e.isPrimary||e.button!==0)return;
      down = { x: e.clientX, y: e.clientY };
    };
    const release = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < 7) {
        const id = hit(e);
        if (id) picker.current(id);
      }
    };
    const lost = (e: Event) => {
      e.preventDefault();
      onFallback();
    };
    renderer.domElement.addEventListener("pointermove", move);
      renderer.domElement.addEventListener("pointerleave",leave);
      renderer.domElement.addEventListener("pointercancel",leave);
    renderer.domElement.addEventListener("pointerdown", press);
    renderer.domElement.addEventListener("pointerup", release);
    renderer.domElement.addEventListener("webglcontextlost", lost);
    const resize = new ResizeObserver(() => {
      const w = container.clientWidth,
        h = container.clientHeight;
      if (w && h) {
        renderer.setSize(w, h);
        labels.setSize(w, h);
        camera.aspect = w / h;
        // Move the optical centre clear of the floating inventory while keeping
        // projection, pointer raycasts and CSS2D labels on the same camera.
        if (district && w >= 1000 && container.closest('[data-full="true"][data-project="stillwater"]'))
          camera.setViewOffset(w,h,-Math.max(w * .123, 158),0,w,h);
        else camera.clearViewOffset();
        camera.updateProjectionMatrix();
      }
    });
    resize.observe(container);
    const colors: Record<string, number> = {
      AVAILABLE: night ? 0x806e49 : 0x6e8d80,
      HELD: 0xb69a59,
      RESERVED: 0x8b8e81,
      SOLD: 0x5d6662,
    };
    let lastReset=resets.current;
    let lastView = "",
      transitioning = false;
    const destination = camera.position.clone();
    const target = controls.target.clone();
    const cancelTransition = () => {
      transitioning = false;
    };
    controls.addEventListener("start", cancelTransition);
    const releaseResolution = interactionResolution(renderer, controls, () => {
      resolutionDirty = true;
    });
    let lastTime = 0,
      previousState = "",
      firstFrame = true,
      renderCount = 0;
    const animate = () => {
      if (disposed) return;
      frame = requestAnimationFrame(animate);
      // Let the active desktop orbit use vsync. Limit software and small viewports.
      const time = performance.now();
      if (document.hidden || ((!immersive || container.clientWidth < 650) && time - lastTime < 32)) return;
      const deltaSeconds = Math.min((time - lastTime) / 1000, 0.5);
      const elapsed = Math.min(deltaSeconds, 0.1);
      lastTime = time;
      const reduce = softwareDistrict || reducedQuery.matches || motionRef.current;
      controls.enableDamping = !reduce;
      // A fixed fraction per frame leaves long inertia tails on slow renderers.
      controls.dampingFactor = 1 - Math.exp(-deltaSeconds * 12);
      if (lastView !== viewRef.current || lastReset!==resets.current) {
        lastReset=resets.current;
        lastView = viewRef.current;
        const h = project.floors * 1.4;
        destination.set(
          ...((lastView === "front"
            ? [0, h + 9, 80]
            : lastView === "waterfront"
              ? [-30, 19, 61]
              : lastView === "north"
                ? [0, 92, 0.2]
                : lastView === "aerial"
                  ? (district ? [28, 50, 66] : [25, 72, 44])
                  : [45, 34, 57]) as [number, number, number]),
        );
        target.set(0, h, 0);
        if(lastView==="tower"){
          const label=towerLabels.get(towerRef.current);
          if(label){
            target.set(label.position.x,h,label.position.z);
            destination.copy(target).add(new THREE.Vector3(12,7,46));
          }
        }
        destination
          .sub(target)
          .multiplyScalar(Math.max(1, 1.4 / camera.aspect))
          .add(target);
        transitioning = true;
      }
      if (transitioning) {
        const speed = reduce ? 1 : 1 - Math.exp(-elapsed * 6);
        camera.position.lerp(destination, speed);
        controls.target.lerp(target, speed);
        if (camera.position.distanceTo(destination) < 0.02)
          transitioning = false;
      }
      for (const m of unitMeshes) {
        const id = m.userData.propertyId,
          selected = id === selection.current,
          highlight = id === hover||m.userData.tower===highlightTower;
        const dim =
          (allowed.current && !allowed.current.has(id)) ||
          (floorRef.current > 0 && m.userData.floor !== floorRef.current) ||
          (towerRef.current !== "" && m.userData.tower !== towerRef.current) ||
          (filter.current && m.userData.availability !== "AVAILABLE");
        m.material.color.setHex(
          selected
            ? 0xd8b35d
            : highlight
              ? 0xb7c995
              : colors[m.userData.availability] || 0x5c8171,
        );
        m.material.transparent = true;
        m.material.opacity = selected || (!dim && highlight) ? 0.86 : scannedSite ? (dim ? 0.015 : 0.10) : dim ? 0.13 : 0.65;
        m.material.emissive.setHex(
          selected ? 0x59401b : night ? 0x122b35 : 0x000000,
        );
      }
      const changed = controls.update();
      const state = [
        selection.current,
        floorRef.current,
        towerRef.current,
        filter.current,
        allowed.current && Array.from(allowed.current).join(","),
        hover,highlightTower,
        labelsVisible.current,
        camera.aspect,
        container.clientWidth,
        container.clientHeight,
      ].join("|");
      if (
        !firstFrame &&
        !resolutionDirty &&
        !changed &&
        !transitioning &&
        previousState === state
      )
        return;
      firstFrame = false;
      resolutionDirty = false;
      previousState = state;
      for(const [name,button] of labelsByTower){
        const floorUnits=properties.filter(p=>(!allowed.current || allowed.current.has(p.id))&&p.tower===name&&(!floorRef.current||p.floor===floorRef.current));
        const vacant=floorUnits.filter(p=>p.availability==="AVAILABLE").length;
        const caption=container.clientWidth<620?`${name} · ${vacant} trống`:`Tháp ${name} · ${filter.current?vacant:floorUnits.length} phù hợp · ${vacant} trống`;
        if(button.textContent!==caption)button.textContent=caption;
        button.dataset.highlight=String(name===highlightTower);
        button.setAttribute("aria-pressed",String(name===towerRef.current));
      }
      renderer.render(scene, camera);
      renderer.domElement.dataset.renderCount = String(++renderCount);
      labels.domElement.hidden = !labelsVisible.current;
      if (labelsVisible.current) labels.render(scene, camera);
      renderer.domElement.dataset.drawCalls = String(
        renderer.info.render.calls,
      );
      renderer.domElement.dataset.triangles = String(
        renderer.info.render.triangles,
      );
      renderer.domElement.dataset.inventory = String(unitMeshes.length);
    };
    animate();
    if(!awaitDistrict) onProgress(100);
    return () => {
      disposed = true;
      hdrDisposed = true;
      abort.abort();
      if (scannedSite) disposeEstuary(scannedSite);
      cancelAnimationFrame(frame);
      garden?.dispose();
      resize.disconnect();
      releaseResolution();
      controls.dispose();
      controls.removeEventListener("start", cancelTransition);
      horizon?.mesh.geometry.dispose();
      horizon?.mesh.material.dispose();
      localField?.dispose();
      outdoorLight?.dispose();
      hdrEnv?.dispose();
      environment.dispose();
      sun.shadow.map?.dispose();
      renderer.domElement.removeEventListener("pointermove", move);
      renderer.domElement.removeEventListener("pointerleave",leave);
      renderer.domElement.removeEventListener("pointercancel",leave);
      renderer.domElement.removeEventListener("pointerdown", press);
      renderer.domElement.removeEventListener("pointerup", release);
      renderer.domElement.removeEventListener("webglcontextlost", lost);
      model.dispose();
      labels.domElement.remove();
      tooltip.remove();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [project, properties, night, district, compact, onFallback, onProgress]);
  return (
    <div
      ref={host}
      style={{ position: "absolute", inset: 0 }}
      role="group"
      aria-label={`Mô hình 3D ${project.name}. Dùng chuột hoặc chạm để xoay. Các căn có lựa chọn bàn phím tương đương ở bảng bên cạnh.`}
    />
  );
}
