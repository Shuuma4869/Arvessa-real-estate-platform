import { beforeEach, describe, expect, it } from "vitest";
import { createSeed } from "@/services/mocks/seed";
import { executeCommand } from "@/services/mocks/engine";
import { Actor, Command } from "@/services/contracts/commands";
import {
  businessRoles,
  DemoState,
  roleCatalog,
  roles,
  technicalRoles,
} from "@/domain/types";
import {
  approvalLimitFor,
  canApprove,
  canEnter,
  canModule,
  evaluateAccess,
  samePerson,
} from "@/domain/permissions";

const now = Date.parse("2026-12-27T09:00:00+07:00");

let state: DemoState;

beforeEach(() => {
  state = createSeed(now);
});

function run(command: Command, actor: Actor) {
  const out = executeCommand(state, command, actor, now);
  state = out.state;
  return out;
}

describe("P0.1 · 17 vai trò nghiệp vụ + 1 vai kỹ thuật & Policy Engine", () => {
  it("định nghĩa đủ 17 vai trò nghiệp vụ (R01–R17) và 1 vai kỹ thuật tách biệt", () => {
    expect(businessRoles).toHaveLength(17);
    expect(technicalRoles).toEqual(["platform"]);
    expect(roles).toHaveLength(18);
    for (const r of businessRoles) {
      expect(roleCatalog[r].code).toMatch(/^R\d{2}$/);
      expect(roleCatalog[r].name.length).toBeGreaterThan(3);
      expect(roleCatalog[r].mission.length).toBeGreaterThan(10);
    }
    expect(roleCatalog.platform.code).toBe("TECH");
  });

  it("tách biệt quyền duyệt kinh doanh/tài chính khỏi quản trị CNTT và mặc định từ chối", () => {
    expect(canApprove("admin", "price", 10_000_000)).toBe(false);
    expect(canApprove("admin", "refund", 10_000_000)).toBe(false);
    expect(canApprove("platform", "price", 10_000_000)).toBe(false);
    expect(canApprove("buyer", "extension", 0)).toBe(false);
    expect(canApprove("agency", "extension", 0)).toBe(false);
    expect(approvalLimitFor("manager")).toBe(500_000_000);
    expect(canApprove("manager", "price", 450_000_000)).toBe(true);
    expect(canApprove("manager", "price", 650_000_000)).toBe(false);
    expect(canApprove("executive", "price", 650_000_000)).toBe(true);
    expect(
      evaluateAccess({ role: "buyer", id: "buyer-demo" }, "leads", "read")
        .allowed,
    ).toBe(false);
    expect(canEnter("agency", "crm")).toBe(true);
    expect(canModule("agency", "crm", "payments")).toBe(false);
  });

  it("nhận diện cùng một cá nhân qua personId kể cả khi đổi role", () => {
    expect(
      samePerson(
        { id: "staff-finance", personId: "person-ha-do" },
        { id: "staff-finance-alt", personId: "person-ha-do" },
      ),
    ).toBe(true);
    expect(
      samePerson(
        { id: "staff-finance_controller", personId: "person-ngoc-chau" },
        { id: "staff-finance", personId: "person-ha-do" },
      ),
    ).toBe(false);
  });
});

describe("E01 · Bảng hàng, phiên bản giá, vượt hạn mức và công bố", () => {
  const pricing: Actor = {
    id: "staff-product_pricing",
    role: "product_pricing",
    personId: "person-duc-anh",
  };
  const manager: Actor = {
    id: "staff-manager",
    role: "manager",
    personId: "person-minh-vu",
  };
  const executive: Actor = {
    id: "staff-executive",
    role: "executive",
    personId: "person-quoc-bao",
  };
  const salesAdmin: Actor = {
    id: "staff-sales_admin",
    role: "sales_admin",
    personId: "person-hoai-nam",
  };

  it("chặn R02 duyệt chiết khấu > 500 triệu, buộc chuyển R01; chỉ công bố sau khi duyệt + pháp lý đạt", () => {
    const proposal = state.priceProposals!.find(
      (p) => p.id === "price-prop-B0402-v1",
    )!;
    expect(proposal.currentPrice - proposal.proposedPrice).toBe(650_000_000);
    expect(proposal.status).toBe("LEGAL_CHECKED");

    // Cannot publish before approval
    expect(() =>
      run(
        { type: "price-proposal", action: "publish", id: proposal.id },
        salesAdmin,
      ),
    ).toThrow(/409|422|duyệt/i);

    // R02 Manager is blocked because 650M > 500M limit
    expect(() =>
      run(
        {
          type: "price-proposal",
          action: "approve",
          id: proposal.id,
          reason: "Thử duyệt vượt hạn mức",
        },
        manager,
      ),
    ).toThrow(/403|hạn mức/i);

    // R01 Executive approves successfully
    run(
      {
        type: "price-proposal",
        action: "approve",
        id: proposal.id,
        reason: "Phê duyệt chiết khấu ưu đãi vượt hạn mức",
      },
      executive,
    );

    // R08 Sales Admin publishes approved price version
    run(
      { type: "price-proposal", action: "publish", id: proposal.id },
      salesAdmin,
    );
    expect(
      state.priceProposals!.find((p) => p.id === proposal.id)!.status,
    ).toBe("PUBLISHED");
    expect(state.properties.find((p) => p.id === "B0402")!.price).toBe(
      proposal.proposedPrice,
    );

    // R07 Pricing can create a new version without overwriting old history
    const created = run(
      {
        type: "price-proposal",
        action: "create",
        propertyId: "A0302",
        proposedPrice: 8_420_000_000,
        reason: "Cập nhật đợt 3 theo tiến độ cảnh quan",
      },
      pricing,
    );
    expect(created.result.id).toBeTruthy();
    expect(
      state.priceProposals!.filter((p) => p.propertyId === "A0302").length,
    ).toBeGreaterThanOrEqual(2);
  });
});

