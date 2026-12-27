"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Moon,
  Sun,
  X,
  Box,
  Compass,
} from "lucide-react";
import variantPins from "./variant-pins.json";
import { useDemo } from "@/services/store";
import { compactMoney } from "@/domain/format";
import { statusNames } from "@/domain/reservation";
import { sound } from "@/lib/sound";
import { BackButton } from "@/components/back-button";
import "./signature-showroom.css";

const EquirectSphereView = dynamic(() => import("./signature-pano-modal"), {
  ssr: false,
  loading: () => (
    <div className="sig-sphere-status">Đang tải không gian 360°…</div>
  ),
});

type Mode = "tower" | "cutaway-unit" | "cutaway-penthouse" | "arrival";

interface RoomPin {
  num: string;
  id: string;
  titleVi: string;
  subtitle: string;
  x: number;
  y: number;
  image360: string;
  equirect?: string;
}

const collections=[
  ["Vườn nhiệt đới","Gỗ sáng và cụm cây bên hiên"],
  ["Ven sông","Ghế đọc sách và bàn tròn"],
  ["Đương đại","Vải xanh chàm và đá ấm"],
  ["Phòng tranh","Bộ ba tác phẩm điêu khắc"],
  ["Tầng cao","Góc làm việc cạnh loggia"],
  ["Tầng mái","Giàn lam và ghế nghỉ ngoài trời"],
];
const gallery: Record<string,Record<string,number[]>>=variantPins;
function roomsFor(unit:string,beds:number,area:number):RoomPin[]{
  const pins=gallery[unit];
  if(!pins)return [];
  const tier=Number(unit[2]);
  const special=unit==="A0302";
  const series=collections[tier-1];
  const study=unit.startsWith("A")?"A":"B";
  const living=["tier-garden-living","stillwater-river-2br-4k","stillwater-360-living","stillwater-river-corner-4k","tier-sky-living","stillwater-penthouse-interior-4k"][tier-1];
  const bedroom= tier>=5?"tier-sky-bedroom":tier===2?"tier-river-bedroom":"stillwater-360-master";
  const balcony=tier===6?"pano-penthouse-jacuzzi":tier>=4?"tier-sky-balcony":"tier-garden-balcony";
  const items=[
    ["living","Phòng khách",living,"A0302-living-v4"],
    ["balcony",tier===6?"Sân hiên · Ý tưởng Jacuzzi":"Ban công",balcony,"A0302-balcony-360"],
    ["kitchen","Bếp và phòng ăn",tier>=4?"tier-sky-kitchen":"tier-river-kitchen","v5/A0302-kitchen-360"],
    ["bedroom-1","Phòng ngủ chính",bedroom,"v5/A0302-bedroom-1-360"],
    ["bath-1","Phòng tắm","stillwater-360-spa","A0302-bath-1-360"],
  ];
  return items.map(([id,titleVi,art,sphere],i)=>{
    const [x,y]=pins[id];
    return {num:String(i+1).padStart(2,"0"), id,titleVi,x,y,
      subtitle:series[0]+" · "+study+" · "+(id==="balcony"?series[1]:"Phối cảnh tham khảo"),
      image360:special && id==="living"?"/images/residences/A0302-interior.webp":special?"/spatial-flagships/tour/A0302-"+id+".webp":"/images/signature/"+art+".webp",
      equirect:special?"/spatial-flagships/tour/"+sphere+".webp":
        ["living","kitchen","bedroom-1"].includes(id)?"model:"+[unit,beds,area,id].join(":"):undefined,
    };
  });
}

const ARRIVAL_SPOTS = [
  {
    id: "entrance",
    title: "Sảnh đón chính",
    subtitle: "Welcome pavilion",
    note: "Không gian kính thông tầng cao 9 m kết hợp đá travertine Ý, gỗ óc chó xẻ rãnh và đèn chùm thạch anh.",
    image: "/images/signature/stillwater-arrival-lobby-4k.webp",
    origin: "50% 50%",
    scale: 1.0,
    spec: "9 m Thông tầng · Lễ tân Concierge 24/7",
  },
  {
    id: "fountain",
    title: "Đài phun nước trung tâm",
    subtitle: "Reflecting fountain court",
    note: "Mặt nước tròn phản chiếu mặt đứng tháp và hàng cọ đôi tạo nhịp chuyển tiếp êm dịu từ phố vào sảnh.",
    image: "/images/signature/stillwater-arrival.webp",
    origin: "50% 60%",
    scale: 1.0,
    spec: "Mặt nước 18 m · Cảnh quan nhiệt đới",
  },
  {
    id: "portecochere",
    title: "Lối đón xe riêng",
    subtitle: "Private porte-cochère",
    note: "Mái đón đồng xước vươn rộng dành riêng cho xe cư dân dưới ánh sáng soffit vàng ấm buổi tối.",
    image: "/images/signature/stillwater-arrival-portecochere-4k.webp",
    origin: "50% 50%",
    scale: 1.0,
    spec: "Mái đón 22 m · Valet & bảo vệ riêng",
  },
];

