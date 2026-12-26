"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useDemo } from "@/services/store";
import { Badge } from "@/components/ui";
import { compactMoney } from "@/domain/format";
import {interactive,readVisit,showroom} from "./visit";
import { registeredLayout } from "./residence-layout";
import { ResidencePlan } from "./residence-plan";
import "./flagship-review.css";
import "./flagship-atelier.css";
import type { ShowroomJourney } from "./flagship-flight";
import { cameraLabels, solarPresets, type SolarPeriod, type CameraPreset } from "./solar-presets";

const Cinema = dynamic(() => import("./residence-cinema"), { ssr: false,
  loading: () => <div role="status">Đang mở The Stillwater…</div> });
const Model = dynamic(() => import("./flagship-canvas"), {
  ssr: false,
  loading: () => (
    <div className="flagship-model-shell">
      <p role="status" className="flagship-loading">Đang mở trình xem 3D…</p>
    </div>
  ),
});
const Panorama = dynamic(() => import("./panorama-canvas"), { ssr: false });
const photographs = {
  Stillwater: [
    ["Stillwater-day", "Ánh sáng ban ngày"],
    ["Stillwater-golden", "Giờ vàng"],
    ["Stillwater-aerial", "Toàn cảnh dự án"],
    ["Stillwater-night", "Ban đêm"],
    ["Stillwater-entrance", "Sảnh đón tháp A"],
    ["Stillwater-landscape", "Vườn nước"],
    ["Stillwater-facade", "Chi tiết mặt đứng"],
    ["Stillwater-showroom", "Sa bàn"],
  ],
  A0302: [
    ["A0302-cutaway-v3", "Dollhouse"],
    ["tour/A0302-living", "Phòng khách"],
    ["tour/A0302-kitchen", "Bếp"],
    ["tour/A0302-dining", "Bàn ăn"],
    ["tour/A0302-bedroom-1", "Phòng ngủ 1"],
    ["tour/A0302-bedroom-2", "Phòng ngủ 2"],
    ["tour/A0302-bath-1", "Phòng tắm 1"],
    ["tour/A0302-bath-2", "Phòng tắm 2"],
    ["tour/A0302-hall", "Sảnh"],
    ["tour/A0302-balcony", "Loggia"],
    ["tour/A0302-joinery", "Chi tiết vật liệu"],
  ],
};
function updateShowroom(values: Record<string, string>, push = false) {
  const url = new URL(window.location.href);
  if(values.unit){url.searchParams.delete("tower");url.searchParams.delete("floor")}
  for (const [key, value] of Object.entries(values)) if(value)url.searchParams.set(key, value);else url.searchParams.delete(key);
  if (url.href === window.location.href) return;
  if (push) window.history.pushState(null, "", url);
  else window.history.replaceState(null, "", url);
}

export default function FlagshipReview({ customer = false }: { customer?: boolean }) {
  return <Suspense fallback={<div style={{ minHeight: "100svh" }} role="status">Đang mở phòng trưng bày…</div>}>
    <ChooseView customer={customer} />
  </Suspense>;
}

function ChooseView({ customer }: { customer: boolean }) {
  const params = useSearchParams();
  const properties=useDemo(s=>s.data.properties);
  const visit=readVisit(params,properties);
  if(customer && interactive){
    if(visit.invalid) return <main id="main" className="public-page container"><h1>Không thể mở lựa chọn này</h1><p>Hãy kiểm tra lại tháp, tầng, căn và phòng trong liên kết.</p><Link href={showroom}>Chọn lại trên sa bàn →</Link></main>;
    // Cinema is fixed over the page. Keep its space in the document
    // so the public footer never flashes underneath during hydration.
    if (params.get("view") === "cinema" || !visit.unit)
      return <div style={{ minHeight: "100svh" }}><Cinema /></div>;
  }
  return <Showroom customer={customer} />;
}

