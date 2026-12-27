import type { DemoState, TimelineEvent } from "@/domain/types";
import type { Command, Actor } from "../contracts/commands";
import { demoFile } from "@/domain/council";
import { serviceWindow } from "@/domain/support";
import { postSignature } from "./accounting";
export function populateFixture(
  state: DemoState,
  c: Extract<Command, { type: "reset" }>,
  now: number,
  event: (text: string) => TimelineEvent,
  executeCommand: typeof import("./engine").executeCommand,
) {
  // Build an isolated fixture before replacing the store. A rejected step
  // leaves the previous snapshot intact. No external effects are used.
  const buyer: Actor = { role: "buyer", id: "buyer-demo" };
  const apply = (command: Command, who = buyer) => {
    const result = executeCommand(state, command, who, now);
    state = result.state;
    return result.result.id;
  };

  if (c.sample === "missing") {
    apply(
      { type: "file", project: "stillwater", complete: false },
      { role: "legal", id: "staff-legal" },
    );
    state.rehearsal = "The Stillwater · Thiếu hồ sơ trước cọc";
  } else if (c.sample === "support") {
    const issue = state.tickets[0];
    issue.title = "A0302 · Tay nắm cửa ban công bị lỏng";
    issue.createdAt = now - serviceWindow - 3600000;
    issue.slaAt = issue.createdAt + serviceWindow;
    issue.messages = [
      {
        actor: buyer.id,
        at: issue.createdAt,
        text: "Xin hẹn kiểm tra tay nắm cửa ban công căn A0302.",
      },
    ];
    state.rehearsal = "A0302 · Phiếu hỗ trợ mẫu";
  } else if (c.sample === "live-ops") {
    // Populate realistic multi-stage enterprise operations on secondary units
    // while leaving flagship A0302 AVAILABLE for live 3D showroom walkthroughs.
    const unitB302 = state.properties.find((p) => p.id === "B0302")!;
    const unitB401 = state.properties.find((p) => p.id === "B0401")!;
    const unitA204 = state.properties.find((p) => p.id === "A0204")!;
    const unitC102 = state.properties.find((p) => p.id === "C0102")!;
    unitA204.availability = "AVAILABLE";

    // 1. Active hold with live countdown on B0302
    const heldB302 = apply({
      type: "hold",
      propertyId: unitB302.id,
      buyerId: buyer.id,
      price: unitB302.price,
      key: "ops-hold-b302",
      scenario: "normal",
      accepted: true,
    });

    // 2. Payment variance awaiting finance reconciliation on C0102 (ensure Cedar House has sample legal file)
    const cedarProject = state.projects.find((p) => p.id === "cedar");
    if (cedarProject && !cedarProject.file)
      cedarProject.file = demoFile("cedar");
    const buyer2: Actor = { role: "buyer", id: "customer-2" };
    const heldC102 = apply(
      {
        type: "hold",
        propertyId: unitC102.id,
        buyerId: buyer2.id,
        price: unitC102.price,
        key: "ops-hold-c102",
        scenario: "normal",
        accepted: true,
      },
      buyer2,
    );
    const payC102 = apply(
      {
        type: "pay",
        id: heldC102,
        key: "ops-pay-c102",
        method: "Chuyển khoản mô phỏng",
        result: "pending",
        accepted: true,
      },
      buyer2,
    );
    const payC102Row = state.payments.find((p) => p.id === payC102);
    if (payC102Row) {
      payC102Row.reportedAmount = payC102Row.amount - 1_500_000;
      payC102Row.history.push(event("Chênh lệch báo có mô phỏng 1.500.000 ₫"));
    }

    // 3. Confirmed deposit + unsigned draft v2 on B0401
    const heldB401 = apply({
      type: "hold",
      propertyId: unitB401.id,
      buyerId: buyer.id,
      price: unitB401.price,
      key: "ops-hold-b401",
      scenario: "normal",
      accepted: true,
    });
    apply({
      type: "pay",
      id: heldB401,
      key: "ops-pay-b401",
      method: "Chuyển khoản mô phỏng",
      result: "success",
      accepted: true,
    });
    const contractB401Id = apply(
      { type: "contract", id: heldB401, action: "draft" },
      { role: "legal", id: "staff-legal" },
    );
    const contractB401 = state.contracts.find((c) => c.id === contractB401Id);
    if (contractB401) {
      contractB401.comment =
        "Hợp đồng mua bán dự thảo v2 · đã cập nhật tiến độ thanh toán 4 đợt.";
      contractB401.version = 2;
      contractB401.versions = [
        {
          version: 1,
          at: now - 3_600_000,
          comment: "Bản thảo khởi tạo từ cọc demo.",
          attachment: "hdmb-b0401-v1.pdf",
          checklist: ["CMND/CCCD", "Hồ sơ pháp lý dự án"],
          dueDate: new Date(now + 7 * 86_400_000).toISOString().slice(0, 10),
          editedBy: "staff-legal",
          status: "Bản nháp",
        },
      ];
      contractB401.checklist = [
        "CMND/CCCD",
        "Hồ sơ pháp lý dự án",
        "Xác nhận cọc demo",
        "Biểu tiến độ 4 đợt",
      ];
    }
    // 4. Completed contract + Handover with snag list on A0204
    const heldA204 = apply({
      type: "hold",
      propertyId: unitA204.id,
      buyerId: buyer.id,
      price: unitA204.price,
      key: "ops-hold-a204",
      scenario: "normal",
      accepted: true,
    });
    apply({
      type: "pay",
      id: heldA204,
      key: "ops-pay-a204",
      method: "Chuyển khoản mô phỏng",
      result: "success",
      accepted: true,
    });
    const contractA204Id = apply(
      { type: "contract", id: heldA204, action: "draft" },
      { role: "legal", id: "staff-legal" },
    );
    const contractA204 = state.contracts.find((c) => c.id === contractA204Id);
    if (contractA204) {
      contractA204.status = "Đã ký demo";
      contractA204.approvedVersion = 1;
      contractA204.attachment = "hdmb-a0204-signed-demo.pdf";
      contractA204.checklist = [
        "CMND/CCCD",
        "Hồ sơ pháp lý dự án",
        "Xác nhận cọc demo",
        "Biểu tiến độ 4 đợt",
      ];
    }
    const signed = state.reservations.find((r) => r.id === heldA204)!;
    signed.status = "CONTRACT_COMPLETED";
    state.properties.find((p) => p.id === signed.propertyId)!.availability =
      "SOLD";
    // The inspected sample predates the handover milestone. Keep its cash history in that period.
    const signedAt = now - 271 * 86_400_000;
    const deposit = state.payments.find(p=>p.reservationId===heldA204)!;
    deposit.createdAt = signedAt;
    for(const entry of [...deposit.history,...signed.history]) entry.at = signedAt;
    for(const row of state.ledger ?? []) if(row.paymentId===deposit.id) row.at = signedAt;
    postSignature(state, signed, contractA204Id, signedAt, "staff-finance");
    state.handovers = [
      {
        id: "handover-A0204",
        reservationId: heldA204,
        contractId: contractA204Id,
        propertyId: unitA204.id,
        buyerId: buyer.id,
        assignee: "staff-support",
        readings:{keys:"3",power:"0126 kWh",water:"5 m³",equipment:"Bếp từ · AV-A0204-01, khóa cửa · AV-A0204-02 (mẫu)"},
        scheduledDate: new Date(now - 15_000_000 + 7 * 3_600_000)
          .toISOString()
          .slice(0, 10),
        status: "INSPECTED",
        snags: [
          {
            id: "snag-1",
            room: "Ban công",
            note: "Điều chỉnh khe hở gioăng cửa lùa kính",
            severity: "MEDIUM",
            status: "OPEN",
            reportedById: buyer.id,
            reportedAt: now - 7_200_000,
          },
          {
            id: "snag-2",
            room: "Bếp",
            note: "Đã cân chỉnh bản lề tủ bếp trên",
            severity: "LOW",
            status: "RESOLVED",
            reportedById: buyer.id,
            reportedAt: now - 14_400_000,
            resolvedById: "staff-support",
            resolvedAt: now - 3_600_000,
          },
        ],
      },
    ];

    // 5. Overdue SLA ticket + PDPL DSR request + richer opportunities
    const issue = state.tickets[0];
    issue.title = "A0204 · Xác nhận lịch thanh toán đợt 1";
    issue.createdAt = now - serviceWindow - 2 * 3_600_000;
    issue.slaAt = issue.createdAt + serviceWindow;
    issue.messages = [
      {
        actor: buyer.id,
        at: issue.createdAt,
        text: "Vui lòng gửi xác nhận cấn trừ cọc 100 triệu vào đợt 1 căn A0204.",
      },
    ];
    state.privacyRequests = [
      {
        id: "dsr-demo-1",
        buyerId: buyer.id,
        kind: "ACCESS",
        reason:
          "Trích xuất lịch sử đồng ý tiếp thị và hồ sơ giao dịch theo PDPL 91/2025.",
        status: "OPEN",
        createdAt: now - 5_400_000,
        updatedAt: now - 5_400_000,
      },
    ];
    for (const [name, code, assignee] of [
      ["Thảo Vy", "vy", "staff-sales-2"],
      ["Gia Bảo", "bao", "staff-sales"],
    ]) {
      state.customers.push({
        id: "customer-" + code,
        name,
        email: code + "@example.test",
        phone: "",
        notes: "",
        budget: 0,
        preferences: "",
        assignee,
        consent: false,
      });
    }
    state.opportunities.push(
      {
        id: "opp-2",
        name: "Hoàng Nam · Cedar House C0102",
        customerId: "customer-2",
        propertyId: "C0102",
        stage: "Đặt cọc",
        amount: unitC102.price,
        assignee: "staff-leader",
        expectedDate: new Date(now + 10 * 86_400_000)
          .toISOString()
          .slice(0, 10),
        nextAction: "Chờ Tài chính đối soát chênh lệch",
        lostReason: "",
      },
      {
        id: "opp-3",
        name: "Minh Anh · The Stillwater B0401",
        customerId: "buyer-demo",
        propertyId: "B0401",
        stage: "Hợp đồng",
        amount: unitB401.price,
        assignee: "staff-sales",
        expectedDate: new Date(now + 5 * 86_400_000).toISOString().slice(0, 10),
        nextAction: "Pháp chế duyệt HĐMB phiên bản 2",
        lostReason: "",
      },
      {
        id: "opp-4",
        name: "Thảo Vy · Horizon Bay D0303",
        customerId: "customer-vy",
        propertyId: "D0303",
        stage: "Tham quan",
        amount:
          state.properties.find((p) => p.id === "D0303")?.price ??
          9_400_000_000,
        assignee: "staff-sales-2",
        expectedDate: new Date(now + 12 * 86_400_000)
          .toISOString()
          .slice(0, 10),
        nextAction: "Dẫn xem sa bàn & góc nhìn biển Sơn Trà",
        lostReason: "",
      },
      {
        id: "opp-5",
        name: "Gia Bảo · The Stillwater B0504",
        customerId: "customer-bao",
        propertyId: "B0504",
        stage: "Đàm phán",
        amount:
          state.properties.find((p) => p.id === "B0504")?.price ??
          12_800_000_000,
        assignee: "staff-sales",
        expectedDate: new Date(now + 7 * 86_400_000).toISOString().slice(0, 10),
        nextAction: "Chốt ưu đãi thanh toán sớm 4 đợt",
        lostReason: "",
      },
      {
        id: "opp-6",
        name: "Minh Anh · The Stillwater A0204",
        customerId: "buyer-demo",
        propertyId: "A0204",
        stage: "Thành công",
        amount: unitA204.price,
        assignee: "staff-sales",
        expectedDate: new Date(now + 2 * 86_400_000).toISOString().slice(0, 10),
        nextAction: "Hoàn tất nghiệm thu bàn giao & bảo hành",
        lostReason: "",
      },
    );
    state.leads.push(
      {
        id: "lead-3",
        name: "Thảo Vy",
        email: "thaovy@example.test",
        phone: "0900000003",
        source: "Website",
        status: "Đủ điều kiện",
        priority: "Cao",
        assignee: "staff-sales-2",
        budget: 11e9,
        notes: "Quan tâm căn hướng biển Horizon Bay D0303.",
        propertyId: "D0303",
        history: [
          {
            at: now - 40_000_000,
            text: "Đăng ký tham quan từ Landing Page",
            actor: "Website",
          },
        ],
      },
      {
        id: "lead-4",
        name: "Gia Bảo",
        email: "giabao@example.test",
        phone: "0900000004",
        source: "Giới thiệu",
        status: "Đã tư vấn",
        priority: "Cao",
        assignee: "staff-sales",
        budget: 14e9,
        notes: "Cần căn góc 3PN tầng cao.",
        propertyId: "B0504",
        history: [
          {
            at: now - 30_000_000,
            text: "Hoàn tất buổi xem Showroom 3D",
            actor: "staff-sales",
          },
        ],
      },
      {
        id: "lead-5",
        name: "Khánh Linh",
        email: "khanhlinh@example.test",
        phone: "0900000005",
        source: "Sự kiện",
        status: "Đã liên hệ",
        priority: "Vừa",
        assignee: "staff-sales",
        budget: 8.5e9,
        notes: "Quan tâm Cedar House Tây Hồ.",
        propertyId: "C0202",
        history: [],
      },
      {
        id: "lead-6",
        name: "Đức Anh",
        email: "ducanh@example.test",
        phone: "0900000006",
        source: "Website",
        status: "Mới",
        priority: "Vừa",
        assignee: "staff-sales-2",
        budget: 9e9,
        notes: "Tìm căn 2PN có ban công rộng.",
        propertyId: "A0402",
        history: [],
      },
    );
    state.tickets.push(
      {
        id: "ticket-2",
        customerId: "customer-2",
        title: "C0102 · Đối soát chênh lệch chuyển khoản cọc",
        priority: "Cao",
        assignee: "staff-support",
        status: "Đang xử lý",
        messages: [
          {
            at: now - 3_600_000,
            text: "Khách đã gửi biên lai giao dịch, nhờ CSKH phối hợp Tài chính xác nhận.",
            actor: "Hoàng Nam",
          },
        ],
        attachment: "",
        rating: 0,
        createdAt: now - 3_600_000,
      },
      {
        id: "ticket-3",
        customerId: "buyer-demo",
        title: "A0204 · Lịch khắc phục gioăng cửa ban công",
        priority: "Vừa",
        assignee: "staff-support",
        status: "Mới",
        messages: [
          {
            at: now - 1_800_000,
            text: "Đề nghị kỹ thuật hẹn khung sáng cuối tuần.",
            actor: "Minh Anh",
          },
        ],
        attachment: "",
        rating: 0,
        createdAt: now - 1_800_000,
      },
      {
        id: "ticket-4",
        customerId: "buyer-demo",
        title: "Hồ sơ đăng ký thẻ cư dân & sảnh Lounge",
        priority: "Thấp",
        assignee: "staff-support",
        status: "Đã giải quyết",
        messages: [
          {
            at: now - 86_400_000,
            text: "Đã phát hành thẻ cư dân điện tử mẫu.",
            actor: "staff-support",
          },
        ],
        attachment: "",
        rating: 5,
        resolvedAt: now - 86_400_000,
        createdAt: now - 90_000_000,
      },
    );
    state.reservations.find((r) => r.id === heldB302)!.status =
      "EXTENSION_REQUESTED";
    state.approvals.push(
      {
        id: "appr-ops-1",
        kind: "extension",
        recordId: heldB302,
        reason:
          "Đề xuất gia hạn giữ chỗ thêm 10 phút để khách hoàn tất ký xác nhận",
        value: "15",
        requestedBy: "sales",
        requestedById: "staff-sales",
        status: "PENDING",
        history: [
          {
            at: now - 2_400_000,
            text: "Sales gửi đề nghị gia hạn giữ chỗ",
            actor: "staff-sales",
          },
        ],
      },
      {
        id: "appr-ops-2",
        kind: "price",
        recordId: "D0303",
        reason: "Đề xuất điều chỉnh ưu đãi đợt mở bán Horizon Bay",
        value: String(
          state.properties.find((p) => p.id === "D0303")?.price ??
            9_400_000_000,
        ),
        requestedBy: "leader",
        requestedById: "staff-leader",
        status: "PENDING",
        history: [
          {
            at: now - 1_500_000,
            text: "Trưởng nhóm đề xuất bảng giá mới",
            actor: "staff-leader",
          },
        ],
      },
    );
    state.rehearsal = "Vận hành đầy đủ · Đa phân hệ (A0302 sẵn sàng 3D)";
  } else {
    const unit = state.properties.find((p) => p.id === "A0302")!;
    const held = apply({
      type: "hold",
      propertyId: unit.id,
      buyerId: buyer.id,
      price: unit.price,
      key: "fixture-hold",
      scenario: "normal",
      accepted: true,
    });
    const payment = apply({
      type: "pay",
      id: held,
      key: "fixture-payment",
      method: "Chuyển khoản mô phỏng",
      result: c.sample === "difference" ? "pending" : "success",
      accepted: true,
    });
    if (c.sample === "difference") {
      const row = state.payments.find((p) => p.id === payment)!;
      row.reportedAmount = row.amount - 1000000;
      row.history.push(event("Dữ liệu mẫu · Chênh lệch 1.000.000 VND"));
      state.rehearsal = "A0302 · Khoản chờ đối soát";
    } else {
      apply({
        type: "refund",
        id: payment,
        reason: "Tình huống mẫu · Khách thay đổi kế hoạch",
      });
      state.rehearsal = "A0302 · Chờ duyệt hoàn cọc";
    }
  }

  return state;
}
