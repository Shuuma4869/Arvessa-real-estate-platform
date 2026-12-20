export const unitType = (number: number, floor: number, floors: number) =>
  number === 4 && floor === floors ? "Penthouse" : "Căn hộ";

export const initialPrice = (number: number, floor: number) =>
  5_500_000_000 + number * 1_100_000_000 + floor * 180_000_000;

export function checkedVnd(value: number, minimum = 0) {
  if (!Number.isSafeInteger(value) || value < minimum || value > 1_000_000_000_000_000)
    throw new Error("Số tiền VND ngoài giới hạn hoặc không phải số nguyên.");
  return value;
}
