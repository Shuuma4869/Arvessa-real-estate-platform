"use client";
import { useState, useRef } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Plus,
  Box,
} from "lucide-react";
import {ArtImage} from "@/components/art-image";
import {interactive} from "../spatial/visit";
import { brand } from "@/lib/brand";
import { arrival } from "@/lib/media-manifest";
import { useDemo } from "@/services/store";
import { CinematicMedia } from "./cinematic-media";
import "./arrival.css";

const chapters = [
  {
    media: arrival.lake,
    label: "Kiến trúc",
    spot: "Hiên bên hồ",
    description: "Ban công lùi sâu tạo khoảng râm giữa mặt kính và mặt nước.",
    action: "Xem tổng mặt bằng",
    url: "/projects/stillwater#masterplan",
  },
  {
    media: arrival.home,
    label: "Không gian",
    spot: "Căn hai phòng ngủ",
    description:
      "Mở mặt bằng A0302 và xem đường đi từ phòng khách ra ban công.",
    action: "Mở hồ sơ A0302",
    url: "/properties/A0302",
  },
  {
    media: arrival.pool,
    label: "Tiện ích",
    spot: "Hồ bơi",
    description: "Từ mép hồ, nhìn dọc lối đi nối hai tháp.",
    action: "Xem tiện ích",
    url: "/projects/stillwater#amenities",
  },
];
export function CinematicHero() {
  const { cms, preferences } = useDemo((s) => s.data);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const pin = useRef<HTMLButtonElement>(null);
  const current = chapters[index];
  function go(i: number) {
    setOpen(false);
    setIndex((i + chapters.length) % chapters.length);
  }
  return (
    <section
      aria-label="The Stillwater"
      className="arrival" data-edition={interactive?"v4":"v3"} data-chapter={index}
      data-reduced={preferences.reducedMotion}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          setOpen(false);
          pin.current?.focus();
        }
        if (e.key === "ArrowLeft") go(index - 1);
        if (e.key === "ArrowRight") go(index + 1);
      }}
    >
      <CinematicMedia key={current.media.id} item={current.media} />
      <div className="arrival-copy">
        <p className="arrival-kicker">The Stillwater</p>
        <h1>
          {cms.headline.split("\n").map((line, i) => (
            <span key={i}>{i === 1 ? <em>{line}</em> : line}</span>
          ))}
        </h1>
        <p className="arrival-summary">{cms.subtitle}</p>
        <div className="arrival-links">
          <Link href="/projects/stillwater">
            Khám phá dự án <ArrowUpRight size={18} />
          </Link>
          {interactive&&<Link href="/discover">Tìm căn <ArrowUpRight size={16}/></Link>}
          <Link href="/showroom?view=cinema">
            <Box size={18} /> {interactive?"Sa bàn 3D":"Trình diễn 3D"}
          </Link>
        </div>
        {interactive&&<div className="arrival-studies">
        {chapters.map((chapter,i)=>i===index?null:<button key={chapter.label} onClick={()=>go(i)} aria-label={"Xem ảnh "+chapter.spot}>
          <ArtImage src={chapter.media.poster} alt="" width={480} height={270} sizes="(max-width:960px) 0px,20vw" loading="lazy"/>
          <span>{chapter.spot} <ArrowUpRight size={16}/></span>
        </button>)}
        </div>}
      </div>
      <div className="arrival-pin">
        <button ref={pin} aria-expanded={open} onClick={() => setOpen(!open)}>
          <Plus size={17} />
          {current.spot}
        </button>
        {open && (
          <div role="region" aria-label="Chi tiết không gian">
            <p>{current.description}</p>
            <Link href={current.url}>{current.action} ↗</Link>
          </div>
        )}
      </div>
      <div className="arrival-footer">
        <a href="#collection">
          <ArrowDown size={18} />
          {brand.line}
        </a>
        <div
          className="arrival-chapters"
          role="group"
          aria-label="Góc nhìn The Stillwater"
        >
          {chapters.map((c, i) => (
            <button
              key={c.label}
              aria-pressed={i === index}
              onClick={() => go(i)}
            >
              {c.label}
            </button>
          ))}
        </div>
        <div className="arrival-arrows">
          <button aria-label="Cảnh hero trước" onClick={() => go(index - 1)}>
            <ArrowLeft size={18} />
          </button>
          <span aria-live="polite">
            0{index + 1} <small>/ 03</small>
          </span>
          <button aria-label="Cảnh hero sau" onClick={() => go(index + 1)}>
            <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </section>
  );
}