const TOWER_FLOOR_BANDS: Record<
  "A" | "B",
  Array<{
    key: string;
    unitId: string;
    label: string;
    title: string;
    top: number;
    height: number;
    hint: string;
  }>
> = {
  A: [
    { key: "PH", unitId: "A0604", label: "Tầng 6 · A0604", title: "Căn tầng mái", top: 10, height: 11, hint: "Tầng mái · Sân hiên pergola" },
    { key: "T5", unitId: "A0502", label: "Tầng 5 · A0502", title: "Horizon Suite", top: 21, height: 12, hint: "Góc làm việc cạnh loggia" },
    { key: "T4", unitId: "A0402", label: "Tầng 4 · A0402", title: "Garden Gallery", top: 33, height: 11, hint: "Ban công vòm sâu thoáng" },
    { key: "T3", unitId: "A0302", label: "Tầng 3 · A0302", title: "Căn mẫu 3D", top: 44, height: 10, hint: "Mô hình và ảnh cầu 360°" },
    { key: "T2", unitId: "A0202", label: "Tầng 2 · A0202", title: "River Terrace", top: 54, height: 10, hint: "Gần hồ cảnh quan" },
    { key: "T1", unitId: "A0102", label: "Tầng 1 · A0102", title: "Park Residence", top: 64, height: 10, hint: "Sân vườn tầng trệt riêng tư" },
  ],
  B: [
    { key: "PH", unitId: "B0604", label: "Tầng 6 · B0604", title: "Canopy Penthouse", top: 29, height: 7, hint: "Tầng mái · Tháp B" },
    { key: "T5", unitId: "B0501", label: "Tầng 5 · B0501", title: "River Corner", top: 36, height: 7, hint: "Góc nhìn sông thoáng" },
    { key: "T4", unitId: "B0402", label: "Tầng 4 · B0402", title: "Loggia Suite", top: 43, height: 7, hint: "Vòm travertine hướng vườn" },
    { key: "T3", unitId: "B0302", label: "Tầng 3 · B0302", title: "Courtyard Residence", top: 50, height: 6.5, hint: "Nhìn trục sân nội khu" },
    { key: "T2", unitId: "B0201", label: "Tầng 2 · B0201", title: "Terrace Suite", top: 56.5, height: 6.5, hint: "Góc đọc cạnh hiên" },
    { key: "T1", unitId: "B0102", label: "Tầng 1 · B0102", title: "Garden Suite", top: 63, height: 6.5, hint: "Lối ra vườn nội khu" },
  ],
};

