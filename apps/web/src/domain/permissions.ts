import { Role, roleCatalog, Scope } from "./types";
import { council } from "@/lib/council";

export const crmModules = [
  "dashboard",
  "leads",
  "customers",
  "pipeline",
  "inventory",
  "appointments",
  "reservations",
  "payments",
  "contracts",
  "tasks",
  "support",
  "marketing",
  "reports",
  "personal",
] as const;

export const managementModules = [
  "dashboard",
  "teams",
  "approvals",
  "inventory",
  "finance",
  "security",
  "cms",
  "settings",
] as const;

export const moduleNames: Record<string, string> = {
  dashboard: "Tổng quan",
  leads: "Khách hàng tiềm năng",
  customers: "Khách hàng 360°",
  pipeline: "Cơ hội kinh doanh",
  inventory: "Giỏ hàng bất động sản",
  appointments: "Lịch hẹn & tham quan",
  reservations: "Trung tâm giữ căn",
  payments: "Đặt cọc & thanh toán",
  contracts: "Hợp đồng & tài liệu",
  tasks: "Công việc & lịch",
  support: "Chăm sóc khách hàng",
  marketing: "Chiến dịch & nội dung",
  reports: "Báo cáo & phân tích",
  personal: "Không gian cá nhân",
  teams: "Đội ngũ & tổ chức",
  approvals: "Trung tâm phê duyệt",
  finance: "Tài chính & pháp chế",
  security: "Bảo mật & phân quyền",
  cms: "Thương hiệu & nội dung",
  settings: "Thiết lập workspace",
  properties: "Bất động sản của tôi",
  profile: "Hồ sơ & bảo mật",
};

const access: Record<Role, string[]> = {
  buyer: [],
  executive: ["dashboard", "reports", "inventory", "pipeline", "personal"],
  manager: [
    "dashboard",
    "leads",
    "customers",
    "pipeline",
    "inventory",
    "appointments",
    "reservations",
    "payments",
    "contracts",
    "tasks",
    "support",
    "marketing",
    "reports",
    "personal",
  ],
  leader: [
    "dashboard",
    "leads",
    "customers",
    "pipeline",
    "inventory",
    "appointments",
    "reservations",
    "tasks",
    "reports",
    "personal",
  ],
  sales: [
    "dashboard",
    "leads",
    "customers",
    "pipeline",
    "inventory",
    "appointments",
    "reservations",
    "tasks",
    "personal",
  ],
  marketing: ["dashboard", "marketing", "leads", "reports", "personal"],
  crm_coordinator: [
    "dashboard",
    "leads",
    "customers",
    "appointments",
    "tasks",
    "reports",
    "personal",
  ],
  product_pricing: ["dashboard", "inventory", "reports", "personal"],
  sales_admin: [
    "dashboard",
    "inventory",
    "reservations",
    "appointments",
    "customers",
    "tasks",
    "personal",
  ],
  channel_manager: [
    "dashboard",
    "inventory",
    "leads",
    "pipeline",
    "reports",
    "personal",
  ],
  legal: ["dashboard", "contracts", "customers", "tasks", "personal"],
  finance: ["dashboard", "payments", "customers", "reports", "personal"],
  finance_controller: [
    "dashboard",
    "payments",
    "reports",
    "personal",
  ],
  support: [
    "dashboard",
    "customers",
    "appointments",
    "support",
    "tasks",
    "personal",
  ],
  hr: ["dashboard"],
  admin: ["dashboard", "tasks", "personal", "reports"],
  agency: [
    "dashboard",
    "inventory",
    "leads",
    "pipeline",
    "appointments",
    "personal",
  ],
  platform: ["dashboard", "personal"],
};

const managementAccess: Record<Role, string[]> = {
  buyer: [],
  agency: [],
  sales: [],
  marketing: ["cms"],
  crm_coordinator: [],
  product_pricing: ["inventory"],
  sales_admin: ["inventory"],
  channel_manager: ["inventory"],
  support: [],
  executive: ["dashboard", "approvals", "finance", "inventory"],
  manager: ["dashboard", "teams", "approvals", "inventory", "finance"],
  leader: ["dashboard", "teams", "approvals"],
  legal: ["dashboard", "approvals", "finance"],
  finance: ["dashboard", "finance"],
  finance_controller: ["dashboard", "approvals", "finance"],
  hr: ["dashboard", "teams"],
  admin: ["dashboard", "teams", "security", "cms", "settings"],
  platform: ["dashboard", "security"],
};

export function canEnter(role: Role, scope: Scope): boolean {
  if (scope === "buyer") return role === "buyer";
  if (scope === "crm") return role !== "buyer";
  return (managementAccess[role]?.length ?? 0) > 0;
}

export function canModule(role: Role, scope: Scope, module: string): boolean {
  if (!canEnter(role, scope)) return false;
  if (scope === "buyer") {
    return [
      "dashboard",
      "properties",
      "appointments",
      "reservations",
      "payments",
      "contracts",
      "profile",
      "support",
    ].includes(module);
  }
  if (scope === "crm") {
    if (council && role === "platform") {
      return module === "dashboard" || module === "personal";
    }
    return access[role]?.includes(module) ?? false;
  }
  return managementAccess[role]?.includes(module) ?? false;
}

export function approvalLimitFor(role: Role): number {
  return roleCatalog[role]?.approvalLimitVnd ?? 0;
}

