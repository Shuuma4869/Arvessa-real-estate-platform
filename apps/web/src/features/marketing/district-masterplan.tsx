"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Heart,
  Columns2,
  Box,
  Compass,
  SlidersHorizontal,
  X,
  ChevronUp,
  ChevronDown,
  MapPin,
} from "lucide-react";
import { useDemo } from "@/services/store";
import { compactMoney } from "@/domain/format";
import { statusNames } from "@/domain/reservation";
import { sound } from "@/lib/sound";
import { BackButton } from "@/components/back-button";
import { LuxurySelect } from "@/components/luxury-select";
import "./district-masterplan.css";

const VIEW_ANGLES = [
  { id: "all", label: "Toàn khu", image: "/images/signature/river-maquette-all.webp", compassDeg: 0 },
  { id: "north", label: "Hướng Bắc", image: "/images/signature/river-maquette-north.webp", compassDeg: 0 },
  { id: "south", label: "Hướng Nam", image: "/images/signature/river-maquette-south.webp", compassDeg: 180 },
  { id: "east", label: "Hướng Đông", image: "/images/signature/river-maquette-east.webp", compassDeg: 90 },
  { id: "west", label: "Hướng Tây", image: "/images/signature/river-maquette-west.webp", compassDeg: -90 },
];

type SheetState = "closed" | "peek" | "expanded";

