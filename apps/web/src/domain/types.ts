export const internalBusinessRoles = [
  "executive",
  "manager",
  "leader",
  "sales",
  "marketing",
  "crm_coordinator",
  "product_pricing",
  "sales_admin",
  "channel_manager",
  "legal",
  "finance",
  "finance_controller",
  "support",
  "hr",
  "admin",
] as const;
export const externalBusinessRoles = ["buyer", "agency"] as const;
export const businessRoles = [
  ...internalBusinessRoles,
  ...externalBusinessRoles,
] as const;
export const technicalRoles = ["platform"] as const;
export const roles = [...businessRoles, ...technicalRoles] as const;
export type Role = (typeof roles)[number];

export interface RoleMeta {
  code: string;
  group:
    | "Điều hành"
    | "Kinh doanh"
    | "Tăng trưởng & CRM"
    | "Sản phẩm & Vận hành"
    | "Kênh đối tác"
    | "Pháp lý & Tài chính"
    | "Dịch vụ & Nội bộ"
    | "Khách hàng & Đối tác"
    | "Kỹ thuật nền tảng";
  name: string;
  shortName: string;
  mission: string;
  approvalLimitVnd: number;
  isExternal?: boolean;
  isTechnical?: boolean;
  legacyRole?: string;
}

export const roleCatalog: Record<Role, RoleMeta> = {
  executive: {
    code: "R01",
    group: "Điều hành",
    name: "Ban điều hành / TGĐ",
    shortName: "Ban điều hành",
    mission: "Tiến độ kế hoạch, đã ký, thực thu, rủi ro theo dự án và duyệt vượt hạn mức.",
    approvalLimitVnd: Number.MAX_SAFE_INTEGER,
  },
  manager: {
    code: "R02",
    group: "Điều hành",
    name: "Giám đốc kinh doanh",
    shortName: "GĐ Kinh doanh",
    mission: "Chỉ tiêu, hấp thụ theo đợt, tồn lâu, dự báo theo kênh và ngoại lệ giá trong hạn mức.",
    approvalLimitVnd: 500_000_000,
    legacyRole: "manager",
  },
  leader: {
    code: "R03",
    group: "Kinh doanh",
    name: "Trưởng nhóm kinh doanh",
    shortName: "Trưởng nhóm",
    mission: "Khách chưa nhận, trễ liên hệ, tải từng chuyên viên, lịch trùng và phân lại việc.",
    approvalLimitVnd: 0,
    legacyRole: "leader",
  },
  sales: {
    code: "R04",
    group: "Kinh doanh",
    name: "Chuyên viên kinh doanh",
    shortName: "Kinh doanh",
    mission: "Khách cần gọi, lịch xem hôm nay, cơ hội, báo giá hiệu lực và giữ căn sắp hết hạn.",
    approvalLimitVnd: 0,
    legacyRole: "sales",
  },
  marketing: {
    code: "R05",
    group: "Tăng trưởng & CRM",
    name: "Marketing và nội dung",
    shortName: "Marketing",
    mission: "Chi phí mẫu, nguồn khách hợp lệ, lịch đã đến, loại khách rút đồng ý và nội dung chờ duyệt.",
    approvalLimitVnd: 0,
  },
  crm_coordinator: {
    code: "R06",
    group: "Tăng trưởng & CRM",
    name: "Điều phối CRM",
    shortName: "Điều phối CRM",
    mission: "Phát hiện khách trùng nguồn, gộp hồ sơ có xác nhận, bảo toàn lịch sử và phân công.",
    approvalLimitVnd: 0,
  },
  product_pricing: {
    code: "R07",
    group: "Sản phẩm & Vận hành",
    name: "Quản lý dự án, sản phẩm & giá",
    shortName: "Sản phẩm & Giá",
    mission: "Dữ liệu căn, hồ sơ thiếu, so sánh bảng giá, hiệu lực và trình duyệt phiên bản mới.",
    approvalLimitVnd: 0,
  },
  sales_admin: {
    code: "R08",
    group: "Sản phẩm & Vận hành",
    name: "Sales Admin / Vận hành giao dịch",
    shortName: "Sales Admin",
    mission: "Giỏ hàng đủ điều kiện mở bán, lệnh giữ căn, đếm ngược, hồ sơ cọc và giải phóng căn.",
    approvalLimitVnd: 0,
  },
  channel_manager: {
    code: "R09",
    group: "Kênh đối tác",
    name: "Quản lý kênh đại lý",
    shortName: "Kênh đại lý",
    mission: "Phân giỏ đại lý, thời hạn ủy quyền, tranh chấp nguồn khách và dự tính hoa hồng đối tác.",
    approvalLimitVnd: 0,
  },
  legal: {
    code: "R10",
    group: "Pháp lý & Tài chính",
    name: "Pháp chế và hợp đồng",
    shortName: "Pháp chế",
    mission: "Hồ sơ chặn giao dịch, kiểm tra điều kiện mở bán, so sánh phiên bản hợp đồng và xử lý DSR.",
    approvalLimitVnd: 0,
    legacyRole: "legal",
  },
  finance: {
    code: "R11",
    group: "Pháp lý & Tài chính",
    name: "Kế toán giao dịch & công nợ",
    shortName: "Kế toán công nợ",
    mission: "Tiền đến, đối soát chênh lệch chứng từ, công nợ theo kỳ và lập đề nghị hoàn cọc.",
    approvalLimitVnd: 0,
    legacyRole: "finance",
  },
  finance_controller: {
    code: "R12",
    group: "Pháp lý & Tài chính",
    name: "Kiểm soát tài chính / Người duyệt",
    shortName: "Kiểm soát TC",
    mission: "Phê duyệt độc lập lệnh hoàn, đảo bút toán, hoa hồng và kiểm tra tách biệt danh tính lập/duyệt.",
    approvalLimitVnd: 1_000_000_000,
  },
  support: {
    code: "R13",
    group: "Dịch vụ & Nội bộ",
    name: "CSKH, bàn giao & hậu mãi",
    shortName: "CSKH & Bàn giao",
    mission: "Hàng đợi SLA, lịch bàn giao, danh sách lỗi tồn, tái mở và giữ lời hẹn khi đổi người.",
    approvalLimitVnd: 0,
    legacyRole: "support",
  },
  hr: {
    code: "R14",
    group: "Dịch vụ & Nội bộ",
    name: "Nhân sự và tổ chức",
    shortName: "Nhân sự",
    mission: "Cơ cấu đội ngũ, điều chuyển chi nhánh và rà soát hồ sơ chưa có người tiếp quản.",
    approvalLimitVnd: 0,
    legacyRole: "hr",
  },
  admin: {
    code: "R15",
    group: "Dịch vụ & Nội bộ",
    name: "Quản trị CNTT doanh nghiệp",
    shortName: "Quản trị CNTT",
    mission: "Cấp và thu hồi quyền, phát hiện xung đột vai trò, nhật ký hệ thống và cấp quyền hỗ trợ.",
    approvalLimitVnd: 0,
    legacyRole: "admin",
  },
  buyer: {
    code: "R16",
    group: "Khách hàng & Đối tác",
    name: "Khách hàng",
    shortName: "Khách hàng",
    mission: "Căn quan tâm, lịch hẹn, báo giá, hợp đồng, lịch thanh toán và bàn giao gắn đúng từng mã căn.",
    approvalLimitVnd: 0,
    isExternal: true,
    legacyRole: "buyer",
  },
  agency: {
    code: "R17",
    group: "Khách hàng & Đối tác",
    name: "Đại lý / Đối tác",
    shortName: "Đại lý",
    mission: "Giỏ căn được ủy quyền, đăng ký khách hàng, tiến độ hồ sơ và hoa hồng riêng của đơn vị.",
    approvalLimitVnd: 0,
    isExternal: true,
  },
  platform: {
    code: "TECH",
    group: "Kỹ thuật nền tảng",
    name: "Quản trị nền tảng (Kỹ thuật)",
    shortName: "Nền tảng",
    mission: "Môi trường kỹ thuật mô phỏng, kiểm tra kết nối và yêu cầu hỗ trợ có thời hạn.",
    approvalLimitVnd: 0,
    isTechnical: true,
    legacyRole: "platform",
  },
};

