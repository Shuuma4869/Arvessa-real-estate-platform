import { allocationActive } from "@/domain/allocations";
import {populateFixture} from "./fixtures";
import { advance, checkTicketRevision, deadline, overdue, serviceWindow } from "@/domain/support";
import { initialPrice, unitType, checkedVnd } from "@/domain/inventory";
import { resolveDemoClock } from "@/domain/clock";
import {paymentPoolSummary,assertPoolCapacity, refreshInstallmentStatus } from "@/domain/receivables";
import {credit,postSignature} from "./accounting";
import {mayHold,openOpportunity,canReceive, stages, updateDeal} from "@/domain/operations";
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
import { canApprove, canWrite, isPrivileged, samePerson, approvalLimitFor } from "@/domain/permissions";
import { createSeed } from "./seed";
import { balance } from "@/domain/payment-balance";
import { calculateCommission, commissionPartiesValid } from "@/domain/commission";
import { checkDeposit, quoteState } from "@/domain/council";
import { council } from "@/lib/council";
import { z } from "zod";
import { repeated } from "@/domain/settlement";
import { appointmentStatus, visitInstant, visitDuration, inOfficeHours } from "@/domain/appointments";

const email = z.email("Email không hợp lệ.");
const required = (s: string | undefined, label: string) => {
  if (!s?.trim()) throw new Error(`Vui lòng nhập ${label}.`);
  return s.trim();
};
const assert = (condition: unknown, message: string) => {
  if (!condition) throw new Error(message);
};
import { currentActor, expireHolds } from "./session";
export { currentActor, expireHolds };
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
    updateDeal(state,r,"Tư vấn");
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
      requestedByPersonId:
        actor.personId ??
        state.employees.find((e) => e.id === actor.id)?.personId,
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
      if (!actor.role)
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
      assert(installment!.reservationId===payment!.reservationId,"422 · Khoản thu không thuộc hồ sơ này.");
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
      assert(
        actor.role === "finance" || actor.role === "finance_controller",
        "403 · Chỉ Tài chính / Kiểm soát tài chính độc lập được đảo bút toán.",
      );
      const ledger = (state.ledger ??= []);
      const original = ledger.find((e) => e.id === c.entryId);
      assert(original && original.kind === "ALLOCATION", "404 · Không tìm thấy bút toán phân bổ gốc.");
      assert(!original!.reversed && !ledger.some(e=>e.kind==="REVERSAL"&&e.referenceId===c.entryId), "409 · Bút toán này đã được đảo trước đó.");
      const origPerson = state.employees.find((e) => e.id === original!.actorId)?.personId;
      const actorPerson = actor.personId ?? state.employees.find((e) => e.id === actor.id)?.personId;
      assert(
        !samePerson({ id: actor.id, personId: actorPerson }, { id: original!.actorId, personId: origPerson }),
        "403 · Người lập không được tự đảo bút toán kể cả khi đổi vai (Maker-Checker theo danh tính).",
      );
      const reversalReason = required(c.reason, "lý do đảo bút toán");
      const reversalId = newId("reversal");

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
      if(c.action!=="clawback") assert(state.contracts.some(ct=>ct.id===rec!.contractId&&ct.status==="Đã ký demo")&&state.payments.some(p=>p.reservationId===rec!.reservationId&&p.status==="CONFIRMED"&&balance(p)>0),"422 · Chưa có hợp đồng hiệu lực và cọc đã xác nhận.");
      const valid = commissionPartiesValid(state.employees,rec!);
      if (c.action==="assign") {
        assert(!valid && ["ACCRUED","APPROVED","UNASSIGNED"].includes(rec!.status),"409 · Chỉ phân công lại quỹ đang thiếu người hợp lệ.");
        const parts=calculateCommission(rec!.basePrice,c.sellerId??"",c.leaderId??"",rec!.rateBps);
        assert(commissionPartiesValid(state.employees,parts),"422 · Người thụ hưởng phải đúng vai, đang hoạt động và cùng nhóm.");
        rec!.splits=parts.splits;
        rec!.status="ACCRUED";
        delete rec!.approvedById;
        id=rec!.id;
        message="Đã phân công lại. Cần duyệt trước khi chi.";
        break;
      }
      if(c.action!=="clawback") assert(valid,"422 · Cần phân công lại người thụ hưởng trước khi duyệt hoặc chi.");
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
        assert(c.date&&/^\d{4}-\d{2}-\d{2}$/.test(c.date)&&Number.isFinite(Date.parse(c.date))&&new Date(c.date).toISOString().slice(0,10)===c.date&&c.date>=new Date(now+7*3600000).toISOString().slice(0,10),"422 · Ngày hẹn không hợp lệ hoặc đã qua.");
        if (existing) {
          assert(existing.status==="SCHEDULED","409 · Đã bắt đầu nghiệm thu.");
          existing.revision=(existing.revision??1)+1;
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
            assignee:state.employees.find(e=>e.active&&e.role==="support")?.id,
            scheduledDate: required(c.date, "ngày bàn giao"),
            status: "SCHEDULED",
            snags: [],
          });
        }
        message = "Đã cập nhật lịch bàn giao căn hộ mô phỏng.";
      } else {
        const record = handovers.find((h) => h.id === c.id);
        assert(record, "404 · Không tìm thấy hồ sơ bàn giao.");
        assert(c.revision===undefined || c.revision===(record!.revision??1),"409 · Hồ sơ đã đổi. Tải lại trước khi xác nhận.");
        if(c.action==="checklist"){
          assert(["support","manager"].includes(actor.role) && record!.status!=="DELIVERED","403 · Không thể cập nhật biên bản.");
          const keys=required(c.keys,"số chìa khóa");
          assert(/^\d{1,2}$/.test(keys),"422 · Kiểm tra số chìa khóa.");
          record!.readings={keys,water:required(c.water,"chỉ số nước"),power:required(c.power,"chỉ số điện"),equipment:required(c.equipment,"thiết bị và số sê-ri")};
          message="Đã lưu danh mục bàn giao.";
        }else if(c.action==="accept-snag" || c.action==="reopen-snag"){
          assert(actor.role==="buyer" && actor.id===record!.buyerId,"403 · Chỉ người nhận căn được phản hồi.");
          const item=record!.snags.find(s=>s.id===c.snagId);
          assert(item && item.status==="RESOLVED" && record!.status!=="DELIVERED","409 · Kiểm tra trạng thái bàn giao.");
          if(c.action==="accept-snag"){
            assert(!item!.acceptedAt,"409 · Đã xác nhận.");
            item!.acceptedAt=now;
            message="Khách đã xác nhận khắc phục.";
          }else{
            message="Yêu cầu xử lý lại · "+required(c.note,"lý do mở lại");
            item!.status="OPEN";
            delete item!.acceptedAt;
          }
          (item!.changes??=[]).push({at:now,actor:actor.id,message});
        }else if(c.action==="assign"){
          assert(["support","manager"].includes(actor.role)&&record!.status!=="DELIVERED"&&state.employees.some(e=>e.id===c.assignee&&e.active&&e.role==="support"),"403 · Chọn nhân viên CSKH đang hoạt động.");
          record!.assignee=c.assignee;
        }else if (c.action === "add-snag") {
          assert(
            (actor.role === "buyer" && actor.id === record!.buyerId) ||
              ["support", "manager"].includes(actor.role),
            "403 · Không có quyền ghi nhận tồn tại bàn giao.",
          );
          assert(record!.status!=="DELIVERED","409 · Đã bàn giao.");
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
          assert(snag!.status==="OPEN","409 · Đã xử lý.");
          assert(record!.status!=="DELIVERED","409 · Biên bản đã đóng.");
          snag!.status = "RESOLVED";
          (snag!.changes??=[]).push({at:now,actor:actor.id,message:"CSKH đã khắc phục, chờ kiểm tra."});
          snag!.resolvedById = actor.id;
          snag!.resolvedAt = now;
          message = "Đã đánh dấu hoàn tất khắc phục tồn tại.";
        } else if (c.action === "complete-delivery") {
          assert(["support", "manager"].includes(actor.role), "403 · Chỉ CSKH hoặc Quản lý hoàn tất bàn giao.");
          assert(record!.status!=="DELIVERED","409 · Đã bàn giao.");
          const openHigh = record!.snags.some((s) => s.status === "OPEN" && s.severity === "HIGH");
          assert(!openHigh, "422 · Còn hạng mục mức Cao chưa khắc phục trước khi bàn giao.");
          assert(record!.scheduledDate <= new Date(now+7*3600000).toISOString().slice(0,10),"422 · Chưa đến ngày bàn giao.");
          assert(record!.snags.every(item=>item.status==="RESOLVED" && item.acceptedAt),"422 · Cần khách xác nhận từng hạng mục.");
          assert(record!.readings && record!.assignee,"422 · Cần người phụ trách và biên bản kiểm đếm.");
          record!.status = "DELIVERED";
          record!.deliveredAt = now;
          record!.warrantyUntil = computeWarrantyUntil(now);
          message = "Đã hoàn tất bàn giao căn hộ và kích hoạt bảo hành 24 tháng (mô phỏng).";
        }
        record!.revision=(record!.revision??1)+1;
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
        assert(req!.status==="OPEN"&&["FULFILLED","RETAINED_BY_LAW"].includes(c.status??"FULFILLED"),"409 · Kiểm tra trạng thái yêu cầu.");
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
      if(!failure)(state.ledger??=[]).unshift({id:newId("refund"),paymentId:p.id,kind:"REFUND",amount:order.amount,reason:"Hoàn cọc "+reference,actorId:actor.id,at:now});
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
        mayHold(project),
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
        quoteId:quote?.decision==="yes"?quote.id:undefined,
        visitId:quote?.visit??state.appointments.find(a=>a.customerId===c.buyerId&&a.propertyId===c.propertyId&&a.status==="Đã hoàn thành")?.id,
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
      if (c.result === "success") credit(state,r,state.payments[0],now,actor.id);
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
      if (c.confirmed) credit(state,r,p!,now,actor.id);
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
        "422 · Hợp đồng đã hoàn tất cần quy trình xử lý riêng.",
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
        {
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
          ? ["legal", "manager", "executive", "admin", "platform"]
          : c.kind === "campaign"
            ? ["marketing", "manager", "executive", "admin"]
            : ["sales", "leader", "sales_admin", "product_pricing", "manager", "executive", "admin", "platform"];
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
      const currentUnitForPrice =
        a!.kind === "price"
          ? state.properties.find((p) => p.id === a!.recordId)
          : undefined;
      const computedDiscountDelta =
        a!.kind === "price" && currentUnitForPrice && /^\d+$/.test(a!.value)
          ? Math.max(0, currentUnitForPrice.price - Number(a!.value))
          : 0;
      const amountVnd =
        a!.amountVnd ??
        (a!.kind === "price"
          ? computedDiscountDelta
          : ["refund", "adjustment"].includes(a!.kind) && /^\d+$/.test(a!.value)
            ? Number(a!.value)
            : 0);
      assert(
        canApprove(actor.role, a!.kind, amountVnd),
        "403 · Vai trò này không có quyền hoặc vượt hạn mức phê duyệt (cần chuyển cấp).",
      );
      const actorPerson =
        actor.personId ?? state.employees.find((e) => e.id === actor.id)?.personId;
      const creatorPerson =
        a!.requestedByPersonId ??
        state.employees.find((e) => e.id === a!.requestedById)?.personId;
      assert(
        a!.requestedById
          ? !samePerson(
              { id: actor.id, personId: actorPerson },
              { id: a!.requestedById, personId: creatorPerson },
            )
          : a!.requestedBy !== actor.role,
        "403 · Người lập yêu cầu không thể tự phê duyệt kể cả khi chuyển vai (Maker-Checker).",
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
        const pool=paymentPoolSummary(p!,state.ledger);
        assert(amount>=pool.allocatedTotal+pool.refundCommitted,"422 · Không thể giảm dưới số đã phân bổ và cam kết hoàn.");
        const delta=amount-p!.amount;
        if(delta)(state.ledger??=[]).unshift({kind:"ADJUSTMENT",paymentId:p!.id,referenceId:a!.id,id:newId("adjustment"),at:now,actorId:actor.id,reason:text,amount:delta});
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
            Number.isFinite(visitInstant(v.date)) &&
              (visitInstant(v.date) > now ||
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
          const slot = visitInstant(v.date);
          if (status !== "Đã hủy" && (!previous || visitInstant(previous.date) !== slot))
            assert(inOfficeHours(v.date), "Mỗi buổi xem kéo dài 30 phút. Chọn giờ bắt đầu từ 08:30 đến 19:30 (UTC+7).");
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
                  Math.abs(visitInstant(a.date) - slot) < visitDuration &&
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
            guests: /^[1-6]$/.test(v.guests) ? v.guests : previous?.guests ?? "1",
            assistance: (v.assistance ?? previous?.assistance ?? "").trim().slice(0,500),
            feedback: actor.role==="buyer" ? previous?.feedback ?? "" : v.feedback || "",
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
            record.resolvedAt=record.status==="Đã giải quyết"?ticket?.resolvedAt??now:undefined;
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
          const prev=state.employees.find(e=>e.id===id);
          if(actor.role==="hr")assert(![prev?.role,v.role].some(r=>r&&["admin","hr","platform","manager"].includes(r)),"403 · Tài khoản quản trị và điều hành do quản trị viên quản lý.");
          const branch=v.branch?.trim()||prev?.branch||"Trụ sở";
          const moved=!!prev&&branch!==(prev.branch||"Trụ sở");
          const changed=prev&&(moved||prev.team!==v.team||prev.role!==v.role||prev.active!==(v.active!=="false"));
          if (council && old && "role" in old) {
            if (old.role==="admin" && old.active && (v.active==="false" || v.role!=="admin"))
              assert(state.employees.some(e=>e.id!==id && e.active && e.role==="admin"),"Không thể khóa hoặc đổi vai quản trị viên cuối cùng.");
            if (changed && old.active)
              assert(!state.leads.some(l=>l.assignee===id)&&!state.customers.some(l=>l.assignee===id)&&!state.opportunities.some(o=>o.assignee===id&&openOpportunity(o))&&!state.handovers?.some(h=>h.assignee===id&&h.status!=="DELIVERED")&&!state.tickets.some(t=>t.assignee===id&&t.status!=="Đã giải quyết")&&!state.tasks.some(t=>t.assignee===id && t.status!=="Hoàn thành") &&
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
              "hr","platform",
            ].includes(v.role),
            "Vai trò không hợp lệ.",
          );
          record = {
            id,
            name: required(v.name, "tên nhân viên"),
            role: v.role as DemoState["employees"][number]["role"],
            branch,accessRevision:(prev?.accessRevision??0)+(changed?1:0),
            moves:moved?[{at:now,by:actor.id,from:prev?.branch||"Trụ sở",to:branch},...prev?.moves??[]]:prev?.moves,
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
        stages.includes(c.stage),
        "Giai đoạn không hợp lệ.",
      );
      if(["Đặt cọc","Hợp đồng"].includes(c.stage) || ["Đặt cọc","Hợp đồng"].includes(o!.stage) && c.stage!=="Thành công")
        throw Error("Giai đoạn này cập nhật theo giao dịch.");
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
        updateDeal(state,r,"Hợp đồng");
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
          postSignature(state,r,ct!.id,now,actor.id);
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
        actor.role==="admin",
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
        isPrivileged(actor.role) || actor.role==="hr" || actor.role === "leader",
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
      assert(canReceive(state.employees.find(e=>e.id===c.from),state.employees.find(e=>e.id===c.to),state),"403 · Người nhận thiếu quyền xử lý hoặc khác nhóm.");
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
      for(const handover of state.handovers??[])if(handover.assignee===c.from&&handover.status!=="DELIVERED")handover.assignee=c.to;
      for(const ticket of state.tickets)if(ticket.assignee===c.from&&ticket.status!=="Đã giải quyết"){ticket.assignee=c.to;advance(ticket)}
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
      message="Đã chuyển từ "+c.from+" sang "+c.to+" · "+(c.reason?.trim()||"Điều phối hồ sơ");
      (state.transfers??=[]).unshift({at:now,by:actor.id,from:c.from,to:c.to,reason:c.reason?.trim()||"Điều phối hồ sơ"});
      id = c.to;
      break;
    }
    case "price-proposal": {
      const list = (state.priceProposals ??= []);
      const actorPerson =
        actor.personId ?? state.employees.find((e) => e.id === actor.id)?.personId ?? actor.id;
      if (c.action === "create") {
        assert(
          actor.role === "product_pricing",
          "403 · Chỉ Quản lý sản phẩm & giá (R07) được lập đề xuất bảng giá mới.",
        );
        const prop = state.properties.find((p) => p.id === c.propertyId);
        assert(prop, "404 · Không tìm thấy mã căn.");
        assert(
          prop!.availability === "AVAILABLE",
          "409 · Chỉ lập bảng giá mới cho căn đang còn trống.",
        );
        const proposedPrice = checkedVnd(c.proposedPrice ?? 0, 1);
        const prevVersion = Math.max(
          0,
          ...list.filter((x) => x.propertyId === prop!.id).map((x) => x.version),
        );
        const propId = newId("price-prop");
        list.unshift({
          id: propId,
          propertyId: prop!.id,
          projectId: prop!.projectId,
          version: prevVersion + 1,
          currentPrice: prop!.price,
          proposedPrice,
          effectiveFrom: c.effectiveFrom || new Date(now).toISOString().slice(0, 10),
          effectiveUntil: c.effectiveUntil || new Date(now + 30 * 86_400_000).toISOString().slice(0, 10),
          reason: required(c.reason, "lý do đề xuất giá"),
          status: "DRAFT",
          createdBy: actor.id,
          createdByPersonId: actorPerson,
          history: [event(`Lập đề xuất giá v${prevVersion + 1}: ${proposedPrice.toLocaleString("vi-VN")} ₫`)],
        });
        id = propId;
        message = `Đã lập đề xuất giá phiên bản ${prevVersion + 1} cho căn ${prop!.id}.`;
      } else {
        const rec = list.find((x) => x.id === c.id);
        assert(rec, "404 · Không tìm thấy đề xuất giá.");
        const todayStr = new Date(now + 7 * 3_600_000).toISOString().slice(0, 10);
        if (rec!.effectiveUntil < todayStr && rec!.status !== "PUBLISHED") {
          rec!.status = "EXPIRED";
          throw Error("422 · Đề xuất giá đã hết hiệu lực, không thể tiếp tục phê duyệt hoặc mở bán.");
        }
        if (c.action === "legal-check") {
          assert(actor.role === "legal", "403 · Chỉ Pháp chế (R10) được xác nhận điều kiện pháp lý bảng giá.");
          assert(rec!.status === "DRAFT", "409 · Chỉ rà soát đề xuất ở trạng thái Bản nháp.");
          const project = state.projects.find((p) => p.id === rec!.projectId);
          assert(project?.file?.eligibility === "sample", "422 · Dự án chưa đủ hồ sơ pháp lý mô phỏng để mở giỏ.");
          rec!.status = "LEGAL_CHECKED";
          rec!.legalCheckedBy = actor.id;
          rec!.legalCheckedPersonId = actorPerson;
          rec!.legalNote = c.reason?.trim() || "Đủ hồ sơ pháp lý mô phỏng.";
          rec!.history.push(event(`Pháp chế xác nhận điều kiện: ${rec!.legalNote}`));
          id = rec!.id;
          message = `Pháp chế đã xác nhận đề xuất giá ${rec!.propertyId} (v${rec!.version}).`;
        } else if (c.action === "approve" || c.action === "reject") {
          assert(
            actor.role === "manager" || actor.role === "executive",
            "403 · Chỉ Giám đốc kinh doanh (R02) hoặc Ban điều hành (R01) được phê duyệt giá.",
          );
          assert(rec!.status === "LEGAL_CHECKED", "409 · Cần Pháp chế xác nhận hồ sơ trước khi duyệt.");
          assert(
            !samePerson(
              { id: actor.id, personId: actorPerson },
              { id: rec!.createdBy, personId: rec!.createdByPersonId },
            ),
            "403 · Người lập bảng giá không được tự phê duyệt (Maker-Checker).",
          );
          const delta = Math.abs(rec!.proposedPrice - rec!.currentPrice);
          if (c.action === "approve" && delta > approvalLimitFor(actor.role)) {
            throw Error(
              `403 · Chênh lệch giá ${delta.toLocaleString("vi-VN")} ₫ vượt hạn mức ${approvalLimitFor(actor.role).toLocaleString("vi-VN")} ₫ của ${actor.role}. Cần chuyển cấp Ban điều hành (R01).`,
            );
          }
          rec!.status = c.action === "approve" ? "APPROVED" : "REJECTED";
          rec!.approvedBy = actor.id;
          rec!.approvedPersonId = actorPerson;
          rec!.history.push(
            event(
              c.action === "approve"
                ? `Đã phê duyệt phiên bản v${rec!.version} (${c.reason?.trim() || "Đúng hạn mức"})`
                : `Từ chối đề xuất giá: ${required(c.reason, "lý do từ chối")}`,
            ),
          );
          id = rec!.id;
          message =
            c.action === "approve"
              ? `Đã duyệt giá mới căn ${rec!.propertyId} (v${rec!.version}). Chờ Sales Admin mở giỏ.`
              : `Đã từ chối đề xuất giá ${rec!.propertyId}.`;
        } else if (c.action === "publish") {
          assert(
            actor.role === "sales_admin",
            "403 · Chỉ Sales Admin (R08) được mở giỏ và áp dụng giá đã duyệt.",
          );
          assert(
            rec!.status === "APPROVED",
            "409 · Không thể công bố bản giá chưa qua phê duyệt hoặc đang chờ rà soát.",
          );
          const prop = state.properties.find((p) => p.id === rec!.propertyId)!;
          prop.price = rec!.proposedPrice;
          rec!.status = "PUBLISHED";
          rec!.publishedBy = actor.id;
          rec!.history.push(event(`Sales Admin mở giỏ và cập nhật giá hiệu lực ${prop.price.toLocaleString("vi-VN")} ₫`));
          id = rec!.id;
          message = `Đã áp dụng giá phiên bản v${rec!.version} cho căn ${prop.id} trên toàn hệ thống.`;
        }
      }
      break;
    }
    case "lead-duplicate": {
      assert(
        actor.role === "crm_coordinator" || actor.role === "leader",
        "403 · Chỉ Điều phối CRM (R06) hoặc Trưởng nhóm (R03) được xử lý trùng nguồn khách.",
      );
      const dup = (state.leadDuplicates ?? []).find((x) => x.id === c.id);
      assert(dup && dup.status === "OPEN", "404 · Không tìm thấy hồ sơ trùng đang mở.");
      const primary = state.leads.find((l) => l.id === dup!.primaryLeadId);
      const secondary = state.leads.find((l) => l.id === dup!.duplicateLeadId);
      if (c.action === "merge") {
        dup!.status = "MERGED";
        dup!.resolvedBy = actor.id;
        dup!.resolutionNote = c.note?.trim() || "Gộp về hồ sơ gốc, bảo toàn nguồn đăng ký đầu tiên.";
        if (primary) {
          if (c.assignee) primary.assignee = c.assignee;
          primary.status = "Đã phân công";
          primary.history.push(
            event(`Gộp hồ sơ trùng ${dup!.duplicateLeadId} · ${dup!.resolutionNote}`),
          );
        }
        if (secondary) {
          secondary.status = "Đã gộp";
          secondary.history.push(event(`Đã gộp vào ${dup!.primaryLeadId}, giữ lịch sử nguồn đại lý`));
        }
        message = `Đã gộp hồ sơ trùng ${dup!.customerName} và giữ nguyên dấu vết cả 2 nguồn.`;
      } else {
        dup!.status = "REJECTED";
        dup!.resolvedBy = actor.id;
        dup!.resolutionNote = required(c.note, "lý do giữ tách hồ sơ");
        message = `Đã ghi nhận phân xử tranh chấp nguồn cho ${dup!.customerName}.`;
      }
      id = dup!.id;
      break;
    }
    case "agency-allocation": {
      const allocs = (state.agencyAllocations ??= []);
      if (c.action === "register-lead") {
        assert(
          actor.role === "agency",
          "403 · Chỉ Đại lý / Đối tác (R17) được đăng ký khách từ cổng đại lý.",
        );
        const actorAgencyId =
          actor.agencyId ?? state.employees.find((e) => e.id === actor.id)?.agencyId;
        const unitId = required(c.propertyId, "mã căn");
        const validAlloc = allocs.find(
          (a) =>
            a.agencyId === actorAgencyId &&
            allocationActive(a,now) &&
            a.propertyIds.includes(unitId) && state.properties.some(p=>p.id===unitId && p.projectId===a.projectId),
        );
        assert(
          validAlloc,
          "403 · Căn này không thuộc giỏ ủy quyền còn hiệu lực của đại lý bạn.",
        );
        const lid = newId("lead-agency");
        state.leads.unshift({
          id: lid,
          name: required(c.leadName, "tên khách hàng"),
          email: `${lid}@agency.example.test`,
          phone: required(c.leadPhone, "số điện thoại khách"),
          source: validAlloc!.agencyName,
          channel: "Đại lý",
          agencyId: actorAgencyId,
          consentMarketing: true,
          status: "Mới",
          priority: "Cao",
          assignee: actor.id,
          budget: state.properties.find((p) => p.id === unitId)?.price ?? 8_000_000_000,
          notes: c.note?.trim() || `Khách do ${validAlloc!.agencyName} đăng ký cho căn ${unitId}.`,
          propertyId: unitId,
          history: [event(`Đại lý ${validAlloc!.agencyName} đăng ký khách mới cho căn ${unitId}`)],
        });
        id = lid;
        message = `Đã đăng ký khách ${c.leadName} vào giỏ ủy quyền ${unitId}.`;
      } else {
        assert(
          actor.role === "channel_manager" || actor.role === "manager" || actor.role === "executive",
          "403 · Chỉ Quản lý kênh đại lý (R09) hoặc cấp điều hành được quản trị phân giỏ.",
        );
        if (c.action === "create") {
          const aid = newId("alloc");
          allocs.unshift({
            id: aid,
            agencyId: required(c.agencyId, "mã đại lý"),
            agencyName: required(c.agencyName, "tên đại lý"),
            projectId: c.projectId || "stillwater",
            propertyIds: c.propertyIds?.length ? c.propertyIds : ["B0303"],
            validFrom: new Date(now).toISOString().slice(0, 10),
            validUntil: c.validUntil || new Date(now + 21 * 86_400_000).toISOString().slice(0, 10),
            commissionBps: 200,
            status: "ACTIVE",
            managerId: actor.id,
            notes: c.note?.trim() || "Phân bổ giỏ mới qua kênh đại lý.",
          });
          id = aid;
          message = `Đã phân giỏ mới cho ${c.agencyName}.`;
        } else {
          const rec = allocs.find((a) => a.id === c.id);
          assert(rec, "404 · Không tìm thấy bản ghi phân giỏ đại lý.");
          rec!.status = c.action === "revoke" ? "REVOKED" : "EXPIRED";
          rec!.notes = c.note?.trim() || (c.action === "revoke" ? "Đã thu hồi quyền phân phối." : "Đã hết hạn ủy quyền.");
          id = rec!.id;
          message =
            c.action === "revoke"
              ? `Đã thu hồi giỏ của ${rec!.agencyName}. Cổng đại lý sẽ lập tức ngừng hiển thị các căn này.`
              : `Đã đánh dấu hết hạn giỏ của ${rec!.agencyName}.`;
        }
      }
      break;
    }
    case "reconcile-variance": {
      const list = (state.reconciliations ??= []);
      const rec = list.find((x) => x.id === c.id);
      assert(rec, "404 · Không tìm thấy hồ sơ chênh lệch thanh toán.");
      const actorPerson =
        actor.personId ?? state.employees.find((e) => e.id === actor.id)?.personId ?? actor.id;
      assert(c.revision === undefined || c.revision === rec!.history.length,
        "409 · Chứng từ đã thay đổi. Tải lại để kiểm tra phiên bản mới.");
      if (c.action === "confirm-partial" || c.action === "hold-variance" || c.action === "match-full") {
        assert(
          actor.role === "finance",
          "403 · Chỉ Kế toán giao dịch & công nợ (R11) được đối chiếu chứng từ.",
        );
        assert(rec!.status !== "MATCHED" && !(c.action === "hold-variance" && rec!.status === "DISPUTED"),
          "409 · Hồ sơ đã xử lý, không ghi nhận trùng.");
        if (rec!.approvedBy) {
          rec!.history.push(event("Hủy hiệu lực kiểm soát của " + rec!.approvedBy + " do thay đổi chứng từ."));
          delete rec!.approvedBy;
          delete rec!.approvedByPersonId;
        }
        if (c.action === "confirm-partial") {
          assert(
            rec!.status === "PENDING_RECONCILIATION",
            "409 · Khoản chênh lệch này đã được đối chiếu trước đó, không ghi nhận trùng.",
          );
          assert(
            rec!.allowPartial,
            "422 · Quy tắc hiện hành không cho phép xác nhận một phần. Giữ nguyên trạng thái chờ đối soát.",
          );
          assert(rec!.receivedAmount>0 && rec!.receivedAmount<rec!.dueAmount &&
            rec!.deltaAmount===rec!.dueAmount-rec!.receivedAmount,
            "422 · Cần đối chiếu lại số thực thu và số còn thiếu.");
          rec!.status = "PARTIAL_CONFIRMED";
          rec!.handledBy = actor.id;
          rec!.handledByPersonId = actorPerson;
          rec!.note =
            c.note?.trim() ||
            `Đã xác nhận một phần ${rec!.receivedAmount.toLocaleString("vi-VN")} ₫; còn thiếu ${rec!.deltaAmount.toLocaleString("vi-VN")} ₫ chưa thanh toán (không tự lập hoàn).`;
          rec!.history.push(event(rec!.note));
          message = `Đã xác nhận thực thu ${rec!.receivedAmount.toLocaleString("vi-VN")} ₫ · Còn thiếu ${rec!.deltaAmount.toLocaleString("vi-VN")} ₫ chưa thanh toán.`;
        } else if (c.action === "hold-variance") {
          rec!.status = "DISPUTED";
          rec!.handledBy = actor.id;
          rec!.handledByPersonId = actorPerson;
          rec!.note = required(c.note, "lý do giữ khoản chờ đối soát");
          rec!.history.push(event(`Giữ trạng thái chờ đối soát: ${rec!.note}`));
          message = `Đã giữ khoản ${rec!.receiptRef} ở trạng thái chờ bổ sung chứng từ.`;
        } else {
          assert(
            rec!.status === "DISPUTED" || rec!.status === "PARTIAL_CONFIRMED",
            "409 · Khoản này đã khớp đủ trước đó.",
          );
          const change = rec!.dueAmount - rec!.receivedAmount;
          assert(change > 0, "422 · Không có khoản thiếu để bổ sung.");
          rec!.receivedAmount = rec!.dueAmount;
          rec!.deltaAmount = 0;
          rec!.status = "MATCHED";
          rec!.handledBy = actor.id;
          rec!.handledByPersonId = actorPerson;
          rec!.note = c.note?.trim() || `Đã bổ sung ${change.toLocaleString("vi-VN")} ₫ và khớp chứng từ.`;
          rec!.history.push(event(rec!.note));
          message = `Đã khớp đủ ${rec!.dueAmount.toLocaleString("vi-VN")} ₫ cho căn ${rec!.propertyId}.`;
        }
      } else if (c.action === "approve-controller") {
        assert(
          actor.role === "finance_controller" || actor.role === "executive",
          "403 · Chỉ Kiểm soát tài chính (R12) hoặc Ban điều hành (R01) được xác nhận kiểm soát độc lập.",
        );
        assert(rec!.handledBy && rec!.handledByPersonId && !rec!.approvedBy &&
          ["MATCHED", "PARTIAL_CONFIRMED"].includes(rec!.status),
          "409 · Cần kế toán đối chiếu trước và chỉ duyệt một lần mỗi phiên bản.");
        assert(
          !samePerson(
            { id: actor.id, personId: actorPerson },
            { id: rec!.handledBy, personId: rec!.handledByPersonId },
          ),
          "403 · Không thể tự kiểm soát chứng từ do chính mình đối chiếu kể cả khi đổi vai (Maker-Checker).",
        );
        rec!.approvedBy = actor.id;
        rec!.approvedByPersonId = actorPerson;
        rec!.history.push(event(`Kiểm soát tài chính xác nhận đối chiếu: ${c.note?.trim() || "Hợp lệ"}`));
        message = `Kiểm soát tài chính đã xác nhận hồ sơ đối soát ${rec!.receiptRef}.`;
      }
      id = rec!.id;
      break;
    }
    case "access-request": {
      const reqs = (state.accessRequests ??= []);
      if (c.action === "request") {
        const rid = newId("acc-req");
        const target = state.employees.find((e) => e.id === c.employeeId);
        assert(target, "404 · Không tìm thấy nhân sự.");
        const conflictWarning =
          target!.role === "finance" && c.targetRole === "finance_controller"
            ? "Xung đột SoD: Nhân sự đang giữ vai lập chứng từ R11."
            : undefined;
        reqs.unshift({
          id: rid,
          employeeId: target!.id,
          targetRole: c.targetRole ?? "sales",
          scope: c.scope || "Theo phòng ban",
          reason: required(c.reason, "lý do cấp quyền"),
          expiresAt: c.expiresAt || new Date(now + 14 * 86_400_000).toISOString().slice(0, 10),
          conflictWarning,
          status: "PENDING",
          createdAt: now,
        });
        id = rid;
        message = "Đã tạo yêu cầu thay đổi quyền truy cập gửi Quản trị CNTT (R15).";
      } else {
        assert(actor.role === "admin", "403 · Chỉ Quản trị CNTT doanh nghiệp (R15) được cấp hoặc thu hồi quyền.");
        const req = reqs.find((x) => x.id === c.id);
        assert(req, "404 · Không tìm thấy yêu cầu cấp quyền.");
        const emp = state.employees.find((e) => e.id === req!.employeeId);
        assert(emp, "404 · Không tìm thấy nhân sự.");
        if (c.action === "grant") {
          req!.status = "APPROVED";
          req!.handledBy = actor.id;
          const setRoles = new Set([...(emp!.secondaryRoles ?? []), req!.targetRole]);
          emp!.secondaryRoles = [...setRoles];
          emp!.accessRevision = (emp!.accessRevision ?? 0) + 1;
          message = `Đã cấp quyền tạm thời ${req!.targetRole} cho ${emp!.name} (đến ${req!.expiresAt}).`;
        } else {
          req!.status = "REVOKED";
          req!.handledBy = actor.id;
          emp!.secondaryRoles = (emp!.secondaryRoles ?? []).filter((r) => r !== req!.targetRole);
          emp!.accessRevision = (emp!.accessRevision ?? 0) + 1;
          message = `Đã thu hồi quyền ${req!.targetRole} của ${emp!.name} và vô hiệu phiên cũ.`;
        }
        id = req!.id;
      }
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
        id="demo-"+c.sample;
        state=populateFixture(state,c,now,event,executeCommand);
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
