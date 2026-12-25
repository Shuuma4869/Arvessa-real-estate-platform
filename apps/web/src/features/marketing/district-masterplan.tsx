"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Heart, Columns2, Box } from "lucide-react";
import { useDemo } from "@/services/store";
import { compactMoney } from "@/domain/format";
import { statusNames } from "@/domain/reservation";
import { sound } from "@/lib/sound";
import "./district-masterplan.css";

const VIEW_ANGLES = [
  { id: "all", label: "Toàn khu", origin: "50% 50%", scale: 1.0 },
  { id: "north", label: "Hướng Bắc", origin: "50% 25%", scale: 1.15 },
  { id: "south", label: "Hướng Nam", origin: "50% 78%", scale: 1.14 },
  { id: "east", label: "Tháp B (Đông)", origin: "74% 48%", scale: 1.18 },
  { id: "west", label: "Tháp A (Tây)", origin: "26% 48%", scale: 1.18 },
];

export function DistrictMasterplan({ onSwitchWebGL }: { onSwitchWebGL: () => void }) {
  const { data, run, notify } = useDemo();
  const [angle, setAngle] = useState("all");
  const [tower, setTower] = useState<string>("");
  const [onlyAvailable, setOnlyAvailable] = useState(true);
  const [floor, setFloor] = useState<number>(0);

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
          (!onlyAvailable || u.availability === "AVAILABLE"),
      ),
    [stillwaterUnits, tower, floor, onlyAvailable],
  );

  const currentAngle = VIEW_ANGLES.find((v) => v.id === angle) ?? VIEW_ANGLES[0];
  const towerAAvail = stillwaterUnits.filter((u) => u.tower === "A" && u.availability === "AVAILABLE").length;
  const towerBAvail = stillwaterUnits.filter((u) => u.tower === "B" && u.availability === "AVAILABLE").length;

  return (
    <section className="river-mp" aria-label="Tổng mặt bằng tương tác The Stillwater">
      <div className="river-mp-stage">
        <img
          src="/images/signature/stillwater-aerial-masterplan.webp"
          alt="Toàn cảnh khu dân cư ven sông The Stillwater"
          className="river-mp-bg"
          style={{
            transformOrigin: currentAngle.origin,
            transform: `scale(${currentAngle.scale})`,
          }}
        />
        <div className="river-mp-scrim" />

        {/* Top Header Inside Aerial Stage */}
        <div className="river-mp-header">
          <div>
            <small>THE STILLWATER · MASTERPLAN</small>
            <h1>Chọn tòa tháp &amp; căn hộ</h1>
          </div>
          <button type="button" className="river-switch-webgl" onClick={onSwitchWebGL}>
            <Box size={15} />
            <span>Mô hình khối 3D (WebGL)</span>
          </button>
        </div>

        {/* Left Smoked-Glass Offer Rail */}
        <aside className="river-mp-rail" aria-label="Bộ lọc và danh sách căn hộ">
          <div className="river-rail-filters">
            <select
              aria-label="Lọc theo tháp"
              value={tower}
              onChange={(e) => {
                setTower(e.target.value);
                sound("ui.select");
              }}
            >
              <option value="">Tất cả tháp</option>
              <option value="A">Tháp A ({towerAAvail} trống)</option>
              <option value="B">Tháp B ({towerBAvail} trống)</option>
            </select>
            <select
              aria-label="Lọc theo tầng"
              value={floor}
              onChange={(e) => {
                setFloor(Number(e.target.value));
                sound("ui.select");
              }}
            >
              <option value={0}>Mọi tầng</option>
              {[1, 2, 3, 4, 5, 6].map((f) => (
                <option key={f} value={f}>
                  Tầng {f}
                </option>
              ))}
            </select>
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
            {tower && (
              <button type="button" onClick={() => setTower("")}>
                Xóa lọc
              </button>
            )}
          </div>

          <div className="river-offer-grid">
            {filtered.slice(0, 12).map((u) => {
              const fav = data.favorites.includes(u.id);
              const cmp = data.comparisons.includes(u.id);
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
                    src="/images/signature/stillwater-cutaway-day.webp"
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

        {/* Interactive Tower Markers on Aerial */}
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
                src="/images/signature/stillwater-aerial-masterplan.webp"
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