function formatSolarTime(pct: number): string {
  const totalMins = Math.round(630 + (pct / 100) * 660);
  const h24 = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  const suffix = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 > 12 ? h24 - 12 : h24;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

export default function SignatureShowroom({ initialUnit }: {initialUnit?: string}) {
  const initialTower = initialUnit?.startsWith("B") ? "B" : "A";
  const requested = TOWER_FLOOR_BANDS[initialTower].find(b=>b.unitId===initialUnit);
  const { data } = useDemo();
  const [mode, setMode] = useState<Mode>("tower");
  const [tower, setTower] = useState<"A" | "B">(initialTower);
  const [activeBandKey, setActiveBandKey] = useState(requested?.key ?? "T3");
  const [solar, setSolar] = useState(0);
  const [hoverPin, setHoverPin] = useState<string | null>(null);
  const [floorMenuOpen, setFloorMenuOpen] = useState(false);
  const [arrivalIdx, setArrivalIdx] = useState(1);
  const dialog=useRef<HTMLDivElement>(null);
  const [fallback,setFallback]=useState(false);
  const [activeRoom, setActiveRoom] = useState<RoomPin | null>(null);
  const [panoMode, setPanoMode] = useState<"sphere" | "editorial">("editorial");
  const [yaw, setYaw] = useState(68);
  const [pitch, setPitch] = useState(0);
  const [fov, setFov] = useState(72);
  const [hintHidden, setHintHidden] = useState(false);
  const [flightClass, setFlightClass] = useState("");

  const dragRef = useRef<{ active: boolean; startX: number; startYaw: number }>({
    active: false,
    startX: 0,
    startYaw: 68,
  });

  const floorBands = TOWER_FLOOR_BANDS[tower];
  const activeBand = floorBands.find((b) => b.key === activeBandKey) ?? floorBands[3];
  const isGardenTier = activeBandKey === "T1";
  const activeUnit = data.properties.find(p=>p.id===activeBand.unitId);
  const menu = useRef<HTMLDivElement>(null);
  const [sheet, setSheet] = useState<"low"|"mid"|"full">("mid");
  useEffect(()=>{
    if (!floorMenuOpen) return;
    const box = menu.current;
    const trigger = box?.querySelector("button");
    const items = Array.from(box?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? []);
    const selected = items.find(b=>b.classList.contains("is-selected"));
    (selected ?? items[0])?.focus();
    function outside(e:PointerEvent) {
      if (!box?.contains(e.target as Node)) setFloorMenuOpen(false);
    }
    function navigate(e:KeyboardEvent) {
      if (e.key==="Escape" || e.key==="Tab") {
        setFloorMenuOpen(false);
        if(e.key==="Escape"){e.preventDefault();trigger?.focus();}
        return;
      }
      const i=items.indexOf(document.activeElement as HTMLButtonElement);
      const index=({ArrowDown:i+1,ArrowUp:i-1,Home:0,End:items.length-1} as Record<string, number>)[e.key];
      if(index!==undefined){e.preventDefault();items[(index+items.length)%items.length]?.focus();}
    }
    document.addEventListener("pointerdown",outside);
    document.addEventListener("keydown",navigate);
    return ()=>{document.removeEventListener("pointerdown",outside);document.removeEventListener("keydown",navigate);};
  },[floorMenuOpen]);
  function selectBand(key:string, nextTower=tower){
    const next=TOWER_FLOOR_BANDS[nextTower].find(b=>b.key===key);
    if(!next)return;
    setTower(nextTower);
    setActiveBandKey(key);
    const url=new URL(location.href);
    url.searchParams.set("sample",next.unitId);
    history.replaceState(history.state,"",url);
  }
  const isSampleUnit = activeUnit?.id === "A0302";

  const rooms = activeUnit ? roomsFor(activeUnit.id,activeUnit.beds,activeUnit.area) : [];
  const activePinData = rooms.find((r) => r.num === hoverPin) ?? null;

  useEffect(() => {
    const modal=dialog.current;
    if (!activeRoom||!modal) return;
    const trigger=document.activeElement as HTMLElement|null;
    const overflow=document.body.style.overflow;
    document.body.style.overflow="hidden";
    modal.querySelector<HTMLButtonElement>(".sig-pano-close")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if(e.key==="Tab"){
        const nodes=Array.from(modal.querySelectorAll<HTMLElement>("button:not(:disabled),a[href],[tabindex='0']")).filter(el=>el.getClientRects().length);
        const i=nodes.indexOf(document.activeElement as HTMLElement);
        e.preventDefault();
        nodes[(i+(e.shiftKey?-1:1)+nodes.length)%nodes.length]?.focus();
        return;
      }
      if(e.key.startsWith("Arrow"))e.preventDefault();
      if (e.key === "Escape") {
        setActiveRoom(null);
        sound("ui.close");
      } else if (e.key === "ArrowRight") {
        setHintHidden(true);
        setYaw((y) => (y + 12) % 360);
      } else if (e.key === "ArrowLeft") {
        setHintHidden(true);
        setYaw((y) => (y - 12 + 360) % 360);
      } else if (e.key === "ArrowUp") {
        setHintHidden(true);
        setPitch((p) => Math.max(-45, Math.min(45, p + 6)));
      } else if (e.key === "ArrowDown") {
        setHintHidden(true);
        setPitch((p) => Math.max(-45, Math.min(45, p - 6)));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {window.removeEventListener("keydown", onKey);document.body.style.overflow=overflow;trigger?.focus({preventScroll:true});};
  }, [activeRoom]);

  const openMode = (next: Mode) => {
    if (next === "cutaway-penthouse") {
      setFlightClass("sig-fly-up");
      setActiveBandKey("PH");
    } else if (next === "cutaway-unit") {
      setFlightClass(mode === "tower" ? "sig-fly-zoom-in" : "sig-fly-down");
    } else if (next === "arrival") {
      setFlightClass("sig-fly-descend");
    } else {
      setFlightClass("sig-fly-pullback");
    }

    if (floorMenuOpen) menu.current?.querySelector("button")?.focus();
    setMode(next);
    setHoverPin(null);
    setFloorMenuOpen(false);
    if (next === "cutaway-unit" || next === "cutaway-penthouse") {
      sound("spatial.cutaway");
    } else {
      sound("spatial.floor");
    }
  };

  const openRoom = (pin: RoomPin) => {
    setActiveRoom(pin);
    setYaw(68);
    setPitch(0);
    setFov(72);
    setFallback(false);
    setPanoMode("editorial");
    setHintHidden(false);
    sound("spatial.room");
  };

  const stepRoom = (dir: 1 | -1) => {
    if (!activeRoom) return;
    const idx = rooms.findIndex((r) => r.id === activeRoom.id);
    const next = rooms[(idx + dir + rooms.length) % rooms.length];
    openRoom(next);
    sound("selection");
  };

  const panoOffset = ((yaw % 360) / 360) * 100;
  const plate="/images/residences/"+activeBand.unitId;
  const dayImg=plate+"-day.webp";
  const nightImg=plate+"-night.webp";
  const statusColor =
    activeUnit?.availability === "AVAILABLE"
      ? "#22c55e"
      : activeUnit?.availability === "HELD"
        ? "#f59e0b"
        : activeUnit?.availability === "RESERVED"
          ? "#3b82f6"
          : "#ef4444";

  // Collision-safe hover popover positioning (fixes Image 4 top-edge clipping!)
  const getPopoverStyle = (pin: RoomPin) => {
    const placeBelow = pin.y < 46;
    const leftPct = Math.min(78, Math.max(22, pin.x));
    return {
      left: `${leftPct}%`,
      top: placeBelow ? `calc(${pin.y}% + 34px)` : `calc(${pin.y}% - 34px)`,
      transform: placeBelow ? "translate(-50%, 0)" : "translate(-50%, -100%)",
    };
  };

  if (!activeUnit || (initialUnit && !requested)) return <main id="main" className="container public-page">
    <h1>Chưa có mẫu cho căn này</h1><Link href="/showroom">Chọn lại tầng</Link> · <Link href="/discover">Tìm căn</Link>
  </main>;
  return (
    <main id="main" className="sig-showroom" data-mode={mode}>
      {/* Floating Smoked-Glass Showroom Command Bar */}
      <div className="sig-topbar">
        <div className="sig-left-cluster">
          <BackButton href="/" tone="dark" label="Trang chủ" />
          <div className="sig-brand-context">
            <strong>ARVESSA</strong>
            <span>
              {mode === "tower"
                ? `THE STILLWATER · ${activeBand.label}`
                : mode === "cutaway-penthouse"
                  ? `${activeUnit.id} · Tầng 6 · ${activeBand.title.toUpperCase()}`
                  : mode === "arrival"
                    ? "THE STILLWATER · SẢNH ĐÓN"
                    : `${activeUnit.id} · ${activeBand.title.toUpperCase()}`}
            </span>
          </div>
        </div>

        <nav className="sig-mode-pills" aria-label="Chế độ trình diễn không gian">
          <button
            type="button"
            aria-pressed={mode === "tower"}
            onClick={() => openMode("tower")}
          >
            Chọn căn (T1–T6)
          </button>
          <button
            type="button"
            aria-pressed={mode === "cutaway-unit" || mode === "cutaway-penthouse"}
            onClick={() => {
              openMode(activeBand.key==="PH" ? "cutaway-penthouse" : "cutaway-unit");
            }}
          >
            Tham quan căn mẫu
          </button>
          <button
            type="button"
            aria-pressed={mode === "arrival"}
            onClick={() => openMode("arrival")}
          >
            Sảnh đón
          </button>
        </nav>

        <div className="sig-top-actions">
          <Link
            className="sig-webgl-link"
            href={activeUnit.id==="A0302"?"/showroom?view=cinema&unit=A0302":"/properties/"+activeUnit.id+"?view=dollhouse#residence"}
            aria-label="Mở mô hình 3D WebGL"
          >
            <Box size={14} aria-hidden="true" />
            <span>3D WebGL</span>
          </Link>
          <Link
            className="sig-cta-pill"
            href={`/appointments?property=${activeUnit.id}`}
          >
            Đặt lịch xem
          </Link>
        </div>
      </div>

      {/* VIEW 1: 6-Story Waterfront Elevation Matching Stillwater.glb 1-to-1 */}
      {mode === "tower" && (
        <section
          className={`sig-stage sig-tower-stage is-tower-${tower.toLowerCase()} ${flightClass}`.trim()}
          aria-label="Chọn 6 tầng mẫu The Stillwater"
        >
          <img
            src="/images/signature/stillwater-hero-landscape.webp"
            alt="Phối cảnh mặt đứng The Stillwater với hai khối tháp A và B ven hồ"
            className="sig-bg-plate"
            fetchPriority="high"
            decoding="sync"
          />
          <div className="sig-tower-scrim" />

          {/* Interactive glowing floor hitbands aligned to Tháp A / Tháp B */}
          <div
            className={`sig-floor-overlay is-tower-${tower.toLowerCase()}`}
            role="group"
            aria-label={`Chọn tầng trực tiếp trên Tháp ${tower}`}
          >
            {floorBands.map((band) => {
              const selected = band.key === activeBandKey;
              return (
                <button
                  key={`${tower}-${band.key}`}
                  type="button"
                  className={`sig-floor-band ${selected ? "is-active" : ""}`}
                  style={{ top: `${band.top}%`, height: `${band.height}%` }}
                  aria-label={`Chọn ${band.label} (${band.title})`}
                  aria-pressed={selected}
                  onClick={() => {
                    selectBand(band.key);
                    openMode(band.key === "PH" ? "cutaway-penthouse" : "cutaway-unit");
                  }}
                >
                  <span className="sig-band-badge">
                    <b>{band.label}</b>
                    <small>{band.title}</small>
                  </span>
                </button>
              );
            })}
          </div>

          {/* Right Smoked-Glass Floor Selector Card */}
          <aside className="sig-floor-card" data-sheet={sheet} aria-label="Thông tin tầng đang chọn">
            <div className="sig-sheet-buttons">
              <button type="button" onClick={()=>setSheet(sheet==="low"?"mid":"low")}>{sheet==="low"?"Xem nhanh":"Thu gọn"}</button>
              <button type="button" onClick={()=>setSheet(sheet==="full"?"mid":"full")}>{sheet==="full"?"Xem nhanh":"Chi tiết"}</button>
            </div>
            <div className="sig-tower-switch" role="group" aria-label="Chọn khối tháp">
              {(["A", "B"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={tower === t}
                  onClick={() => {
                    selectBand(activeBand.key,t);
                    sound("spatial.floor");
                  }}
                >
                  Tháp {t}
                </button>
              ))}
            </div>
            <small className="sig-eyebrow">
              CHỌN CĂN THEO TẦNG (T1–T6) · THÁP {tower}
            </small>
            <div className="sig-floor-title">
              <strong>{activeUnit.id}</strong>
              <span>{collections[activeUnit.floor-1]?.[0]}</span>
            </div>
            <p className="sig-floor-meta">
              {activeUnit.area} m² · {activeUnit.beds} PN · Tầng{" "}
              {activeUnit.floor} · Hướng {activeUnit.direction} ·{" "}
              {activeUnit.view}
            </p>
            <div className="sig-floor-status">
              <span className="sig-status-dot" style={{ background: statusColor }} />
              <span className="sig-status-text">
                {activeUnit ? statusNames[activeUnit.availability] : "Còn trống"}
              </span>
              <b>{activeUnit ? compactMoney(activeUnit.price) : "8,24 tỷ"}</b>
            </div>
            <p className="sig-unit-honesty">
              {isSampleUnit
                ? "Khám phá căn mẫu A0302 qua mô hình 3D và ảnh cầu 360°."
                : `Mặt bằng 2D và mặt cắt minh họa cho ${activeUnit.id}. Xem mô hình để khám phá từng phòng.`}
            </p>
            <div className="sig-card-cta-stack">
              <button
                type="button"
                className="sig-open-cutaway-btn"
                onClick={() =>
                  openMode(activeBand.key === "PH" ? "cutaway-penthouse" : "cutaway-unit")
                }
              >
                <span>
                  {isSampleUnit
                    ? "Mở mặt cắt căn mẫu A0302"
                    : `Mở mặt cắt minh họa (${activeUnit.id})`}
                </span>
                <ArrowUpRight size={16} />
              </button>
              <Link
                className="sig-secondary-plan-link"
                href={
                  isSampleUnit
                    ? "/showroom?view=cinema&unit=A0302"
                    : `/properties/${activeUnit.id}?view=plan#residence`
                }
              >
                {isSampleUnit
                  ? "Khám phá mô hình 3D WebGL A0302 ↗"
                  : `Xem mặt bằng 2D ${activeUnit.id} ↗`}
              </Link>
            </div>
            <div className="sig-floor-tabs" role="group" aria-label="Chọn nhanh tầng">
              {floorBands.map((b) => (
                <button
                  key={b.key}
                  type="button"
                  aria-pressed={b.key === activeBandKey}
                  onClick={() => {
                    selectBand(b.key);
                    sound("spatial.floor");
                  }}
                >
                  {b.key === "PH" ? "T6" : b.key}
                </button>
              ))}
            </div>
          </aside>

          <p className="sig-bottom-hint">
            THE STILLWATER · VỊ TRÍ TẦNG MINH HỌA · 12 CĂN MẪU
          </p>
        </section>
      )}

      {/* VIEW 2 & 3: Isometric Cutaway with 3D Depth Tilt, Fly-Through & Day <-> Night */}
      {(mode === "cutaway-unit" || mode === "cutaway-penthouse") && (
        <section
          key={`${mode}-${isGardenTier ? "garden" : "river"}`}
          className={`sig-stage sig-cutaway-stage ${flightClass}`}
          aria-label={
            mode === "cutaway-penthouse"
              ? `Mặt cắt Penthouse ${activeUnit.id} · Tầng 6`
              : isGardenTier
                ? `Mặt cắt Garden Suite ${activeUnit.id}`
                : `Mặt cắt căn hộ ${activeUnit.id}`
          }
        >
          <div className="sig-cutaway-rig">
            <img
              src={dayImg}
              srcSet={plate+"-day-mobile.webp 1440w, "+dayImg+" 3840w"}
              sizes="(max-width: 600px) 145vw, 180vw"
              alt={"Mặt cắt minh họa ban ngày · "+activeUnit.id}
              className="sig-bg-plate"
            />
            <img
              src={nightImg}
              srcSet={plate+"-night-mobile.webp 1440w, "+nightImg+" 3840w"}
              sizes="(max-width: 600px) 145vw, 180vw"
              alt=""
              aria-hidden="true"
              className="sig-bg-plate sig-night-layer"
              style={{ opacity: solar / 100 }}
            />
          </div>
          <div className="sig-cutaway-vignette" />
          <div className="variant-caption">
            <strong>{activeUnit.id} · {collections[activeUnit.floor-1]?.[0]}</strong>
            <span>{collections[activeUnit.floor-1]?.[1]} · Minh họa</span>
            <Link href={"/properties/"+activeUnit.id+"?view=dollhouse#residence"}>Xoay mô hình 3D ↗</Link>
          </div>

          {/* Top-left Return Pill */}
          <button
            type="button"
            className="sig-back-pill"
            onClick={() => openMode("tower")}
          >
            <ArrowLeft size={15} />
            <span>Toàn cảnh tháp</span>
          </button>

          {/* Top-right Animated Floor Switcher Dropdown */}
          <div className="sig-floor-dropdown" ref={menu}>
            <button
              type="button"
              className="sig-dropdown-btn" aria-haspopup="menu"
              aria-expanded={floorMenuOpen}
              onClick={() => {
                setFloorMenuOpen((v) => !v);
                sound("ui.toggle");
              }}
            >
              <div>
                <small>CHỌN TẦNG</small>
                <strong>
                  {mode === "cutaway-penthouse"
                    ? `${activeUnit.id} · Tầng 6 · Penthouse`
                    : `${activeUnit.id} · ${activeBand.title}`}
                </strong>
              </div>
              <ChevronDown
                size={16}
                className={`sig-dd-chevron ${floorMenuOpen ? "is-open" : ""}`}
              />
            </button>
            <div className={`sig-dropdown-menu ${floorMenuOpen ? "is-open" : ""}`} role="menu" hidden={!floorMenuOpen}>
              {floorBands.map((band) => (
                <button
                  key={band.key}
                  type="button"
                  role="menuitem"
                  className={band.key === activeBandKey ? "is-selected" : ""}
                  onClick={() => {
                    selectBand(band.key);
                    openMode(band.key === "PH" ? "cutaway-penthouse" : "cutaway-unit");
                  }}
                >
                  <strong>{band.key === "PH" ? `Penthouse ${band.unitId} · Tầng 6` : `${band.label}`}</strong>
                  <small>{band.title} · {band.hint}</small>
                </button>
              ))}
              <button
                type="button"
                role="menuitem"
                onClick={() => openMode("arrival")}
              >
                <strong>Sảnh đón · Tầng trệt</strong>
                <small>3 phối cảnh kiến trúc</small>
              </button>
            </div>
          </div>

          {/* Numbered Interactive Room Hotspots with 3D Parallax Depth */}
          <div
            className="sig-pins-layer"
          >
            {rooms.map((pin) => (
              <button
                key={pin.id}
                type="button"
                className={`sig-room-pin ${hoverPin === pin.num ? "is-hovered" : ""}`}
                style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                aria-label={`${pin.num} ${pin.titleVi} — mở phối cảnh`}
                onMouseEnter={() => {
                  setHoverPin(pin.num);
                  sound("ui.tap");
                }}
                onMouseLeave={() => setHoverPin(null)}
                onFocus={() => setHoverPin(pin.num)}
                onBlur={() => setHoverPin(null)}
                onClick={() => openRoom(pin)}
              >
                {pin.num}
              </button>
            ))}

            {/* Collision-Safe Floating Hover Preview Card */}
            {activePinData && (
              <div
                className="sig-pin-preview"
                style={getPopoverStyle(activePinData)}
              >
                <img src={activePinData.image360} alt="" />
                <div>
                  <strong>
                    {activePinData.num} · {activePinData.titleVi}
                  </strong>
                  <small>{activePinData.subtitle}</small>
                  <span>Nhấn để xem phối cảnh ↗</span>
                </div>
              </div>
            )}
          </div>

          {/* Bottom-left Day <-> Night Solar Scrubber */}
          <div className="sig-solar-pill" role="region" aria-label="Điều chỉnh thời điểm ánh sáng">
            <Sun size={15} className="sig-sun-icon" />
            <div className="sig-solar-track">
              <span className="sig-solar-time">{formatSolarTime(solar)}</span>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={solar}
                aria-label="Thời gian trong ngày từ sáng đến tối"
                onChange={(e) => setSolar(Number(e.target.value))}
                onMouseUp={() => sound("spatial.solar")}
              />
            </div>
            <Moon size={15} className="sig-moon-icon" />
          </div>

          {/* Bottom-right Hint Pill */}
          <div className="sig-bottom-right-pill">
            <span>{rooms.length} không gian · Chọn số thứ tự để xem phối cảnh</span>
            <Link href={`/properties/${activeUnit.id}`}>Hồ sơ căn ↗</Link>
          </div>
        </section>
      )}

      {/* VIEW 4: Arrival — 3 DISTINCT 4K Architectural Photographs */}
      {mode === "arrival" && (
        <section className="sig-stage sig-arrival-stage sig-stage-enter" aria-label="Sảnh đón Arrival The Stillwater">
          {ARRIVAL_SPOTS.map((spot, i) => (
            <img
              key={spot.id}
              src={spot.image}
              alt={spot.title}
              aria-hidden={i !== arrivalIdx}
              className={`sig-bg-plate sig-arrival-plate ${i === arrivalIdx ? "is-visible" : ""}`}
            />
          ))}
          <div className="sig-arrival-vignette" />

          <div className="sig-arrival-heading">
            <span className="sig-arrival-spec">{ARRIVAL_SPOTS[arrivalIdx].spec}</span>
            <h1>
              Arrival <span>{ARRIVAL_SPOTS[arrivalIdx].title}</span>
            </h1>
            <p>{ARRIVAL_SPOTS[arrivalIdx].note}</p>
          </div>

          <div className="sig-arrival-cards" role="group" aria-label="Điểm dừng sảnh đón">
            {ARRIVAL_SPOTS.map((spot, i) => (
              <button
                key={spot.id}
                type="button"
                className={`sig-arrival-card ${i === arrivalIdx ? "is-active" : ""}`}
                aria-pressed={i === arrivalIdx}
                onClick={() => {
                  setArrivalIdx(i);
                  sound("selection");
                }}
              >
                <img src={spot.image} alt="" />
                <div>
                  <strong>{spot.title}</strong>
                  <small>{spot.subtitle}</small>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Interactive 360° Live View Modal (True WebGL Sphere + 4K Studio Toggle) */}
      {activeRoom && (
        <div
          ref={dialog} className="sig-pano-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Góc nhìn ${activeRoom.titleVi}`}
        >
          <div className="sig-pano-frame">
            {panoMode === "sphere" && activeRoom.equirect ? (
              <EquirectSphereView
                onFallback={()=>{setFallback(true);setYaw(68);setPanoMode("editorial")}}
                src={activeRoom.equirect}
                yaw={yaw}
                pitch={pitch}
                fov={fov}
                onDrag={(dy, dp) => {
                  setHintHidden(true);
                  setYaw((y) => (y + dy + 360) % 360);
                  setPitch((p) => Math.max(-45, Math.min(45, p + dp)));
                }}
                onZoom={(df) => setFov((f) => Math.max(48, Math.min(88, f + df)))}
              />
            ) : (
              <div
                className="sig-pano-viewport"
                style={{
                  backgroundImage: `url("${activeRoom.image360}")`,
                  backgroundPosition: `${panoOffset}% 50%`,
                }}
                onPointerDown={(e) => {
                  dragRef.current = { active: true, startX: e.clientX, startYaw: yaw };
                  setHintHidden(true);
                }}
                onPointerMove={(e) => {
                  if (!dragRef.current.active) return;
                  const dx = e.clientX - dragRef.current.startX;
                  setYaw(((dragRef.current.startYaw - dx * 0.25) % 360 + 360) % 360);
                }}
                onPointerUp={() => {
                  dragRef.current.active = false;
                }}
                onPointerLeave={() => {
                  dragRef.current.active = false;
                }}
              />
            )}
            <div className="sig-pano-scrim" />

            {/* Top-left Radar Compass */}
            <div className="sig-pano-compass">
              <svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true">
                <circle cx="24" cy="24" r="21" fill="rgba(12,15,18,0.6)" stroke="rgba(255,255,255,0.28)" strokeWidth="1" />
                <g transform={`rotate(${yaw} 24 24)`}>
                  <path d="M24 24 L13 7 A21 21 0 0 1 35 7 Z" fill="rgba(223,192,128,0.38)" />
                  <circle cx="24" cy="8" r="2.2" fill="#dfc080" />
                </g>
                <circle cx="24" cy="24" r="2.5" fill="#fff" />
              </svg>
              <div>
                <strong>{Math.round(yaw)}°</strong>
                <small>{panoMode === "sphere" ? "GÓC NHÌN 360°" : "ẢNH PHỐI CẢNH"}</small>
              </div>
            </div>

            {fallback&&<div role="status" className="pano-warning">Không tải được 360°. Đang xem ảnh phối cảnh.</div>}
            {!fallback&&!hintHidden && (
              <div className="sig-pano-hint">
                {panoMode === "sphere"
                  ? "KÉO ĐỂ QUAN SÁT · CUỘN ĐỂ THU PHÓNG · PHÍM ← → ↑ ↓"
                  : "KÉO NGANG HOẶC DÙNG PHÍM ← → ĐỂ XEM ẢNH"}
              </div>
            )}

            <div className="sig-pano-top-right">
              {activeRoom.equirect && (
                <button
                  type="button"
                  className="sig-pano-mode-btn"
                  onClick={() => {
                    setFallback(false);
                    const angles:Record<string,number>={living:window.innerWidth<600?290:269,"bedroom-1":328,kitchen:45,balcony:276,"bath-1":0};
                    setYaw(panoMode==="sphere"?68:activeRoom.equirect?.startsWith("model:")?({living:297,kitchen:8,"bedroom-1":327} as Record<string,number>)[activeRoom.id]??330:angles[activeRoom.id]??0);
                    setPitch(0);
                    setPanoMode(panoMode==="sphere"?"editorial":"sphere");
                    sound("ui.toggle");
                  }}
                >
                  <Compass size={14} />
                  <span>{panoMode === "sphere" ? "Ảnh phối cảnh" : isSampleUnit?"Tham quan 360°":"Xoay trong mô hình 360°"}</span>
                </button>
              )}
              <button
                type="button"
                className="sig-pano-close"
                aria-label="Đóng góc nhìn"
                onClick={() => {
                  setActiveRoom(null);
                  sound("ui.close");
                }}
              >
                <X size={18} />
              </button>
            </div>

            <div className="sig-pano-footer">
              <div>
                <small>
                  {mode === "cutaway-penthouse" ? `${activeUnit.id} · Tầng 6 · ${activeBand.title.toUpperCase()}` : `${activeUnit.id} · ${activeBand.title.toUpperCase()}`} · Góc {activeRoom.num}
                </small>
                <h2>
                  {activeRoom.titleVi} <span>{activeRoom.subtitle}</span>
                </h2>
              </div>
              <div className="sig-pano-actions">
                <button type="button" aria-label="Phòng trước" onClick={() => stepRoom(-1)}>
                  <ChevronLeft size={18} />
                </button>
                <button type="button" aria-label="Phòng tiếp theo" onClick={() => stepRoom(1)}>
                  <ChevronRight size={18} />
                </button>
                <Link
                  className="sig-cta-pill"
                  href={`/appointments?property=${activeUnit.id}`}
                >
                  Đặt lịch xem
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
