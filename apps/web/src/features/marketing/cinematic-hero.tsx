"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { arrival } from "@/lib/media-manifest";
import { useDemo } from "@/services/store";
import { sound } from "@/lib/sound";
import { CinematicMedia } from "./cinematic-media";
import "./arrival.css";

const chapters = [
  {
    media: arrival.lake,
    label: "Kiến trúc",
    caption: "Ảnh phối cảnh kiến trúc · The Stillwater, Thảo Điền",
  },
  {
    media: arrival.home,
    label: "Không gian",
    caption: "Ảnh phối cảnh nội thất · Căn mẫu A0302, tầng 3",
  },
  {
    media: arrival.pool,
    label: "Tiện ích",
    caption: "Ảnh phối cảnh sảnh đón · Welcome Pavilion, The Stillwater",
  },
];

export function CinematicHero() {
  const { cms, preferences } = useDemo((s) => s.data);
  const [index, setIndex] = useState(0);
  const current = chapters[index];

  function go(i: number) {
    setIndex((i + chapters.length) % chapters.length);
    sound("ui.tap");
  }

  return (
    <section
      aria-label="ARVESSA — Khởi đầu hành trình chọn nhà"
      className="arrival arrival-yourhome"
      data-chapter={index}
      data-reduced={preferences.reducedMotion}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(index - 1);
        if (e.key === "ArrowRight") go(index + 1);
      }}
    >
      <CinematicMedia key={current.media.id} item={current.media} />
      <div className="arrival-copy">
        <p className="arrival-kicker">ARVESSA · ĐỒNG HÀNH MUA NHÀ MINH BẠCH</p>
        <h1>
          {cms.headline.split("\n").map((line, i) => (
            <span key={i}>{i === 1 ? <em>{line}</em> : line}</span>
          ))}
        </h1>
        <p className="arrival-summary">{cms.subtitle}</p>
        <div className="arrival-links">
          <Link href="/projects">
            Khám phá dự án <ArrowUpRight size={17} />
          </Link>
          <a href="#he-sinh-thai">Cách chúng tôi làm việc</a>
        </div>
      </div>

      <div className="arrival-footer arrival-footer-calm">
        <p className="arrival-photo-caption">{current.caption}</p>
        <div
          className="arrival-chapters"
          role="group"
          aria-label="Góc nhìn The Stillwater"
        >
          {chapters.map((c, i) => (
            <button
              key={c.label}
              type="button"
              aria-pressed={i === index}
              onClick={() => go(i)}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
