export const DEMO_CLOCK_PRESETS = [
  { id: "realtime", label: "Thời gian thực", description: "Đồng hồ hệ thống hiện tại" },
  { id: "hold-expired", label: "+16 phút", description: "Kiểm tra hết hạn giữ căn" },
  { id: "sla-overdue", label: "+25 giờ", description: "Kiểm tra quá hạn SLA hỗ trợ" },
  { id: "law-2027", label: "02/07/2027", description: "Mốc chuyển tiếp Luật 48/2026/QH16" },
] as const;

export type DemoClockPresetId = (typeof DEMO_CLOCK_PRESETS)[number]["id"];

export interface DemoClock {
  offsetMs: number;
  overrideAt?: number | null;
  label?: string;
  preset?: DemoClockPresetId;
}

export const LAW_2027_CUTOVER_MS = Date.parse("2027-07-02T09:00:00+07:00");

export function resolveDemoClock(preset: DemoClockPresetId): DemoClock {
  switch (preset) {
    case "hold-expired":
      return { offsetMs: 16 * 60 * 1000, overrideAt: null, label: "+16 phút", preset };
    case "sla-overdue":
      return { offsetMs: 25 * 60 * 60 * 1000, overrideAt: null, label: "+25 giờ", preset };
    case "law-2027":
      return {
        offsetMs: 0,
        overrideAt: LAW_2027_CUTOVER_MS,
        label: "02/07/2027 (Luật mới)",
        preset,
      };
    case "realtime":
    default:
      return { offsetMs: 0, overrideAt: null, label: "Thời gian thực", preset: "realtime" };
  }
}

export function effectiveNow(clock?: DemoClock | null, realNow = Date.now()): number {
  if (!clock) return realNow;
  if (typeof clock.overrideAt === "number" && Number.isFinite(clock.overrideAt)) {
    return clock.overrideAt;
  }
  const offset = typeof clock.offsetMs === "number" && Number.isFinite(clock.offsetMs) ? clock.offsetMs : 0;
  return realNow + offset;
}