export function DistrictMasterplan({ onSwitchWebGL }: { onSwitchWebGL: () => void }) {
  const { ready, data, run, notify } = useDemo();
  const [angle, setAngle] = useState("all");
  const [tower, setTower] = useState<string>("");
  const [onlyAvailable, setOnlyAvailable] = useState(true);
  const [floor, setFloor] = useState<number>(0);
  const [beds, setBeds] = useState<number>(0);
  const [selectedId, setSelectedId] = useState<string>("A0302");
  const [desktopOpen, setDesktopOpen] = useState(false);
  const [sheetState, setSheetState] = useState<SheetState>("peek");

  const stillwaterUnits = useMemo(
    () => data.properties.filter((p) => p.projectId === "stillwater"),
    [data.properties],
  );

  const filtered = useMemo(
    () =>
      stillwaterUnits.filter(
        (u) =>
          (!tower || u.tower === tower) &&
          (!floor || u.floor === floor) &&
          (!beds || u.beds === beds) &&
          (!onlyAvailable || u.availability === "AVAILABLE"),
      ),
    [stillwaterUnits, tower, floor, beds, onlyAvailable],
  );

  const currentAngle = VIEW_ANGLES.find((v) => v.id === angle) ?? VIEW_ANGLES[0];
  const towerAAvail = stillwaterUnits.filter((u) => u.tower === "A" && u.availability === "AVAILABLE").length;
  const towerBAvail = stillwaterUnits.filter((u) => u.tower === "B" && u.availability === "AVAILABLE").length;
  const selectedUnit = stillwaterUnits.find((u) => u.id === selectedId) ?? null;
  const selectedHiddenByFilter = Boolean(
    selectedUnit && !filtered.some((u) => u.id === selectedUnit.id),
  );
  const hasFilters = Boolean(tower || floor || beds || !onlyAvailable);

  const resetFilters = () => {
    setTower("");
    setFloor(0);
    setBeds(0);
    setOnlyAvailable(false);
    sound("ui.tap");
  };

  const pickTower = (nextTower: "A" | "B") => {
    const toggled = tower === nextTower ? "" : nextTower;
    setTower(toggled);
    setAngle(nextTower === "A" ? "west" : "east");
    setDesktopOpen(true);
    setSheetState("peek");
    sound("spatial.floor");
  };

  const pickUnit = (id: string) => {
    setSelectedId(id);
    const unit = stillwaterUnits.find((u) => u.id === id);
    if (unit) {
      setAngle(unit.tower === "A" ? "west" : "east");
    }
    sound("selection");
  };

  return (
    <section
      className="river-mp"
      data-sheet={sheetState}
      data-drawer={desktopOpen ? "open" : "closed"}
      aria-label="Tổng mặt bằng tương tác The Stillwater"
    >
      <div className="river-mp-stage">
        <img
          key={currentAngle.id}
          src={currentAngle.image}
          alt={`Tổng mặt bằng The Stillwater — ${currentAngle.label}`}
          className="river-mp-bg"
        />
        <div className="river-mp-scrim" />

        {/* Clean Topbar — Zero Mobile Clipping */}
        <header className="river-mp-topbar">
          <div className="river-topbar-left">
            <BackButton href="/" tone="dark" label="Trang chủ" />
            <div className="river-brand-mark">
              <strong>ARVESSA</strong>
              <span>THE STILLWATER</span>
            </div>
            <button
              type="button"
              className="river-drawer-toggle"
              aria-expanded={desktopOpen}
              onClick={() => {
                setDesktopOpen((v) => !v);
                setSheetState((s) => (s === "closed" ? "peek" : s === "peek" ? "expanded" : "closed"));
              }}
            >
              <SlidersHorizontal size={14} />
              <span>Danh sách ({filtered.length})</span>
            </button>
          </div>
          <nav className="river-topbar-links" aria-label="Điều hướng nhanh tổng mặt bằng">
            <Link href="/projects">Dự án</Link>
            <Link href="/discover">Tìm căn</Link>
            <Link href="/showroom?view=cinema&unit=A0302">Showroom 3D</Link>
            <Link href="/compare">So sánh ({data.comparisons.length})</Link>
            <button type="button" className="river-switch-webgl" onClick={onSwitchWebGL}>
              <Box size={15} />
              <span className="label-desktop">Mô hình khối 3D</span>
              <span className="label-mobile">3D WebGL</span>
            </button>
          </nav>
        </header>

        {/* Site Orientation Compass & Legend (Map-First Clarity) */}
        <div className="river-site-legend" aria-label="Chú giải và định hướng mặt bằng">
          <div className="river-compass" title="Định hướng sơ đồ minh họa">
            <Compass
              size={16}
              style={{ transform: `rotate(${currentAngle.compassDeg}deg)` }}
            />
            <span>BẮC · MẶT SÔNG</span>
          </div>
          <div className="river-legend-items">
            <span><i className="dot is-avail" /> Còn trống</span>
            <span><i className="dot is-held" /> Đang giữ</span>
            <span><i className="dot is-res" /> Đã cọc</span>
            <span><i className="dot is-sold" /> Đã bán</span>
          </div>
        </div>

        {/* Interactive Tower Markers on Aerial Maquette */}
        <button
          type="button"
          className={`river-tower-pin is-a ${tower === "A" || selectedUnit?.tower === "A" ? "is-selected" : ""}`}
          onClick={() => pickTower("A")}
        >
          <strong>Tháp A · Phía Tây</strong>
          <span>{towerAAvail} căn trống · Căn mẫu A0302</span>
        </button>

        <button
          type="button"
          className={`river-tower-pin is-b ${tower === "B" || selectedUnit?.tower === "B" ? "is-selected" : ""}`}
          onClick={() => pickTower("B")}
        >
          <strong>Tháp B · Phía Đông</strong>
          <span>{towerBAvail} căn trống · Lối đón trung tâm</span>
        </button>

        <Link
          href={selectedUnit ? `/showroom?view=cinema&unit=${selectedUnit.id}` : "/showroom"}
          className="river-tower-pin is-club"
        >
          <strong>Sân vườn &amp; Hồ bơi nội khu</strong>
          <span>Vào Showroom 3D ({selectedUnit?.id ?? "A0302"}) ↗</span>
        </Link>

        {/* Collapsible Desktop Panel / 3-State Mobile Bottom Sheet */}
        <aside className="river-mp-rail" aria-label="Bộ lọc và danh sách căn hộ">
          <div className="river-sheet-bar">
            <div className="river-rail-title">
              <small>TỔNG MẶT BẰNG · THE STILLWATER</small>
              <h1>Chọn tòa tháp &amp; căn hộ</h1>
            </div>
            <div className="river-sheet-controls">
              <button
                type="button"
                className="river-sheet-btn mobile-only"
                aria-label={sheetState === "expanded" ? "Thu gọn bảng" : "Mở rộng bảng"}
                onClick={() =>
                  setSheetState((s) => (s === "expanded" ? "peek" : "expanded"))
                }
              >
                {sheetState === "expanded" ? <ChevronDown size={15} /> : <ChevronUp size={15} />}
                <span>{sheetState === "expanded" ? "Xem nhanh" : "Mở rộng"}</span>
              </button>
              <button
                type="button"
                className="river-sheet-btn"
                aria-label="Đóng bảng danh sách để xem trọn mặt bằng"
                onClick={() => {
                  setDesktopOpen(false);
                  setSheetState("closed");
                }}
              >
                <X size={15} />
              </button>
            </div>
          </div>

          {selectedUnit && (
            <div className="river-selected-strip" role="status">
              <div>
                <small><MapPin size={12} /> CĂN ĐANG CHỌN · THÁP {selectedUnit.tower}</small>
                <strong>
                  {selectedUnit.id} · {selectedUnit.area} m² · Tầng {selectedUnit.floor} · {compactMoney(selectedUnit.price)}
                </strong>
                <span>{statusNames[selectedUnit.availability]} · Hướng {selectedUnit.direction}</span>
              </div>
              <div className="river-selected-actions">
                <Link href={`/properties/${selectedUnit.id}`}>Hồ sơ ↗</Link>
                <Link href={`/showroom?view=cinema&unit=${selectedUnit.id}`}>3D</Link>
                <Link href={`/appointments?property=${selectedUnit.id}`}>Đặt lịch</Link>
              </div>
            </div>
          )}

          {selectedHiddenByFilter && selectedUnit && (
            <div className="river-filter-notice" role="status">
              <span>
                Căn <b>{selectedUnit.id}</b> không khớp bộ lọc hiện tại (giữ nguyên lựa chọn, không tự đổi căn).
              </span>
              <button type="button" onClick={resetFilters}>Khôi phục bộ lọc</button>
            </div>
          )}

          <div className="river-rail-filters">
            <LuxurySelect
              ariaLabel="Lọc theo tháp"
              tone="dark"
              size="sm"
              value={tower}
              onChange={setTower}
              options={[
                { value: "", label: "Tất cả tháp" },
                { value: "A", label: `Tháp A (${towerAAvail} trống)` },
                { value: "B", label: `Tháp B (${towerBAvail} trống)` },
              ]}
            />
            <LuxurySelect
              ariaLabel="Lọc theo tầng"
              tone="dark"
              size="sm"
              value={String(floor)}
              onChange={(v) => setFloor(Number(v))}
              options={[
                { value: "0", label: "Mọi tầng" },
                ...[1, 2, 3, 4, 5, 6].map((f) => ({
                  value: String(f),
                  label: `Tầng ${f}`,
                })),
              ]}
            />
            <LuxurySelect
              ariaLabel="Số phòng ngủ"
              tone="dark"
              size="sm"
              value={String(beds)}
              onChange={(v) => setBeds(Number(v))}
              options={[
                { value: "0", label: "Tất cả số PN" },
                { value: "1", label: "1 phòng ngủ" },
                { value: "2", label: "2 phòng ngủ" },
                { value: "3", label: "3 phòng ngủ+" },
              ]}
            />
            <label className="river-check">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={(e) => setOnlyAvailable(e.target.checked)}
              />
              <span>Chỉ căn còn trống</span>
            </label>
          </div>

          <div className="river-rail-count">
            <span>Kết quả: <b>{filtered.length}</b> / {stillwaterUnits.length} căn</span>
            {hasFilters && (
              <button type="button" onClick={resetFilters}>
                Đặt lại bộ lọc
              </button>
            )}
          </div>

          <div className="river-offer-grid">
            {filtered.slice(0, 18).map((u) => {
              const fav = data.favorites.includes(u.id);
              const cmp = data.comparisons.includes(u.id);
              const isSelected = selectedId === u.id;
              const planThumb =
                u.beds === 1
                  ? "/images/signature/unit-plan-1br.webp"
                  : u.beds >= 3
                    ? "/images/signature/unit-plan-3br.webp"
                    : "/images/signature/unit-plan-2br.webp";
              return (
                <article
                  key={u.id}
                  className={`river-offer-card ${isSelected ? "is-selected" : ""}`}
                >
                  <div className="river-offer-top">
                    <span className={`river-pill-status is-${u.availability.toLowerCase()}`}>
                      {statusNames[u.availability]}
                    </span>
                    <div className="river-offer-icons">
                      <button
                        type="button"
                        aria-label={fav ? `Bỏ yêu thích ${u.id}` : `Yêu thích ${u.id}`}
                        disabled={!ready}
                        aria-pressed={fav}
                        onClick={() => void run({ type: "favorite", id: u.id })}
                      >
                        <Heart size={13} fill={fav ? "currentColor" : "none"} />
                      </button>
                      <button
                        type="button"
                        aria-label={`So sánh ${u.id}`}
                        disabled={!ready}
                        aria-pressed={cmp}
                        onClick={() =>
                          void run({ type: "compare", id: u.id }).catch((e) =>
                            notify(e instanceof Error ? e.message : "Đã đủ 4 căn so sánh."),
                          )
                        }
                      >
                        <Columns2 size={13} />
                      </button>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="river-offer-pick"
                    aria-pressed={isSelected}
                    onClick={() => pickUnit(u.id)}
                  >
                    <img
                      src={planThumb}
                      alt={`Mặt cắt tham khảo ${u.id}`}
                      className="river-offer-thumb"
                    />
                    <h3>{u.id}</h3>
                    <p>
                      {u.area} m² · Tầng {u.floor} · {u.beds} PN · {u.direction}
                    </p>
                  </button>
                  <div className="river-offer-bottom">
                    <strong>{compactMoney(u.price)}</strong>
                    <Link href={`/properties/${u.id}`} aria-label={`Xem chi tiết ${u.id}`}>
                      <ArrowUpRight size={14} />
                    </Link>
                  </div>
                </article>
              );
            })}
            {!filtered.length && (
              <div className="river-empty">
                <p>Không có căn khớp điều kiện lọc.</p>
                <button type="button" onClick={resetFilters}>Hiện toàn bộ 48 căn</button>
              </div>
            )}
          </div>
        </aside>

        {/* Bottom Camera Angle Selection Dock */}
        <div className="river-view-dock" role="group" aria-label="Chọn góc nhìn tổng mặt bằng">
          {VIEW_ANGLES.map((v) => (
            <button
              key={v.id}
              type="button"
              aria-pressed={angle === v.id}
              onClick={() => {
                setAngle(v.id);
                sound("selection");
              }}
            >
              <img src={v.image} alt="" />
              <span>{v.label}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
