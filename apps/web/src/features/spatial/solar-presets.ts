export const cameraLabels = {
  perspective: "Toàn cảnh", aerial: "Từ trên cao", plate: "Phối cảnh",
  arrival: "Sảnh đón", courtyard: "Sân trong", tower: "Tháp đã chọn",
  facade: "Mặt đứng", floor: "Tầng đã chọn",
} as const;
export type CameraPreset = keyof typeof cameraLabels;

export const solarPresets = {
  morning: { label: "Buổi sáng", direction: [44, 24, 32], color: 0xfff0dc, strength: 2.35, sky: 0xdff2ff, fill: 0.82, exposure: 1.08 },
  midday: { label: "Giữa ngày", direction: [-32, 47, -12], color: 0xfff8ef, strength: 2.65, sky: 0xd8f0ff, fill: 1.05, exposure: 1.1 },
  golden: { label: "Hoàng hôn", direction: [-48, 15, 28], color: 0xffb46c, strength: 2.2, sky: 0x9ec5e6, fill: 0.74, exposure: 1.08 },
  evening: { label: "Chạng vạng", direction: [-40, 8, -27], color: 0x9ec2f5, strength: 0.72, sky: 0x7ea6e8, fill: 0.56, exposure: 0.96 },
} as const;
export type SolarPeriod = keyof typeof solarPresets;
