"use client";
import { useEffect, useRef, useState } from "react";
import { sectionalBay, trimLiftInstances, liftGeometry, apartmentTarget,apartmentEye,apartmentFov,sectionFlight, type ShowroomJourney } from "./flagship-flight";
import { arrivalSeat, glazingApproach } from "./glazing-approach";
import { walkControls } from "./walk-controls";
import { visibilityProbe } from "./directional-visibility";
import { estuaryHorizon } from "./estuary-horizon";
import { council } from "@/lib/council";
import { stillwaterGarden } from "./stillwater-garden";
import * as THREE from "three";
import { fetchEstuaryDetailBytes, parseEstuaryDetails } from "./estuary-model";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { Reflector } from "three/addons/objects/Reflector.js";
import { GroundedSkybox } from "three/addons/objects/GroundedSkybox.js";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { profileFrame } from "./profile-frame";
import { orbitDetail } from "./orbit-detail";
import { graphicsAdapter, interactionResolution } from "./interaction-resolution";
import {
  galleryRoom,
  modelStudio,
  contactFootprint,
  studioReflections,
} from "./model-studio";
import { tableAtlas } from "./table-uv";
import { walkStation } from "./walk-clearance";
import { registeredLayout } from "./residence-layout";

import { solarPresets, type CameraPreset, type SolarPeriod } from "./solar-presets";

export type ModelQuality = "light" | "balanced" | "high";
export type DollhousePalette = "travertine" | "walnut" | "obsidian";
type Props = {
  sceneName: "Stillwater" | "A0302";
  selected: string;
  onSelect: (id: string) => void;
  reset: number;
  view: CameraPreset | "room" | "walk";
  period?: SolarPeriod;
  quality?: ModelQuality;
  landscape?: boolean;
  diagnostics?: boolean;
  journey?: ShowroomJourney;
  palette?: DollhousePalette;
  onFallback?: () => void;
};
type UnitPosition = { id: string; blender: number[]; size: number[] };