export const roleNames: Record<Role, string> = Object.fromEntries(
  roles.map((r) => [r, roleCatalog[r].name]),
) as Record<Role, string>;

export type Scope = "buyer" | "crm" | "management";
export interface Session {
  accessRevision?: number;
  id: string;
  personId?: string;
  agencyId?: string;
  name: string;
  role: Role;
  title?: string;
  department?: string;
  expiresAt: number;
}
export interface Project {
  file?:import("./council").SaleFile;
  id: string;
  name: string;
  location: string;
  story: string;
  image: string;
  towers: string[];
  floors: number;
  unitsPerFloor: number;
  policy: {
    eligible: boolean;
    amount: number;
    holdMinutes: number;
    terms: string;
  };
  published: boolean;
}
export type Availability = "AVAILABLE" | "HELD" | "RESERVED" | "SOLD";
export interface Property {
  id: string;
  projectId: string;
  tower: string;
  floor: number;
  number: number;
  name: string;
  type: string;
  beds: number;
  baths: number;
  area: number;
  price: number;
  direction: string;
  view: string;
  availability: Availability;
  image: string;
}
export type ReservationStatus =
  | "HOLD_REQUESTED"
  | "HOLD_CONFLICT"
  | "TEMPORARILY_HELD"
  | "HOLD_EXPIRED"
  | "HOLD_CANCELLED"
  | "EXTENSION_REQUESTED"
  | "PAYMENT_PENDING"
  | "PAYMENT_FAILED"
  | "PAYMENT_VERIFICATION"
  | "DEPOSIT_CONFIRMED"
  | "CONTRACT_PENDING"
  | "CONTRACT_COMPLETED";
