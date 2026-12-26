"use client";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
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
  titleEn: string;
  subtitle: string;
  x: number;
  y: number;
  image360: string;
  equirect?: string;
}

const GARDEN_ROOMS: RoomPin[] = [
  {
    num: "01",
    id: "living",
    titleVi: "Phòng khách sân vườn",
    titleEn: "Garden living salon",
    subtitle: "Lò sưởi dài · Kính mở thẳng ra hiên gỗ",
    x: 36,
    y: 44,
    image360: "/images/signature/stillwater-river-2br-4k.webp",
  },
  {
    num: "02",
    id: "plunge",
    titleVi: "Hồ bơi sân vườn riêng",
    titleEn: "Private plunge pool",
    subtitle: "Bể sục nước tràn · Sàn đá travertine",
    x: 24,
    y: 72,
    image360: "/images/signature/stillwater-pool-4k.webp",
  },
  {
    num: "03",
    id: "pergola",
    titleVi: "Giàn pergola & BBQ",
    titleEn: "Garden pergola",
    subtitle: "Bàn tiệc ngoài trời dưới tán cây xanh",
    x: 13,
    y: 50,
    image360: "/images/signature/stillwater-garden-1br-4k.webp",
  },
  {
    num: "04",
    id: "kitchen",
    titleVi: "Bếp đảo & Bàn ăn gỗ óc chó",
    titleEn: "Kitchen & dining",
    subtitle: "Đảo bếp Calacatta · Bếp ẩn đồng bộ",
    x: 47,
    y: 31,
    image360: "/images/signature/stillwater-360-dining.webp",
  },
  {
    num: "05",
    id: "master",
    titleVi: "Master Suite hướng hồ",
    titleEn: "Master suite",
    subtitle: "Cửa lùa sát sàn ra hiên lửa trại riêng",
    x: 56,
    y: 57,
    image360: "/images/signature/stillwater-360-master.webp",
  },
  {
    num: "06",
    id: "bath",
    titleVi: "Phòng tắm đá cẩm thạch",
    titleEn: "Marble spa bath",
    subtitle: "Bồn tắm độc lập · Đôi lavabo soi gương sáng",
    x: 78,
    y: 36,
    image360: "/images/signature/stillwater-360-spa.webp",
  },
];

const UNIT_ROOMS: RoomPin[] = [
  {
    num: "01",
    id: "living",
    titleVi: "Phòng khách",
    titleEn: "Living room",
    subtitle: "Sofa cong âm sàn · Tầm nhìn công viên & sông",
    x: 61,
    y: 38,
    image360: "/images/signature/pano-living-firepit.webp",
    equirect: "/spatial-flagships/tour/A0302-living-v4.webp",
  },
  {
    num: "02",
    id: "master",
    titleVi: "Phòng ngủ chính",
    titleEn: "Master suite",
    subtitle: "Đá cẩm thạch backlit · Góc kính toàn cảnh",
    x: 65,
    y: 59,
    image360: "/images/signature/stillwater-360-master.webp",
    equirect: "/spatial-flagships/tour/v5/A0302-bedroom-1-360.webp",
  },
  {
    num: "03",
    id: "bath",
    titleVi: "Phòng tắm thư giãn",
    titleEn: "Marble spa bath",
    subtitle: "Bồn tắm đá nguyên khối · Nội thất đồng xước",
    x: 47,
    y: 70,
    image360: "/images/signature/stillwater-360-spa.webp",
    equirect: "/spatial-flagships/tour/A0302-bath-1-360.webp",
  },
  {
    num: "04",
    id: "dining",
    titleVi: "Phòng ăn & Bếp đảo",
    titleEn: "Dining & kitchen",
    subtitle: "Bàn ăn gỗ sồi 10 ghế · Đảo bếp Calacatta",
    x: 31,
    y: 41,
    image360: "/images/signature/stillwater-360-dining.webp",
    equirect: "/spatial-flagships/tour/v5/A0302-kitchen-360.webp",
  },
  {
    num: "05",
    id: "terrace",
    titleVi: "Sân hiên Piano",
    titleEn: "Grand piano terrace",
    subtitle: "Ban công sâu thoáng gió · Ánh nắng tự nhiên",
    x: 84,
    y: 41,
    image360: "/images/signature/stillwater-360-living.webp",
    equirect: "/spatial-flagships/tour/A0302-balcony-360.webp",
  },
  {
    num: "06",
    id: "guest",
    titleVi: "Sân lửa trại & Nghỉ dưỡng",
    titleEn: "Firepit lounge",
    subtitle: "Sofa cong âm sàn · Không gian tiếp khách riêng",
    x: 76,
    y: 73,
    image360: "/images/signature/stillwater-duplex-4k.webp",
  },
];

