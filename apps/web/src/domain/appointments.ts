import { Appointment, Role } from "./types";

export function appointmentInScope(
  appointment: Appointment,
  session: { role: Role; id: string } | null,
) {
  if (!session||session.role==="platform") return false;
  if (session.role === "buyer") return appointment.customerId === session.id;
  if (session.role === "sales") return appointment.staff === session.id;
  return true;
}

const pending = "Chờ xác nhận";
const confirmed = "Đã xác nhận";
const checkedIn = "Đã check-in";
const complete = "Đã hoàn thành";
const cancelled = "Đã hủy";

export function appointmentStatuses(role: Role, current?: string): string[] {
  if (!current) return role === "buyer" ? [pending] : [pending, confirmed];
  if (current === pending)
    return role === "buyer"
      ? [pending, cancelled]
      : [pending, confirmed, cancelled];
  if (current === confirmed)
    return role === "buyer"
      ? [confirmed, cancelled]
      : [confirmed, checkedIn, "Không đến", cancelled];
  if (current === checkedIn && role !== "buyer") return [checkedIn, complete];
  return [current];
}

export function appointmentStatus(
  role: Role,
  previous: Appointment | undefined,
  requested: string | undefined,
  date: string,
  propertyId: string,
  customerId: string,
  staff: string,
) {
  const status = requested || previous?.status || pending;
  if (!appointmentStatuses(role, previous?.status).includes(status))
    throw new Error("Không thể chuyển lịch hẹn sang trạng thái này.");
  const changed =
    previous &&
    (visitInstant(previous.date) !== visitInstant(date) ||
      previous.propertyId !== propertyId ||
      previous.customerId !== customerId ||
      previous.staff !== staff);
  if (changed && ![pending, confirmed].includes(previous.status))
    throw new Error("Lịch đã đóng hoặc check-in. Hãy tạo lịch mới.");
  if (changed && role === "buyer" && status === confirmed) return pending;
  return status;
}

// Legacy wall-clock strings without a zone are times at the sales office.
export const visitDuration = 30 * 60_000;
export function visitInstant(value: string) {
  return Date.parse(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(value)
    ? value + "+07:00" : value);
}
export function inOfficeHours(value: string) {
  const local = new Date(visitInstant(value) + 7 * 3600000);
  const minutes = local.getUTCHours() * 60 + local.getUTCMinutes();
  return local.getUTCSeconds() === 0 && local.getUTCMilliseconds() === 0 &&
    minutes >= 510 && minutes + visitDuration / 60000 <= 1200;
}
