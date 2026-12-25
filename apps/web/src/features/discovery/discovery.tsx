"use client";
import { council } from "@/lib/council";
import { propertyVisual } from "@/lib/visual-assets";
import { ArtImage } from "@/components/art-image";
import { BackButton } from "@/components/back-button";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Grid2X2,
  List,
  SlidersHorizontal,
  Map,
  ArrowRight,
} from "lucide-react";
import { useDemo } from "@/services/store";
import { Property } from "@/domain/types";
import { filterProperties } from "@/domain/discovery";
import { money } from "@/domain/format";
import { PropertyCard } from "./property-card";
import "../marketing/public-spatial.css";
import {
  Button,
  Empty,
  Field,
  Modal,
  LinkButton,
  Action,
  Badge,
} from "@/components/ui";
export default function Discovery() {
  const { data, run } = useDemo(),
    router = useRouter(),
    params = useSearchParams();
  const view=params.get("display")||"grid";
  const count=Math.max(8,Math.min(data.properties.length,Number(params.get("shown"))||8));
  const
    [mobile, setMobile] = useState(false),

    [quick, setQuick] = useState<Property | null>(null),
    [save, setSave] = useState(false),
    [name, setName] = useState(""),
    [error, setError] = useState(false);
  const q = new URLSearchParams(params.toString());
  const address = data.projects.find(p=>p.published && p.id===params.get("projectId"));
  const filtered = filterProperties(data.properties, q);
  const change = (key: string, value: string) => {
    const next = new URLSearchParams(location.search);
    if(key!=="shown"&&key!=="display")next.delete("shown");
    if (value) next.set(key, value);
    else next.delete(key);
    window.history.replaceState(null,"",`/discover?${next}`);
  };
  const select = (
    label: string,
    key: string,
    options: string[] | { value: string; label: string }[],
  ) => (
    <Field label={label}>
      <select
        value={params.get(key) || ""}
        onChange={(e) => change(key, e.target.value)}
      >
        <option value="">Tất cả</option>
        {options.map((o) =>
          typeof o === "string" ? (
            <option key={o}>{o}</option>
          ) : (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ),
        )}
      </select>
    </Field>
  );
  return (
    <main id="main" className="public-page container curated-discovery">
      <div className="page-back-row">
        <BackButton href="/" tone="light" label="Trang chủ" />
      </div>
      <div className="discovery-intro">
        <div className="page-heading">
          <p className="eyebrow">CURATED RESIDENCES / BỘ SƯU TẬP</p>
          <h1>
            {address?.name ?? "Bộ sưu tập căn hộ"}
          </h1>
          <p>
            {address?.location ?? "Chọn dự án, sau đó lọc theo diện tích, số phòng và khoảng giá."} Giá và tình trạng căn là dữ liệu demo.
          </p>
          {address && <Link className="underlined-link" href={`/projects/${address.id}#masterplan`}>Chọn trên tổng mặt bằng ↗</Link>}
        </div>
        <nav className="discovery-addresses" aria-label="Lọc nhanh theo dự án">
          {data.projects
            .filter((project) => project.published)
            .map((project) => {
              const units = data.properties.filter(
                (unit) => unit.projectId === project.id,
              );
              const active = params.get("projectId") === project.id;
              return (
                <button
                  key={project.id}
                  aria-pressed={active}
                  onClick={() => change("projectId", active ? "" : project.id)}
                >
                  <ArtImage
                    src={project.image}
                    projectId={project.id}
                    alt=""
                    width={148}
                    height={105}
                    sizes="(max-width:750px) 33vw, 140px"
                  />
                  <span>
                    <strong>{project.name}</strong>
                    <small>
                      {units.filter(u=>u.availability==="AVAILABLE").length}/{units.length} căn trống
                    </small>
                  </span>
                  <ArrowRight size={15} />
                </button>
              );
            })}
        </nav>
      </div>
      <div className="discovery-layout" data-council={council || undefined}>
        <aside
          className={`filter-panel ${mobile ? "open" : ""}`}
          aria-label="Bộ lọc bất động sản"
        >
          <div className="actions">
            <h3>Bộ lọc tìm kiếm</h3>
            <button
              className="text-button"
              onClick={() => router.replace("/discover", { scroll: false })}
            >
              Đặt lại
            </button>
          </div>
          <Field label="Tên hoặc mã căn">
            <input
              value={params.get("q") || ""}
              onChange={(e) => change("q", e.target.value)}
              placeholder="Ví dụ A0302"
            />
          </Field>
          {select(
            "Dự án / Địa điểm",
            "projectId",
            data.projects.map((p) => ({
              value: p.id,
              label: `${p.name} · ${p.location.split(" · ")[1]}`,
            })),
          )}
          {select("Loại hình", "type", ["Căn hộ", "Penthouse"])}
          <div className="range-fields">
            <Field label="Giá từ (tỷ)">
              <input
                type="number"
                min="0"
                value={params.get("minPrice") || ""}
                onChange={(e) => change("minPrice", e.target.value)}
              />
            </Field>
            <Field label="Giá đến (tỷ)">
              <input
                type="number"
                min="0"
                value={params.get("maxPrice") || ""}
                onChange={(e) => change("maxPrice", e.target.value)}
              />
            </Field>
          </div>
          <div className="range-fields">
            <Field label="Diện tích từ (m²)">
              <input
                type="number"
                min="0"
                value={params.get("minArea") || ""}
                onChange={(e) => change("minArea", e.target.value)}
              />
            </Field>
            <Field label="Diện tích đến (m²)">
              <input
                type="number"
                min="0"
                value={params.get("maxArea") || ""}
                onChange={(e) => change("maxArea", e.target.value)}
              />
            </Field>
          </div>
          {select("Phòng ngủ", "beds", ["1", "2", "3"])}
          {select("Phòng tắm", "baths", ["1", "2"])}
          {select("Tầng", "floor", ["1", "2", "3", "4", "5", "6"])}
          {select("Hướng", "direction", ["Đông Nam", "Tây Bắc"])}
          {select("Tầm nhìn", "view", ["Sông", "Vườn"])}
          {select("Tình trạng", "availability", [
            { value: "AVAILABLE", label: "Còn trống" },
            { value: "HELD", label: "Đang giữ" },
            { value: "RESERVED", label: "Đã đặt cọc" },
            { value: "SOLD", label: "Đã bán" },
          ])}
          <Button className="secondary" onClick={() => setSave(true)}>
            Lưu tìm kiếm
          </Button>
        </aside>
        <section className="discovery-results">
          <div className="results-toolbar">
            <p aria-live="polite" aria-atomic="true">
              <strong>{filtered.length}</strong> không gian được tìm thấy · {filtered.filter(p=>p.availability==="AVAILABLE").length} căn trống
            </p>
            <Button
              className="secondary filter-mobile-button"
              onClick={() => setMobile(!mobile)}
            >
              <SlidersHorizontal size={16} />
              Bộ lọc
            </Button>
            <select
              aria-label="Sắp xếp bất động sản"
              value={params.get("sort") || "price-asc"}
              onChange={(e) => change("sort", e.target.value)}
            >
              <option value="price-asc">Giá tăng dần</option>
              <option value="price-desc">Giá giảm dần</option>
              <option value="area">Diện tích lớn nhất</option>
            </select>
            <div className="actions">
              {[
                [Grid2X2, "grid", "Dạng lưới"],
                [List, "list", "Dạng danh sách"],
                [Map, "map", "Sơ đồ vị trí"],
              ].map(([Icon, value, label]) => {
                const I = Icon as typeof Grid2X2;
                return (
                  <button
                    key={String(value)}
                    className="icon-button"
                    aria-label={String(label)}
                    aria-pressed={view === value}
                    onClick={() => change("display",String(value))}
                  >
                    <I size={17} />
                  </button>
                );
              })}
            </div>
          </div>
          {error ? (
            <Empty title="Chưa tải được danh sách">
              <Button onClick={() => setError(false)}>Thử lại</Button>
            </Empty>
          ) : !filtered.length ? (
            <Empty title="Chưa tìm thấy căn phù hợp">
              Mở rộng ngân sách hoặc bỏ bớt bộ lọc để xem thêm lựa chọn.
            </Empty>
          ) : view === "map" ? (
            <div className="panel discovery-map">
              {data.projects.map((project) => {
                const units = filtered.filter(
                  (unit) => unit.projectId === project.id,
                );
                if (!units.length) return null;
                return (
                  <section key={project.id}>
                    <header>
                      <h2>{project.name}</h2>
                      <Link href={`/projects/${project.id}#masterplan`}>
                        Tổng mặt bằng ↗
                      </Link>
                    </header>
                    {project.towers.map((tower) => {
                      const towerUnits = units.filter(
                        (unit) => unit.tower === tower,
                      );
                      if (!towerUnits.length) return null;
                      return (
                        <div key={tower}>
                          <h3>Tháp {tower}</h3>
                          {Array.from(
                            new Set(towerUnits.map((unit) => unit.floor)),
                          )
                            .sort((a, b) => b - a)
                            .map((floor) => (
                              <div className="discovery-level" key={floor}>
                                <strong>Tầng {floor}</strong>
                                <div>
                                  {towerUnits
                                    .filter((unit) => unit.floor === floor)
                                    .sort((a, b) => a.number - b.number)
                                    .map((unit) => (
                                      <button
                                        type="button"
                                        key={unit.id}
                                        className="unit-tile"
                                        data-status={unit.availability}
                                        onClick={() => setQuick(unit)}
                                      >
                                        {unit.id}
                                        <span>{unit.area} m²</span>
                                      </button>
                                    ))}
                                </div>
                              </div>
                            ))}
                        </div>
                      );
                    })}
                  </section>
                );
              })}
            </div>
          ) : (
            <>
              <div className={view === "grid" ? "property-grid" : "list-view"}>
                {filtered.slice(0, count).map((p) => (
                  <PropertyCard key={p.id} property={p} onQuick={setQuick} />
                ))}
              </div>
              {count < filtered.length && (
                <div className="form-actions">
                  <Button
                    className="secondary"
                    onClick={() => change("shown",String(count+8))}
                  >
                    Xem thêm 8 căn <ArrowRight size={16} />
                  </Button>
                </div>
              )}
            </>
          )}
          <details className="fine-print" style={{ marginTop: 35 }}>
            <summary>Công cụ kiểm tra demo</summary>
            <button className="text-button" onClick={() => setError(true)}>
              Mô phỏng lỗi tải danh sách
            </button>
          </details>
        </section>
      </div>
      {data.comparisons.length > 0 && (
        <div className="compare-bar">
          <span>{data.comparisons.length} căn đang so sánh</span>
          <Link className="button" href="/compare">
            Mở so sánh
          </Link>
        </div>
      )}
      {quick && (
        <Modal title={quick.name} onClose={() => setQuick(null)}>
          <ArtImage
            src={propertyVisual(quick)}
            projectId={quick.projectId}
            alt={`Minh họa ${quick.id}`}
            width="600"
            height="375"
          />
          <p style={{ marginTop: 20 }}>
            <Badge>{quick.availability}</Badge> · {quick.area} m² · {quick.beds}{" "}
            phòng ngủ
          </p>
          <h3>{money(quick.price)}</h3>
          <LinkButton href={`/properties/${quick.id}`}>
            Xem chi tiết căn
          </LinkButton>
        </Modal>
      )}
      {save && (
        <Modal title="Lưu bộ lọc tìm kiếm" onClose={() => setSave(false)}>
          <Field label="Tên bộ lọc">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Căn 2 phòng ngủ bên sông"
            />
          </Field>
          <div className="form-actions">
            <Action
              label="Lưu tìm kiếm"
              action={async () => {
                await run({ type: "search", name, query: q.toString() });
                setSave(false);
              }}
            />
          </div>
        </Modal>
      )}
    </main>
  );
}