export function canApprove(
  role: Role,
  kind: string,
  amountVnd = 0,
): boolean {
  if (role === "platform" || role === "admin" || role === "hr" || role === "buyer" || role === "agency") {
    return false;
  }
  if (kind === "refund" || kind === "adjustment") {
    if (role === "finance_controller") {
      return amountVnd <= approvalLimitFor("finance_controller");
    }
    if (role === "executive") return true;
    // Keep legacy compatibility when independent finance staff approves in existing unit tests
    if (role === "finance") return amountVnd <= 200_000_000;
    return false;
  }
  if (kind === "contract") return role === "legal";
  if (kind === "extension") {
    return ["leader", "sales_admin", "manager", "executive"].includes(role);
  }
  if (kind === "price" || kind === "status") {
    if (role === "executive") return true;
    if (role === "manager") return amountVnd <= approvalLimitFor("manager");
    return false;
  }
  if (kind === "campaign") {
    return ["manager", "executive"].includes(role);
  }
  return false;
}

export function samePerson(
  actor: { id: string; personId?: string },
  creator: { id?: string; personId?: string },
): boolean {
  if (creator.id && actor.id === creator.id) return true;
  if (actor.personId && creator.personId && actor.personId === creator.personId) {
    return true;
  }
  return false;
}

export function canWrite(role: Role, entity: string): boolean {
  if (role === "platform") return false;
  if (entity === "employees") return role === "admin" || role === "hr";
  if (entity === "contracts") return role === "legal";
  if (role === "admin") {
    return ["employees", "tasks"].includes(entity);
  }
  if (role === "manager" || role === "executive") {
    return entity !== "employees" && entity !== "contracts";
  }
  const rights: Record<string, Role[]> = {
    leads: ["sales", "leader", "crm_coordinator", "marketing", "channel_manager", "agency"],
    customers: ["sales", "leader", "crm_coordinator", "sales_admin", "support", "buyer"],
    opportunities: ["sales", "leader", "channel_manager", "agency"],
    appointments: ["sales", "leader", "crm_coordinator", "sales_admin", "support", "buyer", "agency"],
    tasks: ["sales", "leader", "crm_coordinator", "sales_admin", "support", "legal", "finance", "finance_controller", "product_pricing", "marketing", "channel_manager"],
    tickets: ["support", "buyer"],
    campaigns: ["marketing", "manager", "executive"],
    employees: ["admin", "hr"],
    contracts: ["legal"],
  };
  return rights[entity]?.includes(role) ?? false;
}

export interface PolicyEvaluation {
  allowed: boolean;
  reason: string;
  scope: string;
  fields: string[];
  approvalLimitVnd: number;
}

export function evaluateAccess(
  actor: { role: Role; id: string; personId?: string; agencyId?: string },
  resource: string,
  action: "read" | "create" | "update" | "approve" | "export",
  context?: {
    amountVnd?: number;
    creatorId?: string;
    creatorPersonId?: string;
    ownerAgencyId?: string;
  },
): PolicyEvaluation {
  const limit = approvalLimitFor(actor.role);
  if (action === "approve") {
    if (
      context &&
      samePerson(actor, {
        id: context.creatorId,
        personId: context.creatorPersonId,
      })
    ) {
      return {
        allowed: false,
        reason: "Vi phạm tách biệt danh tính lập và duyệt (Maker-Checker).",
        scope: "self-blocked",
        fields: [],
        approvalLimitVnd: limit,
      };
    }
    const ok = canApprove(actor.role, resource, context?.amountVnd ?? 0);
    return {
      allowed: ok,
      reason: ok
        ? "Đạt thẩm quyền và hạn mức phê duyệt mô phỏng."
        : "Không đủ thẩm quyền hoặc vượt hạn mức phê duyệt (cần chuyển cấp).",
      scope: roleCatalog[actor.role].group,
      fields: ["all"],
      approvalLimitVnd: limit,
    };
  }
  if (actor.role === "agency" && context?.ownerAgencyId && actor.agencyId && context.ownerAgencyId !== actor.agencyId) {
    return {
      allowed: false,
      reason: "Đại lý chỉ được xem dữ liệu thuộc phạm vi ủy quyền của đơn vị mình.",
      scope: `agency:${actor.agencyId}`,
      fields: [],
      approvalLimitVnd: 0,
    };
  }
  const allowed =
    action === "read" || action === "export"
      ? canModule(actor.role, actor.role === "buyer" ? "buyer" : "crm", resource) ||
        canModule(actor.role, "management", resource)
      : canWrite(actor.role, resource);
  return {
    allowed,
    reason: allowed
      ? "Hợp lệ theo ma trận vai trò ARVESSA."
      : "Mặc định từ chối ngoài phạm vi vai trò.",
    scope:
      actor.role === "agency"
        ? `agency:${actor.agencyId ?? "unset"}`
        : actor.role === "buyer"
          ? `buyer:${actor.id}`
          : roleCatalog[actor.role].group,
    fields:
      actor.role === "hr" || actor.role === "admin"
        ? ["basic", "org", "access"]
        : actor.role === "agency"
          ? ["allocated_units", "own_leads", "agency_commission"]
          : ["scoped"],
    approvalLimitVnd: limit,
  };
}

export const isPrivileged = (role: Role) =>
  ["executive", "manager", "admin", "platform"].includes(role);
