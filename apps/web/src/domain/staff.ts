import type { Employee, Role } from "./types";

export function activeStaff(employees: Employee[], role: Role) {
  const primary = "staff-" + role;
  return employees
    .filter(
      (e) =>
        e.active &&
        (e.role === role || (e.secondaryRoles?.includes(role) ?? false)),
    )
    .sort(
      (a, b) =>
        Number(b.id === primary) - Number(a.id === primary) ||
        Number(b.role === role) - Number(a.role === role) ||
        a.name.localeCompare(b.name, "vi"),
    );
}
