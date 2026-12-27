"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import { TowerElevation } from "./tower-elevation";
import SignatureShowroom from "./signature-showroom";

const FlagshipReview = dynamic(() => import("./flagship-review"), {
  loading: () => <ShowroomCover />,
});

function ShowroomCover() {
  return (
    <div className="sig-showroom" role="status" aria-label="Đang mở phòng trưng bày">
      <div className="sig-stage sig-tower-stage">
        <TowerElevation />
        <div className="sig-tower-scrim" />
      </div>
    </div>
  );
}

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
    <Suspense fallback={<ShowroomCover />}>
      <ShowroomSwitch />
    </Suspense>
  );
}