export interface TimelineEvent {
  at: number;
  text: string;
  actor: string;
}
export interface Reservation {
  visitId?:string;
  quoteId?:string;
  id: string;
  propertyId: string;
  buyerId: string;
  status: ReservationStatus;
  price: number;
  amount: number;
  expiresAt: number;
  history: TimelineEvent[];
}
export interface Payment {
  refundOrder?: {approvalId: string; amount: number};
  refundLedger?: {approvalId: string; amount: number; at: number; actorId: string;
    reference: string; failure?: string}[];
  incomingRef?: string;
  reportedAmount?: number;
  id: string;
  reservationId: string;
  amount: number;
  status:
    | "SUBMITTED"
    | "FAILED"
    | "VERIFICATION"
    | "CONFIRMED"
    | "REFUND_REQUESTED"
    | "REFUND_APPROVED"
    | "REFUNDED";
  method: string;
  createdAt: number;
  history: TimelineEvent[];
}
export interface Lead {
  id: string;
  name: string;
  email: string;
  phone: string;
  source: string;
  channel?: "Trực tiếp" | "Đại lý" | "Digital" | "Sự kiện";
  agencyId?: string;
  consentMarketing?: boolean;
  status: string;
  priority: string;
  assignee: string;
  budget: number;
  notes: string;
  propertyId: string;
  customerId?: string;
  history: TimelineEvent[];
}
export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  budget: number;
  preferences: string;
  assignee: string;
  notes: string;
  consent: boolean;
}
export interface Opportunity {
  id: string;
  name: string;
  customerId: string;
  propertyId: string;
  stage: string;
  amount: number;
  assignee: string;
  expectedDate: string;
  nextAction: string;
  lostReason: string;
}
export interface Appointment {
  guests?:string;
  assistance?:string;
  id: string;
  customerId: string;
  propertyId: string;
  date: string;
  staff: string;
  status: string;
  revision?:string;
  feedback: string;
}
export interface Contract {
  editedBy?: string;
  approvedVersion?: number;
  id: string;
  reservationId: string;
  customerId: string;
  status: string;
  version: number;
  checklist: string[];
  comment: string;
  attachment: string;
  dueDate: string;
  versions?: {
    editedBy?: string;
    dueDate?: string;
    status?: string;
    version: number;
    at: number;
    comment: string;
    attachment: string;
    checklist: string[];
  }[];
}
export interface Waitlist {
  id: string;
  propertyId: string;
  customerId: string;
  status: "WAITING" | "CONTACTED";
  createdAt: number;
}
export interface Task {
  id: string;
  title: string;
  assignee: string;
  customerId: string;
  propertyId: string;
  opportunityId: string;
  priority: string;
  dueDate: string;
  status: string;
}
export interface Ticket {
  resolvedAt?:number;
  revision?: string;
  slaAt?: number;
  escalatedAt?: number;
  id: string;
  customerId: string;
  title: string;
  priority: string;
  assignee: string;
  status: string;
  messages: TimelineEvent[];
  attachment: string;
  rating: number;
  createdAt: number;
}
export interface Campaign {
  id: string;
  title: string;
  audience: string;
  source: string;
  status: string;
  budget: number;
  content: string;
  startDate: string;
}
export interface Employee {
  branch?: string;
  personId?: string;
  agencyId?: string;
  title?: string;
  secondaryRoles?: Role[];
  approvalLimitVnd?: number;
  validUntil?: string;
  accessRevision?: number;
  moves?: { at: number; from: string; to: string; by: string }[];
  id: string;
  name: string;
  role: Role;
  team: string;
  active: boolean;
}
export interface Approval {
  id: string;
  kind:
    | "extension"
    | "refund"
    | "adjustment"
    | "price"
    | "contract"
    | "campaign"
    | "status";
  recordId: string;
  reason: string;
  value: string;
  amountVnd?: number;
  status: "PENDING" | "APPROVED" | "REJECTED";
  requestedBy: Role;
  requestedById?: string;
  requestedByPersonId?: string;
  escalatedTo?: Role;
  history: TimelineEvent[];
}
export interface PriceProposal {
  id: string;
  propertyId: string;
  projectId: string;
  version: number;
  currentPrice: number;
  proposedPrice: number;
  effectiveFrom: string;
  effectiveUntil: string;
  reason: string;
  status:
    | "DRAFT"
    | "LEGAL_CHECKED"
    | "APPROVED"
    | "PUBLISHED"
    | "REJECTED"
    | "EXPIRED";
  createdBy: string;
  createdByPersonId: string;
  legalCheckedBy?: string;
  legalCheckedPersonId?: string;
  legalNote?: string;
  approvedBy?: string;
  approvedPersonId?: string;
  publishedBy?: string;
  history: TimelineEvent[];
}
export interface AgencyAllocation {
  id: string;
  agencyId: string;
  agencyName: string;
  projectId: string;
  propertyIds: string[];
  validFrom: string;
  validUntil: string;
  commissionBps: number;
  status: "ACTIVE" | "EXPIRED" | "REVOKED";
  managerId: string;
  notes: string;
}
export interface LeadDuplicateCase {
  id: string;
  primaryLeadId: string;
  duplicateLeadId: string;
  customerName: string;
  phone: string;
  sources: string[];
  conflictReason: string;
  status: "OPEN" | "MERGED" | "REJECTED";
  resolvedBy?: string;
  resolutionNote?: string;
  createdAt: number;
}
export interface PaymentVarianceCase {
  id: string;
  reservationId: string;
  installmentId: string;
  propertyId: string;
  buyerId: string;
  dueAmount: number;
  receivedAmount: number;
  deltaAmount: number;
  receiptRef: string;
  period: string;
  allowPartial: boolean;
  status:
    | "PENDING_RECONCILIATION"
    | "PARTIAL_CONFIRMED"
    | "MATCHED"
    | "DISPUTED";
  note: string;
  handledBy?: string;
  handledByPersonId?: string;
  approvedBy?: string;
  approvedByPersonId?: string;
  history: TimelineEvent[];
}
export interface AccessRequest {
  id: string;
  employeeId: string;
  targetRole: Role;
  scope: string;
  reason: string;
  expiresAt: string;
  conflictWarning?: string;
  status: "PENDING" | "APPROVED" | "REVOKED";
  handledBy?: string;
  createdAt: number;
}
export interface Audit {
  id: string;
  at: number;
  actor: Role;
  actorId?: string;
  action: string;
  recordId: string;
}
export interface Preferences {
  sound: boolean;
  volume: number;
  reducedMotion: boolean;
  density: "comfortable" | "compact";
  theme: "light" | "dark";
  recent: boolean;
  notifications: boolean;
  widgets: string[];
}
export interface DemoOrganization {
  id: string;
  name: string;
  plan: string;
  status: "ACTIVE" | "PAUSED";
}
export interface DemoState {
  organizationId?: string;
  organizations?: DemoOrganization[];
  demoClock?: import("./clock").DemoClock;
  receivables?: import("./receivables").ReceivableInstallment[];
  ledger?: import("./receivables").LedgerEntry[];
  commissions?: import("./commission").CommissionRecord[];
  handovers?: import("./handover").HandoverRecord[];
  privacyRequests?: import("./privacy").PrivacyRequest[];
  priceProposals?: PriceProposal[];
  agencyAllocations?: AgencyAllocation[];
  leadDuplicates?: LeadDuplicateCase[];
  reconciliations?: PaymentVarianceCase[];
  accessRequests?: AccessRequest[];
  councilVersion?: 1 | 2;
  rehearsal?: string;
  visits?:Record<string,import("./council").VisitStep[]>;
  visitSources?:Record<string,string>;
  choices?:import("./council").PreferenceEvent[];
  labWorkspace?: { paused:boolean; events:{at:number;paused:boolean}[] };
  technical?:import("./council").TechAccess;
  quotes?:import("./council").Quote[];
  version: 1;
  projects: Project[];
  properties: Property[];
  leads: Lead[];
  customers: Customer[];
  opportunities: Opportunity[];
  appointments: Appointment[];
  reservations: Reservation[];
  payments: Payment[];
  contracts: Contract[];
  tasks: Task[];
  tickets: Ticket[];
  ticketNotes?: Record<string, TimelineEvent[]>;
  campaigns: Campaign[];
  transfers?:{from:string;to:string;at:number;by:string;reason:string}[];
  employees: Employee[];
  approvals: Approval[];
  audit: Audit[];
  favorites: string[];
  comparisons: string[];
  savedSearches: { name: string; query: string }[];
  recentlyViewed: string[];
  preferences: Preferences;
  cmsHistory?: {
    content: DemoState["cms"];
    actor: string;
    at: number;
    restoredFrom?: number;
  }[];
  cms: {
    headline: string;
    subtitle: string;
    featuredProject: string;
    company: string;
    policy: string;
    features: string[];
  };
  processed: Record<string, string>;
  waitlist: Waitlist[];
}
export type Entity =
  | "leads"
  | "customers"
  | "opportunities"
  | "appointments"
  | "tasks"
  | "tickets"
  | "campaigns"
  | "employees"
  | "contracts";
export type EntityRecord =
  | Lead
  | Customer
  | Opportunity
  | Appointment
  | Task
  | Ticket
  | Campaign
  | Employee
  | Contract;
export type Scenario =
  | "normal"
  | "conflict"
  | "expired"
  | "price-change"
  | "offline"
  | "payment-failed"
  | "payment-pending";
