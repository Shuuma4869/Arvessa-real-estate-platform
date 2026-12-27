"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import FlagshipReview from "./flagship-review";
import SignatureShowroom from "./signature-showroom";

function ShowroomSwitch() {
  const params = useSearchParams();
  const view = params.get("view");
  const scene = params.get("scene");
  const unit = params.get("unit");
  const hasWebGLParam =
    Boolean(scene) ||
    Boolean(unit) ||
    view === "cinema" ||
    view === "model" ||
    view === "plan" ||
    view === "tour" ||
    view === "photo";

  if (hasWebGLParam) {
    return <FlagshipReview customer />;
  }
  const sample=params.get("sample") ?? undefined;
  return <SignatureShowroom initialUnit={sample}/>;
}

export function ShowroomEntry() {
  return (
    <Suspense
      fallback={
        <div
          style={{
            minHeight: "100vh",
            display: "grid",
            placeItems: "center",
            background: "#111418",
            color: "#f8f7f4",
            fontSize: "0.95rem",
            letterSpacing: "0.08em",
          }}
        >
          ĐANG TẢI PHÒNG TRƯNG BÀY THE STILLWATER…
        </div>
      }
    >
      <ShowroomSwitch />
    </Suspense>
  );
}
