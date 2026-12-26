import type { Employee, Role } from "./types";

export function activeStaff(employees: Employee[], role: Role) {
  const primary = "staff-" + role;
  return employees
    .filter((e) => e.role === role && e.active)
    .sort(
      (a, b) =>
        Number(b.id === primary) - Number(a.id === primary) ||
        a.name.localeCompare(b.name, "vi"),
    );
}
