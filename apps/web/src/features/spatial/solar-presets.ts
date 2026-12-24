export const cameraLabels = {
  perspective: "Toàn cảnh", aerial: "Từ trên cao", plate: "Phối cảnh",
  arrival: "Sảnh đón", courtyard: "Sân trong", tower: "Tháp đã chọn",
  facade: "Mặt đứng", floor: "Tầng đã chọn",
} as const;
export type CameraPreset = keyof typeof cameraLabels;

export const solarPresets = {
  morning: { label: "Buổi sáng", direction: [44, 24, 32], color: 0xffdfbb, strength: 2.2, sky: 0xe6efff, fill: 0.75, exposure: 1.03 },
  midday: { label: "Giữa ngày", direction: [-32, 47, -12], color: 0xffe3be, strength: 2.55, sky: 0xe6efff, fill: 1, exposure: 1.05 },
  golden: { label: "Hoàng hôn", direction: [-48, 15, 28], color: 0xffb976, strength: 2.05, sky: 0xf7d4b4, fill: 0.66, exposure: 1.04 },
  evening: { label: "Chạng vạng", direction: [-40, 8, -27], color: 0xb9cdec, strength: 0.55, sky: 0xb5c8f2, fill: 0.44, exposure: 0.89 },
} as const;
export type SolarPeriod = keyof typeof solarPresets;