describe("E02 · Hợp nhất lead trùng và bảo toàn lịch sử nguồn của CRM Coordinator", () => {
  const crmCoord: Actor = {
    id: "staff-crm_coordinator",
    role: "crm_coordinator",
    personId: "person-phuong-thao",
  };
  const sales: Actor = {
    id: "staff-sales",
    role: "sales",
    personId: "person-linh-tran",
  };

  it("chặn sales tự hợp nhất trùng; R06 hợp nhất giữ cả nguồn và dấu vết", () => {
    const dup = state.leadDuplicates!.find((d) => d.id === "dup-case-01")!;
    expect(dup.status).toBe("OPEN");

    expect(() =>
      run(
        {
          type: "lead-duplicate",
          action: "merge",
          id: dup.id,
          note: "Thử gộp",
        },
        sales,
      ),
    ).toThrow(/403|quyền/i);

    run(
      {
        type: "lead-duplicate",
        action: "merge",
        id: dup.id,
        note: "Xác nhận trùng SĐT & bảo toàn nguồn marketing",
      },
      crmCoord,
    );

    const updatedDup = state.leadDuplicates!.find((d) => d.id === dup.id)!;
    expect(updatedDup.status).toBe("MERGED");
    const primary = state.leads.find((l) => l.id === dup.primaryLeadId)!;
    const secondary = state.leads.find((l) => l.id === dup.duplicateLeadId)!;
    expect(secondary.status).toBe("Đã gộp");
    expect(primary.history.some((h) => h.text.includes(dup.duplicateLeadId))).toBe(
      true,
    );
  });
});

describe("E06 & P1.1a · Lệch tiền 500M vs 480M (20M) và Maker-Checker theo personId", () => {
  const haFinance: Actor = {
    id: "staff-finance",
    role: "finance",
    personId: "person-ha-do",
  };
  const haControllerDualRole: Actor = {
    id: "staff-finance",
    role: "finance_controller",
    personId: "person-ha-do",
  };
  const ngocController: Actor = {
    id: "staff-finance_controller",
    role: "finance_controller",
    personId: "person-ngoc-chau",
  };

  it("AG02 · requires a preparer and invalidates approval on a new receipt", () => {
    const id=state.reconciliations![0].id;
    const check=()=>run({type:"reconcile-variance", id, action:"approve-controller"},ngocController);
    expect(check).toThrow(/409/);
    run({type:"reconcile-variance", id, action:"confirm-partial"},haFinance);
    check();
    expect(check).toThrow(/409/);
    run({type:"reconcile-variance",id,action:"match-full"},haFinance);
    expect(state.reconciliations![0].approvedBy).toBeUndefined();
    check();
    expect(state.reconciliations![0].approvedBy).toBe(ngocController.id);
  });

  it("đối soát lệch 20.000.000 ₫ (500M phải thu vs 480M thực nhận), chặn tự duyệt theo personId, cho phép R12 độc lập duyệt", () => {
    const rec = state.reconciliations!.find((r) => r.id === "var-500m-a0204")!;
    expect(rec.dueAmount).toBe(500_000_000);
    expect(rec.receivedAmount).toBe(480_000_000);
    expect(rec.deltaAmount).toBe(20_000_000);
    expect(rec.status).toBe("PENDING_RECONCILIATION");

    // Step 1: R11 (Hà Đỗ, person-ha-do) xác nhận thu một phần 480M
    run(
      {
        type: "reconcile-variance",
        action: "confirm-partial",
        id: rec.id,
        note: "Khớp sao kê thực nhận 480.000.000 ₫; còn thiếu 20.000.000 ₫",
      },
      haFinance,
    );
    const afterConfirm = state.reconciliations!.find((r) => r.id === rec.id)!;
    expect(afterConfirm.status).toBe("PARTIAL_CONFIRMED");
    expect(afterConfirm.handledByPersonId).toBe("person-ha-do");

    // Idempotency / duplicate post guard: cannot confirm-partial twice
    expect(() =>
      run(
        {
          type: "reconcile-variance",
          action: "confirm-partial",
          id: rec.id,
          note: "Bấm lặp lần 2",
        },
        haFinance,
      ),
    ).toThrow(/409|đối chiếu|trùng/i);

    // Step 2: Same individual (person-ha-do) switching to R12 finance_controller MUST be blocked (403 Maker-Checker)
    expect(() =>
      run(
        {
          type: "reconcile-variance",
          action: "approve-controller",
          id: rec.id,
          note: "Thử tự duyệt sau khi đổi vai",
        },
        haControllerDualRole,
      ),
    ).toThrow(/403|Maker-Checker|đổi vai|tự kiểm soát/i);

    // Step 3: Independent R12 (Ngọc Châu, person-ngoc-chau) approves cleanly
    run(
      {
        type: "reconcile-variance",
        action: "approve-controller",
        id: rec.id,
        note: "Kiểm soát tài chính độc lập xác nhận hợp lệ",
      },
      ngocController,
    );
    const finalRec = state.reconciliations!.find((r) => r.id === rec.id)!;
    expect(finalRec.approvedByPersonId).toBe("person-ngoc-chau");
    expect(finalRec.deltaAmount).toBe(20_000_000);
  });
});

