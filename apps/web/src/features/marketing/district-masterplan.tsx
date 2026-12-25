"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Heart, Columns2, Box } from "lucide-react";
import { useDemo } from "@/services/store";
import { compactMoney } from "@/domain/format";
import { statusNames } from "@/domain/reservation";
import { sound } from "@/lib/sound";
import { BackButton } from "@/components/back-button";
import { LuxurySelect } from "@/components/luxury-select";
import "./district-masterplan.css";

const VIEW_ANGLES = [
  {
    id: "all",
    label: "Toàn khu",
    image: "/images/signature/river-maquette-all.webp",
    origin: "50% 50%",
    scale: 1.0,
  },
  {
    id: "north",
    label: "Hướng Bắc",
    image: "/images/signature/river-maquette-north.webp",
    origin: "50% 50%",
    scale: 1.0,
  },
  {
    id: "south",
    label: "Hướng Nam",
    image: "/images/signature/river-maquette-south.webp",
    origin: "50% 50%",
    scale: 1.0,
  },
  {
    id: "east",
    label: "Hướng Đông",
    image: "/images/signature/river-maquette-east.webp",
    origin: "50% 50%",
    scale: 1.0,
  },
  {
    id: "west",
    label: "Hướng Tây",
    image: "/images/signature/river-maquette-west.webp",
    origin: "50% 50%",
    scale: 1.0,
  },
];

export function DistrictMasterplan({ onSwitchWebGL }: { onSwitchWebGL: () => void }) {
  const { data, run, notify } = useDemo();
  const [angle, setAngle] = useState("all");
  const [tower, setTower] = useState<string>("");
  const [onlyAvailable, setOnlyAvailable] = useState(true);
  const [floor, setFloor] = useState<number>(0);
  const [beds, setBeds] = useState<number>(0);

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

  const hasFilters = Boolean(tower || floor || beds || !onlyAvailable);

  return (
    <section className="river-mp" aria-label="Tổng mặt bằng tương tác The Stillwater">
      <div className="river-mp-stage">
        <img
          key={currentAngle.id}
          src={currentAngle.image}
          alt={`Tổng mặt bằng The Stillwater — ${currentAngle.label}`}
          className="river-mp-bg"
          style={{
            transformOrigin: currentAngle.origin,
            transform: `scale(${currentAngle.scale})`,
          }}
        />
        <div className="river-mp-scrim" />

        {/* Sleek Top Navigation Strip Directly Over Daylight River Sky (Image 6 parity) */}
        <header className="river-mp-topbar">
          <div className="river-topbar-left">
            <BackButton href="/" tone="dark" label="Trang chủ" />
            <div className="river-brand-mark">
              <strong>ARVESSA</strong>
              <span>THE STILLWATER</span>
            </div>
          </div>
          <nav className="river-topbar-links" aria-label="Điều hướng nhanh tổng mặt bằng">
            <Link href="/discover">Bộ sưu tập</Link>
            <Link href="/showroom">Showroom 3D</Link>
            <Link href="/compare">So sánh ({data.comparisons.length})</Link>
            <button type="button" className="river-switch-webgl" onClick={onSwitchWebGL}>
              <Box size={15} />
              <span>Mô hình khối 3D (WebGL)</span>
            </button>
          </nav>
        </header>

        {/* Left Smoked-Glass Offer Rail */}
        <aside className="river-mp-rail" aria-label="Bộ lọc và danh sách căn hộ">
          <div className="river-rail-title">
            <small>MASTERPLAN · RIVER VIEW</small>
            <h1>Chọn tòa tháp &amp; căn hộ</h1>
          </div>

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
              <span>Chỉ căn trống</span>
            </label>
          </div>

          <div className="river-rail-count">
            <span>Kết quả: <b>{filtered.length}</b> căn</span>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setTower("");
                  setFloor(0);
                  setBeds(0);
                  setOnlyAvailable(true);
                  sound("ui.tap");
                }}
              >
                Xóa bộ lọc
              </button>
            )}
          </div>

          <div className="river-offer-grid">
            {filtered.slice(0, 14).map((u) => {
              const fav = data.favorites.includes(u.id);
              const cmp = data.comparisons.includes(u.id);
              const planThumb =
                u.beds === 1
                  ? "/images/signature/unit-plan-1br.webp"
                  : u.beds >= 3
                    ? "/images/signature/unit-plan-3br.webp"
                    : "/images/signature/unit-plan-2br.webp";
              return (
                <article key={u.id} className="river-offer-card">
                  <div className="river-offer-top">
                    <span className={`river-pill-status is-${u.availability.toLowerCase()}`}>
                      {statusNames[u.availability]}
                    </span>
                    <div className="river-offer-icons">
                      <button
                        type="button"
                        aria-label={fav ? `Bỏ yêu thích ${u.id}` : `Yêu thích ${u.id}`}
                        aria-pressed={fav}
                        onClick={() => void run({ type: "favorite", id: u.id })}
                      >
                        <Heart size={13} fill={fav ? "currentColor" : "none"} />
                      </button>
                      <button
                        type="button"
                        aria-label={`So sánh ${u.id}`}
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
                  <img
                    src={planThumb}
                    alt={`Mặt cắt tham khảo ${u.id}`}
                    className="river-offer-thumb"
                  />
                  <h3>{u.id}</h3>
                  <p>
                    {u.area} m² · Tầng {u.floor} · {u.beds} PN
                    <br />
                    Hướng {u.direction}
                  </p>
                  <div className="river-offer-bottom">
                    <strong>{compactMoney(u.price)}</strong>
                    <Link href={`/properties/${u.id}`} aria-label={`Xem chi tiết ${u.id}`}>
                      <ArrowUpRight size={14} />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </aside>

        {/* Interactive Tower Markers on Daylight Studio Maquette */}
        <button
          type="button"
          className={`river-tower-pin is-a ${tower === "A" ? "is-selected" : ""}`}
          onClick={() => {
            setTower(tower === "A" ? "" : "A");
            setAngle("west");
            sound("spatial.floor");
          }}
        >
          <strong>Tháp A</strong>
          <span>{towerAAvail} căn trống</span>
        </button>

        <button
          type="button"
          className={`river-tower-pin is-b ${tower === "B" ? "is-selected" : ""}`}
          onClick={() => {
            setTower(tower === "B" ? "" : "B");
            setAngle("east");
            sound("spatial.floor");
          }}
        >
          <strong>Tháp B</strong>
          <span>{towerBAvail} căn trống</span>
        </button>

        <Link href="/showroom" className="river-tower-pin is-club">
          <strong>Showroom 3D</strong>
          <span>Mở mặt cắt &amp; 360° ↗</span>
        </Link>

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
              <img
                src={v.image}
                alt=""
                style={{ objectPosition: v.origin }}
              />
              <span>{v.label}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
