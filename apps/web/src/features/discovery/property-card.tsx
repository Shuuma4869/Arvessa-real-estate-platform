"use client";
import {sceneHref} from "@/domain/operations";
import { ArtImage } from "@/components/art-image";
import { floorTierLabel, propertyVisual } from "@/lib/visual-assets";
import Link from "next/link";
import {
  Heart,
  ArrowUpRight,
  Columns2,
  BedDouble,
  Maximize2,
  Box,
} from "lucide-react";
import { Property } from "@/domain/types";
import { compactMoney } from "@/domain/format";
import { statusNames } from "@/domain/reservation";
import { useDemo } from "@/services/store";
import "../marketing/public-spatial.css";

export function PropertyCard({
  property: p,
  onQuick,
}: {
  property: Property;
  onQuick?: (p: Property) => void;
}) {
  const { ready, data, run } = useDemo();
  const project = data.projects.find((x) => x.id === p.projectId);
  const tier = floorTierLabel(p);
  const statusClass =
    p.availability === "AVAILABLE"
      ? "is-available"
      : p.availability === "HELD"
        ? "is-held"
        : p.availability === "RESERVED"
          ? "is-reserved"
          : "is-sold";

  return (
    <article className="property-card r5-property-card">
      <div className="property-image">
        <Link href={`/properties/${p.id}`}>
          <ArtImage
            src={propertyVisual(p)}
            projectId={p.projectId}
            sizes="(max-width:700px) 92vw, 31vw"
            alt={`${project?.name ?? "ARVESSA"} · ${p.id} · ${tier}`}
            width="640"
            height="400"
            loading="lazy"
          />
        </Link>
        <span className="r5-tier-chip">{tier}</span>
        <span className={`r5-status-chip ${statusClass}`}>
          <i />
          {statusNames[p.availability]}
        </span>
        <button
          className={`favorite-button ${data.favorites.includes(p.id) ? "selected" : ""}`}
          aria-label={`${data.favorites.includes(p.id) ? "Bỏ yêu thích" : "Yêu thích"} ${p.id}`}
          disabled={!ready}
          aria-pressed={data.favorites.includes(p.id)}
          onClick={() => void run({ type: "favorite", id: p.id })}
        >
          <Heart
            size={17}
            fill={data.favorites.includes(p.id) ? "currentColor" : "none"}
          />
        </button>
      </div>
      <div className="r5-card-body">
        <div className="property-meta">
          <span>
            {p.id} · {project?.name} · Tháp {p.tower} · Tầng {p.floor}
          </span>
          <Link href={`/properties/${p.id}`} aria-label={`Xem căn ${p.id}`}>
            <ArrowUpRight size={18} />
          </Link>
        </div>
        <h3>
          <Link href={`/properties/${p.id}`}>{p.name}</Link>
        </h3>
        <div className="property-spec">
          <span>
            <BedDouble size={14} />
            {p.beds} PN
          </span>
          <span>
            <Maximize2 size={13} />
            {p.area} m²
          </span>
          <span>{p.direction}</span>
          <span>{p.view}</span>
        </div>
        <div className="property-bottom">
          <div>
            <strong>{compactMoney(p.price)}</strong>
            <small className="r5-unit-code">{p.id}</small>
          </div>
          <div className="actions">
            <Link
              className="icon-button"
              title="Mở Showroom 3D"
              aria-label={`Xem 3D ${p.id}`}
              href={sceneHref(p)}
            >
              <Box size={16} />
            </Link>
            <button
              className="icon-button"
              title="So sánh"
              disabled={!ready}
              aria-pressed={data.comparisons.includes(p.id)}
              aria-label={`So sánh ${p.id}`}
              onClick={() =>
                void run({ type: "compare", id: p.id }).catch((e) =>
                  useDemo.getState().notify(e.message),
                )
              }
            >
              <Columns2 size={16} />
            </button>
            {onQuick && (
              <button className="r5-quick-btn" onClick={() => onQuick(p)}>
                Xem nhanh
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