/** A real GLB preview. Offline Cycles photographs are a separate, labelled view. */
export default function FlagshipCanvas({
  sceneName,
  selected,
  onSelect,
  reset,
  view,
  period = "midday",
  quality,
  landscape = false,
  diagnostics = false,
  journey,
  palette = "travertine",
  onFallback,
}: Props) {
  const host = useRef<HTMLDivElement>(null);
  const inShowroom = Boolean(journey);
  const trip = useRef(journey);
  trip.current = journey;
  const paletteRef = useRef<DollhousePalette>(palette);
  paletteRef.current = palette;
  const applyPaletteRef = useRef<(p: DollhousePalette) => void>(() => {});
  const overlay = useRef<HTMLDivElement>(null);
  const stride = useRef<(sign: number) => void>(() => {});
  const zoom = useRef<(factor: number) => void>(() => {});
  const selection = useRef(selected),
    callback = useRef(onSelect);
  selection.current = selected;
  callback.current = onSelect;
  const [status, setStatus] = useState("Đang tải mô hình và vật liệu…");
  const [walkState, setWalkState] = useState<"waiting" | "ready" | "failed">("waiting");
  const [failure, setFailure] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [metrics, setMetrics] = useState("");
  const daylight = useRef(period);
  daylight.current = period;
  const pose = useRef({ view, reset });
  pose.current = { view, reset };
  const [measurementSeconds, setMeasurementSeconds] = useState(30);
  const benchmarkDuration = useRef(30);
  benchmarkDuration.current = measurementSeconds;
  const benchmarkRequest = useRef(false);
  const [benchmarkResult, setBenchmarkResult] = useState("");
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    delete el.dataset.loaded;
    delete el.dataset.entered;
    delete el.dataset.lightField;
    delete el.dataset.finishes;
    delete el.dataset.outlookBytesEstimate;
    delete el.dataset.finishDecodeMs;
    delete el.dataset.contact;
    delete el.dataset.frameProfile;
    delete el.dataset.firstFrameMs;
    delete el.dataset.benchmark;
    el.dataset.frames = "0";
    const connection = (
      navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }
    ).connection;
    const start = performance.now();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      setFailure(true);
      onFallback?.();
      setStatus(
        "Thiết bị chưa mở được WebGL. Có thể xem các ảnh render bên cạnh.",
      );
      return;
    }
    const { device: adapter, software } = graphicsAdapter(renderer);
    const softwareAuto = !quality && software;
    const tier =
      quality ??
      (softwareAuto || connection?.saveData || window.innerWidth < 768 ||
       /^(slow-2g|2g|3g)$/.test(connection?.effectiveType ?? "")
        ? "light"
        : "high");
    el.dataset.quality = tier;
    renderer.domElement.dataset.renderer = adapter;
    setFailure(false);
    setStatus("Đang tải mô hình và vật liệu…");
    setBenchmarkResult("");
    const interior = sceneName === "A0302";
    let disposed = false,
      frame = 0,
      dirty = true;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x16242c);
    scene.fog = new THREE.FogExp2(0x1f3542, interior ? 0.0035 : 0.0011);
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 600);
    renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        softwareAuto || el.clientWidth < 650 ? 1 : 1.5,
      ),
    );
    renderer.toneMapping = THREE.AgXToneMapping;
    renderer.toneMappingExposure = interior ? 1.12 : 1.06;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.domElement.setAttribute(
      "aria-label",
      interior
        ? "Mô hình GLB căn A0302, kéo để xoay"
        : "Mô hình GLB Stillwater, kéo để xoay và chọn căn",
    );
    renderer.domElement.setAttribute("tabindex", "0");
    renderer.domElement.setAttribute("role", "group");
    el.append(renderer.domElement);
    const controls = new OrbitControls(camera, renderer.domElement);
    // Arrows orbit without requiring a modifier. Shift + arrows keeps native pan.
    const orbitKey = (event: KeyboardEvent) => {
      if (!controls.enabled || pose.current.view === "walk" || event.altKey ||
          event.metaKey || event.ctrlKey || event.shiftKey) return;
      const step = Math.PI / 24;
      switch (event.key) {
        case "ArrowLeft": controls.rotateLeft(step); break;
        case "ArrowRight": controls.rotateLeft(-step); break;
        case "ArrowUp": controls.rotateUp(step); break;
        case "ArrowDown": controls.rotateUp(-step); break;
        case "+": case "=": zoom.current(.83); break;
        case "-": zoom.current(1.2); break;
        default: return;
      }
      poseStart = -1;
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    renderer.domElement.addEventListener("keydown", orbitKey);
    controls.listenToKeyEvents(renderer.domElement);
    controls.enableDamping = false;
    controls.minDistance = interior ? 6 : 35;
    controls.maxDistance = interior ? 30 : 170;
    controls.maxPolarAngle = Math.PI * 0.49;
    const target = interior
      ? apartmentTarget.clone()
      : new THREE.Vector3(0, 5, 0);
    const cameraGoal = new THREE.Vector3();
    const targetGoal = new THREE.Vector3();
    const initialCamera = new THREE.Vector3();
    const initialTarget = new THREE.Vector3();
    const fromOrbit = new THREE.Spherical(), toOrbit = new THREE.Spherical();
    let orbitDelta = 0;
    let poseStart = -1;
    let appliedPose = "";
    const pickers: THREE.Mesh[] = [];
    const section = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1000);
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    let flight: ReturnType<typeof sectionFlight> | ReturnType<typeof glazingApproach> | undefined;
    let throughGlass = false;
    let bayShell: THREE.Group | undefined;
    const openBay = { value:false };
    let awaitingArrival = false;
    let reverseStart = 0;
    let elapsedFlight = 0;
    // Upload both GLBs in the same context before moving the section. Poll
    // a WebGL2 fence without blocking input or advancing the camera clock.
    const gl = renderer.getContext() as WebGL2RenderingContext;
    let preparation: WebGLSync | undefined;
    function finishPreparation(){
      if(preparation) gl.deleteSync(preparation);
      preparation=undefined;
    }
    // A shader compilation stall must not skip the lift on a cold visit.
    // Only advance the shot for frames that can actually be presented.
    const lowerMaterials = new Map<THREE.MeshStandardMaterial, {
      color: THREE.Color; env: number; emission: number;
    }>();
    const revealApartment = (ms: number) => {
      const dim = 1 - (council ? 0.74 : 0.987) * THREE.MathUtils.smootherstep(ms, 180, 800);
      for (const [surface, original] of lowerMaterials) {
        surface.color.copy(original.color).multiplyScalar(dim);
        surface.envMapIntensity = original.env * dim;
        surface.emissiveIntensity = original.emission * dim;
      }
    };
    let firstLoadedFrame = true;
    let upper: THREE.Group | undefined;
    let inset: THREE.Group | undefined;
    const bridge = trip.current?.bridge;
    const layer = el.closest<HTMLElement>(".cinema-layer");
    if (interior && bridge && layer) {
      // The shell is rendered with the apartment's own lights and local shadow map.
      // Share eye, aim and lens with the tower until control passes to the viewer.
      bridge.project = (pose) => {
        if (!pose) {
          layer.style.removeProperty("opacity");
          delete el.dataset.approach;
          return;
        }
        if (!pose.mix || !shell?.visible) return;
        el.dataset.approach = pose.mix.toFixed(3);
        camera.position.copy(pose.eye);
        controls.target.copy(pose.aim);
        camera.fov=pose.fov;
        camera.updateProjectionMatrix();
        camera.lookAt(controls.target);
        // Match the bay's exterior exposure on first overlap and ease
        // towards the room's value before handing controls back.
        const indoor = renderer.toneMappingExposure;
        renderer.toneMappingExposure = indoor * THREE.MathUtils.lerp(.86, 1, pose.mix);
        renderer.render(scene,camera);
        renderer.toneMappingExposure = indoor;
        layer.style.opacity = String(pose.mix);
        if (pose.mix === 1) dirty = true;
      };
    }
    const warmed = new WeakSet<THREE.Group>();
    let lastMove = 0;
    let notified = false;
    const anchors = Array.from(overlay.current?.querySelectorAll<HTMLElement>("[data-anchor]") ?? []);
    const point = new THREE.Vector3();
    const visibility=new THREE.Raycaster();
    const walls:THREE.Mesh[]=[];
    let savedOverview: ShowroomJourney["memory"]["A0302"] | undefined;
    const positionPins = () => {
      const occupied: [number,number][]=[];
      for (const pin of anchors) {
        const id = interior ? pin.dataset.anchor : hovered || selection.current;
        const mesh = pickers.find(p => p.userData.id === id);
        // Never temporarily hide a focused button. Browser focus is lost
        // even if hidden is cleared again within this frame.
        if (!mesh || flight || pose.current.view === "walk" || !el.dataset.loaded) { pin.hidden = true; continue; }
        point.copy(mesh.position);
        if (interior) {
          point.y += 0.85;
          if(trip.current?.cinema){
            // Only expose pins through open air. Cast against the surveyed shell,
            // never through the ceilings of a room on the far side of a wall.
            if(camera.position.y<point.y+1){ pin.hidden = true; continue; }
            const inside=bridge?.model;
            if(inside){
              const direction=point.clone().sub(camera.position);
              visibility.far=direction.length()-.25;
              visibility.set(camera.position,direction.normalize());
              if(visibility.intersectObjects(walls,false).length){ pin.hidden = true; continue; }
            }
          }
        }
        else {
          if ((camera.position.z - point.z) * point.z <= 0) { pin.hidden = true; continue; }
          const selectedBay=!!trip.current?.describe && !!selection.current && (!hovered || hovered===selection.current);
          pin.classList.toggle("bay-tag",selectedBay);
          if(trip.current?.describe && !hovered && !selection.current){pin.hidden=true;continue}
          pin.textContent = selectedBay ? id! : trip.current?.describe?.(id!)??id!;
        }
        point.project(camera);
        const x = (point.x + 1) * el.clientWidth / 2;
        const y = (1 - point.y) * el.clientHeight / 2;
        if (Math.abs(point.z) > 1 || x < 15 || y < 15 ||
            x > el.clientWidth - 15 || y > el.clientHeight - 20) { pin.hidden = true; continue; }
        if(interior && trip.current?.cinema){
          if(occupied.some(([a,b])=>Math.hypot(x-a,y-b)<43)){ pin.hidden = true; continue; }
          occupied.push([x,y]);
        }
        if(pin.hidden) pin.hidden = false;
        if(!interior&&trip.current?.describe){
          if(pin.classList.contains("bay-tag")) {
            pin.style.transform=`translate3d(${x}px,${y}px,0) translate(-50%,-100%)`;
            continue;
          }
          const left=x+205>el.clientWidth;
          pin.style.transform=`translate3d(${Math.max(8,Math.min(el.clientWidth-186,left?x-198:x+20))}px,${Math.max(86,Math.min(y-30,el.clientHeight-110))}px,0)`;
          continue;
        }
        pin.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%)`;
        pin.style.setProperty("--nudge", Math.max(86-x, Math.min(0, el.clientWidth-x-86)) + "px");
        pin.dataset.below = String(y < 178);
      }
    };
    const study = council && trip.current?.cinema;
    const compose = () => {
      const preset = pose.current.view;
      targetGoal.copy(target);
      const walk = interior && preset === "walk";
      const canvas = renderer.domElement;
      if (walk) {
        canvas.removeAttribute("aria-keyshortcuts");
        canvas.removeAttribute("aria-description");
      } else {
        canvas.setAttribute("aria-keyshortcuts", "ArrowLeft ArrowRight ArrowUp ArrowDown Plus -");
        canvas.setAttribute("aria-description", "Dùng phím mũi tên để xoay, phím cộng hoặc trừ để thu phóng.");
      }
      controls.minDistance = walk ? 0.05 : interior ? 6 : 35;
      controls.maxDistance = walk ? 0.05 : interior ? 30 : 170;
      controls.maxPolarAngle = walk ? Math.PI * 0.92 : Math.PI * 0.49;
      if (study && interior) renderer.domElement.setAttribute("aria-label",walk
        ? "Đi trong A0302. Kéo để xoay, nhấn W A S D để đi, Escape trở về mô hình."
        : "Mô hình GLB căn A0302, kéo để xoay");
      // In first person the whole viewport spans a fraction of a turn.
      controls.rotateSpeed = walk && study ? .38 : 1;
      controls.enablePan = !walk;
      controls.enableZoom = !walk;
      if (interior) {
        cameraGoal.set(16, 17, 19);
        if (trip.current?.cinema) {
          cameraGoal.copy(target).add(apartmentEye);
          if (preset === "plate") cameraGoal.copy(target).add(new THREE.Vector3(0.03, el.clientWidth >= el.clientHeight ? 21 : 16, 0.65));
        }
        if (preset === "room") {
          const picker = pickers.find(p => p.userData.id === selection.current);
          if (picker) targetGoal.copy(picker.position);
          cameraGoal.copy(targetGoal).add(new THREE.Vector3(1.4, 7.3, 2.4));
        } else if (walk) {
          const station = trip.current?.portal ? arrivalSeat : walkStation(selection.current ?? "", !!study);
          const [x, y, z] = station.blender;
          cameraGoal.set(x, z, -y);
          const dining = study && selection.current==="kitchen" && el.clientWidth < el.clientHeight;
          const yaw = station.yaw + (dining ? .235 : 0);
          targetGoal.set(x + .05*Math.sin(yaw), z - (dining ? .014 : study ? .011 : .006), -y - .05*Math.cos(yaw));
        } else if (preset === "plate" && !trip.current?.cinema) {
          cameraGoal.set(14.252941, 22, 16.436029);
          targetGoal.set(5.126471, 0.4, 5.218014);
        }
      } else if (preset === "arrival") {
        cameraGoal.set(-18, 7, 49); targetGoal.set(-16, 5, 0);
      } else if (preset === "courtyard") {
        cameraGoal.set(11, 18, 48); targetGoal.set(0, 3, -5);
      } else if (preset === "tower" || preset === "floor" || preset === "facade") {
        const {tower,floor}=trip.current??{};
        const bay = pickers.find(p => p.userData.id === selection.current)
            ?? pickers.find(p=>p.userData.id.startsWith((tower||"A")+(floor?.padStart(2,"0")||"")));
        if (bay) targetGoal.copy(bay.position);
        if (preset === "tower" && !floor) targetGoal.y = 10;
        const side = targetGoal.z < 0 ? -1 : 1;
        if (preset === "facade") cameraGoal.set(0, 3, side * 47);
        else if (council && trip.current?.cinema && preset === "floor") {
          cameraGoal.set(side * 18, 5, side * 45);
          targetGoal.y = THREE.MathUtils.clamp(targetGoal.y, 9.8, 13.5);
        } else cameraGoal.set(side * 18, preset === "floor" ? 5 : 17, side * 38);
        cameraGoal.add(targetGoal);
      } else if (preset === "aerial") {
        cameraGoal.set(60, 80, 70);
      } else if (preset === "plate") {
        cameraGoal.set(62, 53, 98);
        targetGoal.set(0, 6, 0);
      } else {
        cameraGoal.set(56, 34, 93);
        if (trip.current?.cinema) {
          if(council)cameraGoal.set(22,12.5,74);else cameraGoal.set(24,20,85);
          targetGoal.y = 9;
        }
      }
      // Blender uses horizontal sensor fit at the aspect ratio of the offline plate.
      const aspect = Math.max(
        0.4,
        el.clientWidth / Math.max(1, el.clientHeight),
      );
      const film = preset === "plate" ? (interior ? 48 : 44) : 40;
      camera.fov = THREE.MathUtils.radToDeg(
        2 *
          Math.atan(
            18 /
              film /
              (preset === "plate"
                ? aspect
                : Math.min(aspect, interior ? 1.33 : 1.5)),
          ),
      );
      if (trip.current?.cinema && !walk) {
        const mobile = aspect < 1;
        camera.fov = interior ? apartmentFov(aspect) : THREE.MathUtils.radToDeg(2 * Math.atan(0.39 / Math.min(aspect, 1.18)));
        if (study && mobile && !interior && preset === "floor" && selection.current==="A0302") {
          // Frame the full west tower, keeping the actual third-floor pick as flight destination.
          targetGoal.set(-16.5,8.65,6);
          cameraGoal.set(-8.5,13.4,48.5);
        }
        if (mobile && !interior && preset === "perspective") {
          // In portrait compose the selected tower, keeping the bay visible.
          targetGoal.set(-15, 10, 0);
          cameraGoal.set(-7, 13, council?57:48);
        }
      }
      if (walk) camera.fov = aspect < 1 ? 83 : 68;
      camera.updateProjectionMatrix();
    };
    zoom.current = factor => {
      if (!controls.enableZoom || !controls.enabled) return;
      poseStart = -1;
      camera.position.sub(controls.target).multiplyScalar(factor).add(controls.target);
      controls.update();
    };
    compose();
    camera.position.copy(cameraGoal);
    controls.target.copy(targetGoal);
    controls.update();
    const invalidate = () => {
      dirty = true;
    };
    controls.addEventListener("change", invalidate);
    let motionModel: ReturnType<typeof orbitDetail> | undefined;
    let building: THREE.Group | undefined;
    const resolution = interactionResolution(
      renderer,
      controls,
      invalidate,
    );
    const sky = new THREE.HemisphereLight(0xdff2ff, interior ? 0xa6a49d : 0x8ba2ac, interior ? 0.64 : 0.36);
    scene.add(sky);
    const sun = new THREE.DirectionalLight(0xffe3be, 2.55);
    sun.position.set(
      interior ? -2 : -32,
      interior ? 13 : 47,
      interior ? 8 : -12,
    );
    sun.castShadow = true;
    const shadowSize = softwareAuto ? 256 : tier === "light" ? 512 : study ? 2048 : 1024;
    if (study) sun.shadow.radius = interior ? 2.4 : 2;
    sun.shadow.mapSize.set(shadowSize, shadowSize);
    const radius = interior ? (study ? 9 : 13) : 52;
    Object.assign(sun.shadow.camera, {
      left: -radius,
      right: radius,
      top: radius,
      bottom: -radius,
      near: 1,
      far: 140,
    });
    sun.shadow.normalBias = study && shadowSize === 2048 ? (interior ? 0.012 : 0.054) : interior ? 0.04 : 0.12;
    sun.shadow.bias = study && interior ? -0.00009 : -0.0003;
    if(study && interior){
      sun.shadow.normalBias = shadowSize>=2048?.005:.012;
      sun.shadow.camera.far = 36;
      sun.shadow.camera.updateProjectionMatrix();
    }
    sun.target.position.copy(target);
    scene.add(sun, sun.target);
    const rim = new THREE.DirectionalLight(0xc4e2f8, 0.85);
    rim.position.set(30, 22, -35);
    scene.add(rim);
    const practicals: THREE.PointLight[] = [];
    const roomDiffusers = new Set<THREE.MeshStandardMaterial>();
    if (interior && trip.current?.cinema && !software) {
      for (const [x,z] of [[2.7,6.6],[7.9,6.8],[2.1,1.25],[6.05,1.55]]) {
        const bulb = new THREE.PointLight(0xffc48e, 3.8, 3.3, 2);
        bulb.position.set(x, 2.1, z);
        scene.add(bulb);
        practicals.push(bulb);
      }
    }
    const pmrem = new THREE.PMREMGenerator(renderer);
    let env: THREE.WebGLRenderTarget | undefined;
    const textures = new Set<THREE.Texture>(),
      geometries = new Set<THREE.BufferGeometry>(),
      materials = new Set<THREE.Material>();
    const disposeTree = (root: THREE.Object3D) =>
      root.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        geometries.add(o.geometry);
        for (const material of Array.isArray(o.material)
          ? o.material
          : [o.material]) {
          materials.add(material);
          for (const value of Object.values(material))
            if (value instanceof THREE.Texture) textures.add(value);
        }
      });
    const outdoors = landscape && !interior;
    const horizon = outdoors && council && trip.current?.cinema ? estuaryHorizon() : null;
    if(horizon){scene.add(horizon.mesh);disposeTree(horizon.mesh);}
    const probes = new Map<string, THREE.Texture>();
    let request: AbortController | undefined;
    const loadHorizon = async (period: SolarPeriod) => {
      if (!horizon || softwareAuto || connection?.saveData) return;
      request?.abort();
      const day = period === "midday" || period === "morning";
      const name = tier === "light" ? (day ? "daylight" : "belfast_sunset_puresky-512")
        : day ? "kloofendal_48d_partly_cloudy_puresky-1024" : "belfast_sunset_puresky-1024";
      const cached = probes.get(name);
      horizon.bind(cached ?? null, period);
      if (cached) { el.dataset.skyProbe = name; return; }
      const controller = new AbortController();
      request = controller;
      try {
        const response = await fetch("/spatial-flagships/" + name + ".hdr", {signal:controller.signal});
        if (!response.ok) return;
        const bytes = await response.arrayBuffer();
        if (disposed || controller.signal.aborted) return;
        const decoded = new HDRLoader().parse(bytes);
        const map = new THREE.DataTexture(decoded.data, decoded.width, decoded.height, THREE.RGBAFormat, THREE.HalfFloatType);
        map.colorSpace = THREE.LinearSRGBColorSpace;
        map.flipY = true;
        map.magFilter = map.minFilter = THREE.LinearFilter;
        map.wrapS = THREE.RepeatWrapping;
        map.needsUpdate = true;
        probes.set(name,map);
        textures.add(map);
        horizon.bind(map, period);
        el.dataset.skyProbe = name;
        invalidate();
      } catch {
        // Keep the procedural horizon if the probe is offline or superseded.
      }
    };
    const studio = modelStudio(interior);
    const garden = outdoors && trip.current?.cinema ? stillwaterGarden(() => {
      renderer.shadowMap.needsUpdate = true;
      invalidate();
    }, !!horizon) : null;
    if (garden) scene.add(garden.mesh);
    studio.visible = !outdoors;
    scene.add(studio);
    disposeTree(studio);
    let skybox: GroundedSkybox | undefined;
    let backdrop: GroundedSkybox | undefined;
    let shell: THREE.Group | undefined;
    // The two oval faces share one reflection pass. Their front surfaces come
    // from atelier-apartment.py in GLB coordinates, just clear of quantization.
    let vanity: Reflector | undefined;
    function updateVanity() {
      if (!study || !interior || software || connection?.saveData) return;
      if (el?.dataset.reflection==="off") {
        if(vanity) vanity.visible=false;
        return;
      }
      const { x, z } = camera.position;
      const ensuite = z < 1.831;
      const active = walking() && x > 8.05 && z < 3.66 && z > (ensuite ? .14 : 2.01);
      if (!active) {
        if (vanity) vanity.visible = false;
        return;
      }
      if (!vanity) {
        // Leave the source silver finish intact on devices without float targets.
        if (!renderer.extensions.has("EXT_color_buffer_float")) return;
        const size = tier === "light" ? 384 : 768;
        vanity = new Reflector(new THREE.CircleGeometry(1, 80), {
          textureWidth: size, textureHeight: size, multisample: 0, color: 0x777775,
        });
        scene.add(vanity);
      }
      vanity.visible = true;
      vanity.position.set(8.536, ensuite ? 1.66 : 1.69, ensuite ? .14 : 2.01);
      vanity.scale.set(ensuite ? .379 : .402, ensuite ? .398 : .307, 1);
    }
    // Reuse the closed GLB side wall behind the TV and shelves in cutaway mode.
    // Suppress the wall from outside its face to keep the interior readable.
    const westWall = new THREE.Group();
    scene.add(westWall);
    // The ceiling rail belongs to the closed room only. Keep the cabinet
    // faces in the opening, but take the media backdrop away with its wall.
    const ceilingDetails: THREE.Mesh[] = [];
    const wallDetails: THREE.Mesh[] = [];
    let walkSky: THREE.Texture | undefined;
    let contactPlane: THREE.Mesh | undefined;
    const paletteSettings: Record<
      DollhousePalette,
      { hex: number; exposure: number; env: number; backdrop: number }
    > = {
      travertine: { hex: 0xeef3f6, exposure: 1.0, env: 0.86, backdrop: 0.45 },
      walnut: { hex: 0xdcc5a5, exposure: 1.04, env: 0.82, backdrop: 0.36 },
      obsidian: { hex: 0x141820, exposure: 0.86, env: 0.62, backdrop: 0.14 },
    };
    const initialTint =
      trip.current?.cinema && interior
        ? 0x181c22
        : inShowroom && interior
          ? paletteSettings[paletteRef.current].hex
          : 0x16242c;
    const studioTint = new THREE.Color(initialTint);
    if (interior && (inShowroom || trip.current?.cinema)) {
      scene.background = studioTint;
    }
    const studioColor = scene.background;
    const applyPalette = (next: DollhousePalette) => {
      if (!interior || trip.current?.cinema) return;
      const cfg = paletteSettings[next];
      studioTint.setHex(cfg.hex);
      if (pose.current.view !== "walk") {
        scene.background = studioTint;
      }
      if (backdrop && "color" in backdrop.material) {
        (backdrop.material as THREE.MeshBasicMaterial).color.setScalar(
          cfg.backdrop,
        );
      }
      renderer.toneMappingExposure = cfg.exposure;
      scene.environmentIntensity = cfg.env * solarPresets[daylight.current].fill;
      renderer.shadowMap.needsUpdate = true;
      invalidate();
    };
    applyPaletteRef.current = applyPalette;
    setWalkState("waiting");
    const updateShell = () => {
      if (!interior) return;
      const inside = pose.current.view === "walk";
      if (shell) shell.visible = inside;
      for (const mesh of ceilingDetails) mesh.visible = inside;
      for (const mesh of wallDetails) mesh.visible = inside || camera.position.x > .1;
      el.dataset.shellVisible = String(inside && Boolean(shell));
      if (backdrop) backdrop.visible = !inside && !inShowroom;
      studio.visible = !inside && !inShowroom;
      if (contactPlane) contactPlane.visible = !inside;
      scene.background =
        inside && walkSky
          ? walkSky
          : inShowroom && !trip.current?.cinema
            ? studioTint
            : studioColor;
      // The south-facing survey is centered at +Z in the web coordinate system.
      scene.backgroundRotation.y = walkSky?.name === "Estuary outlook" ? -Math.PI / 2 : Math.PI / 2;
      scene.backgroundIntensity = solarPresets[daylight.current].fill;
      renderer.shadowMap.needsUpdate = true;
      invalidate();
    };
    if (interior && inShowroom && !trip.current?.cinema) {
      applyPalette(paletteRef.current);
    }
    const loadEnv = (url: string, fallbackUrl?: string) =>
      new HDRLoader().load(
        url,
        (texture) => {
          if (disposed) {
            texture.dispose();
            return;
          }
          texture.mapping = THREE.EquirectangularReflectionMapping;
          const period = solarPresets[daylight.current];
          if (outdoors) {
            env = pmrem.fromEquirectangular(texture);
            skybox = new GroundedSkybox(texture, 12, 370, 64);
            skybox.position.y = 12 + studio.position.y - 0.03;
            skybox.rotation.y = 1.7;
            skybox.material.color.setScalar(period.fill * 0.8);
            scene.environmentRotation.y = skybox.rotation.y;
            if (inShowroom && !trip.current?.cinema) {
              skybox.visible = false;
              scene.background = texture;
              scene.backgroundRotation.y = skybox.rotation.y;
              scene.backgroundBlurriness = 0.46;
              scene.backgroundIntensity = period.fill * 0.52;
            }
            if (horizon) skybox.visible = false;
            scene.add(skybox);
            disposeTree(skybox);
          } else {
            env =
              url.includes("a0302-room-probe")
                ? pmrem.fromEquirectangular(texture)
                : studioReflections(pmrem, texture, softwareAuto ? 64 : 256);
            el.dataset.roomProbe = url.includes("a0302-room-probe") ? "cycles-a0302" : "atelier";
            const room = galleryRoom(texture, interior);
            scene.environmentRotation.y = url.includes("a0302-room-probe") ? 0 : room.rotation.y;
            backdrop = room;
            scene.add(room);
            updateShell();
            disposeTree(room);
          }
          scene.environment = env.texture;
          scene.environmentIntensity = (interior ? 0.96 : horizon ? 1.04 : 0.62) * period.fill
            + (interior && trip.current?.cinema ? .18 : 0);
          invalidate();
        },
        undefined,
        () => {
          if (fallbackUrl && !disposed) {
            loadEnv(fallbackUrl);
          } else {
            invalidate();
          }
        },
      );
    loadEnv(
      outdoors
        ? "/spatial-flagships/spruit-sunrise.hdr"
        : interior && !softwareAuto
          ? "/spatial-flagships/a0302-room-probe.hdr"
          : "/spatial-flagships/atelier.hdr",
      interior ? "/spatial-flagships/atelier.hdr" : undefined,
    );
    let contactTarget: THREE.WebGLRenderTarget | undefined;
    const pickerMaterial = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    materials.add(pickerMaterial);
    const addPicker = (
      id: string,
      size: [number, number, number],
      position: [number, number, number],
    ) => {
      const geometry = new THREE.BoxGeometry(...size);
      geometries.add(geometry);
      const mesh = new THREE.Mesh(geometry, pickerMaterial);
      mesh.position.set(...position);
      mesh.userData.id = id;
      mesh.layers.set(1);
      pickers.push(mesh);
      scene.add(mesh);
    };
    if (interior) {
      renderer.domElement.dataset.rooms = String(
        registeredLayout().rooms.length,
      );
    }
    if (interior) {
      const layout = registeredLayout(),
        scale = Math.sqrt(layout.area / (layout.width * layout.depth));
      layout.rooms.forEach((room) =>
        addPicker(
          room.id,
          [room.w * scale, 0.08, room.d * scale],
          [(room.x + room.w / 2) * scale, 0.08, (room.z + room.d / 2) * scale],
        ),
      );
    } else {
      fetch("/spatial-flagships/stillwater-interaction.json")
        .then((r) => {
          if (!r.ok) throw new Error("Inventory");
          return r.json();
        })
        .then((units: UnitPosition[]) => {
          if (disposed) return;
          units.forEach((u) =>
            addPicker(
              u.id,
              [u.size[0], u.size[2], 0.14],
              [u.blender[0], u.blender[2], -u.blender[1]],
            ),
          );
          invalidate();
        })
        .catch(() => {
          if (!disposed)
            setStatus(
              "Không tải được vùng chọn căn. Dùng danh sách căn bên cạnh.",
            );
        });
    }
    const outlines=new Map<string,THREE.Box3Helper>();
    let activeBand="";
    const marker = new THREE.Box3Helper(new THREE.Box3(), 0xb08c4e);
    marker.visible = false;
    scene.add(marker);
    geometries.add(marker.geometry);
    materials.add(marker.material as THREE.Material);
    // The inventory coordinates lie behind balcony rails. Use a translucent locator
    // so the selected bay remains legible through the facade when orbiting.
    let facadeLocator: THREE.Mesh | undefined;
    if (!interior) {
      const face = new THREE.PlaneGeometry(1, 1);
      const tint = new THREE.MeshBasicMaterial({
        color: 0xffdf78, opacity: horizon?.23:0.46, transparent: true,
        side: THREE.DoubleSide, depthTest: false, depthWrite: false, toneMapped: false,
      });
      facadeLocator = new THREE.Mesh(face, tint);
      facadeLocator.renderOrder = 20;
      facadeLocator.visible = false;
      scene.add(facadeLocator);
      geometries.add(face);
      materials.add(tint);
    }
    const modelUrl = `/spatial-flagships/${sceneName}${tier === "high" ? "" : `-${tier}`}.glb`;
    const abort = new AbortController();
    const lampPower = { value: 0 };
    const lightJoinery = { value: false };
    const diffusers = new Set<THREE.MeshStandardMaterial>();
    const fieldAbort = new AbortController();
    const fieldTimeout = window.setTimeout(() => fieldAbort.abort(), 4500);
    const field = study && !softwareAuto && !connection?.saveData && typeof DecompressionStream !== "undefined"
      ? visibilityProbe(interior, fieldAbort.signal, lampPower, 1, lightJoinery).then(result => {
          if (disposed) {
            result.texture.dispose();
            result.bounce?.dispose();
            result.contact?.dispose();
            return null;
          }
          textures.add(result.texture);
          if (result.contact) {
            textures.add(result.contact);
            el.dataset.contact = "baked";
          }
          if (result.bounce) {
            textures.add(result.bounce);
            el.dataset.lightField = String(result.bounce.image.data?.byteLength ?? 0);
          }
          return result;
        }).catch(() => null).finally(() => window.clearTimeout(fieldTimeout))
      : null;
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const furnished = study && interior && !connection?.saveData;
    const extension = furnished
      ? (tier === "light" ? "suite-lite" : "suite")
      : horizon && !connection?.saveData && !softwareAuto ? "veranda" : "";
    const finishes = extension
      ? fetch(`/spatial-flagships/atelier-51/${extension}.glb`, {
          signal: typeof AbortSignal.any === "function" ? AbortSignal.any([abort.signal, AbortSignal.timeout(4500)]) : abort.signal,
        }).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)
      : null;
    const detailBytes = interior ? null : fetchEstuaryDetailBytes(tier === "light", abort.signal).catch(() => null);
    void fetch(modelUrl, { signal: abort.signal })
      .then(async (response) => {
        if (!response.ok) throw Error("GLB " + response.status);
        const bytes = await response.arrayBuffer();
        if (disposed) return;
        const decodeStart = performance.now();
        el.dataset.networkMs=String(Math.round(decodeStart-start));
        // Decode the optional layer while the base GLB is being parsed.
        // Both are attached before the first visible draw of the apartment.
        const layerTask = finishes?.then(async buffer => {
          if (!buffer || disposed) return null;
          const begin = performance.now();
          const result = await loader.parseAsync(buffer, "");
          return { scene: result.scene, size: buffer.byteLength, ms: performance.now() - begin };
        }).catch(() => null);
        const gltf = await loader.parseAsync(bytes, "/spatial-flagships/");

        const parsedAt = performance.now();
        const atlas = study && interior ? await tableAtlas(gltf.scene, bytes.byteLength, abort.signal).catch(()=>0) : 0;
        el.dataset.atlasBytes=String(atlas);
        const probe = await field;
        if (probe) {
          el.dataset.visibilityBytes = String(probe.texture.image.data?.byteLength ?? 0);
        }
        let enhancementBytes = atlas;
        if (layerTask) {
          const finish = await layerTask;
          if (finish) {
            gltf.scene.add(finish.scene);
            enhancementBytes += finish.size;
            lightJoinery.value = !!furnished;
            el.dataset.finishes = String(finish.size);
            el.dataset.finishDecodeMs = String(Math.round(finish.ms));
            finish.scene.traverse(mesh => {
              if (!(mesh instanceof THREE.Mesh)) return;
              if (mesh.name.startsWith("Ceiling-")) {
                ceilingDetails.push(mesh);
                mesh.visible = pose.current.view === "walk";
              }
              if (mesh.name.startsWith("Media-")) wallDetails.push(mesh);
            });
          } else if (!disposed) {
            el.dataset.finishes = "unavailable";
          }
        }
        if (!interior && !disposed) {
          // A failed enhancement preserves the inventory and the base model.
          try {
            const buffer = await detailBytes;
            if (!buffer) throw Error("Missing facade detail layer");
            const details = await parseEstuaryDetails(buffer);
            gltf.scene.add(details.scene);
            el.dataset.detailLayer = "estuary-court";
            enhancementBytes += details.bytes;
          } catch {
            el.dataset.detailLayer = "unavailable";
          }
        }
        disposeTree(gltf.scene);
        if (disposed) {
          geometries.forEach((g) => g.dispose());
          materials.forEach((m) => m.dispose());
          textures.forEach((t) => t.dispose());
          return;
        }
        el.dataset.decodeMs = String(
          Math.round(parsedAt - decodeStart),
        );
        el.dataset.baseAssetBytes = String(bytes.byteLength);
        el.dataset.assetBytes = String(bytes.byteLength + enhancementBytes);
        if (inShowroom && !interior) renderer.localClippingEnabled = true;
        gltf.scene.traverse((o) => {
          if (o instanceof THREE.Mesh) {
            o.castShadow = true;
            o.receiveShadow = true;
            // Thin glazing does not cast opaque shadow-map rectangles.
            const surfaces = Array.isArray(o.material)
              ? o.material
              : [o.material];
            if (
              surfaces.some(
                (m) =>
                  m instanceof THREE.MeshPhysicalMaterial && m.transmission > 0,
              )
            ) {
              o.castShadow = false;
            }
            // The tower export repeats a display sofa without a surveyed layout.
            // The furnished A0302 insert belongs to a separate scene.
            if (horizon && surfaces.every(m => /^GlamVelvetSofa_/.test(m.name))) o.visible = false;
            if(interior&&trip.current?.cinema&&surfaces.some(m=>/plaster|partition/i.test(m.name)))walls.push(o);
            for (const m of surfaces) {
              if (inShowroom && !interior) m.clippingPlanes = [section];
              if (study && interior && m instanceof THREE.MeshStandardMaterial) {
                if (/lime plaster/i.test(m.name)) m.shadowSide=THREE.DoubleSide;
                if (m.name.startsWith("AV51 ")) {
                  if (m.map) m.map.anisotropy = Math.min(tier === "light" ? 2 : 8, renderer.capabilities.getMaxAnisotropy());
                  if (/cove|alabaster/.test(m.name)) {
                    roomDiffusers.add(m);
                    m.emissiveIntensity = 3.8 * lampPower.value;
                    o.castShadow = false;
                  }
                }
                if (/GlamVelvetSofa_fabric|Cotton bedding|sisal-jacquard/i.test(m.name)) {
                  m.normalScale.setScalar(.36);
                  m.roughness = Math.max(m.roughness, .86);
                  m.envMapIntensity = Math.min(m.envMapIntensity, .48);
                }
                if (/oak_veneer/i.test(m.name)) {
                  m.roughness = Math.max(.42, Math.min(m.roughness || .46, .58));
                  m.envMapIntensity = .78;
                }
                if (/marble_01|coffee_table/i.test(m.name)) {
                  m.roughness = Math.max(.18, Math.min(m.roughness || .24, .34));
                  m.envMapIntensity = 1.12;
                }
                if (/lime plaster|plaster|wall/i.test(m.name)) {
                  m.roughness = Math.max(m.roughness, .88);
                  m.envMapIntensity = .55;
                }
                if (/coffee_table|sisal-jacquard|oak_veneer/.test(m.name) && m.map)
                  m.map.anisotropy=Math.min(tier==="light"?2:4,renderer.capabilities.getMaxAnisotropy());
              }
              if (horizon && m instanceof THREE.MeshStandardMaterial &&
                  /Sandblasted ivory limestone|Honed limestone aggregate|marble_01/i.test(m.name)) {
                // Keep bevel geometry but avoid interpolating the vertical
                // edge normals across broad horizontal paving surfaces.
                m.flatShading = true;
              }
              if (study && interior && m instanceof THREE.MeshStandardMaterial &&
                  /undercabinet diffuser|Satin opal diffuser|desk_lamp_arm_01_light/i.test(m.name)) {
                roomDiffusers.add(m);
                m.emissive.setHex(0xffd499);
                m.emissiveIntensity = 3.8*lampPower.value;
              }
              if (horizon && m instanceof THREE.MeshStandardMaterial && /2700K architectural diffuser|Warm opaline glass/i.test(m.name)) {
                diffusers.add(m);
                m.emissive.setHex(0xffc17b);
                m.emissiveIntensity = lampPower.value * 5;
              }
              if (probe && m instanceof THREE.MeshStandardMaterial &&
                  !(m instanceof THREE.MeshPhysicalMaterial && m.transmission > 0)) {
                probe.attach(m);
              }
              if (
                m instanceof THREE.MeshStandardMaterial &&
                /architectural glazing|laminated glass|low iron architectural glass/i.test(
                  m.name,
                )
              ) {
                m.roughness = 0.105;
                m.envMapIntensity = 1.25;
                o.castShadow = false;
                if (tier === "high" && horizon && /architectural glazing/i.test(m.name)) horizon.reflect(m, false);
                if (tier !== "high") {
                  m.transparent = true;
                  m.opacity = 0.28;
                  m.depthWrite = false;
                  // At grazing angles the glass reads as the reflection of the room.
                  m.onBeforeCompile = (shader) => {
                    shader.fragmentShader = shader.fragmentShader.replace(
                      "#include <opaque_fragment>",
                      "diffuseColor.a = mix(diffuseColor.a, .87, pow(1. - abs(dot(normal, normalize(vViewPosition))), 4.));\n#include <opaque_fragment>",
                    );
                  };
                }
              }
              // The balanced preview uses environment-reflective alpha glass.
              // Full screen-space refraction remains available in high quality.
              if (
                tier !== "high" &&
                m instanceof THREE.MeshPhysicalMaterial &&
                m.transmission > 0
              ) {
                m.transmission = 0;
                m.transparent = true;
                const water = /water/i.test(m.name);
                const facade = /architectural glazing/i.test(m.name);
                if (water || facade) {
                  // In the transmission-free preview the reflected environment needs a
                  // dark substrate. White diffuse alpha makes the pool and glazing milky.
                  m.color.set(water ? 0x244b4c : 0x546661);
                  m.metalness = water ? 0.58 : 0.68;
                  m.roughness = water ? 0.1 : 0.14;
                }
                if (horizon && (water || facade)) horizon.reflect(m, water);
                m.opacity = water ? 0.68 : facade ? (horizon ? 0.48 : 0.56) : 0.18;
                m.depthWrite = false;
              }
              if (
                m instanceof THREE.MeshStandardMaterial &&
                /leaves/i.test(m.name)
              ) {
                m.side = THREE.DoubleSide;
                m.alphaTest = 0.35;
                m.transparent = false;
              }
            }
          }
        });
        if (trip.current?.cinema && !interior && !software) {
          // Reuse the exact vertex buffers and texture maps. Opposing planes
          // separate even meshes that span several floors in the source GLB.
          upper = gltf.scene.clone();
          // The two towers share material batches. The courtyard centreline x=0
          // separates A (west) from B. Remove only A's upper half-space from
          // the base and draw that intersection in the moving layer.
          const keepEast = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0);
          const west = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
          const above = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
          const cache = new Map<THREE.Material, THREE.Material>();
          const split = (base: THREE.Material) => {
            let material = cache.get(base);
            if (!material) {
              if (base instanceof THREE.MeshStandardMaterial) {
                lowerMaterials.set(base, {
                  color: base.color.clone(),
                  env: base.envMapIntensity,
                  emission: base.emissiveIntensity,
                });
              }
              material = base.clone();
              material.onBeforeCompile = base.onBeforeCompile;
              material.customProgramCacheKey = base.customProgramCacheKey;
              base.clippingPlanes = [section, keepEast];
              base.clipIntersection = true;
              // Remove the shadow of the open upper floors from the cutaway.
              if (council) base.clipShadows = true;
              material.clippingPlanes = [above, west];
              material.clipIntersection = false;
              if (horizon && anchor && upper &&
                  base instanceof THREE.MeshStandardMaterial &&
                  material instanceof THREE.MeshStandardMaterial) {
                material.clipIntersection = true;
                sectionalBay(base, anchor.position, upper.position, false, openBay);
                sectionalBay(material, anchor.position, upper.position, true, openBay);
              }
              if (material instanceof THREE.MeshStandardMaterial &&
                  base instanceof THREE.MeshStandardMaterial && diffusers.has(base)) diffusers.add(material);
              materials.add(material);
              cache.set(base, material);
            }
            return material;
          };
          upper.updateMatrixWorld(true);
          const anchor = pickers.find(p=>p.userData.id==="A0302");
          upper.traverse((node) => {
            if (!(node instanceof THREE.Mesh)) return;
            if(anchor){
              if (horizon && node instanceof THREE.InstancedMesh)
                trimLiftInstances(node, anchor.position.y - 1.54);
              const cut = liftGeometry(node, anchor.position.y - 1.54);
              if(!cut){ node.visible=false; return; }
              node.geometry=cut;
              geometries.add(cut);
            }
            node.castShadow = false;
            node.material = Array.isArray(node.material) ? node.material.map(split) : split(node.material);
          });
          upper.userData.cap = above;
          upper.visible = false;
          scene.add(upper);
        }
        if (interior && bridge) bridge.model = gltf.scene;
        scene.add(gltf.scene);
        if (!interior && software) {
          building = gltf.scene;
          motionModel = orbitDetail(building);
          scene.add(motionModel.shell);
        }
        if (!(outdoors && garden)) {
          const bounds = new THREE.Box3().setFromObject(gltf.scene);
          const footprint = contactFootprint(
            renderer,
            gltf.scene,
            bounds,
            studio.position.y + 0.002,
            interior,
          );
          contactTarget = footprint.target;
          contactPlane = footprint.plane;
          scene.add(footprint.plane);
          disposeTree(footprint.plane);
        }
        updateShell();
        let estimatedTextureBytes = 0;
        textures.forEach((texture) => {
          if (texture instanceof THREE.Data3DTexture) return;
          const image = texture.image as
            { width?: number; height?: number } | undefined;
          estimatedTextureBytes +=
            ((image?.width || 0) * (image?.height || 0) * 4 * 4) / 3;
        });
        el.dataset.textureBytesEstimate = String(
          Math.round(estimatedTextureBytes),
        );
        renderer.shadowMap.needsUpdate = true;
        el.dataset.loaded = "true";
        el.dataset.loadMs = String(Math.round(performance.now() - start));
        setStatus("");
        invalidate();
      })
      .catch(() => {
        if (!disposed) {
          onFallback?.();
          setFailure(true);
          setStatus("Chưa tải được mô hình. Thử lại hoặc xem ảnh render.");
        }
      });
    let tap: { id: number; x: number; y: number } | null = null;
    const ray = new THREE.Raycaster(),
      pointer = new THREE.Vector2();
    ray.layers.set(1);
    let hovered = "";
    const clearHover = () => {
      if (hovered) { hovered = ""; invalidate(); }
    };
    const walking = () => !!(study && !layer?.inert && interior && shell?.visible && pose.current.view === "walk");
    const pedestrian = walkControls(renderer.domElement, camera, controls.target, walking, invalidate, !!study && software);
    stride.current = pedestrian.step;
    const press = (event: PointerEvent) => {
      if (walking()) {
        pedestrian.cancel();
        renderer.domElement.focus({preventScroll:true});
      }
      clearHover();
      if (flight) {
        if(!awaitingArrival&&(inset||throughGlass))elapsedFlight=flight.duration;
        return;
      }
      if(pose.current.view==="room"&&poseStart>=0)trip.current?.onFocus?.();
      poseStart = -1;
      tap = event.isPrimary && event.button === 0
        ? { id: event.pointerId, x: event.clientX, y: event.clientY }
        : null;
    };
    const trackTap = (event: PointerEvent) => {
      if (tap?.id === event.pointerId && Math.hypot(event.clientX - tap.x, event.clientY - tap.y) > 7)
        tap = null;
    };
    const cancelTap = () => {
      tap = null;
    };
    const pickVisible = () => ray.intersectObjects(pickers).find(({ object }) =>
      interior || (camera.position.z - object.position.z) * object.position.z > 0,
    );
    const hover = (event: PointerEvent) => {
      if (event.buttons || event.pointerType !== "mouse" || pose.current.view === "walk") return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(2 * (event.clientX - rect.left) / rect.width - 1, 1 - 2 * (event.clientY - rect.top) / rect.height);
      ray.setFromCamera(pointer, camera);
      const id = pickVisible()?.object.userData.id;
      renderer.domElement.style.cursor = id ? "pointer" : "grab";
      if (inShowroom && !interior && hovered !== (id || "")) {
        hovered = id || "";
        invalidate();
      } else if (!inShowroom) renderer.domElement.title = id && !interior ? "Căn " + id : "";
    };
    const release = (event: PointerEvent) => {
      trackTap(event);
      if (tap?.id !== event.pointerId) return;
      tap = null;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        (-(event.clientY - rect.top) / rect.height) * 2 + 1,
      );
      ray.setFromCamera(pointer, camera);
      if (pose.current.view === "walk") {
        pedestrian.point(ray.ray);
        return;
      }
      const hit = pickVisible();
      if (hit) callback.current(hit.object.userData.id);
    };
    const lost = (event: Event) => {
      event.preventDefault();
      onFallback?.();
      setFailure(true);
      setStatus("WebGL đã tạm dừng. Bấm thử lại để khôi phục mô hình.");
    };
    renderer.domElement.addEventListener("pointerdown", press);
    renderer.domElement.addEventListener("pointerup", release);
    renderer.domElement.addEventListener("pointermove", trackTap);
    renderer.domElement.addEventListener("pointermove", hover);
      renderer.domElement.addEventListener("pointerleave", clearHover);
    renderer.domElement.addEventListener("pointercancel", cancelTap);
    renderer.domElement.addEventListener("webglcontextlost", lost);
    const resize = new ResizeObserver(() => {
      if (!el.clientWidth || !el.clientHeight) return;
      renderer.setSize(el.clientWidth, el.clientHeight);
      camera.aspect = el.clientWidth / el.clientHeight;
      compose();
      camera.updateProjectionMatrix();
      invalidate();
    });
    resize.observe(el);
    let requestedShell = false;
    const loadShell = async () => {
      requestedShell = true;
      try {
        const [bytes, texture] = await Promise.all([
          fetch("/spatial-flagships/A0302-shell.glb", {signal: abort.signal}).then(response => {
            if (!response.ok) throw Error("Missing A0302 shell");
            return response.arrayBuffer();
          }),
          (furnished
            ? new THREE.TextureLoader().loadAsync(`/spatial-flagships/atelier-51/${tier === "light" ? "outlook" : tier === "high" ? "river-4k" : "river-3k"}.webp`)
                .then(map => { map.name = "Estuary outlook"; return map; })
                .catch(() => new THREE.TextureLoader().loadAsync("/spatial-flagships/A0302-garden.webp"))
            : new THREE.TextureLoader().loadAsync("/spatial-flagships/A0302-garden.webp")).then(image => {
            if (disposed) image.dispose();
            else textures.add(image);
            return image;
          }),
        ]);
        if (disposed) return;
        const result = await loader.parseAsync(bytes, "");
        // Reuse the oak, lime plaster and metal already decoded for this tier.
        result.scene.updateMatrixWorld();
        const shared = new Map([...materials].map(material => [material.name, material]));
        result.scene.traverse(node => {
          if (!(node instanceof THREE.Mesh)) return;
          if (disposed) node.geometry.dispose();
          const original = node.material as THREE.Material;
          const surface = shared.get(original.name);
          if (surface) node.material = surface;
          if (surface || disposed) original.dispose();
          node.receiveShadow = node.castShadow = true;
          const box = new THREE.Box3().setFromObject(node);
          if (study && box.max.x < .12 && !box.isEmpty()) {
            const facing = node.clone();
            facing.matrix.copy(node.matrixWorld);
            facing.matrixAutoUpdate = false;
            westWall.add(facing);
          }
        });
        if (disposed) return;
        texture.mapping = THREE.EquirectangularReflectionMapping;
        texture.colorSpace = THREE.SRGBColorSpace;
        walkSky = texture;
        el.dataset.outlookBytesEstimate = String(Math.round(texture.image.width * texture.image.height * 16 / 3));
        el.dataset.walkSky = "ready";
        shell = result.scene;
        if (bridge) bridge.shell = shell;
        disposeTree(shell);
        scene.add(shell);
        el.dataset.shellBytes = String(bytes.byteLength);
        updateShell();
        setWalkState("ready");
        trip.current?.onShell?.(true);
      } catch {
        if (!disposed) { setWalkState("failed"); trip.current?.onShell?.(false); }
      }
    };
    delete el.dataset.shellBytes;
    delete el.dataset.walkSky;
    let previousSelection = "";
    let benchmarkStart = 0,
      benchmarkLast = 0;
    let sampleStart = 0;
    let sampleDurationMs = 0;
    let frameTimes: number[] = [];
    const benchmarkOrigin = new THREE.Vector3();
    // OrbitControls rotates around the point in front of us. For a walk
    // preserve the viewing direction but put the pivot at the visitor's eyes.
    const eye = new THREE.Vector3();
    let turning = false;
    controls.addEventListener("start", () => {
      poseStart = -1;
      turning = walking();
      eye.copy(camera.position);
    });
    controls.addEventListener("change", () => {
      if (!turning || !walking()) return;
      controls.target.sub(camera.position).add(eye);
      camera.position.copy(eye);
    });
    controls.addEventListener("end", () => { turning = false; });
    // Sample the current result, including any unfinished fade, when switching
    // presets. The field and physical lights fade together in linear space.
    const lighting = () => ({
      source: sun.position.clone(), tint: sun.color.clone(), sky: sky.color.clone(),
      sun: sun.intensity, rim: rim.intensity, fill: sky.intensity, env: scene.environmentIntensity,
      exposure: renderer.toneMappingExposure, power: lampPower.value,
      bulb: practicals[0]?.intensity ?? 0, backdrop: scene.backgroundIntensity,
      studio: studioColor instanceof THREE.Color ? studioColor.clone() : null,
    });
    let fade: {start:number; from:ReturnType<typeof lighting>; to:ReturnType<typeof lighting>} | undefined;
    let appliedLight: SolarPeriod | undefined;
    let renderedAt=0,slowFrames=0;
    const tick = () => {
      if (disposed) return;
      frame = requestAnimationFrame(tick);
      const now = performance.now();
      if (interior && (pose.current.view === "walk" || (study && !layer?.inert)) && !requestedShell && el.dataset.loaded === "true")
        void loadShell();
      if (appliedLight !== daylight.current) {
        const from = study && interior && appliedLight && !layer?.inert &&
          !reducedMotion.matches && !el.closest('[data-motion="reduced"]') ? lighting() : null;
        appliedLight = daylight.current;
        const light = solarPresets[appliedLight];
        sun.position.fromArray(light.direction);
        if (interior && appliedLight === "midday") sun.position.set(-2, 13, 8);
        else if (interior) sun.position.multiplyScalar(0.29).add(target);
        for (const lamp of practicals) lamp.intensity = appliedLight === "midday" ? 0 : appliedLight === "evening" ? 6.5 : 3.6;
        sun.color.setHex(light.color);
        sun.intensity = light.strength;
        sky.color.setHex(light.sky);
        sky.intensity = (interior ? 0.58 : 0.28) * light.fill;
        rim.intensity = 0.78 * light.fill;
        scene.environmentIntensity = (interior ? 0.86 : 0.62) * light.fill;
        if (skybox) {
          skybox.material.color.setScalar(light.fill * 0.8);
          if (inShowroom && !trip.current?.cinema) scene.backgroundIntensity = light.fill * 0.52;
        }
        if(interior&&trip.current?.cinema){
          // Bounce from the balcony and cool fill into the deep bedrooms.
          sky.intensity+=.22;rim.intensity+=.18;
          scene.environmentIntensity+=.16;
        }
        if (study && interior) {
          lampPower.value = appliedLight==="evening" ? 1 : appliedLight==="golden" ? .42 : .035;
          for (const diffuser of roomDiffusers) diffuser.emissiveIntensity = 3.8*lampPower.value;
          // Let the balcony cast oblique sunlight onto the oak and sofa.
          if (appliedLight === "golden") {
            sun.position.set(-6.4,4.2,13.8).add(target);
            sun.intensity=3.5;
          }
          if (appliedLight === "midday") sun.position.set(4,9,12).add(target);
          if (lightJoinery.value && practicals.length) {
            practicals[0].position.set(2.45, 1.93, 6.96);
          }
          rim.intensity*=.45;
          for (const lamp of practicals) lamp.intensity *= .45;
        }
        if(horizon){
          lampPower.value = appliedLight === "evening" ? 1 : appliedLight === "golden" ? .22 : 0;
          for (const diffuser of diffusers) diffuser.emissiveIntensity = lampPower.value * 5;
          horizon.set(appliedLight);
          delete el.dataset.skyProbe;
          void loadHorizon(appliedLight);
          sky.intensity+=.42*light.fill;scene.environmentIntensity+=.42*light.fill;
          rim.intensity+=.32;
        }
        renderer.toneMappingExposure =
      interior && inShowroom && !trip.current?.cinema
        ? paletteSettings[paletteRef.current].exposure
        : light.exposure;
        renderer.shadowMap.needsUpdate = true;
        if (interior && trip.current?.cinema && studioColor instanceof THREE.Color) {
          studioColor.set(appliedLight === "midday" ? 0xe8e6e1 : appliedLight === "golden" ? 0x282840 : 0x151831);
        }
        updateShell();
        fade = from ? {start:now,from,to:lighting()} : undefined;
        el.dataset.daylight = appliedLight;
        dirty = true;
      }
      if (fade) {
        const {from, to, start} = fade;
        const t = reducedMotion.matches || layer?.inert || el.closest('[data-motion="reduced"]')
          ? 1 : THREE.MathUtils.smootherstep(now - start,0,580);
        const mix = (a:number,b:number)=>THREE.MathUtils.lerp(a,b,t);
        // Fade out direct sunlight before changing hemispheres at dusk.
        if (from.source.z*to.source.z < 0) {
          sun.position.copy(t < .5 ? from.source : to.source);
          sun.intensity = t < .5 ? from.sun*(1-2*t) : to.sun*(2*t-1);
        } else {
          sun.position.lerpVectors(from.source,to.source,t);
          sun.intensity = mix(from.sun,to.sun);
        }
        sun.color.lerpColors(from.tint,to.tint,t);
        rim.intensity = mix(from.rim,to.rim);
        sky.color.lerpColors(from.sky,to.sky,t);
        sky.intensity = mix(from.fill,to.fill);
        scene.environmentIntensity = mix(from.env,to.env);
        renderer.toneMappingExposure = mix(from.exposure,to.exposure);
        lampPower.value = mix(from.power,to.power);
        for (const bulb of practicals) bulb.intensity = mix(from.bulb,to.bulb);
        for (const diffuser of roomDiffusers) diffuser.emissiveIntensity = 3.8*lampPower.value;
        if (studioColor instanceof THREE.Color && from.studio && to.studio)
          studioColor.lerpColors(from.studio,to.studio,t);
        scene.backgroundIntensity = mix(from.backdrop,to.backdrop);
        renderer.shadowMap.needsUpdate = true;
        el.dataset.sunBlend = String(t);
        if (t===1) fade=undefined;
        dirty = true;
      }
      if(!interior&&trip.current?.cinema){
        const {floor,tower,entering}=trip.current;
        const prefix=floor&&!selection.current&&!entering?(tower||"")+floor.padStart(2,"0"):"";
        const key=prefix+":"+pickers.length;
        if(activeBand!==key){
          activeBand=key;
          for(const mesh of pickers){
            const id=mesh.userData.id as string;
            const show=!!prefix&&(tower?id:id.slice(1)).startsWith(prefix);
            let outline=outlines.get(id);
            if(!outline&&show){
              outline=new THREE.Box3Helper(new THREE.Box3().setFromObject(mesh),0xffdf94);
              scene.add(outline);outlines.set(id,outline);
              geometries.add(outline.geometry);materials.add(outline.material as THREE.Material);
            }
            if(outline)outline.visible=show;
          }
          dirty=true;
        }
      }
      const focused = ["floor", "tower", "facade", "room", "walk"].includes(pose.current.view);
      const nextPose = pose.current.view + pose.current.reset + (interior ? "" : (trip.current?.tower??"") + (trip.current?.floor??"")) + (focused ? selection.current + pickers.length : "");
      const memoryKey = pose.current.view + ":" + (focused ? selection.current : "");
      const journey = trip.current;
      if (journey && el.dataset.loaded && firstLoadedFrame && pickers.length) {
        firstLoadedFrame = false;
        const last = journey.memory[sceneName];
        if (last?.key === memoryKey && !journey.portal) {
          camera.position.copy(last.eye);
          controls.target.copy(last.aim);
          controls.update();
          appliedPose = nextPose;
          poseStart = -1;
        } else if (interior && !journey.cinema && !last && journey.memory.Stillwater && pose.current.view === "perspective") {
          camera.position.copy(target).add(new THREE.Vector3(2.4, 18, 3.5));
          controls.target.copy(target);
          controls.update();
          appliedPose = "";
        }
        dirty = true;
      }
      // Compile the apartment materials against the tower lights only after
      // selection. Keep the actual model on its own scene graph until entry.
      if (horizon && upper && el.dataset.firstFrameMs && !warmed.has(upper) &&
          selection.current === "A0302" && !flight && !document.hidden && !gl.isContextLost()) {
        warmed.add(upper);
        void renderer.compileAsync(upper, camera, scene).catch(() => {});
      }
      const pendingModel = bridge?.model;
      if (council && !interior && upper && el.dataset.firstFrameMs && pendingModel && !journey?.entering &&
          !flight && !document.hidden && !warmed.has(pendingModel) &&
          selection.current === "A0302" && !reducedMotion.matches && !gl.isContextLost()) {
        warmed.add(pendingModel);
        // The two renderers have distinct texture storage. Queue the maps
        // while studying the selected bay, without drawing a hidden flight.
        pendingModel.traverse(object => {
          if (!(object instanceof THREE.Mesh)) return;
          const list = Array.isArray(object.material) ? object.material : [object.material];
          for (const mat of list) {
            for (const asset of Object.values(mat)) {
              if (asset instanceof THREE.Texture) renderer.initTexture(asset);
            }
          }
        });
        void renderer.compileAsync(pendingModel, camera, scene).catch(() => {
          // The first real draw still compiles on demand.
        });
      }
      if (journey?.entering && !journey.returning && !interior && !awaitingArrival && !flight) {
        const bay = pickers.find(p => p.userData.id === "A0302");
        // SwiftShader cannot draw the separated upper floors. Its fallback
        // orbit submits the complete tower repeatedly without revealing the bay.
        // Present the already-rendered interactive GLB as soon as it is ready.
        if (!bay || (study && softwareAuto) || !el.dataset.loaded || (reducedMotion.matches || el.closest('[data-motion="reduced"]') !== null)) {
          awaitingArrival = true;
          journey.arrive();
        } else {
          poseStart = -1;
          throughGlass = !!(journey.portal && bridge?.project && !software);
          if (journey.portal && !throughGlass) {
            awaitingArrival=true;
            journey.arrive();
            return;
          }
          if (upper && bridge?.model) {
            // The apartment keeps its native metres, axes, UVs and material maps.
            // Place the balcony at the selected bay, flush with its glazing.
            inset = bridge.model.clone();
            inset.position.set(bay.position.x - 5.12, bay.position.y - 1.42, bay.position.z - 10.44);
            if (throughGlass && bridge.shell) {
              const enclosure = bridge.shell.clone();
              enclosure.visible = true;
              bayShell = enclosure;
              inset.add(enclosure);
              openBay.value = true;
            }
            scene.add(inset);
            renderer.shadowMap.needsUpdate = true;
          }
          elapsedFlight = 0;
          lastMove = now;
          flight = throughGlass ? glazingApproach(camera, controls, bay.position, now, bridge!.project!)
            : sectionFlight(camera, controls, bay.position, section, now, inset ? upper : undefined, horizon ? 850 : 1480);
          if (inset && upper && !gl.isContextLost()) {
            flight.animate(flight.start);
            renderer.render(scene, camera);
            preparation = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0) ?? undefined;
            gl.flush();
            lastMove=now;
          }
        }
      }
      if (journey?.returning && !interior && !reverseStart) {
        // Rewind the same world-space path. Keep the apartment resident until
        // the original tower has closed, so the balcony never flashes empty.
        // A walk can finish in any room. Rejoin at the cutaway pose instead
        // of replaying a path backwards through the sofa and closed doors.
        if (throughGlass && flight && inset && upper && bayShell && !reducedMotion.matches) {
          flight.cancel();
          inset.remove(bayShell);
          bayShell = undefined;
          openBay.value = false;
          throughGlass = false;
          const bay = inset.position.clone().add(new THREE.Vector3(5.12, 1.42, 10.44));
          flight = sectionFlight(camera, controls, bay, section, now, upper, 1160);
          renderer.shadowMap.needsUpdate = true;
        }
        if (flight && !throughGlass && !reducedMotion.matches) reverseStart = now;
        else {
          awaitingArrival = false;
          journey.returned?.();
        }
      }
      if (flight && reverseStart) {
        const progress = Math.min(1, (now - reverseStart) / 1160);
        el.dataset.returnProgress = String(progress);
        const t = (1 - progress) * flight.duration;
        flight.animate(flight.start + t);
        if (inset) revealApartment(t*1480/flight.duration);
        if (upper) el.dataset.lift = upper.position.y.toFixed(2);
        if (progress === 1) journey?.returned?.();
        dirty = true;
      }
      if(!journey?.entering&&!flight)awaitingArrival=false;
      if (!journey?.entering && flight) {
        finishPreparation();
        flight.cancel();
        throughGlass = false;
        openBay.value = false;
        revealApartment(0);
        if (inset) { scene.remove(inset); renderer.shadowMap.needsUpdate = true; }
        inset = undefined;
        bayShell = undefined;
        reverseStart = 0;
        delete el.dataset.returnProgress;
        delete el.dataset.inset;
        delete el.dataset.section;
        delete el.dataset.lift;delete el.dataset.progress;
        flight = undefined;
        awaitingArrival = false;
        dirty = true;
      }
      if(preparation){
        if(gl.clientWaitSync(preparation,0,0)===gl.TIMEOUT_EXPIRED)return;
        finishPreparation();
        lastMove=now;
      }
      if (flight && !awaitingArrival && !reverseStart) {
        if (inset || throughGlass) {
          if (!document.hidden) elapsedFlight += Math.min(42, now - (lastMove || now));
          if (inset && !throughGlass) revealApartment(elapsedFlight*1480/flight.duration);
          el.dataset.progress=String(Math.min(1,elapsedFlight/flight.duration));
        }
        awaitingArrival = flight.animate(inset || throughGlass ? flight.start + elapsedFlight : now);
        el.dataset.section = section.constant.toFixed(2);
        if (upper && inset) {
          el.dataset.lift = upper.position.y.toFixed(2);
          el.dataset.inset = "A0302";
          if (facadeLocator) facadeLocator.visible = false;
        }
        dirty = true;
      }
      if (!flight && nextPose !== appliedPose) {
        compose();
        if(interior && journey?.cinema){
          if((pose.current.view==="room" || pose.current.view==="walk")&&!savedOverview) savedOverview={key:appliedPose,eye:camera.position.clone(),aim:controls.target.clone()};
          else if(pose.current.view!=="room"&&pose.current.view!=="walk"&&savedOverview){
            cameraGoal.copy(savedOverview.eye);targetGoal.copy(savedOverview.aim);savedOverview=undefined;
          }
        }
        initialCamera.copy(camera.position);
        initialTarget.copy(controls.target);
        fromOrbit.setFromVector3(camera.position.clone().sub(initialTarget));
        toOrbit.setFromVector3(cameraGoal.clone().sub(targetGoal));
        const delta = toOrbit.theta - fromOrbit.theta;
        orbitDelta = Math.atan2(Math.sin(delta), Math.cos(delta));
        // Keep an instantaneous station switch for disconnected rooms and reduced motion.
        if (pose.current.view === "walk" || appliedPose.startsWith("walk")) {
          pedestrian.cancel();
          const tracking = appliedPose.startsWith("walk") && pose.current.view === "walk" &&
            !reducedMotion.matches && !el.closest('[data-motion="reduced"]') &&
            pedestrian.moveTo(cameraGoal,targetGoal);
          if (!tracking) {
            camera.position.copy(cameraGoal);
            controls.target.copy(targetGoal);
          }
          if (study && pose.current.view === "walk" && !layer?.inert) {
            renderer.domElement.focus({preventScroll:true});
          }
          controls.update();
          poseStart = -1;
          dirty = true;
        } else {
          poseStart = now;
        }
        updateShell();
        appliedPose = nextPose;
      }
      if (poseStart >= 0) {
        const duration = 420 + Math.abs(orbitDelta) * 240;
        const fraction = ((study && softwareAuto && !notified) || reducedMotion.matches || el.closest('[data-motion="reduced"]') !== null)
          ? 1
          : Math.min(1, (now - poseStart) / duration);
        const t = 1 - (1 - fraction) ** 3;
        controls.target.lerpVectors(initialTarget, targetGoal, t);
        // A straight line from front to rear would cut through both façades.
        camera.position.setFromSphericalCoords(
          THREE.MathUtils.lerp(fromOrbit.radius, toOrbit.radius, t),
          THREE.MathUtils.lerp(fromOrbit.phi, toOrbit.phi, t),
          fromOrbit.theta + orbitDelta * t,
        ).add(controls.target);
        controls.update();
        dirty = true;
        if (fraction === 1){poseStart = -1;if(pose.current.view==="room")journey?.onFocus?.()}
      }
      lastMove = now;
      if (benchmarkRequest.current && el.dataset.loaded === "true") {
        benchmarkRequest.current = false;
        benchmarkStart = now;
        benchmarkLast = 0;
        sampleStart = 0;
        sampleDurationMs = benchmarkDuration.current * 1000;
        frameTimes = [];
        benchmarkOrigin.copy(camera.position).sub(controls.target);
        controls.enabled = false;
        setBenchmarkResult(`Đang đo ${benchmarkDuration.current} giây xoay…`);
      }
      if (benchmarkStart) {
        const elapsed = now - benchmarkStart;
        if (elapsed >= 1000) {
          if (!sampleStart) sampleStart = now;
          if (benchmarkLast) frameTimes.push(now - benchmarkLast);
          benchmarkLast = now;
        }
        camera.position
          .copy(benchmarkOrigin)
          .applyAxisAngle(new THREE.Vector3(0, 1, 0), (elapsed / 1000) * 0.17)
          .add(controls.target);
        camera.lookAt(controls.target);
        dirty = true;
        if (
          sampleStart &&
          now - sampleStart >= sampleDurationMs &&
          frameTimes.length
        ) {
          const sorted = [...frameTimes].sort((a, b) => a - b);
          const duration = frameTimes.reduce((a, b) => a + b, 0);
          const gl = renderer.getContext(),
            debug = gl.getExtension("WEBGL_debug_renderer_info");
          const measurement = {
            framebufferProfile: JSON.parse(el.dataset.frameProfile || "null"),
            drawingBuffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
            durationMs: duration,
            frames: frameTimes.length,
            fps: (frameTimes.length / duration) * 1000,
            p50FrameMs: sorted[Math.floor(sorted.length * 0.5)],
            p99FrameMs:
              sorted[
                Math.min(sorted.length - 1, Math.floor(sorted.length * 0.99))
              ],
            gpuTextures: renderer.info.memory.textures,
            gpuGeometries: renderer.info.memory.geometries,
            modelBytes: Number(el.dataset.assetBytes),
            decodeMs: Number(el.dataset.decodeMs),
            p95FrameMs:
              sorted[
                Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))
              ],
            renderer: debug
              ? String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
              : "Unavailable",
            width: el.clientWidth,
            height: el.clientHeight,
            dpr: renderer.getPixelRatio(),
            loadMs: Number(el.dataset.loadMs),
            firstFrameMs: Number(el.dataset.firstFrameMs),
            drawCalls: renderer.info.render.calls,
            triangles: renderer.info.render.triangles,
            textureBytesEstimate: Number(el.dataset.textureBytesEstimate),
            userAgent: navigator.userAgent,
          };
          el.dataset.benchmark = JSON.stringify(measurement);
          setBenchmarkResult(
            `${measurement.fps.toFixed(1)} FPS · p95 ${measurement.p95FrameMs.toFixed(1)} ms · ${measurement.frames} khung hình đo`,
          );
          benchmarkStart = 0;
          controls.enabled = true;
          camera.position.copy(benchmarkOrigin).add(controls.target);
          controls.update();
        }
      }
      if (
        previousSelection !== (horizon && hovered && !flight ? hovered : selection.current) ||
        (!inset && !marker.visible && selection.current && pickers.length)
      ) {
        previousSelection = horizon && hovered && !flight ? hovered : selection.current;
        const mesh = pickers.find((p) => p.userData.id === previousSelection);
        marker.visible = Boolean(mesh);
        if (facadeLocator) facadeLocator.visible = Boolean(mesh);
        if (mesh) {
          marker.box.setFromObject(mesh);
          marker.updateMatrixWorld(true);
          if (facadeLocator) {
            marker.box.getCenter(facadeLocator.position);
            marker.box.getSize(facadeLocator.scale);
          }
        }
        dirty = true;
      }
      if (interior && layer && !layer.inert && (layer.style.opacity || (trip.current?.portal && !el.dataset.entered))) {
        el.dataset.entered = "true";
        layer.style.removeProperty("opacity");
        if (walking()) renderer.domElement.focus({ preventScroll:true });
      }
      if (interior && westWall.children.length) {
        const visible = pose.current.view !== "walk" && camera.position.x > .1;
        if (westWall.visible !== visible) {
          westWall.visible = visible;
          for (const mesh of wallDetails) mesh.visible = visible || pose.current.view === "walk";
          renderer.shadowMap.needsUpdate = true;
          dirty = true;
        }
      }
      pedestrian.tick(now);
      if (turning) eye.copy(camera.position);
      if (!dirty || document.hidden) return;
      if (council&&trip.current?.cinema&&!quality&&el.dataset.loaded){
        const gap=now-renderedAt;
        renderedAt=now;
        slowFrames=gap>34&&gap<220?slowFrames+1:0;
        if(slowFrames>=12&&renderer.getPixelRatio()>.8){
          renderer.setPixelRatio(Math.max(.8,renderer.getPixelRatio()-.25));
          el.dataset.dpr=String(renderer.getPixelRatio());
          slowFrames=0;
        }
      }
      if (inset || throughGlass) {
        marker.visible = false;
        if (facadeLocator) facadeLocator.visible = false;
      }
      updateVanity();
      if (interior && study) el.dataset.reflecting=String(!!vanity?.visible);
      dirty = false;
      if (
        el.dataset.loaded === "true" &&
        diagnostics &&
        !el.dataset.frameProfile &&
        el.dataset.firstFrameMs
      ) {
        const sample = profileFrame(
          renderer.getContext() as WebGL2RenderingContext,
          () => renderer.render(scene, camera),
        );
        el.dataset.frameProfile = JSON.stringify(sample);
      } else if (building && motionModel?.shell.children.length &&
                 resolution.moving() && !flight && !inset && !throughGlass &&
                 !benchmarkStart && !renderer.shadowMap.needsUpdate) {
        const hadGarden = garden ? garden.mesh.visible : false;
        const hadContact = contactPlane ? contactPlane.visible : false;
        const hadShadows = renderer.shadowMap.enabled;
        building.visible = false;
        motionModel.shell.visible = true;
        if (garden) garden.mesh.visible = false;
        if (contactPlane) contactPlane.visible = false;
        renderer.shadowMap.enabled = false;
        try {
          renderer.render(scene, camera);
        } finally {
          renderer.shadowMap.enabled = hadShadows;
          if (contactPlane) contactPlane.visible = hadContact;
          if (garden) garden.mesh.visible = hadGarden;
          motionModel.shell.visible = false;
          building.visible = true;
        }
      } else {
        renderer.render(scene, camera);
      }
      if (journey && el.dataset.loaded) {
        positionPins();
        if (!notified) {
          notified = true;
          journey.onReady?.();
        }
        if (!flight && !firstLoadedFrame) {
          journey.memory[sceneName] = {
            key: memoryKey,
            eye: camera.position.clone(),
            aim: controls.target.clone(),
          };
        }
        if (flight && awaitingArrival && journey.entering && !journey.returning) journey.arrive();
        el.dataset.gpuTextures=String(renderer.info.memory.textures);
      }
      if (el.dataset.loaded === "true" && !el.dataset.firstFrameMs)
        el.dataset.firstFrameMs = String(Math.round(performance.now() - start));
      el.dataset.fov=String(camera.fov);
      el.dataset.target=controls.target.toArray().join(",");
      el.dataset.selection = previousSelection;
      el.dataset.drawCalls = String(renderer.info.render.calls);
      el.dataset.triangles = String(renderer.info.render.triangles);
      el.dataset.frames = String(Number(el.dataset.frames || 0) + 1);
      el.dataset.camera = camera.position
        .toArray()
        .map((v) => v.toFixed(2))
        .join(",");
      if (diagnostics) setMetrics(
        `${renderer.info.render.triangles.toLocaleString("vi-VN")} tam giác/khung (các lượt render) · ${renderer.info.render.calls} draw calls`,
      );
    };
    tick();
    return () => {
      disposed = true;
      finishPreparation();
      if (interior && bridge) {
        delete bridge.model;
        delete bridge.project;
        delete bridge.shell;
      }
      abort.abort();
      fieldAbort.abort();
      window.clearTimeout(fieldTimeout);
      cancelAnimationFrame(frame);
      resize.disconnect();
      resolution.dispose();
      motionModel?.dispose();
      renderer.domElement.removeEventListener("keydown", orbitKey);
      request?.abort();
      stride.current = () => {};
      vanity?.geometry.dispose();
      vanity?.dispose();
      pedestrian.dispose();
      garden?.dispose();
      controls.dispose();
      renderer.domElement.removeEventListener("pointerdown", press);
      renderer.domElement.removeEventListener("pointerup", release);
      renderer.domElement.removeEventListener("pointermove", trackTap);
      renderer.domElement.removeEventListener("pointermove", hover);
      renderer.domElement.removeEventListener("pointerleave", clearHover);
      renderer.domElement.removeEventListener("pointercancel", cancelTap);
      renderer.domElement.removeEventListener("webglcontextlost", lost);
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((texture) => {
        texture.dispose();
        if (
          typeof ImageBitmap !== "undefined" &&
          texture.image instanceof ImageBitmap
        )
          texture.image.close();
      });
      contactTarget?.dispose();
      env?.dispose();
      pmrem.dispose();
      sun.shadow.map?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [sceneName, attempt, quality, diagnostics, landscape, onFallback, inShowroom]);
  useEffect(() => {
    applyPaletteRef.current(palette);
  }, [palette]);
  const walkPending = view === "walk" && walkState !== "ready";
  const walkFailed = walkPending && walkState === "failed";
  return (
    <div className="flagship-model-shell">
      <div ref={host} className="flagship-model" data-testid="flagship-model" />
      {journey && <div className="flagship-anchors" ref={overlay}>
        {sceneName === "A0302" ? registeredLayout().rooms.map((room,i) =>
          <button key={room.id} data-anchor={room.id} data-order={String(i+1).padStart(2,"0")}
            aria-label={`${!journey.cinema && selected === room.id ? "Vào" : "Xem trước"} ${room.name} từ mô hình`}
            aria-pressed={selected === room.id}
            onClick={() => journey.cinema || selected === room.id ? journey.tour(room.id) : onSelect(room.id)}>
            <span className="flagship-pin-preview">
              <span style={{ backgroundImage: council && journey.cinema
                ? `url("/spatial-flagships/atelier-51/room-${room.id}.webp")`
                : `url("/spatial-flagships/tour/A0302-${room.id}.webp")` }} />
              {room.name} · {room.area} m²
              <small>{journey.cinema ? "Xem chi tiết" : selected === room.id ? "Mở tour 360° ↗" : "Chọn phòng"}</small>
            </span>
          </button>
        ) : <span data-anchor="bay" aria-hidden="true" />}
        {!status && !journey.entering && view !== "walk" && <div className="flagship-zoom">
          <button aria-label="Phóng to mô hình" onClick={() => zoom.current(0.83)}>+</button>
          <button aria-label="Thu nhỏ mô hình" onClick={() => zoom.current(1.2)}>−</button>
        </div>}
      </div>}
      {council && journey?.cinema && view === "walk" && !walkPending && !status && (
        <div className="walk-pad">
          <button aria-label="Lùi một bước" onClick={() => stride.current(-1)}>↓</button>
          <button aria-label="Tiến một bước" onClick={() => stride.current(1)}>↑</button>
        </div>
      )}
      {(status || walkPending) && (
        <div className="flagship-loading" role="status"
          data-preview={journey && status && !failure && !walkPending ? sceneName : undefined}>
          <span>{status || (walkFailed
            ? "Chưa tải được không gian trong phòng. Bạn có thể thử lại hoặc chuyển sang Toàn căn."
            : "Đang mở không gian trong phòng…")}</span>
          {(failure || walkFailed) && (
            <button
              onClick={() => {
                setFailure(false);
                setStatus("Đang mở lại mô hình…");
                setAttempt((n) => n + 1);
              }}
            >
              Thử lại
            </button>
          )}
        </div>
      )}
      <p className="flagship-model-caption">
        {view === "walk" ? "Kéo để quan sát từ điểm đứng" : "Kéo hoặc dùng phím mũi tên để xoay · Chụm, cuộn hoặc nhấn + / − để thu phóng"} {diagnostics && <span>{metrics}</span>}
      </p>
      {diagnostics && !status && (
        <div className="flagship-benchmark">
          <select
            aria-label="Thời lượng đo"
            value={measurementSeconds}
            onChange={(e) => setMeasurementSeconds(Number(e.target.value))}
          >
            <option value={5}>5 giây</option>
            <option value={30}>30 giây</option>
            <option value={60}>60 giây</option>
          </select>
          <button
            onClick={() => {
              benchmarkRequest.current = true;
            }}
          >
            Đo hiệu năng xoay
          </button>
          <output aria-live="polite">{benchmarkResult}</output>
        </div>
      )}
    </div>
  );
}