const PENTHOUSE_ROOMS: RoomPin[] = [
  {
    num: "01",
    id: "salon",
    titleVi: "Grand Salon & Piano",
    titleEn: "Living salon",
    subtitle: "Sofa cong ivory · Đàn grand piano trắng",
    x: 42,
    y: 59,
    image360: "/images/signature/stillwater-360-living.webp",
  },
  {
    num: "02",
    id: "spa",
    titleVi: "Hồ bơi Jacuzzi trên không",
    titleEn: "Sky infinity spa",
    subtitle: "Bể sục nước ấm · Tầm nhìn đường chân trời",
    x: 75,
    y: 27,
    image360: "/images/signature/pano-penthouse-jacuzzi.webp",
  },
  {
    num: "03",
    id: "firepit",
    titleVi: "Sân lửa trại hoàng hôn",
    titleEn: "Sunset firepit lounge",
    subtitle: "Không gian tiệc tối ngoài trời riêng tư",
    x: 79,
    y: 66,
    image360: "/images/signature/pano-living-firepit.webp",
  },
  {
    num: "04",
    id: "dining",
    titleVi: "Phòng ăn & Quầy bar",
    titleEn: "Dining & bar",
    subtitle: "Bàn tròn gỗ óc chó · Quầy bar đá cẩm thạch",
    x: 56,
    y: 52,
    image360: "/images/signature/stillwater-360-dining.webp",
  },
  {
    num: "05",
    id: "master",
    titleVi: "Master Suite",
    titleEn: "Master bedroom",
    subtitle: "Ban công riêng · Phòng tắm view toàn cảnh",
    x: 24,
    y: 39,
    image360: "/images/signature/stillwater-360-master.webp",
  },
];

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

const FLOOR_BANDS = [
  { key: "PH", unitId: "A0604", label: "A0604 · Tầng 6", title: "The Crown", top: 13, height: 11, hint: "Tầng mái · Sky Spa" },
  { key: "T5", unitId: "A0502", label: "Tầng 5", title: "Horizon Suite", top: 24, height: 10, hint: "Tầm nhìn toàn sông" },
  { key: "T4", unitId: "A0402", label: "Tầng 4", title: "Garden Gallery", top: 34, height: 10, hint: "Ban công sâu thoáng" },
  { key: "T3", unitId: "A0302", label: "Tầng 3", title: "The Lantern", top: 44, height: 11, hint: "Căn mẫu 107 m²" },
  { key: "T2", unitId: "A0202", label: "Tầng 2", title: "River Terrace", top: 55, height: 10, hint: "Gần công viên nước" },
  { key: "T1", unitId: "A0102", label: "Tầng 1", title: "Park Residence", top: 65, height: 11, hint: "Sân vườn riêng tư" },
];

