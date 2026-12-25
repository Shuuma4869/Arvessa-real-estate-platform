import { advance, checkTicketRevision, deadline, overdue, serviceWindow } from "@/domain/support";
import { initialPrice, unitType, checkedVnd } from "@/domain/inventory";
import { resolveDemoClock } from "@/domain/clock";
import { assertPoolCapacity, buildInstallmentSchedule, refreshInstallmentStatus } from "@/domain/receivables";
import { calculateCommission } from "@/domain/commission";
import { computeWarrantyUntil } from "@/domain/handover";
import {
  DemoState,
  Reservation,
  TimelineEvent,
  Entity,
  EntityRecord,
  Approval,
} from "@/domain/types";
import { Command, Actor, CommandResult } from "../contracts/commands";
import {
  activeStatuses,
  expirableStatuses,
  transition,
} from "@/domain/reservation";
import { canApprove, canWrite, isPrivileged } from "@/domain/permissions";
import { createSeed } from "./seed";
import { balance } from "@/domain/payment-balance";
import { checkDeposit, demoFile, quoteState } from "@/domain/council";
import { council } from "@/lib/council";
import { z } from "zod";
import { repeated } from "@/domain/settlement";
import { appointmentStatus } from "@/domain/appointments";

const email = z.email("Email không hợp lệ.");
const required = (s: string | undefined, label: string) => {
  if (!s?.trim()) throw new Error(`Vui lòng nhập ${label}.`);
  return s.trim();
};
const assert = (condition: unknown, message: string) => {
  if (!condition) throw new Error(message);
};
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
      if (p && (!council || (p.availability === "HELD" && !state.reservations.some(other =>
          other.id !== r.id && other.propertyId === r.propertyId && activeStatuses.includes(other.status)))))
        p.availability = "AVAILABLE";
    }
}
export function currentActor(state: DemoState, actor: Actor) {
  if (!council) return true;
  if (actor.role === "buyer") return !state.employees.some(e => e.id === actor.id);
  return state.employees.some(e => e.id === actor.id && e.active && e.role === actor.role);
}

