"use client";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Maximize,
  Minimize,
  Layers,
  ChevronLeft,
  ChevronRight,
  Moon,
  Sun,
  Sunset,
  RotateCcw,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useDemo } from "@/services/store";
import { statusNames } from "@/domain/reservation";
import FlagshipCanvas, { type ModelQuality } from "./flagship-canvas";
import PanoramaCanvas from "./panorama-canvas";
import type { ShowroomJourney } from "./flagship-flight";
import { layout, readVisit, site } from "./visit";
import "./residence-cinema.css";

import { council } from "@/lib/council";
import { useShore } from "./shore-sound";
import "./council.css";
const times = [
  ["midday", "Ban ngày", "10:30", Sun],
  ["golden", "Giờ vàng", "17:45", Sunset],
  ["evening", "Chạng vạng", "20:00", Moon],
] as const;
type Stage = "outside" | "loading" | "ready" | "inside" | "returning";
type Fields = Record<string, string | undefined>;
function update(fields: Fields, replace = false) {
  const url = new URL(location.href);
  for (const [key, value] of Object.entries(fields))
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  if (url.href === location.href) return;
  const source = new URL(location.href).searchParams;
  // Tag only levels added by this viewer. Shared links have no known parent.
  const previous = history.state?.visitParent;
  if (replace) history.replaceState({ visitParent: previous }, "", url);
  else
    history.pushState(
      {
        visitParent: fields.room
          ? "home"
          : fields.level && source.get("unit")
            ? "unit"
            : undefined,
      },
      "",
      url,
    );
}
const clearRoom = {
  room: undefined,
  level: undefined,
  scene: undefined,
  plate: undefined,
  walk: undefined,
  entry: undefined,
};
const homes = layout.rooms;

