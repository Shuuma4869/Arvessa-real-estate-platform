"use client";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { sound } from "@/lib/sound";

export function BackButton({
  href = "/",
  label = "Quay lại",
  tone = "dark",
  className = "",
}: {
  href?: string;
  label?: string;
  tone?: "dark" | "light";
  className?: string;
}) {
  const router = useRouter();
  return (
    <button
      type="button"
      className={`arv-back-btn is-${tone} ${className}`.trim()}
      onClick={() => {
        sound("ui.tap");
        if (typeof window !== "undefined" && window.history.length > 1) {
          router.back();
        } else {
          router.push(href);
        }
      }}
      aria-label={label}
    >
      <ArrowLeft size={15} aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