export function executeCommand(
  input: DemoState,
  c: Command,
  actor: Actor,
  rawNow?: number,
): { state: DemoState; result: CommandResult } {
  const now =
    rawNow !== undefined
      ? rawNow
      : c.type === "clock"
        ? Date.now()
        : input.demoClock?.overrideAt ?? Date.now() + (input.demoClock?.offsetMs ?? 0);
  if (
    !council &&
    ["lab-service", "cms-restore", "triage", "file", "choice", "quote", "answer", "support-access", "settle"].includes(
      c.type,
    )
  )
    throw Error("Cần chế độ V5.");
  if (
    council &&
    actor.role === "platform" &&
    !["lab-service", "support-access", "preferences", "view", "clock"].includes(c.type)
  )
    throw Error("403 · Ngoài phạm vi hỗ trợ kỹ thuật.");
  // Revalidate before handling a replay key, even if the UI has not yet received a storage event.
  if (!currentActor(input, actor)) {
    if (actor.role === "sales" && c.type === "save" && c.entity === "appointments" &&
      input.appointments.some(a => a.id === c.values.id && a.staff !== actor.id))
      throw Error("403 · Lịch hẹn thuộc người phụ trách khác.");
    throw Error("403 · Tài khoản đã bị khóa hoặc đổi vai trò. Vui lòng đăng nhập lại.");
  }
  let state = structuredClone(input);
  expireHolds(state, now);
  const newId = (prefix: string) => `${prefix}-${now}-${state.audit.length}`;
  let id = "";
  let message = "Đã lưu thay đổi demo.";
  const event = (text: string): TimelineEvent => ({
    at: now,
    text,
    actor: actor.role,
  });
  function nextDraft(previous: DemoState["contracts"][number]) {
    return {
      ...previous,
      ...(council ? {status:"Bản nháp", editedBy:actor.id, approvedVersion:undefined} : {}),
      version:previous.version + 1,
      versions:[...(previous.versions ?? []), {
        version:previous.version, at:now, comment:previous.comment,
        attachment:previous.attachment, checklist:previous.checklist,
        dueDate:previous.dueDate, editedBy:previous.editedBy, status:previous.status,
      }],
    };
  }
  function releaseRefund(r: Reservation) {
    r.status = transition(r.status, "HOLD_CANCELLED");
    r.history.push(event("Hủy sau hoàn cọc demo"));
    for (const contract of state.contracts.filter(
      (ct) => ct.reservationId === r.id,
    )) {
      contract.status = "Đã hủy sau hoàn cọc";
      for (const pending of state.approvals.filter(
        (a) =>
          a.kind === "contract" &&
          a.recordId === contract.id &&
          a.status === "PENDING",
      )) {
        pending.status = "REJECTED";
        pending.history.push(
          event("Dừng phê duyệt: giao dịch đã hoàn cọc demo."),
        );
      }
    }
    const unit = state.properties.find(p => p.id === r.propertyId)!;
    if (!council || (unit.availability === "RESERVED" && !state.reservations.some(other =>
        other.id !== r.id && other.propertyId === r.propertyId && activeStatuses.includes(other.status))))
      unit.availability = "AVAILABLE";
  }
  const owned = (r: Reservation) =>
    assert(
      actor.role !== "buyer" || r.buyerId === actor.id,
      "Bạn không có quyền xem hồ sơ này.",
    );
  const reservation = (rid: string) => {
    const r = state.reservations.find((x) => x.id === rid);
    assert(r, "Không tìm thấy yêu cầu giữ căn.");
    owned(r!);
    return r!;
  };
  function checkRefundLock(reservationId: string) {
    if (council && state.payments.some(p => p.reservationId === reservationId &&
      (p.status === "REFUND_REQUESTED" || p.status === "REFUND_APPROVED"))) {
      throw Error("409 · Tạm dừng hợp đồng trong khi xử lý hoàn cọc.");
    }
  }
  const campaignPending = (id: string) =>
    state.approvals.some(
      (a) =>
        a.kind === "campaign" && a.recordId === id && a.status === "PENDING",
    );
  const approval = (
    kind: Approval["kind"],
    recordId: string,
    reason: string,
    value = "",
  ) => {
    assert(
      !state.approvals.some(
        (a) =>
          a.kind === kind && a.recordId === recordId && a.status === "PENDING",
      ),
      "Yêu cầu này đang chờ duyệt.",
    );
    const a: Approval = {
      id: newId("approval"),
      kind,
      recordId,
      reason: required(reason, "lý do"),
      value,
      status: "PENDING",
      requestedBy: actor.role,
      requestedById: actor.id,
      history: [event("Đã gửi yêu cầu")],
    };
    state.approvals.unshift(a);
    return a.id;
  };
  if (c.type === "triage") {
    if (!["support", "manager"].includes(actor.role) ||
        !state.employees.some(e => e.id === actor.id && e.role === actor.role && e.active))
      throw Error("403 · Không có quyền xử lý nội bộ.");
    if (!c.key?.trim() || !["note", "escalate"].includes(c.action) || !c.reason?.trim())
      throw Error("422 · Cần thao tác, mã yêu cầu và lý do.");
  }
  if ("key" in c && state.processed[`${actor.id}:${c.key}`])
    return {
      state,
      result: {
        id: state.processed[`${actor.id}:${c.key}`],
        message: "Yêu cầu đã được xử lý, không tạo bản trùng.",
      },
    };
  switch (c.type) {
    case "choice": {
      if (actor.role !== "buyer" || typeof c.allow !== "boolean")
        throw Error("403 · Chỉ khách hàng được chọn.");
      (state.choices ??= []).unshift({
        buyer: actor.id,
        at: now,
        purpose: c.purpose ?? "marketing",
        channel: c.channel ?? "email",
        notice: "v5.1",
        method: "profile",
        allow: c.allow,
      });
      id = actor.id;
      message = c.allow ? "Đã ghi nhận đồng ý theo Nghị định/Luật PDPL 91/2025." : "Đã rút lại đồng ý xử lý dữ liệu.";
      break;
    }
    case "clock": {
      if (!["admin", "manager", "platform", "buyer", "sales", "leader", "finance", "legal", "support"].includes(actor.role))
        throw Error("403 · Không có quyền điều chỉnh đồng hồ mô phỏng.");
      const nextClock = resolveDemoClock(c.preset);
      state.demoClock = nextClock;
      const clockNow = nextClock.overrideAt ?? now + nextClock.offsetMs;
      expireHolds(state, clockNow);
      for (const item of state.receivables ?? []) {
        item.status = refreshInstallmentStatus(item, clockNow);
      }
      id = nextClock.preset ?? "realtime";
      message = `Đồng hồ mô phỏng: ${nextClock.label}.`;
      break;
    }
    case "allocate": {
      assert(actor.role === "finance", "403 · Chỉ Tài chính được phân bổ khoản thu.");
      const payment = state.payments.find((p) => p.id === c.paymentId);
      assert(payment && ["CONFIRMED", "REFUND_REQUESTED", "REFUND_APPROVED"].includes(payment.status), "422 · Chỉ phân bổ từ khoản thu đã xác nhận.");
      const installment = (state.receivables ?? []).find((r) => r.id === c.installmentId);
      assert(installment, "404 · Không tìm thấy kỳ thanh toán.");
      assert(installment!.allocatedAmount + c.amount <= installment!.plannedAmount, "422 · Phân bổ vượt số phải thu của kỳ này.");
      state.ledger ??= [];
      assertPoolCapacity(payment!, state.ledger, c.amount, "allocation");
      const entryId = newId("ledger");
      state.ledger.unshift({
        id: entryId,
        paymentId: payment!.id,
        installmentId: installment!.id,
        kind: "ALLOCATION",
        amount: c.amount,
        reason: required(c.reason, "lý do phân bổ"),
        actorId: actor.id,
        at: now,
      });
      installment!.allocatedAmount += c.amount;
      installment!.status = refreshInstallmentStatus(installment!, now);
      id = entryId;
      message = `Đã phân bổ ${c.amount.toLocaleString("vi-VN")} ₫ vào ${installment!.label}.`;
      break;
    }
    case "reverse-ledger": {
      assert(actor.role === "finance", "403 · Chỉ Tài chính độc lập được đảo bút toán.");
      const ledger = (state.ledger ??= []);
      const original = ledger.find((e) => e.id === c.entryId);
      assert(original && original.kind === "ALLOCATION", "404 · Không tìm thấy bút toán phân bổ gốc.");
      assert(!original!.reversed, "409 · Bút toán này đã được đảo trước đó.");
      assert(original!.actorId !== actor.id, "403 · Người lập không được tự đảo bút toán (Maker-Checker).");
      const reversalReason = required(c.reason, "lý do đảo bút toán");
      const reversalId = newId("reversal");
      original!.reversed = true;
      ledger.unshift({
        id: reversalId,
        paymentId: original!.paymentId,
        installmentId: original!.installmentId,
        kind: "REVERSAL",
        amount: original!.amount,
        referenceId: original!.id,
        reason: reversalReason,
        actorId: actor.id,
        approvedById: actor.id,
        at: now,
      });
      if (original!.installmentId) {
        const installment = (state.receivables ?? []).find((r) => r.id === original!.installmentId);
        if (installment) {
          installment.allocatedAmount = Math.max(0, installment.allocatedAmount - original!.amount);
          installment.status = refreshInstallmentStatus(installment, now);
        }
      }
      id = reversalId;
      message = `Đã lập bút toán đảo ${reversalId} liên kết ${original!.id}.`;
      break;
    }
    case "commission": {
      const commissions = (state.commissions ??= []);
      const rec = commissions.find((x) => x.id === c.id);
      assert(rec, "404 · Không tìm thấy hồ sơ hoa hồng.");
      assert(actor.role === "finance", "403 · Chỉ Tài chính quản lý duyệt/chi hoa hồng.");
      if (c.action === "approve") {
        assert(rec!.status === "ACCRUED", "409 · Chỉ duyệt hoa hồng đã đủ điều kiện trích lập.");
        assert(rec!.splits.every((s) => s.employeeId !== actor.id), "403 · Không được tự duyệt hoa hồng của mình.");
        rec!.status = "APPROVED";
        rec!.approvedById = actor.id;
        message = `Đã duyệt quỹ hoa hồng ${rec!.totalPool.toLocaleString("vi-VN")} ₫ cho căn ${rec!.propertyId}.`;
      } else if (c.action === "pay") {
        assert(rec!.status === "APPROVED", "409 · Cần duyệt hoa hồng trước khi chi.");
        assert(rec!.approvedById !== actor.id, "403 · Tách người duyệt và người xác nhận chi trả.");
        rec!.status = "PAID";
        rec!.payoutRef = required(c.payoutRef, "mã chứng từ chi");
        message = `Đã ghi nhận chi hoa hồng mô phỏng (${rec!.payoutRef}).`;
      } else {
        assert(rec!.status === "PAID", "409 · Chỉ lập thu hồi cho hoa hồng đã chi.");
        rec!.status = "CLAWBACK";
        rec!.clawbackReason = required(c.reason, "lý do thu hồi");
        message = "Đã lập bút toán thu hồi hoa hồng liên kết.";
      }
      id = rec!.id;
      break;
    }
    case "handover": {
      const handovers = (state.handovers ??= []);
      if (c.action === "schedule") {
        assert(["support", "manager", "legal"].includes(actor.role), "403 · Không có quyền lập lịch bàn giao.");
        const contract = state.contracts.find((ct) => ct.id === c.contractId);
        assert(contract && contract.status === "Đã ký demo", "422 · Chỉ hẹn bàn giao sau khi hợp đồng đã ký demo.");
        const res = state.reservations.find((r) => r.id === contract!.reservationId);
        assert(res, "404 · Không tìm thấy giữ căn liên kết.");
        const existing = handovers.find((h) => h.contractId === contract!.id);
        if (existing) {
          existing.scheduledDate = required(c.date, "ngày bàn giao");
          existing.status = "SCHEDULED";
          id = existing.id;
        } else {
          id = newId("handover");
          handovers.unshift({
            id,
            reservationId: res!.id,
            contractId: contract!.id,
            propertyId: res!.propertyId,
            buyerId: res!.buyerId,
            scheduledDate: required(c.date, "ngày bàn giao"),
            status: "SCHEDULED",
            snags: [],
          });
        }
        message = "Đã cập nhật lịch bàn giao căn hộ mô phỏng.";
      } else {
        const record = handovers.find((h) => h.id === c.id);
        assert(record, "404 · Không tìm thấy hồ sơ bàn giao.");
        if (c.action === "add-snag") {
          assert(
            (actor.role === "buyer" && actor.id === record!.buyerId) ||
              ["support", "manager"].includes(actor.role),
            "403 · Không có quyền ghi nhận tồn tại bàn giao.",
          );
          record!.snags.unshift({
            id: newId("snag"),
            room: required(c.room, "khu vực/phòng"),
            note: required(c.note, "mô tả tồn tại"),
            severity: c.severity ?? "MEDIUM",
            status: "OPEN",
            reportedById: actor.id,
            reportedAt: now,
          });
          if (record!.status === "SCHEDULED") record!.status = "INSPECTED";
          message = "Đã ghi nhận hạng mục cần khắc phục bàn giao.";
        } else if (c.action === "resolve-snag") {
          assert(["support", "manager"].includes(actor.role), "403 · Chỉ CSKH hoặc Quản lý xác nhận khắc phục.");
          const snag = record!.snags.find((s) => s.id === c.snagId);
          assert(snag, "404 · Không tìm thấy hạng mục tồn tại.");
          snag!.status = "RESOLVED";
          snag!.resolvedById = actor.id;
          snag!.resolvedAt = now;
          message = "Đã đánh dấu hoàn tất khắc phục tồn tại.";
        } else if (c.action === "complete-delivery") {
          assert(["support", "manager"].includes(actor.role), "403 · Chỉ CSKH hoặc Quản lý hoàn tất bàn giao.");
          const openHigh = record!.snags.some((s) => s.status === "OPEN" && s.severity === "HIGH");
          assert(!openHigh, "422 · Còn hạng mục mức Cao chưa khắc phục trước khi bàn giao.");
          record!.status = "DELIVERED";
          record!.deliveredAt = now;
          record!.warrantyUntil = computeWarrantyUntil(now);
          message = "Đã hoàn tất bàn giao căn hộ và kích hoạt bảo hành 24 tháng (mô phỏng).";
        }
        id = record!.id;
      }
      break;
    }
    case "privacy-request": {
      const queue = (state.privacyRequests ??= []);
      if (c.action === "submit") {
        assert(actor.role === "buyer", "403 · Chỉ khách hàng gửi yêu cầu chủ thể dữ liệu.");
        assert(c.kind && ["ACCESS", "RECTIFY", "RESTRICT", "ERASURE"].includes(c.kind), "422 · Loại yêu cầu không hợp lệ.");
        id = newId("dsr");
        queue.unshift({
          id,
          buyerId: actor.id,
          kind: c.kind!,
          reason: required(c.reason, "lý do yêu cầu"),
          status: "OPEN",
          createdAt: now,
          updatedAt: now,
        });
        message = "Đã tiếp nhận yêu cầu quyền dữ liệu cá nhân (PDPL 91/2025).";
      } else {
        assert(["admin", "legal"].includes(actor.role), "403 · Chỉ Quản trị hoặc Pháp chế xử lý yêu cầu PDPL.");
        const req = queue.find((r) => r.id === c.id);
        assert(req, "404 · Không tìm thấy yêu cầu PDPL.");
        const hasActiveContract = state.contracts.some((ct) => ct.customerId === req!.buyerId);
        const nextStatus = c.status ?? "FULFILLED";
        if (req!.kind === "ERASURE" && hasActiveContract && nextStatus === "FULFILLED") {
          throw Error("422 · Khách hàng có hồ sơ hợp đồng/giao dịch phải lưu trữ. Hãy chọn trạng thái RETAINED_BY_LAW.");
        }
        req!.status = nextStatus;
        req!.resolutionNote = required(c.resolutionNote, "ghi chú giải quyết");
        req!.reviewerId = actor.id;
        req!.updatedAt = now;
        id = req!.id;
        message = "Đã cập nhật kết quả xử lý yêu cầu PDPL.";
      }
      break;
    }
    case "lab-service": {
      if(actor.role!=="platform" || c.workspace!=="sandbox-02")throw Error("403 · Chỉ quản trị dịch vụ của tổ chức thử.");
      const lab=(state.labWorkspace??={paused:false,events:[]});
      if(c.revision!==lab.events.length || lab.paused===c.paused)throw Error("409 · Trạng thái dịch vụ đã đổi.");
      lab.paused=c.paused;
      lab.events.push({at:now,paused:c.paused});
      id=c.workspace;
      break;
    }
    case "support-access": {
      const a = state.technical;
      if (c.action === "request" && actor.role === "platform") {
        if (
          a &&
          (a.state === "pending" ||
            (a.state === "granted" && now < (a.until ?? 0)))
        )
          throw Error("409 · Đã có yêu cầu đang mở.");
        id = newId("tech");
        state.technical = {
          id,
          requester: actor.id,
          reason: required(c.reason, "mục đích"),
          state: "pending",
        };
      } else {
        if (!a || actor.role !== "admin" || a.requester === actor.id)
          throw Error("403 · Cần quản trị viên độc lập.");
        if (
          a.id !== c.id ||
          !(
            (a.state === "pending" && ["grant", "reject"].includes(c.action)) ||
            (a.state === "granted" && c.action === "revoke")
          )
        )
          throw Error("409 · Yêu cầu đã đổi.");
        a.state =
          c.action === "grant"
            ? "granted"
            : c.action === "reject"
              ? "rejected"
              : "revoked";
        a.reviewer = actor.id;
        a.until = a.state === "granted" ? now + 900000 : now;
        id = a.id;
      }
      break;
    }
    case "file": {
      if (actor.role !== "legal") throw Error("403 · Cần pháp chế.");
      const project = state.projects.find((p) => p.id === c.project);
      if (!project?.file) throw Error("404 · Thiếu hồ sơ gốc.");
      project.file.eligibility = c.complete ? "sample" : "missing";
      project.file.reviewer = actor.id;
      project.file.revision++;
      id = c.project;
      break;
    }
    case "quote": {
      const visit = state.appointments.find((a) => a.id === c.visit);
      if (actor.role !== "sales" || !visit || visit.staff !== actor.id)
        throw Error("403 · Ngoài phạm vi.");
      if (visit.status !== "Đã hoàn thành")
        throw Error("422 · Cần hoàn thành buổi xem.");
      const unit = state.properties.find((p) => p.id === visit.propertyId);
      if (!unit || unit.price !== c.price || unit.availability !== "AVAILABLE")
        throw Error("409 · Kiểm tra lại giá và tình trạng căn.");
      const quotes = (state.quotes ??= []);
      const version =
        1 +
        quotes.filter((q) => q.buyer === visit.customerId && q.unit === unit.id)
          .length;
      id = newId("quote");
      quotes.unshift({
        id,
        version,
        visit: visit.id,
        unit: unit.id,
        buyer: visit.customerId,
        price: checkedVnd(unit.price, 1),
        issued: now,
        expires: now + 86400000,
        by: actor.id,
      });
      break;
    }
    case "answer": {
      const q = state.quotes?.find((q) => q.id === c.id);
      if (!q || actor.role !== "buyer" || q.buyer !== actor.id)
        throw Error("403 · Ngoài phạm vi.");
      const unit = state.properties.find((p) => p.id === q.unit);
      if (
        !unit ||
        unit.availability !== "AVAILABLE" ||
        state.quotes?.find((x) => x.buyer === actor.id && x.unit === q.unit) !==
          q ||
        quoteState(q, unit.price, now) !== "Chờ phản hồi"
      )
        throw Error("409 · Cần báo giá mới.");
      if (c.decision !== "yes" && c.decision !== "no")
        throw Error("422 · Phản hồi không hợp lệ.");
      q.decision = c.decision;
      id = q.id;
      break;
    }
    case "settle": {
      if (actor.role !== "finance")
        throw Error("403 · Cần nhân viên tài chính.");
      const p = state.payments.find((p) => p.id === c.id);
      if (!p || p.status !== "REFUND_APPROVED")
        throw Error("409 · Không có khoản chờ hoàn.");
      const r = reservation(p.reservationId);
      if (r.status === "CONTRACT_COMPLETED")
        throw Error("409 · Chuyển pháp chế xử lý.");
      const order = p.refundOrder;
      if (!order || (c.approvalId !== undefined && c.approvalId !== order.approvalId) ||
          (!c.approvalId && (p.refundLedger?.length || order.amount !== p.amount)) ||
          !state.approvals.some(a => a.id === order.approvalId && a.kind === "refund" &&
            a.recordId === p.id && a.status === "APPROVED" && Number(a.value) === order.amount))
        throw Error("409 · Kiểm tra lại mã duyệt hoàn.");
      if (order.amount < balance(p) && r.status !== "DEPOSIT_CONFIRMED") throw Error("409 · Hồ sơ đã thay đổi.");
      if (order.amount > balance(p) || order.amount <= 0 || !Number.isSafeInteger(order.amount))
        throw Error("422 · Khoản hoàn vượt số còn lại.");
      const failure = c.failure === undefined ? undefined : required(c.failure,"lý do hoàn thất bại");
      const reference = required(c.key, "mã giao dịch");
      if (state.payments.some(other => other.refundLedger?.some(row => row.reference === reference)))
        throw Error("409 · Mã giao dịch đã ghi nhận.");
      (p.refundLedger ??= []).push({...order, reference, at: now, actorId: actor.id, failure});
      delete p.refundOrder;
      p.status = balance(p) === 0 ? "REFUNDED" : "CONFIRMED";
      const text = failure ? "Hoàn thất bại · " + failure :
        "Đã hoàn mô phỏng " + order.amount + " VND · Còn " + balance(p) + " VND";
      p.history.push(event(text + " · " + reference));
      r.history.push(event(text + " · " + p.id));
      if (p.status === "REFUNDED") releaseRefund(r);
      else if (!failure) r.amount = balance(p);
      id = p.id;
      break;
    }
    case "waitlist": {
      assert(
        ["buyer", "sales", "leader", "manager", "admin", "platform"].includes(
          actor.role,
        ),
        "Không có quyền cập nhật danh sách chờ.",
      );
      assert(
        actor.role !== "buyer" || c.customerId === actor.id,
        "Chỉ đăng ký cho chính bạn.",
      );
      assert(
        state.properties.some((p) => p.id === c.propertyId),
        "Không tìm thấy căn.",
      );
      const existing = state.waitlist.find(
        (w) => w.propertyId === c.propertyId && w.customerId === c.customerId,
      );
      if (c.contacted) {
        assert(actor.role !== "buyer", "Chỉ nhân viên được xác nhận liên hệ.");
        assert(existing, "Không tìm thấy đăng ký chờ.");
        existing!.status = "CONTACTED";
        id = existing!.id;
      } else {
        assert(!existing, "Bạn đã có trong danh sách chờ căn này.");
        id = newId("wait");
        state.waitlist.push({
          id,
          propertyId: c.propertyId,
          customerId: c.customerId,
          status: "WAITING",
          createdAt: now,
        });
      }
      message = "Đã cập nhật danh sách chờ demo. Không tự động giữ căn.";
      break;
    }
    case "merge": {
      assert(canWrite(actor.role, "leads"), "Không có quyền hợp nhất.");
      const source = state.leads.find((l) => l.id === c.sourceId),
        target = state.leads.find((l) => l.id === c.targetId);
      assert(
        source && target && source.id !== target.id,
        "Chọn hai hồ sơ khác nhau.",
      );
      if (actor.role === "sales")
        assert(
          source!.assignee === actor.id && target!.assignee === actor.id,
          "Hồ sơ ngoài phạm vi.",
        );
      assert(
        source!.status !== "Đã chuyển" && source!.status !== "Đã hợp nhất",
        "Không hợp nhất hồ sơ đã chuyển hoặc đã hợp nhất.",
      );
      if(council){
        assert(!["Đã chuyển","Đã hợp nhất"].includes(target!.status),"409 · Đích đã chuyển hoặc đã hợp nhất.");
        if(c.expectedPair!==undefined)assert(c.expectedPair===JSON.stringify([source,target]),"409 · Hồ sơ đã thay đổi. Xem lại trước khi hợp nhất.");
      }
      target!.notes += "\n" + source!.notes;
      target!.history.push(
        ...source!.history,
        event(`Hợp nhất thông tin từ ${source!.id} (${source!.email})`),
      );
      source!.status = "Đã hợp nhất";
      source!.history.push(
        event(`Đã liên kết thông tin sang ${target!.id}; giữ lại hồ sơ nguồn`),
      );
      id = target!.id;
      break;
    }
    case "project": {
      assert(
        isPrivileged(actor.role),
        "Chỉ quản lý hoặc quản trị cấu hình dự án.",
      );
      const p = state.projects.find((p) => p.id === c.id);
      assert(p, "Không tìm thấy dự án.");
      const v = c.values,
        floors = Number(v.floors || p!.floors);
      assert(
        Number.isInteger(floors) && floors >= p!.floors && floors <= 12,
        "Chỉ bổ sung tầng, tối đa 12; không xóa tầng đang có dữ liệu.",
      );
      const amount = checkedVnd(Number(v.amount ?? p!.policy.amount)),
        minutes = Number(v.holdMinutes ?? p!.policy.holdMinutes);
      assert(
        amount >= 0 && minutes >= 1 && minutes <= 60,
        "Số tiền không âm, thời hạn 1–60 phút.",
      );
      if (v.name !== undefined) p!.name = required(v.name, "tên dự án");
      if (v.location !== undefined)
        p!.location = required(v.location, "địa điểm");
      p!.published =
        v.published !== undefined ? v.published === "true" : p!.published;
      if (!p!.published)
        assert(
          state.projects.some((x) => x.id !== p!.id && x.published),
          "Cần giữ ít nhất một dự án được công bố.",
        );
      if (v.image) {
        assert(
          [
            "/images/residence-exterior.svg",
            "/images/residence-courtyard.svg",
            "/images/residence-interior.svg",
          ].includes(v.image),
          "Chỉ dùng tài nguyên đã đăng ký.",
        );
        p!.image = v.image;
        state.properties
          .filter((u) => u.projectId === p!.id)
          .forEach((u) => {
            u.image = v.image;
          });
      }
      for (const tower of p!.towers)
        for (let f = p!.floors + 1; f <= floors; f++)
          for (let n = 1; n <= 4; n++) {
            const unitId = `${tower}${String(f).padStart(2, "0")}0${n}`;
            state.properties.push({
              id: unitId,
              projectId: p!.id,
              tower,
              floor: f,
              number: n,
              name: `Garden residence ${unitId}`,
              type: unitType(n, f, floors),
              beds: n === 1 ? 1 : n === 4 ? 3 : 2,
              baths: n === 1 ? 1 : 2,
              area: 65 + n * 18 + f * 2,
              price: initialPrice(n, f),
              direction: n % 2 ? "Đông Nam" : "Tây Bắc",
              view: n % 2 ? "Sông" : "Vườn",
              availability: "AVAILABLE",
              image: p!.image,
            });
          }
      for (const unit of state.properties.filter((u) => u.projectId === p!.id))
        unit.type = unitType(unit.number, unit.floor, floors);
      p!.floors = floors;
      p!.policy = {
        ...p!.policy,
        amount,
        holdMinutes: minutes,
        eligible:
          v.eligible !== undefined ? v.eligible === "true" : p!.policy.eligible,
        terms: v.terms || p!.policy.terms,
      };
      id = p!.id;
      break;
    }
    case "inquiry": {
      email.parse(c.email);
      required(c.name, "họ tên");
      required(c.message, "nội dung");
      const existing = state.leads.find((l) => l.email === c.email);
      if (existing) {
        existing.notes += "\n" + c.message;
        existing.history.push(event("Nhận thêm yêu cầu tư vấn từ website"));
        id = existing.id;
      } else {
        id = newId("lead");
        state.leads.unshift({
          id,
          name: c.name,
          email: c.email,
          phone: "",
          source: "Website",
          status: "Mới",
          priority: "Vừa",
          assignee: "staff-sales",
          budget: 0,
          notes: c.message,
          propertyId: c.propertyId || "A0302",
          history: [event("Yêu cầu tư vấn từ website demo")],
        });
      }
      message =
        "Đã lưu yêu cầu vào CRM demo. Không gửi thông tin ra bên ngoài.";
      break;
    }
    case "hold": {
      assert(
        ["buyer", "sales", "leader", "manager", "admin", "platform"].includes(
          actor.role,
        ),
        "Vai trò này không được giữ căn.",
      );
      assert(
        actor.role !== "buyer" || c.buyerId === actor.id,
        "Không thể giữ căn cho khách hàng khác.",
      );
      assert(
        state.customers.some((x) => x.id === c.buyerId),
        "Không tìm thấy khách hàng.",
      );
      assert(c.accepted, "Cần xác nhận điều khoản demo.");
      const p = state.properties.find((p) => p.id === c.propertyId);
      assert(p, "Không tìm thấy căn.");
      const project = state.projects.find((x) => x.id === p!.projectId)!;
      assert(
        project.policy.eligible,
        "Dự án chưa mở đặt cọc demo. Vui lòng đặt lịch tư vấn.",
      );
      assert(
        c.scenario !== "offline",
        "Mất kết nối mô phỏng. Chưa tạo yêu cầu; bạn có thể thử lại.",
      );
      assert(
        c.scenario !== "price-change" && c.price === p!.price,
        "Giá đã thay đổi trong kịch bản demo. Quay lại kiểm tra giá trước khi xác nhận.",
      );
      const quote = state.quotes?.find(
        (q) => q.buyer === c.buyerId && q.unit === p!.id,
      );
      if (
        council &&
        quote &&
        quoteState(quote, p!.price, now) !== "Đã chấp thuận"
      )
        throw Error("409 · Cần chấp thuận báo giá hiện hành.");
      const conflict =
        p!.availability !== "AVAILABLE" ||
        state.reservations.some(
          (r) => r.propertyId === p!.id && activeStatuses.includes(r.status),
        ) ||
        c.scenario === "conflict";
      id = newId("hold");
      const r: Reservation = {
        id,
        propertyId: p!.id,
        buyerId: c.buyerId,
        price: p!.price,
        amount: project.policy.amount,
        status: "HOLD_REQUESTED",
        expiresAt:
          now +
          (c.scenario === "expired"
            ? 5000
            : project.policy.holdMinutes * 60000),
        history: [event("Đã nhận yêu cầu giữ căn demo")],
      };
      r.status = transition(
        r.status,
        conflict ? "HOLD_CONFLICT" : "TEMPORARILY_HELD",
      );
      r.history.push(
        event(
          conflict
            ? "Căn không còn sẵn sàng trong kịch bản này"
            : "Đã xác nhận giữ căn demo",
        ),
      );
      state.reservations.unshift(r);
      if (!conflict) p!.availability = "HELD";
      message = conflict
        ? "Xung đột giữ căn. Hãy chọn căn khác."
        : "Đã giữ căn trong môi trường demo.";
      break;
    }
    case "reservation": {
      const r = reservation(c.id);
      id = r.id;
      assert(
        ["buyer", "sales", "leader", "manager", "admin", "platform"].includes(
          actor.role,
        ),
        "Không có quyền điều chỉnh giữ căn.",
      );
      if (c.action === "extend") {
        assert(
          ["TEMPORARILY_HELD", "PAYMENT_FAILED"].includes(r.status),
          "Chưa thể yêu cầu gia hạn.",
        );
        r.status = transition(r.status, "EXTENSION_REQUESTED");
        approval(
          "extension",
          r.id,
          "Khách hàng cần thêm thời gian xác nhận hồ sơ.",
        );
        r.history.push(event("Yêu cầu gia hạn thêm 10 phút"));
      } else if (c.action === "expire") {
        assert(
          expirableStatuses.includes(r.status),
          "Trạng thái này không thể mô phỏng hết hạn.",
        );
        r.expiresAt = now;
        expireHolds(state, now);
      } else {
        assert(
          [
            "TEMPORARILY_HELD",
            "EXTENSION_REQUESTED",
            "PAYMENT_FAILED",
          ].includes(r.status),
          "Giao dịch đã gửi thanh toán cần quy trình hoàn/đối soát.",
        );
        r.status = transition(r.status, "HOLD_CANCELLED");
        r.history.push(event("Đã hủy giữ căn"));
        state.properties.find((p) => p.id === r.propertyId)!.availability =
          "AVAILABLE";
      }
      break;
    }
    case "pay": {
      const r = reservation(c.id);
      assert(actor.role === "buyer", "Chỉ khách hàng gửi thanh toán demo.");
      assert(c.accepted, "Cần xác nhận điều khoản thanh toán.");
      assert(
        ["TEMPORARILY_HELD", "PAYMENT_FAILED"].includes(r.status) &&
          r.expiresAt > now,
        "Giữ căn không còn đủ điều kiện thanh toán.",
      );
      assert(
        ["Chuyển khoản mô phỏng", "Thẻ mô phỏng"].includes(c.method),
        "Phương thức không hợp lệ.",
      );
      if (council) {
        const unit = state.properties.find((p) => p.id === r.propertyId)!;
        const project = state.projects.find((p) => p.id === unit.projectId)!;
        if (
          !project.published ||
          !project.policy.eligible ||
          r.price !== unit.price ||
          project.policy.amount !== r.amount
        )
          throw Error("409 · Kiểm tra lại chính sách và giá căn.");
        const received = state.payments
          .filter(
            (p) =>
              p.reservationId === r.id &&
              p.status !== "FAILED" &&
              p.status !== "REFUNDED",
          )
          .reduce((sum, p) => sum + p.amount, 0);
        checkDeposit(
          project.file,
          unit.projectId,
          r.price,
          received,
          r.amount,
          now,
        );
      }
      r.status = transition(r.status, "PAYMENT_PENDING");
      r.history.push(event("Payment Submitted — đã gửi yêu cầu demo"));
      id = newId("payment");
      const status =
        c.result === "success"
          ? "CONFIRMED"
          : c.result === "failed"
            ? "FAILED"
            : "VERIFICATION";
      state.payments.unshift({
        id,
        reservationId: r.id,
        ...(council && status === "VERIFICATION" ? {incomingRef:"DEMO-"+id, reportedAmount:r.amount} : {}),
        amount: r.amount,
        status,
        method: c.method,
        createdAt: now,
        history: [
          event("Đã gửi yêu cầu, chưa xác nhận thanh toán"),
          event(
            status === "CONFIRMED"
              ? "Payment Confirmed — xác nhận trong demo"
              : status === "FAILED"
                ? "Xử lý mô phỏng thất bại"
                : "Chưa biết kết quả, chờ đối soát",
          ),
        ],
      });
      r.status = transition(
        r.status,
        c.result === "success"
          ? "DEPOSIT_CONFIRMED"
          : c.result === "failed"
            ? "PAYMENT_FAILED"
            : "PAYMENT_VERIFICATION",
      );
      r.history.push(event(r.status));
      if (c.result === "success")
        state.properties.find((p) => p.id === r.propertyId)!.availability =
          "RESERVED";
      message =
        c.result === "success"
          ? "Đã xác nhận thanh toán DEMO. Không có tiền thật được chuyển."
          : c.result === "failed"
            ? "Thanh toán demo thất bại. Bạn có thể thử lại khi giữ căn còn hạn."
            : "Đã gửi yêu cầu. Chờ nhân sự tài chính đối soát demo.";
      break;
    }
    case "reconcile": {
      assert(
        council
          ? actor.role === "finance"
          : ["finance", "manager", "admin", "platform"].includes(actor.role),
        "Chỉ tài chính hoặc quản lý được đối soát.",
      );
      const p = state.payments.find((x) => x.id === c.id);
      assert(
        p?.status === "VERIFICATION",
        "Giao dịch không ở trạng thái chờ đối soát.",
      );
      const r = reservation(p!.reservationId);
      if (council && c.confirmed) {
        if (repeated(p!, state.payments)) throw Error("409 · Trùng tham chiếu giao dịch.");
        if (p!.reportedAmount === undefined || !p!.incomingRef) throw Error("409 · Thiếu dữ liệu đối soát. Kiểm tra lại giao dịch.");
        if (p!.reportedAmount !== p!.amount)
          throw Error("409 · Số tiền báo về khác yêu cầu. Chưa thể ghi nhận.");
        const unit = state.properties.find((p) => p.id === r.propertyId)!;
        const project = state.projects.find((p) => p.id === unit.projectId)!;
        if (
          r.expiresAt <= now ||
          state.reservations.some(other => other.id !== r.id &&
            other.propertyId === r.propertyId && activeStatuses.includes(other.status)) ||
          unit.availability !== "HELD" ||
          r.price !== unit.price ||
          !project.published ||
          !project.policy.eligible
        )
          throw Error("409 · Ngoại lệ đối soát. Kiểm tra thời hạn và chủ thể.");
        checkDeposit(project.file, unit.projectId, r.price, 0, p!.amount, now);
      }
      p!.status = c.confirmed ? "CONFIRMED" : "FAILED";
      p!.history.push(
        event(c.confirmed ? "Đã đối soát demo" : "Đối soát không thành công"),
      );
      r.status = transition(
        r.status,
        c.confirmed ? "DEPOSIT_CONFIRMED" : "PAYMENT_FAILED",
      );
      r.history.push(event(r.status));
      if (c.confirmed)
        state.properties.find((x) => x.id === r.propertyId)!.availability =
          "RESERVED";
      else expireHolds(state, now);
      id = p!.id;
      break;
    }
    case "adjustment": {
      assert(
        council
          ? actor.role === "finance"
          : ["finance", "manager", "admin", "platform"].includes(actor.role),
        "Chỉ tài chính hoặc quản lý được đề nghị điều chỉnh.",
      );
      const p = state.payments.find((p) => p.id === c.id);
      assert(
        p?.status === "CONFIRMED",
        "Chỉ điều chỉnh khoản cọc đã xác nhận.",
      );
      if (council && balance(p!) !== p!.amount)
        throw Error("409 · Không điều chỉnh sau khi hoàn một phần.");
      const r = reservation(p!.reservationId);
      assert(
        r.status === "DEPOSIT_CONFIRMED",
        "Chỉ điều chỉnh trước khi bắt đầu hợp đồng.",
      );
      assert(
        Number.isSafeInteger(c.amount) && c.amount > 0 && c.amount <= r.price,
        "Số tiền điều chỉnh phải lớn hơn 0 và không vượt giá căn.",
      );
      if (council) {
        const scope = state.properties.find(
          (u) => u.id === r.propertyId,
        )!.projectId;
        checkDeposit(
          state.projects.find((p) => p.id === scope)?.file,
          scope,
          r.price,
          0,
          c.amount,
          now,
        );
      }
      id = approval("adjustment", p!.id, c.reason, String(c.amount));
      break;
    }
    case "refund": {
      const p = state.payments.find((x) => x.id === c.id);
      assert(
        p?.status === "CONFIRMED",
        "Chỉ yêu cầu hoàn giao dịch demo đã xác nhận.",
      );
      const r = reservation(p!.reservationId);
      assert(
        r.status !== "CONTRACT_COMPLETED",
        "Hợp đồng đã hoàn tất cần quy trình xử lý riêng.",
      );
      assert(
        ["buyer", "finance", "manager", "admin", "platform"].includes(
          actor.role,
        ),
        "Không có quyền yêu cầu hoàn.",
      );
      const amount = c.amount ?? balance(p!);
      if (council) {
        if (!["buyer","finance"].includes(actor.role)) throw Error("403 · Chỉ khách hoặc tài chính đề nghị hoàn.");
        if (c.expectedBalance !== undefined && c.expectedBalance !== balance(p!))
          throw Error("409 · Số còn lại đã thay đổi.");
        if (!Number.isSafeInteger(amount) || amount <= 0 || amount > balance(p!))
          throw Error("422 · Khoản hoàn không hợp lệ.");
        if ((state.ledger ?? []).some(e => e.paymentId === p!.id && e.kind === "ALLOCATION" && !e.reversed)) {
          assertPoolCapacity(p!, state.ledger ?? [], amount, "refund");
        }
        if (amount < balance(p!) && r.status !== "DEPOSIT_CONFIRMED")
          throw Error("409 · Chỉ hoàn một phần trước khi lập hợp đồng.");
        if (state.approvals.some(a => a.recordId === p!.id && a.kind === "adjustment" && a.status === "PENDING"))
          throw Error("409 · Cần xử lý điều chỉnh đang chờ.");
      }
      p!.status = "REFUND_REQUESTED";
      p!.history.push(event("Gửi yêu cầu hoàn mô phỏng"));
      id = approval("refund", p!.id, c.reason, council ? String(amount) : "");
      if (council) p!.refundOrder = {approvalId: id, amount};
      break;
    }
    case "request": {
      if (council && c.kind === "contract") throw Error("422 · Gửi duyệt từ phiên bản hợp đồng.");
      const allowed =
        c.kind === "contract"
          ? ["legal", "manager", "admin", "platform"]
          : ["sales", "leader", "manager", "admin", "platform"];
      assert(allowed.includes(actor.role), "Không có quyền gửi yêu cầu này.");
      if (c.kind === "campaign") {
        const campaign = state.campaigns.find((row) => row.id === c.id);
        assert(
          canWrite(actor.role, "campaigns"),
          "Không có quyền gửi chiến dịch.",
        );
        assert(
          campaign && ["Bản nháp", "Cần chỉnh sửa"].includes(campaign.status),
          "Chỉ gửi duyệt chiến dịch còn ở bản nháp hoặc cần chỉnh sửa.",
        );
        campaign!.status = "Chờ duyệt";
      }
      if (c.kind === "price") checkedVnd(Number(c.value), 1);
      id = approval(c.kind, c.id, c.reason, c.value);
      break;
    }
    case "approve": {
      const a = state.approvals.find((x) => x.id === c.id);
      assert(a?.status === "PENDING", "Yêu cầu đã được xử lý.");
      assert(
        canApprove(actor.role, a!.kind),
        "Vai trò này không có quyền phê duyệt.",
      );
      assert(
        a!.requestedById
          ? a!.requestedById !== actor.id
          : a!.requestedBy !== actor.role,
        "Người lập yêu cầu không thể tự phê duyệt.",
      );
      required(c.reason, "ý kiến duyệt");
      if (a!.kind === "extension") {
        const r = reservation(a!.recordId);
        assert(
          r.status === "EXTENSION_REQUESTED" && r.expiresAt > now,
          "Giữ căn đã hết hạn hoặc bị hủy.",
        );
        r.status = transition(r.status, "TEMPORARILY_HELD");
        if (c.approve) r.expiresAt += 600000;
        r.history.push(
          event(c.approve ? "Đã gia hạn 10 phút" : "Từ chối gia hạn"),
        );
      }
      if (a!.kind === "refund") {
        const p = state.payments.find((x) => x.id === a!.recordId)!;
        const r = reservation(p.reservationId);
        if (council && c.approve && (p.status !== "REFUND_REQUESTED" ||
            p.refundOrder?.approvalId !== a!.id || p.refundOrder.amount !== Number(a!.value) ||
            balance(p) < p.refundOrder.amount))
          throw Error("409 · Yêu cầu hoàn đã thay đổi.");
        if (council && !c.approve) delete p.refundOrder;
        p.status = c.approve ? "REFUNDED" : "CONFIRMED";
        p.history.push(
          event(
            c.approve
              ? council
                ? "Duyệt hoàn · chờ thực hiện"
                : "Đã hoàn tiền mô phỏng"
              : "Từ chối yêu cầu hoàn",
          ),
        );
        if (c.approve) {
          if (council) p.status = "REFUND_APPROVED";
          else releaseRefund(r);
        }
      }
      if (a!.kind === "adjustment" && c.approve) {
        const p = state.payments.find((p) => p.id === a!.recordId);
        assert(
          p?.status === "CONFIRMED",
          "Giao dịch không còn đủ điều kiện điều chỉnh.",
        );
        const r = reservation(p!.reservationId);
        assert(
          r.status === "DEPOSIT_CONFIRMED",
          "Đã bắt đầu hợp đồng, không thể điều chỉnh cọc.",
        );
        const amount = Number(a!.value);
        assert(
          Number.isSafeInteger(amount) && amount > 0 && amount <= r.price,
          "Số tiền điều chỉnh không hợp lệ.",
        );
        if (council) {
          const scope = state.properties.find(u => u.id === r.propertyId)!.projectId;
          const paid = state.payments.filter(other =>
            other.reservationId === r.id && other.id !== p!.id &&
            other.status !== "FAILED" && other.status !== "REFUNDED"
          ).reduce((sum, other) => sum + other.amount, 0);
          checkDeposit(state.projects.find(project => project.id === scope)?.file,
            scope, r.price, paid, amount, now);
        }
        const text = `Điều chỉnh cọc demo: ${p!.amount} → ${amount} VND. ${c.reason}`;
        p!.history.push(event(text));
        r.history.push(event(text));
        p!.amount = amount;
        r.amount = amount;
      }
      if (a!.kind === "price" && c.approve) {
        const p = state.properties.find((x) => x.id === a!.recordId);
        assert(p?.availability === "AVAILABLE", "Chỉ đổi giá căn còn trống.");
        p!.price = checkedVnd(Number(a!.value), 1);
      }
      if (a!.kind === "status" && c.approve) {
        const p = state.properties.find((x) => x.id === a!.recordId);
        assert(
          p?.availability === "AVAILABLE" || p?.availability === "SOLD",
          "Không đổi tình trạng căn đang có giao dịch.",
        );
        assert(
          ["AVAILABLE", "SOLD"].includes(a!.value),
          "Tình trạng không hợp lệ.",
        );
        p!.availability = a!.value as "AVAILABLE" | "SOLD";
      }
      if (a!.kind === "contract") {
        const ct = state.contracts.find((x) => x.id === a!.recordId);
        if (ct && c.approve) checkRefundLock(ct.reservationId);
        assert(ct?.status === "Chờ duyệt", "Hợp đồng không còn chờ duyệt.");
        if (council) {
          if (String(ct!.version) !== a!.value) throw Error("409 · Phiên bản gửi duyệt không còn khớp.");
          if (ct!.editedBy === actor.id) throw Error("403 · Người sửa không được duyệt.");
          ct!.approvedVersion = c.approve ? ct!.version : undefined;
        }
        ct!.status = c.approve ? "Chờ ký" : "Cần chỉnh sửa";
      }
      if (a!.kind === "campaign") {
        const cp = state.campaigns.find((x) => x.id === a!.recordId);
        assert(cp, "Chiến dịch không tồn tại.");
        cp!.status = c.approve ? "Đã duyệt" : "Cần chỉnh sửa";
      }
      a!.status = c.approve ? "APPROVED" : "REJECTED";
      a!.history.push(event(c.reason));
      id = a!.id;
      break;
    }
    case "save": {
      assert(canWrite(actor.role, c.entity), "Vai trò này chỉ có quyền đọc.");
      const v = c.values;
      id = v.id || newId(c.entity);
      const old = (state[c.entity] as EntityRecord[]).find((x) => x.id === id);
      if (actor.role === "buyer") {
        assert(
          c.entity !== "customers" || id === actor.id,
          "Chỉ được sửa hồ sơ của bạn.",
        );
        if (old && "customerId" in old)
          assert(old.customerId === actor.id, "Hồ sơ ngoài phạm vi.");
      }
      if (actor.role === "sales" && old && "assignee" in old)
        assert(old.assignee === actor.id, "Hồ sơ thuộc người phụ trách khác.");
      const customerId =
        actor.role === "buyer" ? actor.id : v.customerId || "buyer-demo";
      let record: EntityRecord;
      switch (c.entity) {
        case "leads": {
          email.parse(v.email);
          assert(
            !state.leads.some(
              (l) =>
                l.email.toLowerCase() === v.email.toLowerCase() && l.id !== id,
            ),
            "Email bị trùng. Mở hồ sơ hiện có để xem và hợp nhất thông tin.",
          );
          record = {
            id,
            name: required(v.name, "họ tên"),
            email: v.email,
            phone: v.phone || "",
            source: v.source || "Website",
            status: v.status || "Mới",
            priority: v.priority || "Vừa",
            assignee:
              actor.role === "sales" ? actor.id : v.assignee || "staff-sales",
            budget: checkedVnd(Number(v.budget || 0)),
            notes: v.notes || "",
            propertyId: v.propertyId || "A0302",
            history: [
              ...(old && "history" in old ? old.history : []),
              event("Cập nhật hồ sơ"),
            ],
          };
          break;
        }
        case "customers": {
          email.parse(v.email);
          const previous = old && "consent" in old ? old : undefined;
          if (actor.role === "buyer")
            assert(previous, "Hồ sơ khách hàng không tồn tại.");
          record = {
            id,
            name: required(v.name, "họ tên"),
            email: v.email,
            phone: v.phone || "",
            budget: checkedVnd(Number(v.budget || 0)),
            preferences: v.preferences || "",
            assignee:
              actor.role === "buyer"
                ? previous!.assignee
                : actor.role === "sales"
                  ? actor.id
                  : v.assignee || "staff-sales",
            notes: actor.role === "buyer" ? previous!.notes : v.notes || "",
            consent:
              v.consent === undefined
                ? (previous?.consent ?? false)
                : v.consent === "true",
          };
          break;
        }
        case "appointments": {
          required(v.date, "lịch hẹn");
          assert(
            Number.isFinite(new Date(v.date).getTime()) &&
              (new Date(v.date).getTime() > now ||
                (old && "date" in old && old.date === v.date)),
            "Lịch hẹn phải ở tương lai.",
          );
          assert(
            state.properties.some((p) => p.id === v.propertyId),
            "Căn không hợp lệ.",
          );
          const previous = old && "date" in old ? old : undefined;
          if (
            previous &&
            council &&
            v.revision !== (previous.revision ?? "1") &&
            (v.revision !== undefined || previous.revision !== undefined)
          )
            throw Error("409 · Lịch đã đổi. Mở lại để xem phiên bản mới.");
          if (actor.role === "sales" && previous)
            assert(
              previous.staff === actor.id,
              "Lịch hẹn thuộc người phụ trách khác.",
            );
          const staff =
            actor.role === "sales"
              ? actor.id
              : actor.role === "buyer"
                ? previous?.staff || "staff-sales"
                : v.staff || "staff-sales";
          const status = appointmentStatus(
            actor.role,
            previous,
            v.status,
            v.date,
            v.propertyId,
            customerId,
            staff,
          );
          const slot = Date.parse(v.date);
          assert(
            state.customers.some((customer) => customer.id === customerId),
            "Khách hàng không tồn tại.",
          );
          assert(
            state.employees.some(
              (employee) =>
                employee.id === staff &&
                (employee.active ||
                  (status === "Đã hủy" && previous?.staff === staff)),
            ),
            "Nhân viên phụ trách không hoạt động.",
          );
          assert(
            status === "Đã hủy" ||
              !state.appointments.some(
                (a) =>
                  a.id !== id &&
                  a.status !== "Đã hủy" &&
                  Date.parse(a.date) === slot &&
                  (a.staff === staff || a.customerId === customerId),
              ),
            "Trùng lịch hẹn của khách hàng hoặc nhân viên. Chọn giờ khác.",
          );
          const version = previous ? Number(previous.revision ?? 1) + 1 : 1;
          if (council) {
            const entries = (state.visits ??= {});
            const trail = (entries[id] ??= []);
            trail.push({
              version,
              by: actor.role,
              at: now,
              staff,
              date: v.date,
              status,
              propertyId: v.propertyId,
            });
            if (
              !previous &&
              v.propertyId === "A0302" &&
              [
                "living",
                "kitchen",
                "bedroom-1",
                "bedroom-2",
                "bath-1",
                "bath-2",
                "hall",
                "balcony",
              ].includes(v.sourceRoom)
            )
              (state.visitSources ??= {})[id] = v.sourceRoom;
          }
          record = {
            id,
            ...(council ? { revision: String(version) } : {}),
            customerId,
            propertyId: v.propertyId,
            date: v.date,
            staff,
            status,
            feedback: v.feedback || "",
          };
          break;
        }
        case "opportunities":
          record = {
            id,
            name: required(v.name, "tên cơ hội"),
            customerId,
            propertyId: v.propertyId || "A0302",
            stage: old && "stage" in old ? old.stage : "Mới",
            amount: checkedVnd(Number(v.amount || 0)),
            assignee: old && "assignee" in old ? old.assignee : actor.id,
            expectedDate: v.expectedDate || "",
            nextAction: v.nextAction || "",
            lostReason: old && "lostReason" in old ? old.lostReason : "",
          };
          break;
        case "tasks":
          record = {
            id,
            title: required(v.title, "công việc"),
            assignee: v.assignee || actor.id,
            customerId,
            propertyId: v.propertyId || "",
            opportunityId: v.opportunityId || "",
            priority: v.priority || "Vừa",
            dueDate: required(v.dueDate, "hạn hoàn thành"),
            status: v.status || "Chưa làm",
          };
          break;
        case "tickets": {
          const ticket = old && "messages" in old ? old : undefined;
          const isBuyer = actor.role === "buyer";
          if (council && ticket && (v.revision !== undefined || ticket.escalatedAt != null || state.ticketNotes?.[id]))
            checkTicketRevision(ticket, v.revision ?? "1");
          if (council && !isBuyer && v.status === "Chuyển cấp" && ticket?.status !== "Chuyển cấp")
            throw Error("422 · Hãy chuyển cấp từ phiếu quá hạn và ghi rõ lý do.");
          const reopened =
            ticket?.status === "Đã giải quyết" && v.status === "Mở lại";
          record = {
            id,
            customerId,
            title: required(v.title, "tiêu đề"),
            priority: v.priority || "Vừa",
            assignee:
              (isBuyer ? ticket?.assignee : v.assignee) || "staff-support",
            status: isBuyer
              ? reopened
                ? "Mở lại"
                : ticket?.status || "Mới"
              : v.status || ticket?.status || "Mới",
            messages:
              old && "messages" in old
                ? old.messages
                : [event(v.message || "Đã tạo yêu cầu hỗ trợ")],
            attachment: v.attachment || "",
            rating: Number(v.rating) || 0,
            createdAt: ticket?.createdAt ?? now,
          };
          if (council) {
            record.customerId = ticket?.customerId ?? customerId;
            record.revision = ticket ? String(Number(ticket.revision ?? 1) + 1) : "1";
            record.slaAt = !ticket || reopened ? now + serviceWindow : deadline(ticket);
            if (!reopened && ticket?.escalatedAt != null) record.escalatedAt = ticket.escalatedAt;
            if (ticket && ticket.status !== record.status) record.messages.push(event("Trạng thái · " + record.status));
          }
          break;
        }
        case "campaigns":
          assert(
            !campaignPending(id),
            "Nội dung đang chờ duyệt. Hãy xử lý đề nghị trước khi sửa.",
          );
          record = {
            id,
            title: required(v.title, "tên chiến dịch"),
            audience: v.audience || "",
            source: v.source || "Website",
            status: "Bản nháp",
            budget: checkedVnd(Number(v.budget || 0)),
            content: required(v.content, "nội dung"),
            startDate: v.startDate || "",
          };
          break;
        case "employees": {
          if (council && old && "role" in old) {
            if (old.role==="admin" && old.active && (v.active==="false" || v.role!=="admin"))
              assert(state.employees.some(e=>e.id!==id && e.active && e.role==="admin"),"Không thể khóa hoặc đổi vai quản trị viên cuối cùng.");
            if (v.active==="false" && old.active)
              assert(!state.tasks.some(t=>t.assignee===id && t.status!=="Hoàn thành") &&
                !state.appointments.some(a=>a.staff===id&&["Chờ xác nhận","Đã xác nhận"].includes(a.status)&&Date.parse(a.date)>=now),
                "Chuyển giao lịch và việc đang mở trước khi khóa tài khoản.");
          }
          assert(
            [
              "sales",
              "leader",
              "support",
              "legal",
              "finance",
              "manager",
              "admin",
              "platform",
            ].includes(v.role),
            "Vai trò không hợp lệ.",
          );
          record = {
            id,
            name: required(v.name, "tên nhân viên"),
            role: v.role as DemoState["employees"][number]["role"],
            team: v.team || "Kinh doanh",
            active: v.active !== "false",
          };
          break;
        }
        case "contracts": {
          assert(
            old && "version" in old,
            "Hợp đồng phải được tạo từ đặt cọc đã xác nhận.",
          );
          assert(
            (old as DemoState["contracts"][number]).status !== "Đã ký demo",
            "Không sửa phiên bản hợp đồng đã ký.",
          );
          const previous = old as DemoState["contracts"][number];
          assert(
            ["Bản nháp", "Cần chỉnh sửa"].includes(previous.status),
            "Chỉ sửa bản nháp hoặc hồ sơ cần chỉnh sửa; phiên bản đang duyệt đã được khóa.",
          );
          if (council) {
            checkRefundLock(previous.reservationId);
            if (Number(v.version ?? 1) !== previous.version) throw Error("409 · Bản nháp đã đổi. Mở lại trước khi lưu.");
          }
          const list = (v.checklist || "").split(",");
          record = {
            ...nextDraft(previous),
            comment: v.comment || "",
            attachment: v.attachment || "",
            dueDate: v.dueDate ?? previous.dueDate,
            checklist: council ? [...new Set(list.map(s=>s.trim()).filter(Boolean))] : list.filter(Boolean),
          };
          break;
        }
      }
      const list = state[c.entity] as EntityRecord[];
      const i = list.findIndex((x) => x.id === id);
      if (i >= 0) list[i] = record;
      else list.unshift(record);
      break;
    }
    case "delete": {
      assert(
        canWrite(actor.role, c.entity) && actor.role !== "buyer",
        "Không có quyền xóa hồ sơ này.",
      );
      assert(
        ["tasks", "leads", "campaigns"].includes(c.entity),
        "Hồ sơ có liên kết cần được lưu lịch sử, không được xóa.",
      );
      const list = state[c.entity] as EntityRecord[];
      const i = list.findIndex((x) => x.id === c.id);
      assert(i >= 0, "Hồ sơ không tồn tại.");
      if (actor.role === "sales" && "assignee" in list[i])
        assert(list[i].assignee === actor.id, "Hồ sơ ngoài phạm vi.");
      if (c.entity === "campaigns") {
        const campaign = state.campaigns.find((row) => row.id === c.id);
        assert(
          campaign?.status === "Bản nháp" && !campaignPending(c.id),
          "Chỉ được xóa bản nháp chưa gửi duyệt.",
        );
      }
      list.splice(i, 1);
      id = c.id;
      break;
    }
    case "convert": {
      assert(
        canWrite(actor.role, "opportunities"),
        "Không có quyền chuyển cơ hội.",
      );
      const l = state.leads.find((x) => x.id === c.id);
      assert(l, "Lead không tồn tại.");
      if (actor.role === "sales")
        assert(l!.assignee === actor.id, "Hồ sơ ngoài phạm vi.");
      assert(l!.status !== "Đã chuyển", "Lead đã được chuyển.");
      let customer = state.customers.find((x) => x.email === l!.email);
      if (!customer) {
        customer = {
          id: newId("customer"),
          name: l!.name,
          email: l!.email,
          phone: l!.phone,
          budget: l!.budget,
          preferences: l!.notes,
          assignee: l!.assignee,
          notes: "Từ hồ sơ tiềm năng",
          consent: false,
        };
        state.customers.unshift(customer);
      }
      l!.customerId = customer.id;
      l!.status = "Đã chuyển";
      l!.history.push(event("Đã chuyển thành cơ hội"));
      id = newId("opp");
      state.opportunities.unshift({
        id,
        name: `${l!.name} · ${l!.propertyId}`,
        customerId: customer.id,
        propertyId: l!.propertyId,
        stage: "Mới",
        amount:
          state.properties.find((p) => p.id === l!.propertyId)?.price ||
          l!.budget,
        assignee: l!.assignee,
        expectedDate: "",
        nextAction: "Xác nhận nhu cầu",
        lostReason: "",
      });
      break;
    }
    case "stage": {
      assert(
        canWrite(actor.role, "opportunities"),
        "Không có quyền thay đổi cơ hội.",
      );
      const o = state.opportunities.find((x) => x.id === c.id);
      assert(o, "Không tìm thấy cơ hội.");
      if (actor.role === "sales")
        assert(o!.assignee === actor.id, "Cơ hội ngoài phạm vi.");
      assert(
        [
          "Mới",
          "Tư vấn",
          "Tham quan",
          "Đàm phán",
          "Thành công",
          "Không thành công",
        ].includes(c.stage),
        "Giai đoạn không hợp lệ.",
      );
      if (c.stage === "Thành công")
        assert(
          state.reservations.some(
            (r) =>
              r.buyerId === o!.customerId &&
              r.propertyId === o!.propertyId &&
              [
                "DEPOSIT_CONFIRMED",
                "CONTRACT_PENDING",
                "CONTRACT_COMPLETED",
              ].includes(r.status),
          ),
          "Cần đặt cọc đã xác nhận trước khi chốt thành công.",
        );
      if (c.stage === "Không thành công")
        required(c.reason, "lý do mất cơ hội");
      o!.stage = c.stage;
      o!.lostReason = c.reason;
      id = o!.id;
      break;
    }
    case "contract": {
      if (council && !canWrite(actor.role,"contracts")) throw Error("403 · Chỉ pháp chế xử lý phiên bản.");
      if (!council && c.action === "revise") throw Error("Cần chế độ V5.");
      assert(
        ["legal", "manager", "admin", "platform"].includes(actor.role),
        "Chỉ pháp chế hoặc quản lý được xử lý hợp đồng.",
      );
      if (c.action === "draft") {
        const r = reservation(c.id);
        assert(r.status === "DEPOSIT_CONFIRMED", "Cần đặt cọc đã xác nhận.");
        checkRefundLock(r.id);
        r.status = transition(r.status, "CONTRACT_PENDING");
        r.history.push(event("Bắt đầu hợp đồng demo"));
        id = newId("contract");
        state.contracts.unshift({
          id,
          reservationId: r.id,
          customerId: r.buyerId,
          ...(council ? {editedBy:actor.id} : {}),
          status: "Bản nháp",
          version: 1,
          checklist: [],
          comment: "",
          attachment: "",
          dueDate: new Date(now + 7 * 86400000).toISOString().slice(0, 10),
        });
      } else {
        const ct = state.contracts.find((x) => x.id === c.id);
        assert(ct, "Hợp đồng không tồn tại.");
        assert(
          reservation(ct!.reservationId).status === "CONTRACT_PENDING",
          "Giao dịch không còn trong quy trình hợp đồng.",
        );
        checkRefundLock(ct!.reservationId);
        id = ct!.id;
        if (council && c.version !== undefined && c.version !== ct!.version)
          throw Error("409 · Phiên bản hợp đồng đã thay đổi.");
        if (c.action === "revise") {
          if (ct!.status !== "Chờ ký" || c.version !== ct!.version)
            throw Error("409 · Chỉ lập bản thay thế từ bản chờ ký hiện tại.");
          const reason = required(c.text,"lý do lập bản thay thế");
          Object.assign(ct!, nextDraft(ct!));
          reservation(ct!.reservationId).history.push(event("Lập bản thay thế " + ct!.version + " · " + reason));
        }
        if (c.action === "review") {
          if (council && ct!.editedBy && ct!.editedBy !== actor.id)
            throw Error("403 · Người sửa cuối phải gửi duyệt.");
          assert(
            ["Bản nháp", "Cần chỉnh sửa"].includes(ct!.status),
            "Hợp đồng đã được gửi duyệt.",
          );
          assert(
            ct!.checklist.length >= 2,
            "Hoàn thành ít nhất 2 mục kiểm tra hồ sơ.",
          );
          ct!.status = "Chờ duyệt";
          approval(
            "contract",
            id,
            "Đề nghị kiểm tra hồ sơ và duyệt hợp đồng demo.",
            council ? String(ct!.version) : "",
          );
        }
        if (c.action === "sign") {
          assert(ct!.status === "Chờ ký", "Hợp đồng chưa được phê duyệt.");
          if (council && (ct!.approvedVersion !== ct!.version ||
              !state.approvals.some(a => a.recordId === id && a.kind === "contract" && a.status === "APPROVED" &&
                a.value === String(ct!.version))))
            throw Error("409 · Chưa có phê duyệt khớp phiên bản.");
          ct!.status = "Đã ký demo";
          const r = reservation(ct!.reservationId);
          r.status = transition(r.status, "CONTRACT_COMPLETED");
          r.history.push(event("Đã ký hợp đồng mô phỏng"));
          state.properties.find((p) => p.id === r.propertyId)!.availability =
            "SOLD";
        }
        if (c.action === "comment") {
          if (council) {
            if (!["Bản nháp","Cần chỉnh sửa"].includes(ct!.status) || c.version !== ct!.version)
              throw Error("409 · Không thể đổi nhận xét trên phiên bản đã khóa hoặc đã thay đổi.");
            Object.assign(ct!, nextDraft(ct!));
          } else ct!.version++;
          ct!.comment = required(c.text, "nhận xét");
        }
      }
      break;
    }
    case "triage": {
      const t = state.tickets.find(x => x.id === c.id);
      if (!t) throw Error("404 · Không tìm thấy phiếu.");
      checkTicketRevision(t, c.revision);
      if (t.status === "Đã giải quyết") throw Error("409 · Phiếu đã đóng.");
      const escalation = c.action === "escalate";
      if (escalation) {
        if (t.escalatedAt != null || !overdue(t, now)) throw Error("409 · Phiếu chưa đến hạn hoặc đã chuyển cấp.");
        const recipient = state.employees.find(e => e.active && e.role === "manager" && e.id !== actor.id);
        if (!recipient) throw Error("409 · Chưa có quản lý khác để nhận phiếu.");
        t.assignee = recipient.id;
        t.status = "Chuyển cấp";
        t.escalatedAt = now;
        t.messages.push(event("Đã chuyển yêu cầu đến quản lý để tiếp tục xử lý."));
      }
      state.ticketNotes ??= {};
      (state.ticketNotes[t.id] ??= []).push({
        at: now, actor: actor.id, text: (escalation ? "Chuyển cấp · " : "") + c.reason.trim(),
      });
      advance(t);
      id = t.id;
      break;
    }
    case "ticket-message": {
      const t = state.tickets.find((x) => x.id === c.id);
      assert(t, "Yêu cầu không tồn tại.");
      assert(
        actor.role === "buyer"
          ? t!.customerId === actor.id
          : ["support", "manager", "admin", "platform"].includes(actor.role),
        "Không có quyền trả lời.",
      );
      if (council) {
        checkTicketRevision(t!, c.revision ?? "1");
        advance(t!);
      }
      t!.messages.push(event(required(c.text, "nội dung")));
      id = t!.id;
      break;
    }
    case "favorite":
    case "compare":
    case "view": {
      assert(
        state.properties.some((p) => p.id === c.id),
        "Không tìm thấy căn.",
      );
      const list =
        c.type === "favorite"
          ? state.favorites
          : c.type === "compare"
            ? state.comparisons
            : state.recentlyViewed;
      const index = list.indexOf(c.id);
      if (c.type === "view") {
        if (state.preferences.recent) {
          if (index >= 0) list.splice(index, 1);
          list.unshift(c.id);
          list.splice(10);
        }
      } else if (index >= 0) list.splice(index, 1);
      else {
        assert(
          c.type !== "compare" || list.length < 4,
          "So sánh tối đa 4 căn.",
        );
        list.push(c.id);
      }
      id = c.id;
      break;
    }
    case "search":
      assert(c.name.trim(), "Nhập tên bộ lọc.");
      state.savedSearches.push({ name: c.name, query: c.query });
      break;
    case "preferences":
      state.preferences = { ...state.preferences, ...c.values };
      if (c.values.recent === false) state.recentlyViewed = [];
      break;
    case "cms-restore":
    case "cms": {
      assert(
        isPrivileged(actor.role),
        "Chỉ quản trị hoặc quản lý được thay đổi nội dung.",
      );
      if (!council && c.type === "cms") {
        state.cms = {...state.cms, ...c.values,
          features: c.values.features ? c.values.features.split(",") : state.cms.features};
        break;
      }
      const history = state.cmsHistory ??= [{content:state.cms,actor:"Bản gốc",at:0}];
      if ((c.revision ?? 1) !== history.length)
        throw Error("409 · Nội dung đã thay đổi. Tải lại trước khi xuất bản.");
      const next = {...state.cms};
      if (c.type === "cms-restore") {
        if (!Number.isInteger(c.version) || c.version < 1 || c.version >= history.length)
          throw Error("422 · Phiên bản khôi phục không hợp lệ.");
        // Revert only the public copy. Keep the organisation and feature list.
        const source = history[c.version-1].content;
        next.headline = source.headline;
        next.subtitle = source.subtitle;
        next.policy = source.policy;
        next.featuredProject = source.featuredProject;
      } else {
        for (const field of ["headline","subtitle","policy","featuredProject","company"] as const)
          if (Object.hasOwn(c.values,field)) next[field] = required(c.values[field],field);
        if (c.values.features) next.features = c.values.features.split(",").map(s=>s.trim()).filter(Boolean);
      }
      if (!state.projects.some(p=>p.id === next.featuredProject)) throw Error("422 · Dự án không tồn tại.");
      state.cms = next;
      history.push({content:next, actor:actor.id, at:now,
        restoredFrom:c.type === "cms-restore" ? c.version : undefined});
      id = "cms-v" + history.length;
      break;
    }
    case "transfer": {
      assert(
        isPrivileged(actor.role) || actor.role === "leader",
        "Không có quyền chuyển giao.",
      );
      assert(
        c.from !== c.to &&
          state.employees.some((e) => e.id === c.from) &&
          state.employees.some((e) => e.id === c.to && e.active),
        "Người nhận không hợp lệ.",
      );
      if(council&&actor.role==="leader"){
        const team=state.employees.find(e=>e.id===actor.id&&e.active&&e.role==="leader")?.team;
        assert(team && [c.from,c.to].every(id=>state.employees.some(e=>e.id===id&&e.team===team)),"403 · Chỉ chuyển trong nhóm phụ trách.");
      }
      const upcoming = state.appointments.filter(
        (visit) =>
          ["Chờ xác nhận", "Đã xác nhận"].includes(visit.status) &&
          Date.parse(visit.date) >= now,
      );
      const occupied = new Set(
        upcoming
          .filter((visit) => visit.staff === c.to)
          .map((visit) => Date.parse(visit.date)),
      );
      const conflict = upcoming.find(
        (visit) =>
          visit.staff === c.from && occupied.has(Date.parse(visit.date)),
      );
      assert(
        !conflict,
        `Nhân sự nhận đã có lịch tại ${conflict?.date}. Hãy đổi lịch trước khi chuyển giao.`,
      );
      for (const entity of [
        "leads",
        "customers",
        "opportunities",
        "tasks",
      ] as Entity[])
        for (const r of state[entity])
          if ("assignee" in r && r.assignee === c.from &&
            !(council && entity==="tasks" && "status" in r && r.status==="Hoàn thành")) r.assignee = c.to;
      for (const a of upcoming)
        if (a.staff === c.from) {
          a.staff = c.to;
          if (council) {
            const version = Number(a.revision ?? 1) + 1;
            a.revision = String(version);
            ((state.visits ??= {})[a.id] ??= []).push({
              version,
              by: actor.role,
              staff: a.staff,
              at: now,
              status: a.status,
              date: a.date,
              propertyId: a.propertyId,
            });
          }
        }
      id = c.to;
      break;
    }
    case "reset":
      assert(
        actor.role === "admin" && c.confirmed === true,
        "Cần quản trị viên xác nhận đặt lại dữ liệu.",
      );
      if (c.sample !== undefined && (!council || !["missing","difference","refund","support","live-ops"].includes(c.sample)))
        throw Error("422 · Không có tình huống mẫu này.");
      state = createSeed(now);
      message = "Đã khôi phục dữ liệu demo ban đầu.";
      if (c.sample) {
        // Build an isolated fixture before replacing the store. A rejected step
        // leaves the previous snapshot intact. No external effects are used.
        const buyer: Actor = { role: "buyer", id: "buyer-demo" };
        const apply = (command: Command, who = buyer) => {
          const result = executeCommand(state, command, who, now);
          state = result.state;
          return result.result.id;
        };
        id = "demo-" + c.sample;
        if (c.sample === "missing") {
          apply({type:"file", project:"stillwater", complete:false}, {role:"legal",id:"staff-legal"});
          state.rehearsal = "The Stillwater · Thiếu hồ sơ trước cọc";
        } else if (c.sample === "support") {
          const issue = state.tickets[0];
          issue.title = "A0302 · Tay nắm cửa ban công bị lỏng";
          issue.createdAt = now - serviceWindow - 3600000;
          issue.slaAt = issue.createdAt + serviceWindow;
          issue.messages = [{actor:buyer.id,at:issue.createdAt,text:"Xin hẹn kiểm tra tay nắm cửa ban công căn A0302."}];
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
          apply({ type: "hold", propertyId: unitB302.id, buyerId: buyer.id, price: unitB302.price, key: "ops-hold-b302", scenario: "normal", accepted: true });

          // 2. Payment variance awaiting finance reconciliation on C0102 (ensure Cedar House has sample legal file)
          const cedarProject = state.projects.find((p) => p.id === "cedar");
          if (cedarProject && !cedarProject.file) cedarProject.file = demoFile("cedar");
          const buyer2: Actor = { role: "buyer", id: "customer-2" };
          const heldC102 = apply({ type: "hold", propertyId: unitC102.id, buyerId: buyer2.id, price: unitC102.price, key: "ops-hold-c102", scenario: "normal", accepted: true }, buyer2);
          const payC102 = apply({ type: "pay", id: heldC102, key: "ops-pay-c102", method: "Chuyển khoản mô phỏng", result: "pending", accepted: true }, buyer2);
          const payC102Row = state.payments.find((p) => p.id === payC102);
          if (payC102Row) {
            payC102Row.reportedAmount = payC102Row.amount - 1_500_000;
            payC102Row.history.push(event("Chênh lệch báo có mô phỏng 1.500.000 ₫"));
          }

          // 3. Confirmed deposit + 4-installment schedule + contract v2 + accrued commission on B0401
          const heldB401 = apply({ type: "hold", propertyId: unitB401.id, buyerId: buyer.id, price: unitB401.price, key: "ops-hold-b401", scenario: "normal", accepted: true });
          const payB401 = apply({ type: "pay", id: heldB401, key: "ops-pay-b401", method: "Chuyển khoản mô phỏng", result: "success", accepted: true });
          const contractB401Id = apply({ type: "contract", id: heldB401, action: "draft" }, { role: "legal", id: "staff-legal" });
          const contractB401 = state.contracts.find((c) => c.id === contractB401Id);
          if (contractB401) {
            contractB401.comment = "Hợp đồng mua bán dự thảo v2 · đã cập nhật tiến độ thanh toán 4 đợt.";
            contractB401.version = 2;
            contractB401.versions = [{
              version: 1,
              at: now - 3_600_000,
              comment: "Bản thảo khởi tạo từ cọc demo.",
              attachment: "hdmb-b0401-v1.pdf",
              checklist: ["CMND/CCCD", "Hồ sơ pháp lý dự án"],
              dueDate: new Date(now + 7 * 86_400_000).toISOString().slice(0, 10),
              editedBy: "staff-legal",
              status: "Bản nháp",
            }];
            contractB401.checklist = ["CMND/CCCD", "Hồ sơ pháp lý dự án", "Xác nhận cọc demo", "Biểu tiến độ 4 đợt"];
          }
          state.receivables = buildInstallmentSchedule(heldB401, unitB401.price, 100_000_000, now, contractB401Id);
          state.ledger = [
            {
              id: newId("ledger-credit"),
              paymentId: payB401,
              kind: "CREDIT",
              amount: 100_000_000,
              reason: "Ghi có đặt cọc mô phỏng B0401",
              actorId: "staff-finance",
              at: now - 1_800_000,
            },
            {
              id: newId("ledger-alloc"),
              paymentId: payB401,
              installmentId: state.receivables[0].id,
              kind: "ALLOCATION",
              amount: 100_000_000,
              reason: "Cấn trừ cọc một lần vào Đợt 1",
              actorId: "staff-finance",
              at: now - 1_200_000,
            },
          ];
          const commB401 = calculateCommission(unitB401.price, "staff-sales", "staff-leader", 100);
          state.commissions = [
            {
              id: `comm-${heldB401}`,
              reservationId: heldB401,
              contractId: contractB401Id,
              propertyId: unitB401.id,
              basePrice: unitB401.price,
              rateBps: 100,
              totalPool: commB401.totalPool,
              splits: commB401.splits,
              status: "ACCRUED",
              at: now - 600_000,
            },
          ];

          // 4. Completed contract + Handover with snag list on A0204
          const heldA204 = apply({ type: "hold", propertyId: unitA204.id, buyerId: buyer.id, price: unitA204.price, key: "ops-hold-a204", scenario: "normal", accepted: true });
          apply({ type: "pay", id: heldA204, key: "ops-pay-a204", method: "Chuyển khoản mô phỏng", result: "success", accepted: true });
          const contractA204Id = apply({ type: "contract", id: heldA204, action: "draft" }, { role: "legal", id: "staff-legal" });
          const contractA204 = state.contracts.find((c) => c.id === contractA204Id);
          if (contractA204) {
            contractA204.status = "Đã ký demo";
            contractA204.approvedVersion = 1;
            contractA204.attachment = "hdmb-a0204-signed-demo.pdf";
            contractA204.checklist = ["CMND/CCCD", "Hồ sơ pháp lý dự án", "Xác nhận cọc demo", "Biểu tiến độ 4 đợt"];
          }
          state.handovers = [
            {
              id: "handover-A0204",
              reservationId: heldA204,
              contractId: contractA204Id,
              propertyId: unitA204.id,
              buyerId: buyer.id,
              scheduledDate: new Date(now + 2 * 86_400_000).toISOString().slice(0, 10),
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
          issue.title = "B0401 · Xác nhận lịch thanh toán đợt 1";
          issue.createdAt = now - serviceWindow - 2 * 3_600_000;
          issue.slaAt = issue.createdAt + serviceWindow;
          issue.messages = [{ actor: buyer.id, at: issue.createdAt, text: "Vui lòng gửi xác nhận cấn trừ cọc 100 triệu vào đợt 1 căn B0401." }];
          state.privacyRequests = [
            {
              id: "dsr-demo-1",
              buyerId: buyer.id,
              kind: "ACCESS",
              reason: "Trích xuất lịch sử đồng ý tiếp thị và hồ sơ giao dịch theo PDPL 91/2025.",
              status: "OPEN",
              createdAt: now - 5_400_000,
              updatedAt: now - 5_400_000,
            },
          ];
          state.opportunities.push(
            {
              id: "opp-2",
              name: "Hoàng Nam · Cedar House C0102",
              customerId: "customer-2",
              propertyId: "C0102",
              stage: "Đặt cọc",
              amount: unitC102.price,
              assignee: "staff-leader",
              expectedDate: new Date(now + 10 * 86_400_000).toISOString().slice(0, 10),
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
              customerId: "customer-2",
              propertyId: "D0303",
              stage: "Tham quan",
              amount: state.properties.find((p) => p.id === "D0303")?.price ?? 9_400_000_000,
              assignee: "staff-sales-2",
              expectedDate: new Date(now + 12 * 86_400_000).toISOString().slice(0, 10),
              nextAction: "Dẫn xem sa bàn & góc nhìn biển Sơn Trà",
              lostReason: "",
            },
            {
              id: "opp-5",
              name: "Gia Bảo · The Stillwater B0504",
              customerId: "buyer-demo",
              propertyId: "B0504",
              stage: "Đàm phán",
              amount: state.properties.find((p) => p.id === "B0504")?.price ?? 12_800_000_000,
              assignee: "staff-sales",
              expectedDate: new Date(now + 7 * 86_400_000).toISOString().slice(0, 10),
              nextAction: "Chốt ưu đãi thanh toán sớm 4 đợt",
              lostReason: "",
            },
            {
              id: "opp-6",
              name: "Ngọc Hân · The Stillwater A0204",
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
            { id: "lead-3", name: "Thảo Vy", email: "thaovy@example.test", phone: "0900000003", source: "Website", status: "Đủ điều kiện", priority: "Cao", assignee: "staff-sales-2", budget: 11e9, notes: "Quan tâm căn hướng biển Horizon Bay D0303.", propertyId: "D0303", history: [{ at: now - 40_000_000, text: "Đăng ký tham quan từ Landing Page", actor: "Website" }] },
            { id: "lead-4", name: "Gia Bảo", email: "giabao@example.test", phone: "0900000004", source: "Giới thiệu", status: "Đã tư vấn", priority: "Cao", assignee: "staff-sales", budget: 14e9, notes: "Cần căn góc 3PN tầng cao.", propertyId: "B0504", history: [{ at: now - 30_000_000, text: "Hoàn tất buổi xem Showroom 3D", actor: "staff-sales" }] },
            { id: "lead-5", name: "Khánh Linh", email: "khanhlinh@example.test", phone: "0900000005", source: "Sự kiện", status: "Đã liên hệ", priority: "Vừa", assignee: "staff-sales", budget: 8.5e9, notes: "Quan tâm Cedar House Tây Hồ.", propertyId: "C0202", history: [] },
            { id: "lead-6", name: "Đức Anh", email: "ducanh@example.test", phone: "0900000006", source: "Website", status: "Mới", priority: "Vừa", assignee: "staff-sales-2", budget: 9e9, notes: "Tìm căn 2PN có ban công rộng.", propertyId: "A0402", history: [] },
          );
          state.tickets.push(
            {
              id: "ticket-2",
              customerId: "customer-2",
              title: "C0102 · Đối soát chênh lệch chuyển khoản cọc",
              priority: "Cao",
              assignee: "staff-support",
              status: "Đang xử lý",
              messages: [{ at: now - 3_600_000, text: "Khách đã gửi biên lai giao dịch, nhờ CSKH phối hợp Tài chính xác nhận.", actor: "Hoàng Nam" }],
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
              messages: [{ at: now - 1_800_000, text: "Đề nghị kỹ thuật hẹn khung sáng cuối tuần.", actor: "Minh Anh" }],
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
              messages: [{ at: now - 86_400_000, text: "Đã phát hành thẻ cư dân điện tử mẫu.", actor: "staff-support" }],
              attachment: "",
              rating: 5,
              createdAt: now - 90_000_000,
            },
          );
          state.approvals.push(
            {
              id: "appr-ops-1",
              kind: "extension",
              recordId: heldB401,
              reason: "Đề xuất gia hạn giữ chỗ thêm 15 phút để khách hoàn tất ký xác nhận",
              value: "15",
              requestedBy: "sales",
              requestedById: "staff-sales",
              status: "PENDING",
              history: [{ at: now - 2_400_000, text: "Sales gửi đề nghị gia hạn giữ chỗ", actor: "staff-sales" }],
            },
            {
              id: "appr-ops-2",
              kind: "price",
              recordId: "D0303",
              reason: "Đề xuất điều chỉnh ưu đãi đợt mở bán Horizon Bay",
              value: String(state.properties.find((p) => p.id === "D0303")?.price ?? 9_400_000_000),
              requestedBy: "leader",
              requestedById: "staff-leader",
              status: "PENDING",
              history: [{ at: now - 1_500_000, text: "Trưởng nhóm đề xuất bảng giá mới", actor: "staff-leader" }],
            },
          );
          state.rehearsal = "Vận hành đầy đủ · Đa phân hệ (A0302 sẵn sàng 3D)";
        } else {
          const unit = state.properties.find(p => p.id === "A0302")!;
          const held = apply({type:"hold",propertyId:unit.id,buyerId:buyer.id,price:unit.price,
            key:"fixture-hold",scenario:"normal",accepted:true});
          const payment = apply({type:"pay",id:held,key:"fixture-payment",method:"Chuyển khoản mô phỏng",
            result:c.sample === "difference" ? "pending" : "success",accepted:true});
          if (c.sample === "difference") {
            const row = state.payments.find(p => p.id === payment)!;
            row.reportedAmount = row.amount - 1000000;
            row.history.push(event("Dữ liệu mẫu · Chênh lệch 1.000.000 VND"));
            state.rehearsal = "A0302 · Khoản chờ đối soát";
          } else {
            apply({type:"refund",id:payment,reason:"Tình huống mẫu · Khách thay đổi kế hoạch"});
            state.rehearsal = "A0302 · Chờ duyệt hoàn cọc";
          }
        }
        message = "Đã nạp dữ liệu mẫu · " + state.rehearsal;
      }
      break;
  }
  if ("key" in c) state.processed[`${actor.id}:${c.key}`] = id;
  state.audit.unshift({
    id: newId("audit"),
    at: now,
    actor: actor.role,
    actorId: actor.id,
    action: c.type,
    recordId: id,
  });
  state.audit = state.audit.slice(0, 500);
  return { state, result: { id, message } };
}