function Showroom({ customer }: { customer: boolean }) {
  const params = useSearchParams();
  const scene = params.get("scene") === "A0302" ? "A0302" : "Stillwater";
  const requestedMode = params.get("view");
  const mode = requestedMode && (["photo", "model"].includes(requestedMode)
    || (scene === "A0302" && ["plan", "tour", "furnished"].includes(requestedMode)))
    ? requestedMode : customer ? "model" : "photo";
  const [reset, setReset] = useState(0);
  const cameraParam = params.get("camera") ?? "";
  const lightParam = params.get("light") ?? "";
  const view: CameraPreset = Object.hasOwn(cameraLabels, cameraParam) ? cameraParam as CameraPreset : "perspective";
  const period: SolarPeriod = Object.hasOwn(solarPresets, lightParam) ? lightParam as SolarPeriod : "midday";
  const interiorCamera = cameraParam === "room" || cameraParam === "walk" || cameraParam === "plate"
    ? cameraParam : "perspective";
  const [showAreas, setShowAreas] = useState(true);
  const onlyAvailable = params.get("available") === "1";
  const [entering, setEntering] = useState(false);
  const [memory] = useState<ShowroomJourney["memory"]>(() => ({}));
  const setView = (camera: CameraPreset | "room" | "walk") => updateShowroom({ camera });
  const [quality, setQuality] = useState<
    "auto" | "light" | "balanced" | "high"
  >("auto");
  const review = !customer && params.get("review") === "1";
  const [error, setError] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  // Returning from controls below a tall panorama can leave only the
  // bottom edge of the new model visible. Don't move unrelated deep links.
  const returning = useRef(false);
  useLayoutEffect(() => {
    if (!returning.current) return;
    returning.current = false;
    const root = panel.current;
    if (!root) return;
    const reveal = () => {
      const stage = root.querySelector(".flagship-model-shell");
      if (!stage) return false;
      if (stage.getBoundingClientRect().top < -12)
        stage.scrollIntoView({ block: "center", behavior: "instant" });
      return true;
    };
    // The canvas module may still be downloading on a direct tour link.
    if (reveal()) return;
    const observer = new MutationObserver(() => {
      if (reveal()) observer.disconnect();
    });
    observer.observe(root, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [mode, scene]);
  const data = useDemo((s) => s.data);
  const inventory = data.properties.filter(p => p.projectId === "stillwater");
  const requested = inventory.find(p => p.id === params.get("unit"))
    ?? inventory.find(p => p.id === "A0302")!;
  const floorUnits = (tower: string, floor: number, vacant: boolean) =>
    inventory.filter(p => p.tower === tower && p.floor === floor && (!vacant || p.availability === "AVAILABLE"));
  const units = floorUnits(requested.tower, requested.floor, onlyAvailable);
  const property = units.find(p => p.id === requested.id) ?? units[0] ?? requested;
  const { id: unit, tower, floor } = property;
  const layout = useMemo(() => registeredLayout(), []);
  const selectedRoom = layout.rooms.find((r) => r.id === params.get("room"))
    ?? layout.rooms.find((r) => r.id === "living")!;
  const room = selectedRoom.id;
  const setRoom = useCallback((room: string) => updateShowroom({ room }), []);
  const chooseUnit = (id: string) => {
    const picked = inventory.find(p => p.id === id);
    if (onlyAvailable && picked?.availability !== "AVAILABLE") return;
    setEntering(false);
    updateShowroom({ unit: id, ...(mode === "model" && view === "perspective" ? { camera: "floor" } : {}) });
  };
  const chooseFloor = (tower: string, floor: number) => {
    setEntering(false);
    const first = floorUnits(tower, floor, onlyAvailable)[0] ?? floorUnits(tower, floor, false)[0];
    if (first) updateShowroom({ unit: first.id, ...(mode === "model" ? { camera: "floor" } : {}) });
  };
  const openTour = (room: string) => updateShowroom({ view: "tour", room }, true);
  const fallback = useCallback(() => {
    setError("Không mở được WebGL. Bạn vẫn có thể xem phối cảnh từng phòng.");
    updateShowroom({ view: "photo" });
  }, []);
  const unitsForReturn = data.properties.find(p=>p.id===params.get("returnUnit") && p.projectId==="stillwater");
  const changeScene = (next: "Stillwater" | "A0302", nextMode = mode === "photo" ? "photo" : "model") => {
    setEntering(false);
    const camera = next === "Stillwater" ? params.get("outside") ?? "perspective" : "perspective";
    updateShowroom({ camera, scene: next, view: nextMode, photo: "0", ...(next==="A0302"?{unit:"A0302",returnUnit:unit}:{room:"",unit:unitsForReturn?.id??unit,returnUnit:""}),
      ...(scene === "Stillwater" ? { outside: view } : {}) }, true);
    setError("");
  };
  const approach = entering && scene === "Stillwater" && unit === "A0302" && mode === "model";
  const shots = photographs[scene];
  const requestedPhoto = Number(params.get("photo"));
  const photo = Number.isInteger(requestedPhoto) && requestedPhoto >= 0 && requestedPhoto < shots.length ? requestedPhoto : 0;
  return (
    <main id="main" className={customer ? "flagship-review customer-showroom" : "flagship-review"}>
      <header className="flagship-intro">
        <div>
          <p className="eyebrow">ARVESSA / SPATIAL ATELIER</p>
          <h1>{customer ? "Phòng trưng bày" : "Kiến trúc, gần hơn."}</h1>
          {!customer && <p>Architecture · Vision · Experience</p>}
        </div>
        {review && <p className="flagship-review-status">
          Bản thử nghiệm mỹ thuật <span>Chờ nghiệm thu hai cảnh flagship</span>
        </p>}
        {customer && <Link className="cinema-launch" href={showroom+"&unit="+unit}>Khám phá {unit} ↗</Link>}
      </header>
      <nav className="flagship-scene-tabs" aria-label="Chọn cảnh flagship">
        <button
          aria-pressed={scene === "Stillwater"}
          onClick={() => scene !== "Stillwater" && changeScene("Stillwater")}
        >
          <small>01 / EXTERIOR</small>The Stillwater
        </button>
        <button
          aria-pressed={scene === "A0302"}
          onClick={() => scene !== "A0302" && changeScene("A0302")}
        >
          <small>02 / CĂN MẪU</small>Residence A0302
        </button>
      </nav>
      {scene==="A0302" && unitsForReturn && unitsForReturn.id!=="A0302" && <p className="sample-context">Bạn đang xem căn mẫu A0302. <button onClick={()=>changeScene("Stillwater")}>Trở lại căn {unitsForReturn.id} →</button></p>}
      <div className="flagship-workspace" data-mode={mode} data-review={review} ref={panel}>
        <div className="flagship-stage">
          {approach && <div className="flagship-approach" role="status">
            Tháp A · Tầng 03 · A0302
            <button onClick={() => setEntering(false)}>Hủy</button>
            <button onClick={() => changeScene("A0302", "model")}>Bỏ qua</button>
          </div>}
          <div
            className="flagship-toolbar"
            role="group"
            aria-label="Chế độ duyệt flagship"
          >
            {[
              ["photo", review ? "Ảnh Cycles" : "Phối cảnh"],
              ["model", "Mô hình 3D"],
              ...(scene === "A0302"
                ? [
                    ["plan", "Mặt bằng"],
                    ["furnished", "Bố trí nội thất"],
                    ["tour", "Tour căn hộ 360°"],
                  ]
                : []),
            ].map(([id, title]) => (
              <button
                key={id}
                aria-pressed={mode === id}
                onClick={() => {
                  setEntering(false);
                  updateShowroom({ view: id });
                  setError("");
                }}
              >
                {title}
              </button>
            ))}
            <button
              aria-label="Toàn màn hình"
              onClick={() => {
                if (document.fullscreenElement) void document.exitFullscreen();
                else
                  void panel.current
                    ?.requestFullscreen?.()
                    .catch(() =>
                      setError(
                        "Trình duyệt không hỗ trợ toàn màn hình tại đây.",
                      ),
                    );
              }}
            >
              ⛶
            </button>
          </div>
          {mode === "photo" && (
            <div className="flagship-photograph">
              <Image
                key={shots[photo][0]}
                src={`/spatial-flagships/${shots[photo][0]}.webp`}
                alt={`${scene} — ${shots[photo][1]}, render từ cảnh Blender`}
                fill
                sizes="(max-width: 800px) 100vw, 75vw"
                priority={photo === 0}
                unoptimized
              />
              <span>{shots[photo][1]}</span>
            </div>
          )}
          {mode === "model" && (
            <Model
              key={`${scene}-${quality}`}
              landscape={customer && scene === "Stillwater" && params.get("setting") !== "atelier"}
              diagnostics={review}
              sceneName={scene}
              journey={{
                memory,
                entering: approach,
                arrive: () => changeScene("A0302", "model"),
                tour: openTour,
              }}
              selected={scene === "Stillwater" ? (units.length ? unit : "") : room}
              onSelect={scene === "Stillwater" ? chooseUnit : setRoom}
              reset={reset}
              period={period}
              view={scene === "A0302" ? interiorCamera : view}
              quality={quality === "auto" ? undefined : quality}
            />
          )}
          {mode === "furnished" && (
            <div className="furnished-sheet">
              <Image src="/spatial-flagships/A0302-furnished.webp" width={1440} height={1440}
                alt="Mặt bằng có nội thất A0302 nhìn thẳng từ trên xuống" unoptimized />
              {layout.rooms.map(r => {
                // Orthographic Blender camera centred on the apartment, spanning 11.8 m.
                const scale = Math.sqrt(layout.area / (layout.width * layout.depth));
                const left = 50 + ((r.x + r.w / 2) * scale - 5.13) * 100 / 11.8;
                const top = 50 + ((r.z + r.d / 2) * scale - 5.22) * 100 / 11.8;
                return <button key={r.id} aria-label={r.name} aria-pressed={room === r.id}
                  style={{left: left + "%", top: top + "%"}} onClick={() => setRoom(r.id)}>
                  {showAreas ? r.area + " m²" : "•"}
                </button>;
              })}
            </div>
          )}
          {mode === "plan" && (
            <div className="flagship-plan">
              <ResidencePlan
                layout={layout}
                registered
                selected={room}
                onSelect={setRoom}
              />
            </div>
          )}
          {mode === "tour" && (
            <div className="flagship-tour">
              <Panorama
                layout={layout}
                room={room}
                onRoom={setRoom}
                onFallback={fallback}
                reset={reset}
                apartmentTour
              />
              <span>360° / CYCLES · {selectedRoom.name} · A0302</span>
            </div>
          )}
          {error && <p role="alert">{error}</p>}
          <div className="flagship-view-controls">
            {scene === "A0302" && <button className="flagship-back"
              onClick={() => {
                returning.current = true;
                if (mode === "tour") updateShowroom({ view: "model" });
                else changeScene("Stillwater", "model");
              }}>
              {mode === "tour" ? "← Về mô hình căn" : "← Về sa bàn"}
            </button>}
            {customer && mode === "model" && scene === "Stillwater" && <label>Bối cảnh
              <select value={params.get("setting") === "atelier" ? "atelier" : "site"}
                onChange={event => updateShowroom({ setting: event.target.value })}>
                <option value="site">Cảnh quan</option>
                <option value="atelier">Sa bàn</option>
              </select>
            </label>}
            {mode === "model" && scene === "A0302" && <label>Điểm nhìn
              <select value={interiorCamera} onChange={event => setView(event.target.value as typeof interiorCamera)}>
                <option value="perspective">Toàn căn</option>
                <option value="plate">Góc phối cảnh</option>
                <option value="room">Cận phòng</option>
                <option value="walk">Trong phòng</option>
              </select>
            </label>}
            {mode === "model" && <label>Ánh sáng
              <select value={period} onChange={e => updateShowroom({ light: e.target.value })}>
                {Object.entries(solarPresets).map(([id, light]) => <option key={id} value={id}>{light.label}</option>)}
              </select>
            </label>}
            {mode === "model" && scene === "Stillwater" && <label>Điểm nhìn
              <select value={view} onChange={e => setView(e.target.value as CameraPreset)}>
                {Object.entries(cameraLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select>
            </label>}
            {mode === "model" && (
              <label>
                Vật liệu{" "}
                <select
                  aria-label="Chất lượng vật liệu"
                  value={quality}
                  onChange={(event) =>
                    setQuality(event.target.value as typeof quality)
                  }
                >
                  <option value="auto">Tự động theo thiết bị</option>
                  <option value="light">Tiết kiệm</option>
                  <option value="balanced">Cân bằng</option>
                  <option value="high">Chi tiết cao</option>
                </select>
              </label>
            )}
            {mode === "photo" ? (
              shots.map(([id, title], index) => (
                <button
                  key={id}
                  aria-label={`Xem ảnh ${title}`}
                  aria-pressed={photo === index}
                  onClick={() => updateShowroom({ photo: String(index) })}
                >
                  {title}
                </button>
              ))
            ) : (
              <>
                {mode === "furnished" && <button aria-pressed={showAreas} onClick={() => setShowAreas(!showAreas)}>Diện tích</button>}
                {(mode === "model" || mode === "tour") && <button onClick={() => setReset((n) => n + 1)}>
                  Đặt lại góc nhìn
                </button>}
                {mode === "model" && (
                  <button
                    aria-pressed={view === "plate"}
                    onClick={() =>
                      setView(view === "plate" ? "perspective" : "plate")
                    }
                  >
                    {review ? "Góc máy Cycles" : "Góc phối cảnh"}
                  </button>
                )}
                {mode === "model" && scene === "Stillwater" && (
                  <button
                    aria-pressed={view === "aerial"}
                    onClick={() =>
                      setView(view === "aerial" ? "perspective" : "aerial")
                    }
                  >
                    Nhìn từ trên cao
                  </button>
                )}
                <span>
                  {mode === "tour"
                    ? "Kéo / chạm để nhìn quanh · +/− để zoom"
                    : mode === "model" && scene === "A0302" && interiorCamera === "walk"
                      ? "Kéo để nhìn quanh · Chọn phòng trong danh sách"
                      : "Chọn trên hình hoặc trong danh sách"}
                </span>
              </>
            )}
          </div>
        </div>
        <aside className="flagship-detail">
          <p className="eyebrow">
            {scene === "Stillwater"
              ? `THẢO ĐIỀN / ${inventory.length} RESIDENCES`
              : "THE STILLWATER / TOWER A"}
          </p>
          <h2>
            {scene === "Stillwater" ? "The Stillwater" : "Residence A0302"}
          </h2>
          <p>
            {scene === "Stillwater"
              ? "Hai tháp, sáu tầng. Hiên sâu, đá tự nhiên và mặt nước tạo nên nhịp sống riêng."
              : `${layout.area} m² · ${layout.beds} phòng ngủ · Hai phòng tắm. Gỗ sồi, đá sáng và vải dệt.`}
          </p>
          {scene === "Stillwater" ? (
            <>
              <div className="flagship-filters">
                <label>
                  Tháp
                  <select
                    aria-label="Tháp"
                    value={tower}
                    onChange={e => chooseFloor(e.target.value, floor)}
                  >
                    <option>A</option>
                    <option>B</option>
                  </select>
                </label>
                <label>
                  Tầng
                  <select
                    aria-label="Tầng"
                    value={floor}
                    onChange={e => chooseFloor(tower, Number(e.target.value))}
                  >
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="inventory-availability">
                <input type="checkbox" checked={onlyAvailable} onChange={event => {
                  const checked = event.target.checked;
                  const next = checked && property.availability !== "AVAILABLE"
                    ? floorUnits(tower, floor, true)[0] : property;
                  updateShowroom({ available: checked ? "1" : "0", unit: next?.id ?? unit });
                }} />
                Chỉ hiện căn còn trống trên tầng
              </label>
              <div
                className="flagship-unit-list"
                aria-label="Chọn căn trong inventory"
              >
                {units.map((p) => (
                    <button
                      key={p.id}
                      aria-pressed={unit === p.id}
                      onClick={() => chooseUnit(p.id)}
                    >
                      {p.id}
                      <small>
                        {p.area} m² · {p.beds} PN
                      </small>
                    </button>
                  ))}
              </div>
              {!units.length ? <p role="status">Tầng này đã hết căn trống.</p> : <>
              <Badge>{property.availability}</Badge>
              <p className="flagship-selected" data-testid="flagship-selection">
                {property.id} <span>{compactMoney(property.price)}</span>
              </p>
              {unit === "A0302" && <button className="flagship-enter" onClick={() => {
                if (mode === "model") setEntering(true);
                else changeScene("A0302", "model");
              }}>Bước vào căn A0302 <span aria-hidden="true">↗</span></button>}
              <Link className="flagship-cta" href={`/properties/${unit}`}>
                Khám phá căn {unit} ↗
              </Link>
              <Link
                href={`/explorer?project=stillwater&unit=${unit}&tower=${tower}&floor=${floor}`}
              >
                Xem tất cả căn →
              </Link>
              <Link href={`/projects/stillwater?tower=${tower}&floor=${floor}&unit=${unit}#masterplan`}>Vị trí trên tổng mặt bằng →</Link>
              </>}
            </>
          ) : (
            <>
              <div className="flagship-room-list" aria-label="Chọn phòng A0302">
                {layout.rooms.map((r) => (
                  <button
                    key={r.id}
                    aria-pressed={room === r.id}
                    onClick={() => {
                      setRoom(r.id);
                    }}
                  >
                    {r.name}
                  </button>
                ))}
              </div>
              <p className="flagship-selected" data-testid="flagship-selection">
                {selectedRoom.name}
                <span>{selectedRoom.area} m²</span>
              </p>
              {mode === "model" && <button className="flagship-room-preview" onClick={() => openTour(room)}>
                <Image src={`/spatial-flagships/tour/A0302-${room}.webp`} width={320} height={180} alt={`Phối cảnh ${selectedRoom.name}`} unoptimized />
                <span>Vào {selectedRoom.name.toLowerCase()} · 360° ↗</span>
              </button>}
              <Link className="flagship-cta" href={`/properties/A0302?view=${mode === "tour" ? "tour" : mode === "model" ? "dollhouse" : "plan"}&room=${room}#residence`}>
                Xem hồ sơ căn A0302 ↗
              </Link>
              <Link href={"/appointments?property="+(unitsForReturn?.id??"A0302")}>Đặt lịch xem căn {unitsForReturn?.id??"A0302"} →</Link>
              <Link href="/reserve/A0302">Đi tới quy trình giữ căn →</Link>
            </>
          )}
          {review ? <p className="flagship-note">
            Ảnh Cycles và mô hình web dùng cùng nguồn cảnh. Bản GLB được giảm
            chi tiết để tương tác; ánh sáng thời gian thực khác ảnh offline. Mặt
            bằng và diện tích là dữ liệu demo.
            {scene === "Stillwater" &&
              " Đường và công trình ngoài ranh dự án là bối cảnh giả định."}
          </p> : <p className="flagship-note">Mặt bằng, giá và cảnh quan dùng cho bản trình diễn.</p>}
        </aside>
      </div>
      <footer className="flagship-provenance">
        <p>The Stillwater và căn A0302 có hồ sơ mô hình và ảnh render riêng.</p>
        <p>
          Models, textures & HDRI:{" "}
          <a href="https://polyhaven.com/license">Poly Haven · CC0</a>. Đá mặt
          bàn:{" "}
          <a href="https://ambientcg.com/view?id=Marble014">ambientCG · CC0</a>.
          Sofa:{" "}
          <a href="https://github.com/KhronosGroup/glTF-Sample-Assets/tree/f0920f5b32d172a30efe3f9257e965918831e6ea/Models/GlamVelvetSofa">
            Eric Chadwick / Wayfair, LLC, 2021
          </a>{" "}
          · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
          . Sofa được đặt lại vị trí, tỷ lệ và tối ưu cho web. Không hàm ý bảo
          trợ thương hiệu.
        </p>
      </footer>
    </main>
  );
}