function formatSolarTime(pct: number): string {
  const totalMins = Math.round(630 + (pct / 100) * 660);
  const h24 = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  const suffix = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 > 12 ? h24 - 12 : h24;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

export default function SignatureShowroom() {
  const { data } = useDemo();
  const [mode, setMode] = useState<Mode>("tower");
  const [activeBandKey, setActiveBandKey] = useState("T3");
  const [solar, setSolar] = useState(52);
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
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ active: boolean; startX: number; startYaw: number }>({
    active: false,
    startX: 0,
    startYaw: 68,
  });

  const activeBand = FLOOR_BANDS.find((b) => b.key === activeBandKey) ?? FLOOR_BANDS[3];
  const isGardenTier = activeBandKey === "T1" || activeBandKey === "T2";
  const activeUnit = useMemo(() => {
    return (
      data.properties.find((p) => p.id === activeBand.unitId) ??
      data.properties.find((p) => p.id === "A0302") ??
      data.properties[0]
    );
  }, [data.properties, activeBand.unitId]);

  const rooms =
    mode === "cutaway-penthouse"
      ? PENTHOUSE_ROOMS
      : isGardenTier
        ? GARDEN_ROOMS
        : UNIT_ROOMS;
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
    setTilt({ x: 0, y: 0 });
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
  const dayImg =
    mode === "cutaway-penthouse"
      ? "/images/signature/stillwater-penthouse-day.webp"
      : isGardenTier
        ? "/images/signature/stillwater-cutaway-garden-day.webp"
        : "/images/signature/stillwater-cutaway-day.webp";
  const nightImg =
    mode === "cutaway-penthouse"
      ? "/images/signature/stillwater-penthouse-night.webp"
      : isGardenTier
        ? "/images/signature/stillwater-cutaway-garden-night.webp"
        : "/images/signature/stillwater-cutaway-night.webp";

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
                  ? "A0604 · Tầng 6 · THE CROWN"
                  : mode === "arrival"
                    ? "THE STILLWATER · ARRIVAL"
                    : `${activeUnit?.id ?? "A0302"} · ${activeBand.title.toUpperCase()}`}
            </span>
          </div>
        </div>

        <nav className="sig-mode-pills" aria-label="Chế độ trình diễn không gian">
          <button
            type="button"
            aria-pressed={mode === "tower" || mode === "cutaway-unit"}
            onClick={() => openMode("tower")}
          >
            RESIDENCES
          </button>
          <button
            type="button"
            aria-pressed={mode === "cutaway-penthouse"}
            onClick={() => openMode("cutaway-penthouse")}
          >
            PENTHOUSE
          </button>
          <button
            type="button"
            aria-pressed={mode === "arrival"}
            onClick={() => openMode("arrival")}
          >
            ARRIVAL
          </button>
        </nav>

        <div className="sig-top-actions">
          <Link
            className="sig-webgl-link"
            href={`/showroom?view=cinema&unit=${activeUnit?.id ?? "A0302"}`}
            aria-label="Mở mô hình 3D WebGL"
          >
            <Box size={14} aria-hidden="true" />
            <span>3D WebGL</span>
          </Link>
          <Link
            className="sig-cta-pill"
            href={`/appointments?property=${activeUnit?.id ?? "A0302"}`}
          >
            Đặt lịch xem
          </Link>
        </div>
      </div>

      {/* VIEW 1: Tower Elevation with Interactive Floor Bands */}
      {mode === "tower" && (
        <section className={`sig-stage sig-tower-stage ${flightClass}`.trim()} aria-label="Mặt đứng tháp The Stillwater">
          <img
            src="/images/signature/stillwater-tower-elevation.webp"
            alt="Phối cảnh mặt đứng The Stillwater lúc hoàng hôn"
            className="sig-bg-plate"
            fetchPriority="high"
            decoding="sync"
          />
          <div className="sig-tower-scrim" />

          {/* Interactive glowing floor hitbands */}
          <div className="sig-floor-overlay" role="group" aria-label="Chọn tầng trực tiếp trên tháp">
            {FLOOR_BANDS.map((band) => {
              const selected = band.key === activeBandKey;
              return (
                <button
                  key={band.key}
                  type="button"
                  className={`sig-floor-band ${selected ? "is-active" : ""}`}
                  style={{ top: `${band.top}%`, height: `${band.height}%` }}
                  aria-label={`Chọn ${band.label} (${band.title})`}
                  aria-pressed={selected}
                  onMouseEnter={() => {
                    if (activeBandKey !== band.key) {
                      setActiveBandKey(band.key);
                      sound("ui.tap");
                    }
                  }}
                  onClick={() => {
                    setActiveBandKey(band.key);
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
          <aside className="sig-floor-card" aria-label="Thông tin tầng đang chọn">
            <small className="sig-eyebrow">CHỌN TẦNG KHÁM PHÁ</small>
            <div className="sig-floor-title">
              <strong>{activeBand.key === "PH" ? "A0604 · Tầng 6" : activeUnit?.id ?? "A0302"}</strong>
              <span>{activeBand.title}</span>
            </div>
            <p className="sig-floor-meta">
              {activeUnit?.area ?? 107} m² · {activeUnit?.beds ?? 2} PN · Tầng{" "}
              {activeUnit?.floor ?? 3}
              <br />
              Hướng {activeUnit?.direction ?? "Tây Bắc"} · Tầm nhìn {activeUnit?.view ?? "Vườn"}
            </p>
            <div className="sig-floor-status">
              <span className="sig-status-dot" style={{ background: statusColor }} />
              <span className="sig-status-text">
                {activeUnit ? statusNames[activeUnit.availability] : "Còn trống"}
              </span>
              <b>{activeUnit ? compactMoney(activeUnit.price) : "8,24 tỷ"}</b>
            </div>
            <button
              type="button"
              className="sig-open-cutaway-btn"
              onClick={() =>
                openMode(activeBand.key === "PH" ? "cutaway-penthouse" : "cutaway-unit")
              }
            >
              <span>Mở mặt cắt {activeBand.key === "PH" ? "A0604 · Tầng 6" : activeUnit?.id ?? "A0302"}</span>
              <ArrowUpRight size={16} />
            </button>
            <div className="sig-floor-tabs" role="group" aria-label="Chọn nhanh tầng">
              {FLOOR_BANDS.map((b) => (
                <button
                  key={b.key}
                  type="button"
                  aria-pressed={b.key === activeBandKey}
                  onClick={() => {
                    setActiveBandKey(b.key);
                    sound("spatial.floor");
                  }}
                >
                  {b.key === "PH" ? "T6" : b.key}
                </button>
              ))}
            </div>
          </aside>

          <p className="sig-bottom-hint">
            RÊ CHUỘT CHỌN TẦNG · NHẤN ĐỂ MỞ MẶT CẮT 3D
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
              ? "Mặt cắt Penthouse A0604 · Tầng 6"
              : isGardenTier
                ? `Mặt cắt Garden Suite ${activeUnit?.id ?? "A0102"}`
                : `Mặt cắt căn hộ ${activeUnit?.id ?? "A0302"}`
          }
          onPointerMove={(e) => {
            if (e.pointerType === "touch") return;
            const rect = e.currentTarget.getBoundingClientRect();
            const nx = (e.clientX - rect.left) / rect.width - 0.5;
            const ny = (e.clientY - rect.top) / rect.height - 0.5;
            setTilt({ x: -ny * 3.2, y: nx * 3.8 });
          }}
          onPointerLeave={() => setTilt({ x: 0, y: 0 })}
        >
          <div
            className="sig-cutaway-rig"
            style={{
              transform: `perspective(1600px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) scale(1.045)`,
            }}
          >
            <img
              src={dayImg}
              alt="Mặt cắt kiến trúc ban ngày"
              className="sig-bg-plate"
            />
            <img
              src={nightImg}
              alt=""
              aria-hidden="true"
              className="sig-bg-plate sig-night-layer"
              style={{ opacity: solar / 100 }}
            />
          </div>
          <div className="sig-cutaway-vignette" />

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
          <div className="sig-floor-dropdown">
            <button
              type="button"
              className="sig-dropdown-btn"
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
                    ? "A0604 · Tầng 6 · Penthouse"
                    : `${activeUnit?.id ?? "A0302"} · ${activeBand.title}`}
                </strong>
              </div>
              <ChevronDown
                size={16}
                className={`sig-dd-chevron ${floorMenuOpen ? "is-open" : ""}`}
              />
            </button>
            <div className={`sig-dropdown-menu ${floorMenuOpen ? "is-open" : ""}`} role="menu">
              {FLOOR_BANDS.map((band) => (
                <button
                  key={band.key}
                  type="button"
                  role="menuitem"
                  className={band.key === activeBandKey ? "is-selected" : ""}
                  onClick={() => {
                    setActiveBandKey(band.key);
                    openMode(band.key === "PH" ? "cutaway-penthouse" : "cutaway-unit");
                  }}
                >
                  <strong>{band.key === "PH" ? "Penthouse A0604 · Tầng 6" : `${band.label} · ${band.unitId}`}</strong>
                  <small>{band.title} · {band.hint}</small>
                </button>
              ))}
              <button
                type="button"
                role="menuitem"
                onClick={() => openMode("arrival")}
              >
                <strong>Arrival · Sảnh đón</strong>
                <small>Tầng trệt · 3 phối cảnh</small>
              </button>
            </div>
          </div>

          {/* Numbered Interactive Room Hotspots with 3D Parallax Depth */}
          <div
            className="sig-pins-layer"
            style={{
              transform: `translate3d(${tilt.y * 2.2}px, ${-tilt.x * 2.2}px, 0)`,
            }}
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
            <Link href={`/properties/${activeUnit?.id ?? "A0302"}`}>Hồ sơ căn ↗</Link>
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
            {panoMode === "sphere" && activeUnit?.id==="A0302"&&activeRoom.equirect ? (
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
                <small>{panoMode === "sphere" ? "360° SPHERE · WEBGL" : "ẢNH PHỐI CẢNH"}</small>
              </div>
            </div>

            {fallback&&<div role="status" className="pano-warning">Không tải được 360°. Đang xem ảnh phối cảnh.</div>}
            {!fallback&&!hintHidden && (
              <div className="sig-pano-hint">
                {panoMode === "sphere"
                  ? "KÉO ĐỂ XOAY CẦU 360° · CUỘN ĐỂ ZOOM · PHÍM ← → ↑ ↓"
                  : "KÉO NGANG HOẶC DÙNG PHÍM ← → ĐỂ XEM ẢNH"}
              </div>
            )}

            <div className="sig-pano-top-right">
              {activeUnit?.id==="A0302"&&activeRoom.equirect && (
                <button
                  type="button"
                  className="sig-pano-mode-btn"
                  onClick={() => {
                    setFallback(false);
                    const angles:Record<string,number>={living:window.innerWidth<600?290:269,master:328,dining:45,terrace:276,bath:0};
                    setYaw(panoMode==="sphere"?68:angles[activeRoom.id]??0);
                    setPitch(0);
                    setPanoMode(panoMode==="sphere"?"editorial":"sphere");
                    sound("ui.toggle");
                  }}
                >
                  <Compass size={14} />
                  <span>{panoMode === "sphere" ? "Ảnh phối cảnh" : "Cầu 360° WebGL"}</span>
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
                  {mode === "cutaway-penthouse" ? "A0604 · Tầng 6 · THE CROWN" : `${activeUnit?.id ?? "A0302"} · ${activeBand.title.toUpperCase()}`} · ROOM {activeRoom.num}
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
                  href={`/appointments?property=${activeUnit?.id ?? "A0302"}`}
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
