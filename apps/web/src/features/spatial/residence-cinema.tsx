"use client";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Moon,
  Sun,
  Sunset,
  RotateCcw,
  X,
} from "lucide-react";
import { useDemo } from "@/services/store";
import { statusNames } from "@/domain/reservation";
import FlagshipCanvas from "./flagship-canvas";
import PanoramaCanvas from "./panorama-canvas";
import type { ShowroomJourney } from "./flagship-flight";
import { layout, readVisit, site } from "./visit";
import "./residence-cinema.css";

const times = [
  ["midday", "Ban ngày", Sun],
  ["golden", "Giờ vàng", Sunset],
  ["evening", "Chạng vạng", Moon],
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
};
const homes = layout.rooms;

export default function ResidenceCinema() {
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
  const opening =
    !!tour && inside && moving && focused !== tour && !reduced && !failed;
  const presenting = !!room && !opening;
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
  const parent = "/projects/stillwater?" + district + "#masterplan";
  // The URL is the destination. Renderer readiness cannot change the destination.
  if (!interior && stage !== "outside" && !returning) setStage("outside");
  if (interior && stage === "outside") setStage("loading");
  if (!tour && focused) setFocused("");
  if (!interior && moving) setMoving(false);
  if (!interior && preview) setPreview("");
  if (!tour && tourError) setTourError(false);
  function choose(id: string) {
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
    setMoving(!tour && inside);
    setTourError(false);
    update({ level: "home", room: id }, !!tour);
  }
  function back() {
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
  const crossing = stage === "ready" && towerReady;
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
      className="cinema"
      id="main"
      data-motion={reduced ? "reduced" : "full"}
      data-inside={inside}
      data-stage={stage}
      data-unit={unit?.id ?? ""}
    >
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
      {failed ? (
        <section className="cinema-failure">
          <h1>Chưa mở được mô hình 3D</h1>
          <button
            onClick={() => {
              setStage(interior ? "loading" : "outside");
              setTowerReady(false);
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
                  entering: crossing || inside || returning,
                  returning,
                  returned: () => setStage("outside"),
                  memory,
                  arrive: () => {
                    if (crossing) setStage("inside");
                  },
                  tour: open,
                  onReady: () => setTowerReady(true),
                  tower,
                  floor,
                }}
              />
            </div>
            {(interior || returning) && (
              <div
                className="cinema-layer apartment"
                inert={!inside}
                aria-hidden={!inside}
              >
                <FlagshipCanvas
                  sceneName="A0302"
                  reset={reframe}
                  selected={tour || preview}
                  view={
                    opening || (focused && tour)
                      ? "room"
                      : flat
                        ? "plate"
                        : "perspective"
                  }
                  period={period}
                  onFallback={unavailable}
                  onSelect={inspect}
                  journey={{
                    cinema: true,
                    bridge,
                    entering: false,
                    memory,
                    arrive: () => {},
                    tour: inspect,
                    onReady: () => {
                      if (stage === "loading") setStage("ready");
                    },
                    onFocus: () => {
                      if (opening) setFocused(tour);
                    },
                  }}
                />
              </div>
            )}
          </div>
          <div
            className="cinema-times"
            aria-label="Ánh sáng mô hình"
            role="group"
          >
            {times.map(([key, label, Icon]) => (
              <button
                key={key}
                title={label}
                aria-label={label}
                aria-pressed={period === key}
                onClick={() => update({ light: key }, true)}
              >
                <Icon size={17} />
              </button>
            ))}
            <button
              aria-label="Đặt lại góc nhìn"
              onClick={() => setReframe((v) => v + 1)}
            >
              <RotateCcw size={16} />
            </button>
          </div>
        </>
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
          <select
            ref={selector}
            aria-label="Chọn phòng để tham quan"
            value={tour}
            onChange={(e) => open(e.target.value)}
          >
            <option value="">Chọn phòng</option>
            {homes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>
      )}
      {inside && (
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
            src={"/spatial-flagships/tour/A0302-" + card.id + ".webp"}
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
          <button onClick={() => open(card.id)}>Vào phòng ↗</button>
        </section>
      )}
      <div className="cinema-caption" aria-live="polite">
        <small>
          {unit
            ? "THE STILLWATER　 /　 THÁP " + tower + " · TẦNG " + floor
            : "THE STILLWATER　 /　 SA BÀN"}
        </small>
        <h1>
          {unit ? "Căn " + unit.id : tower ? "Tháp " + tower : "The Stillwater"}
        </h1>
        <span>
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
                  ? "Đang tách tầng"
                  : "Đang mở căn"}
            </span>
            <button onClick={back}>Hủy</button>
          </>
        ) : inside ? (
          <>
            <button onClick={back}>
              <ArrowLeft size={16} />
              Về tháp
            </button>
            <Link href={plan}>2D</Link>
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
                {unit ? "Vào A0302" : "Khám phá căn mẫu A0302"} ↗
              </button>
            ) : (
              <Link href={parent}>Tổng mặt bằng</Link>
            )}
          </>
        )}
      </footer>
      <dialog
        ref={modal}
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
            <button
              className="cinema-close"
              aria-label="Trở về căn hộ"
              onClick={back}
            >
              <X size={20} />
            </button>
            <div className="cinema-view">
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
                  {unit?.id} · {room.area} m² · 360° cố định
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
