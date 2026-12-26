import type { DemoState } from "@/domain/types";
import type { Actor } from "../contracts/commands";
import {
  activeStatuses,
  expirableStatuses,
  transition,
} from "@/domain/reservation";
import { council } from "@/lib/council";

export function expireHolds(state: DemoState, now: number) {
  for (const r of state.reservations)
    if (expirableStatuses.includes(r.status) && r.expiresAt <= now) {
      r.status = transition(r.status, "HOLD_EXPIRED");
      r.history.push({
        at: now,
        text: "Hết thời gian giữ căn demo",
        actor: "Hệ thống demo",
      });
      const p = state.properties.find((p) => p.id === r.propertyId);
      if (
        p &&
        (!council ||
          (p.availability === "HELD" &&
            !state.reservations.some(
              (other) =>
                other.id !== r.id &&
                other.propertyId === r.propertyId &&
                activeStatuses.includes(other.status),
            )))
      )
        p.availability = "AVAILABLE";
    }
}
export function currentActor(state: DemoState, actor: Actor) {
  if (!council) return true;
  if (actor.role === "buyer")
    return !state.employees.some((e) => e.id === actor.id);
  return state.employees.some(
    (e) =>
      e.id === actor.id &&
      e.active &&
      (e.role === actor.role || (e.secondaryRoles?.includes(actor.role) ?? false)) &&
      (e.accessRevision ?? 0) === (actor.accessRevision ?? 0),
  );
}