describe("E08 · Phân bổ đại lý, cô lập dữ liệu và thu hồi giỏ tức thời", () => {
  const channelMgr: Actor = {
    id: "staff-channel_manager",
    role: "channel_manager",
    personId: "person-trung-kien",
  };
  const agencySaigon: Actor = {
    id: "staff-agency",
    role: "agency",
    personId: "person-bao-han",
    agencyId: "agency-saigon",
  };

  it("đại lý chỉ đăng ký trong giỏ được cấp còn hiệu lực; bị chặn với giỏ đại lý khác hoặc sau khi thu hồi", () => {
    // Allowed: B0201 is allocated ACTIVE to agency-saigon
    const ok = run(
      {
        type: "agency-allocation",
        action: "register-lead",
        propertyId: "B0201",
        leadName: "Trần Quốc Khánh",
        leadPhone: "0909888777",
      },
      agencySaigon,
    );
    expect(ok.result.id).toBeTruthy();

    // Blocked: C0201 belongs to agency-hanoi (Westlake)
    expect(() =>
      run(
        {
          type: "agency-allocation",
          action: "register-lead",
          propertyId: "C0201",
          leadName: "Khách đại lý khác",
          leadPhone: "0901112223",
        },
        agencySaigon,
      ),
    ).toThrow(/403|giỏ|ủy quyền/i);

    // Blocked: B0501 allocation is EXPIRED
    expect(() =>
      run(
        {
          type: "agency-allocation",
          action: "register-lead",
          propertyId: "B0501",
          leadName: "Khách hết hạn phân bổ",
          leadPhone: "0901112224",
        },
        agencySaigon,
      ),
    ).toThrow(/403|giỏ|ủy quyền/i);

    // R09 revokes Saigon allocation -> agency immediately loses access to B0201
    const alloc = state.agencyAllocations!.find(
      (a) => a.agencyId === "agency-saigon" && a.propertyIds.includes("B0201"),
    )!;
    expect(alloc).toBeDefined();
    run(
      {
        type: "agency-allocation",
        action: "revoke",
        id: alloc.id,
        note: "Thu hồi giỏ về bán trực tiếp",
      },
      channelMgr,
    );
    expect(() =>
      run(
        {
          type: "agency-allocation",
          action: "register-lead",
          propertyId: "B0201",
          leadName: "Khách sau thu hồi",
          leadPhone: "0901112225",
        },
        agencySaigon,
      ),
    ).toThrow(/403|giỏ|ủy quyền/i);
  });
});

describe("E10 · Quản trị CNTT, cảnh báo xung đột SoD và thu hồi quyền", () => {
  const admin: Actor = {
    id: "staff-admin",
    role: "admin",
    personId: "person-huy-bui",
  };
  const sales: Actor = {
    id: "staff-sales",
    role: "sales",
    personId: "person-linh-tran",
  };

  it("chặn vai trò ngoài R15 duyệt quyền; R15 xử lý yêu cầu SoD và thu hồi quyền ghi nhật ký", () => {
    const req = state.accessRequests!.find((r) => r.id === "acc-req-01")!;
    expect(req.conflictWarning).toBeTruthy();

    expect(() =>
      run(
        {
          type: "access-request",
          action: "grant",
          id: req.id,
          reason: "Thử cấp quyền",
        },
        sales,
      ),
    ).toThrow(/403|quyền/i);

    run(
      {
        type: "access-request",
        action: "revoke",
        id: req.id,
        reason: "Từ chối cấp chồng quyền tài chính do xung đột SoD (Maker-Checker)",
      },
      admin,
    );
    const after = state.accessRequests!.find((r) => r.id === req.id)!;
    expect(after.status).toBe("REVOKED");
    expect(state.audit.some((a) => a.recordId === req.id)).toBe(true);
  });
});