export default function ResidenceCinema() {
  const router = useRouter();
  const params = useSearchParams();
  const data = useDemo((s) => s.data);
  const { units, unit, tower, floor, matches, interior, sample, room } =
    readVisit(params, data.properties);
  const period =
    times.find((t) => t[0] === params.get("light"))?.[0] ?? "golden";
  const [still, setStill] = useState(false);
  const reduced = data.preferences.reducedMotion || still;
  const [bridge] = useState<NonNullable<ShowroomJourney["bridge"]>>(() => ({}));
  const [memory] = useState<ShowroomJourney["memory"]>(() => ({}));
  const [stage, setStage] = useState<Stage>(interior ? "loading" : "outside");
  const [towerReady, setTowerReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [preview, setPreview] = useState("");
  const [reframe, setReframe] = useState(0);
  const [focused, setFocused] = useState("");
  const [tourError, setTourError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [moving, setMoving] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  const focusReturn = useRef<HTMLElement | null>(null);
  const selector = useRef<HTMLSelectElement>(null);

  const inside = stage === "inside" && interior;
  const returning = stage === "returning";
  const pending = interior && !inside && !failed;
  const flat = params.get("plate") === "1";
  const tour = room?.id ?? "";
  const portal = council && interior && unit === sample && !!sample &&
    params.get("entry") === "glass" && params.get("walk") === "living" && (!tour || inside) && !failed;
  const [shellReady, setShellReady] = useState(false);
  const receiveShell = useCallback((ready: boolean) => {
    setShellReady(ready);
    if (!ready && new URLSearchParams(location.search).get("entry") === "glass")
      update({ entry: undefined, walk: undefined, room: "living" }, true);
  }, []);
  const station = council && inside && !failed &&
    homes.find(r => r.id === params.get("walk"))?.id || "";
  const walk = tour ? "" : station;
  function changeWalk(id?: string) {
    setPreview("");
    update({walk:id, entry:undefined, plate:undefined},true);
  }
  const opening =
    !!tour && inside && moving && focused !== tour && !reduced && !failed;
  const presenting = !!room && !opening;
  const [quiet, setQuiet] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [quality, setQuality] = useState<ModelQuality>();
  useEffect(()=>{
    if(!council)return;
    const behind=Array.from(document.querySelectorAll<HTMLElement>(".public-header:not([inert]),.public-footer:not([inert])"));
    for(const node of behind)node.inert=true;
    return ()=>{for(const node of behind)node.inert=false};
  },[]);
  const [optionsOpen,setOptionsOpen]=useState(false);
  const [sheet, setSheet] = useState(false);
  const [prepared, setPrepared] = useState(false);
  const [headingDeg, setHeadingDeg] = useState(0);
  const [hintDismissed, setHintDismissed] = useState(false);
  const bearing = useRef<HTMLSpanElement>(null);
  const compassCone = useRef<SVGGElement>(null);
  const inventory = useRef<HTMLSelectElement>(null);
  const sound = useShore(
    council && !failed && (!unit || unit === sample),
    inside || presenting,
    tour || walk || floor || "",
  );
  const [preloadError, setPreloadError] = useState(false);
  const apartmentFailure = useCallback(() => setPreloadError(true), []);
  if (interior && preloadError && !failed) setFailed(true);
  // Warm only the first visit. Leaving the apartment must free its WebGL context.
  const [visited, setVisited] = useState(false);
  if (inside && !visited) setVisited(true);
  // A deep link to A0302 already expresses intent. On a desktop connection the
  // apartment can decode while the first exterior frame compiles. The camera
  // still waits for BOTH onReady signals. Do not prefetch every inventory item.
  // Mobile and metered connections mount the interior only on entry.
  const [parallel, setParallel] = useState(false);
  useEffect(() => {
    const network = (navigator as Navigator & {connection?: {saveData?:boolean;effectiveType?:string}}).connection;
    if (council && window.innerWidth >= 1024 && !network?.saveData &&
        (!network?.effectiveType || network.effectiveType === "4g")) setParallel(true);
  }, []);
  const warm = council && !visited && !!unit && unit === sample && parallel && !failed;
  if (!warm && prepared && !interior) setPrepared(false);
  if (prepared && warm && stage === "loading" && interior) setStage("ready");
  if (!walk && quiet) setQuiet(false);
  if (!tour && expanded) setExpanded(false);
  function picker() {
    setSheet(true);
    requestAnimationFrame(() => inventory.current?.focus());
  }
  const card = homes.find((r) => r.id === preview);
  const unavailable = useCallback(() => setFailed(true), []);
  const unavailableTour = useCallback(() => setTourError(true), [setTourError]);
  const plan =
    "/properties/" +
    unit?.id +
    "?view=plan" +
    (tour ? "&room=" + tour : "") +
    "#residence";
  const district = new URLSearchParams({ view: "district" });
  if (params.get("angle")) district.set("angle", params.get("angle")!);
  if (tower) district.set("tower", tower);
  if (floor) district.set("floor", floor);
  if (unit) district.set("unit", unit.id);
  if (params.get("available") === "1") district.set("available", "1");
  for (const key of ["facing", "ceiling"]) {
    const value = params.get(key);
    if (value && (!unit || (key === "facing" ? value === unit.direction : unit.price <= Number(value) * 1e9))) district.set(key, value);
  }
  const parent = "/projects/stillwater?" + district + "#masterplan";
  // The URL is the destination. Renderer readiness cannot change the destination.
  if (!interior && stage !== "outside" && !returning) setStage("outside");
  if (interior && stage === "outside") setStage("loading");
  if (!tour && focused) setFocused("");
  if (!interior && moving) setMoving(false);
  if (!interior && preview) setPreview("");
  if (!tour && tourError) setTourError(false);
  function choose(id: string) {
    setSheet(false);
    const p = units.find((p) => p.id === id);
    if (
      p &&
      (params.get("available") !== "1" || p.availability === "AVAILABLE")
    )
      update({
        ...clearRoom,
        tower: p.tower,
        floor: String(p.floor),
        unit: id,
      });
  }
  function enter() {
    if (!sample) return;
    setMoving(false);
    update({
      unit: sample.id,
      tower: sample.tower,
      floor: String(sample.floor),
      level: "home",
    });
  }
  function open(id: string) {
    if (!homes.some((r) => r.id === id)) return;
    if (!tour && !preview)
      focusReturn.current = document.activeElement as HTMLElement;
    setPreview("");
    setMoving(!tour && inside && !walk);
    setTourError(false);
    update({ level: "home", room: id }, !!tour);
  }
  function back() {
    if (walk) {
      changeWalk();
      return;
    }
    if (preview) {
      setPreview("");
      const origin = focusReturn.current;
      (origin?.isConnected && !origin.hidden
        ? origin
        : selector.current
      )?.focus({ preventScroll: true });
      return;
    }
    if (tour) {
      setMoving(false);
      if (history.state?.visitParent === "home") history.back();
      else update({ room: undefined, level: "home" }, true);
      return;
    }
    if (inside && !reduced && !failed) {
      setStage("returning");
    }
    if (history.state?.visitParent === "unit" && params.get("light") === null)
      history.back();
    else update(clearRoom, true);
  }
  function change(step: number) {
    const index = homes.findIndex((r) => r.id === tour);
    open(homes[(index + step + homes.length) % homes.length].id);
  }
  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setStill(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  useEffect(() => {
    const d = modal.current!;
    if (presenting && !d.open) d.showModal();
    else if (!presenting && d.open) {
      d.close();
      (focusReturn.current?.isConnected
        ? focusReturn.current
        : selector.current
      )?.focus({ preventScroll: true });
    }
  }, [presenting]);
  useEffect(() => {
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || modal.current?.open) return;
      if (quiet) { e.preventDefault(); setQuiet(false); return; }
      if (interior || preview) {
        e.preventDefault();
        back();
      } else if (unit) update({ unit: undefined }, true);
      else if (floor) update({ floor: undefined }, true);
      else if (tower) update({ tower: undefined }, true);
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  });
  const crossing = stage === "ready" && towerReady && (!portal || shellReady);
  const primary = unit && unit !== sample;
  const allowed = matches.filter(
    (p) => params.get("available") !== "1" || p.availability === "AVAILABLE",
  );
  const visibleUnits =
    unit && !allowed.includes(unit) ? [unit, ...allowed] : allowed;
  const [zoom, setZoom] = useState(0);
  const options = units.filter((p) => !tower || p.tower === tower);
  function inspect(id: string) {
    const pin = Array.from(
      document.querySelectorAll<HTMLButtonElement>(".apartment [data-anchor]"),
    ).find((button) => button.dataset.anchor === id && !button.hidden);
    focusReturn.current = pin ?? selector.current;
    setPreview(id);
  }
  useEffect(() => {
    if (preview)
      document
        .querySelector<HTMLButtonElement>(".room-card button:last-child")
        ?.focus({ preventScroll: true });
  }, [preview]);
  return (
    <main
      className={council ? "cinema council" : "cinema"}
      data-options={optionsOpen}
      data-sheet={sheet}
      id="main"
      data-motion={reduced ? "reduced" : "full"}
      data-entry={portal ? "glass" : undefined}
      data-walk={!!walk}
      data-quiet={quiet}
      data-inside={inside}
      data-stage={stage}
      data-unit={unit?.id ?? ""}
    >
      {council ? (
        <header>
          <Link className="cinema-brand" href="/">
            ARVESSA
          </Link>
          <nav aria-label="Không gian The Stillwater">
            <Link href={parent} aria-label="Trở về tổng mặt bằng">
              <ArrowLeft size={17} /> <span>Tổng thể</span>
            </Link>
            <button
              aria-pressed={!interior}
              onClick={() => {
                if (walk) {
                  if (!reduced && !failed) setStage("returning");
                  update(clearRoom, true);
                } else if (interior) back();
                else setReframe(v=>v+1);
              }}
            >
              Tòa nhà
            </button>
            <button
              aria-pressed={interior}
              onClick={() =>
                interior
                  ? selector.current?.focus()
                  : unit === sample && unit
                    ? enter()
                    : unit
                      ? router.push(plan)
                      : picker()
              }
            >
              Căn hộ
            </button>
          </nav>
          {unit ? (
            <Link
              className="cinema-primary"
              href={"/appointments?property=" + unit.id + "&light=" + period + (walk ? "&room=" + walk : "")}
            >
              Đặt lịch xem ↗
            </Link>
          ) : (
            <button className="cinema-primary" onClick={picker}>
              Chọn căn
            </button>
          )}
        </header>
      ) : (
        <header>
          <Link href={parent} aria-label="Trở về tổng mặt bằng">
            <ArrowLeft size={18} />
            <span>Tổng mặt bằng</span>
          </Link>
          <Link className="cinema-brand" href="/">
            ARVESSA
          </Link>
          <div>
            {unit ? (
              <Link href={"/properties/" + unit.id}>Hồ sơ {unit.id} ↗</Link>
            ) : (
              <Link href="/discover">Tìm căn ↗</Link>
            )}
          </div>
        </header>
      )}
      {failed ? (
        <section className="cinema-failure">
          <h1>Chưa mở được mô hình 3D</h1>
          <button
            onClick={() => {
              setStage(interior ? "loading" : "outside");
              setTowerReady(false);
              setPreloadError(false);
              setFailed(false);
            }}
          >
            Thử lại
          </button>
          {unit ? (
            <>
              <Link href={plan}>Mặt bằng {unit.id} ↗</Link>
              <Link href={"/appointments?property=" + unit.id}>
                Đặt lịch xem căn {unit.id}
              </Link>
            </>
          ) : (
            <Link href={site + "#masterplan"}>Chọn căn trên mặt bằng</Link>
          )}
        </section>
      ) : (
        <>
          <div className="cinema-frame">
            <div
              className="cinema-layer tower"
              inert={inside || returning}
              aria-hidden={inside}
            >
              <FlagshipCanvas
                sceneName="Stillwater"
                quality={quality}
                reset={reframe}
                landscape
                selected={unit?.id ?? ""}
                view={unit ? "floor" : floor || tower ? "tower" : "perspective"}
                period={period}
                onFallback={unavailable}
                onSelect={choose}
                journey={{
                  cinema: true,
                  bridge,
                  portal,
                  entering: crossing || inside || returning,
                  returning,
                  returned: () => setStage("outside"),
                  memory,
                  arrive: () => {
                    if (crossing) setStage("inside");
                  },
                  tour: open,
                  onReady: () => setTowerReady(true),
                  describe: council
                    ? (id) => {
                        const item = units.find((u) => u.id === id);
                        return item
                          ? item.id +
                              " · " +
                              item.area +
                              " m²\nTầng " +
                              item.floor +
                              " · " +
                              statusNames[item.availability]
                          : id;
                      }
                    : undefined,
                  tower,
                  floor,
                }}
              />
            </div>
            {(interior || returning || warm) && (
              <div
                className="cinema-layer apartment"
                inert={!inside}
                aria-hidden={!inside}
              >
                <FlagshipCanvas
                  sceneName="A0302"
                  quality={quality}
                  reset={reframe}
                  selected={portal ? "living" : station || tour || preview}
                  view={
                    portal || station ? "walk" : opening || (focused && tour)
                      ? "room"
                      : flat
                        ? "plate"
                        : "perspective"
                  }
                  period={period}
                  onFallback={apartmentFailure}
                  onSelect={inspect}
                  journey={{
                    cinema: true,
                    bridge,
                    portal,
                    onShell: receiveShell,
                    entering: false,
                    memory,
                    arrive: () => {},
                    tour: inspect,
                    onReady: () => {
                      if (stage === "loading") setStage("ready");
                      if (warm) setPrepared(true);
                    },
                    onFocus: () => {
                      if (opening) setFocused(tour);
                    },
                  }}
                />
              </div>
            )}
          </div>
          {council && !presenting && (
            <button
              className="scene-options"
              aria-label="Ánh sáng và chất lượng"
              aria-expanded={optionsOpen}
              onClick={() => setOptionsOpen(!optionsOpen)}
            >
              <SlidersHorizontal size={18} />
            </button>
          )}
          {!presenting && sound}
          {council && !interior && !returning && optionsOpen && (
            <div className="quality-popover" role="region" aria-label="Tùy chọn chất lượng mô hình">
              <label htmlFor="showroom-quality-select">Chất lượng dựng hình</label>
              <select
                id="showroom-quality-select"
                aria-label="Chất lượng mô hình"
                className="render-tier"
                value={quality ?? ""}
                onChange={(e) => {
                  setPrepared(false);
                  setPreloadError(false);
                  setTowerReady(false);
                  setQuality(
                    (e.target.value || undefined) as ModelQuality | undefined,
                  );
                }}
              >
                <option value="">Tự động</option>
                <option value="light">Nhẹ</option>
                <option value="balanced">Cân bằng</option>
                <option value="high">Chi tiết cao</option>
              </select>
            </div>
          )}
          <div
            className="cinema-times"
            aria-label="Ánh sáng mô hình"
            role="group"
          >
            {times.map(([key, label, clockLabel, Icon]) => (
              <button
                key={key}
                title={`${label} (${clockLabel})`}
                aria-label={label}
                aria-pressed={period === key}
                onClick={() => update({ light: key }, true)}
              >
                <Icon size={16} />
                <span className="solar-label">{clockLabel}</span>
              </button>
            ))}
            <button
              aria-label="Đặt lại góc nhìn"
              title="Đặt lại góc nhìn"
              onClick={() => setReframe((v) => v + 1)}
            >
              <RotateCcw size={16} />
            </button>
          </div>
        </>
      )}
      {council && !inside && !returning && (
        <button
          className="sheet-toggle"
          aria-label="Chọn tầng và căn"
          aria-expanded={sheet}
          onClick={() => setSheet(!sheet)}
        >
          <Layers size={16} />
          {floor ? "Tầng " + floor : "Chọn tầng"}
        </button>
      )}
      {!inside && !returning && (
        <div className="cinema-rooms inventory-bar">
          <select
            aria-label="Tháp"
            value={tower ?? ""}
            onChange={(e) =>
              update({
                ...clearRoom,
                tower: e.target.value,
                floor: undefined,
                unit: undefined,
              })
            }
          >
            <option value="">Tháp</option>
            {[...new Set(units.map((p) => p.tower))].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <select
            aria-label="Tầng"
            value={floor ?? ""}
            onChange={(e) =>
              update({
                ...clearRoom,
                tower,
                floor: e.target.value,
                unit: undefined,
              })
            }
          >
            <option value="">Tầng</option>
            {[...new Set(options.map((p) => p.floor))]
              .sort((a, b) => a - b)
              .map((f) => (
                <option value={f} key={f}>
                  Tầng {f}
                </option>
              ))}
          </select>
          <select
            ref={inventory}
            aria-label="Căn hộ"
            value={unit?.id ?? ""}
            onChange={(e) =>
              e.target.value
                ? choose(e.target.value)
                : update({ ...clearRoom, tower, floor, unit: undefined })
            }
          >
            <option value="">Căn hộ</option>
            {visibleUnits.map((p) => (
              <option key={p.id} value={p.id}>
                {p.id} · {statusNames[p.availability]}
              </option>
            ))}
          </select>
        </div>
      )}
      {inside && (
        <div className="cinema-rooms">
          {walk && council && (
            <button type="button" className="view-only"
              aria-label={quiet ? "Hiện điều khiển" : "Ẩn điều khiển"}
              title={quiet ? "Hiện điều khiển (Esc)" : "Ẩn điều khiển"}
              onClick={() => setQuiet(!quiet)}>
              {quiet ? <Minimize size={18}/> : <Maximize size={18}/>}
            </button>
          )}
          <select
            ref={selector}
            aria-label={walk ? "Điểm bắt đầu đi bộ" : "Chọn phòng để tham quan"}
            value={walk || tour}
            onChange={(e) => walk ? changeWalk(e.target.value) : open(e.target.value)}
          >
            {!walk && <option value="">Chọn phòng</option>}
            {homes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>
      )}
      {inside && !walk && (
        <Link
          className="cinema-locator"
          href={plan}
          aria-label="Mở sơ đồ căn hộ"
        >
          <svg
            viewBox={`-0.1 -0.1 ${layout.width + 0.2} ${layout.depth + 0.2}`}
            aria-hidden="true"
          >
            {homes.map((r) => (
              <rect
                key={r.id}
                x={r.x}
                y={r.z}
                width={r.w}
                height={r.d}
                strokeWidth=".12"
                stroke="currentColor"
                fill={r.id === (tour || preview) ? "#e3bd72" : "#ffffff12"}
              />
            ))}
          </svg>
          <span>{card?.name || "Mặt bằng"} ↗</span>
        </Link>
      )}
      {card && inside && (
        <section className="room-card" aria-label="Xem trước phòng">
          <Image
            src={council ? `/spatial-flagships/atelier-51/room-${card.id}.webp` : `/spatial-flagships/tour/A0302-${card.id}.webp`}
            width={300}
            height={166}
            alt={card.name}
            unoptimized
          />
          <button aria-label="Đóng thẻ" onClick={back}>
            <X size={18} />
          </button>
          <strong>
            {card.name} · {card.area} m²
          </strong>
          {council && <button className="enter-on-foot" onClick={() => changeWalk(card.id)}>Đi bộ</button>}
          <button onClick={() => open(card.id)}>{council ? "Xem 360° ↗" : "Vào phòng ↗"}</button>
        </section>
      )}
      {council && !inside && !returning && !pending && (
        <aside className="tower-glass-card" aria-label="Chọn tầng và xem nhanh căn hộ">
          <p className="tgc-eyebrow">
            {unit ? `CHỌN TẦNG & CĂN · THÁP ${tower}` : "KHÁM PHÁ THÁP"}
          </p>
          <div className="tgc-title">
            <strong>{unit ? unit.id : tower ? `Tháp ${tower}` : "The Stillwater"}</strong>
            <span>{unit ? unit.type : `${allowed.length} căn`}</span>
          </div>
          {unit ? (
            <>
              <p className="tgc-meta">
                {unit.area} m² · {unit.beds} PN · Tầng {unit.floor} · {unit.view}
              </p>
              <div className="tgc-status">
                <span className="tgc-status-row">
                  <i data-state={unit.availability} aria-hidden="true" />
                  <span>{statusNames[unit.availability]}</span>
                </span>
                <b>{unit.price.toLocaleString("vi-VN")} ₫</b>
              </div>
              <div className="tgc-actions">
                {sample && unit === sample && !failed ? (
                  <button className="tgc-cta" onClick={enter}>
                    Mở mặt cắt 3D ↗
                  </button>
                ) : (
                  <Link className="tgc-cta" href={"/properties/" + unit.id}>
                    Xem hồ sơ {unit.id} ↗
                  </Link>
                )}
              </div>
            </>
          ) : (
            <p className="tgc-meta">
              Chọn tầng bên dưới hoặc rê trực tiếp trên mặt đứng để xem chi tiết từng căn hộ.
            </p>
          )}
          <div className="tgc-floors" role="group" aria-label="Chọn nhanh tầng">
            {[...new Set(options.map((p) => p.floor))]
              .sort((a, b) => b - a)
              .map((f) => (
                <button
                  key={f}
                  type="button"
                  aria-pressed={floor === String(f)}
                  onClick={() =>
                    update({
                      ...clearRoom,
                      tower: tower || "A",
                      floor: String(f),
                      unit: undefined,
                    })
                  }
                >
                  T{f}
                </button>
              ))}
          </div>
        </aside>
      )}
      {walk && <div className="walk-note" role="status">Kéo để xoay · Chạm sàn để đi{council && <small>Cảnh ngoài cửa minh họa</small>}</div>}
      <div className="cinema-caption" aria-live="polite">
        <small>
          {unit
            ? "THE STILLWATER  /  THÁP " + tower + " · TẦNG " + floor
            : "THE STILLWATER  /  SA BÀN"}
        </small>
        <h1>
          {unit ? "Căn " + unit.id : tower ? "Tháp " + tower : "The Stillwater"}
        </h1>
        <span className="cinema-spec-line">
          {unit
            ? unit.area +
              " m² · " +
              unit.beds +
              " phòng ngủ · " +
              statusNames[unit.availability]
            : allowed.length +
              " căn · " +
              allowed.filter((p) => p.availability === "AVAILABLE").length +
              " còn trống"}
        </span>
        {council && unit && <b className="cinema-price">{unit.price.toLocaleString("vi-VN")} ₫</b>}
        {council && unit === sample && unit && !inside && !pending && !returning && (
          <span className="context-caption">Các căn xung quanh chỉ để minh họa</span>
        )}
      </div>
      <footer>
        {params.get("available") === "1" &&
          !inside &&
          !pending &&
          !returning && (
            <button onClick={() => update({ available: undefined }, true)}>
              Bỏ lọc
            </button>
          )}
        {returning ? (
          <span role="status">Đang về tháp…</span>
        ) : pending || opening ? (
          <>
            <span role="status">
              {opening
                ? "Đang đến phòng"
                : crossing
                  ? portal ? "Đang vào phòng khách" : "Đang tách tầng"
                  : "Đang mở căn"}
            </span>
            <button onClick={back}>Hủy</button>
          </>
        ) : walk ? (
          <>
            <button onClick={() => open(walk)}>Xem 360° tại điểm</button>
            <button className="cinema-primary" onClick={() => changeWalk()}>Về mô hình</button>
          </>
        ) : inside ? (
          <>
            <button onClick={back}>
              <ArrowLeft size={16} />
              Về tháp
            </button>
            <Link href={plan}>2D</Link>
            {council && !failed && <button onClick={()=>changeWalk("living")}>Đi bộ</button>}
            <button
              className="cinema-primary"
              onClick={() => update({ plate: flat ? undefined : "1" }, true)}
            >
              {flat ? "Phối cảnh" : "Nhìn từ trên"}
            </button>
          </>
        ) : (
          <>
            {unit && <Link href={plan}>Mặt bằng {unit.id}</Link>}
            {council && unit && unit === sample && !failed && (
              <button
                onClick={() => {
                  focusReturn.current = inventory.current;
                  setSheet(false);
                  setMoving(false);
                  setShellReady(!!bridge.shell);
                  update({level:"home", entry:"glass", walk:"living", plate:undefined});
                }}
              >
                Vào phòng khách
              </button>
            )}
            {primary ? (
              <Link className="cinema-primary" href={"/properties/" + unit.id}>
                Khám phá {unit.id} ↗
              </Link>
            ) : sample &&
              allowed.includes(sample) &&
              (!tower || tower === sample.tower) &&
              (!floor || floor === String(sample.floor)) ? (
              <button
                className="cinema-primary"
                aria-label="Vào A0302"
                onClick={enter}
              >
                {unit
                  ? council
                    ? "Mở mặt bằng 3D"
                    : "Vào A0302"
                  : "Khám phá căn mẫu A0302"}{" "}
                ↗
              </button>
            ) : (
              <Link href={parent}>Tổng mặt bằng</Link>
            )}
          </>
        )}
      </footer>
      <dialog
        ref={modal}
        data-expanded={expanded}
        aria-label={"Tham quan " + room?.name}
        onCancel={(e) => {
          e.preventDefault();
          back();
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) back();
        }}
      >
        {room && presenting && (
          <article>
            {council && (
              <>
                {!tourError && (
                  <div className="heading compass-pill">
                    <svg className="compass-dial" viewBox="0 0 36 36" width="28" height="28" aria-hidden="true">
                      <circle cx="18" cy="18" r="15.5" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1" />
                      <g ref={compassCone} transform={`rotate(${headingDeg} 18 18)`}>
                        <path d="M18 18 L12 6 A14 14 0 0 1 24 6 Z" fill="rgba(227,189,114,0.38)" />
                        <line x1="18" y1="18" x2="18" y2="4" stroke="#f6f2e9" strokeWidth="1.4" />
                      </g>
                      <circle cx="18" cy="18" r="2" fill="#f6f2e9" />
                    </svg>
                    <div className="compass-readout">
                      <span ref={bearing}>{headingDeg}°</span>
                      <small>ẢNH CẦU 360°</small>
                    </div>
                    <button
                      aria-label="Đặt lại góc phòng"
                      onClick={() => setAttempt((v) => v + 1)}
                    >
                      <RotateCcw size={15} />
                    </button>
                  </div>
                )}
                {!tourError && !hintDismissed && (
                  <div className="pano-hint" role="status">
                    Kéo ngang hoặc dùng phím ← → để xoay
                  </div>
                )}
                <button
                  className="widen"
                  aria-label={expanded ? "Thu gọn" : "Mở rộng toàn màn hình"}
                  onClick={() => setExpanded(!expanded)}
                >
                  {expanded ? <Minimize size={18} /> : <Maximize size={18} />}
                </button>
                {sound}
                <details className="room-index">
                  <summary>Sơ đồ</summary>
                  <div>
                    {homes.map((r,i)=><button key={r.id} aria-current={tour===r.id}
                      aria-label={"Tới "+r.name}
                      data-place={r.id}
                      onClick={event=>{
                        event.currentTarget.closest("details")!.open=false;
                        event.currentTarget.closest("details")!.querySelector("summary")?.focus();
                        open(r.id);
                      }}>{String(i+1).padStart(2,"0")}</button>)}
                  </div>
                  <span>{room.name}</span>
                </details>
              </>
            )}
            <button
              className="cinema-close"
              aria-label="Trở về căn hộ"
              onClick={back}
            >
              <X size={20} />
            </button>
            <div
              className="cinema-view"
              onPointerDown={() => { if (!hintDismissed) setHintDismissed(true); }}
              onKeyDown={() => { if (!hintDismissed) setHintDismissed(true); }}
            >
              {tourError ? (
                <div className="cinema-failure">
                  <p>Chưa tải được ảnh 360°.</p>
                  <button
                    onClick={() => {
                      setAttempt((v) => v + 1);
                      setTourError(false);
                    }}
                  >
                    Thử lại
                  </button>
                  <Link href={plan}>Mặt bằng {unit?.id}</Link>
                </div>
              ) : (
                <PanoramaCanvas
                  key={attempt}
                  onHeading={(degrees) => {
                    const normalized = (((Math.round(degrees) % 360) + 360) % 360);
                    if (bearing.current) bearing.current.textContent = normalized + "°";
                    if (compassCone.current) compassCone.current.setAttribute("transform", `rotate(${normalized} 18 18)`);
                    setHeadingDeg(normalized);
                  }}
                  layout={layout}
                  room={tour}
                  onRoom={open}
                  onFallback={unavailableTour}
                  zoomSignal={zoom}
                  apartmentTour
                  reset={0}
                  reducedMotion={reduced}
                  editorial
                />
              )}
            </div>
            <div className="cinema-band">
              <span>
                <small>
                  {unit?.id} · {room.area} m² ·{" "}
                  {council ? "360° tại điểm · ban ngày" : "360° cố định"}
                </small>
                <strong>{room.name}</strong>
              </span>
              <button
                aria-label="Thu nhỏ ảnh phòng"
                onClick={() => setZoom((v) => v - 1)}
              >
                −
              </button>
              <button
                aria-label="Phóng to ảnh phòng"
                onClick={() => setZoom((v) => v + 1)}
              >
                +
              </button>
              <button aria-label="Phòng trước" onClick={() => change(-1)}>
                <ChevronLeft />
              </button>
              <button aria-label="Phòng tiếp theo" onClick={() => change(1)}>
                <ChevronRight />
              </button>
              <select
                aria-label="Đổi phòng"
                value={tour}
                onChange={(e) => open(e.target.value)}
              >
                {homes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
              <Link
                href={
                  "/appointments?property=" +
                  unit?.id +
                  "&room=" +
                  tour +
                  "&light=" +
                  period
                }
              >
                Đặt lịch xem căn {unit?.id}
              </Link>
            </div>
          </article>
        )}
      </dialog>
    </main>
  );
}
