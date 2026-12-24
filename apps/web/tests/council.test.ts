import { it, expect, beforeEach } from "vitest";
import { createSeed } from "@/services/mocks/seed";
import { executeCommand } from "@/services/mocks/engine";
import type { Command } from "@/services/contracts/commands";
import type { Role } from "@/domain/types";
import { checkDeposit, cutover, demoFile, mayEmail } from "@/domain/council";
import { canModule, canApprove, canWrite } from "@/domain/permissions";
const now = Date.parse("2026-12-21T10:00:00+07:00");
let state = createSeed(now);
beforeEach(() => {
  state = createSeed(now);
});
function run(
  c: Command,
  role: Role = "buyer",
  id = role === "buyer" ? "buyer-demo" : "staff-" + role,
  at = now,
) {
  const result = executeCommand(state, c, { role, id }, at);
  state = result.state;
  return result.result.id;
}
const price = () => state.properties.find((p) => p.id === "A0302")!.price;
const hold = () =>
  run({
    type: "hold",
    propertyId: "A0302",
    buyerId: "buyer-demo",
    price: price(),
    key: "hold1",
    scenario: "normal",
    accepted: true,
  });
const pay = (id: string) =>
  run({
    type: "pay",
    id,
    key: "payment1",
    result: "success",
    accepted: true,
    method: "Thẻ mô phỏng",
  });
it("không suy đồng ý từ cờ V4, tách yêu cầu tiếp thị", () => {
  expect(mayEmail(state, "buyer-demo")).toBe(false);
  run({ type: "choice", allow: true });
  expect(mayEmail(state, "buyer-demo")).toBe(true);
  run({ type: "choice", allow: false });
  expect(mayEmail(state, "buyer-demo")).toBe(false);
  expect(() => run({ type: "choice", allow: true }, "sales")).toThrow("403");
  expect(hold()).toBeTruthy();
});
it("tách kịch bản đã đủ dữ liệu, đúng ngưỡng, vượt 1 đồng và nhiều lần nộp", () => {
  const file = demoFile("stillwater");
  const check = (a: number, b: number, t = now, p = 100000) =>
    checkDeposit(file, file.scope, p, a, b, t);
  expect(() => check(4000, 1000)).not.toThrow();
  expect(() => check(0, 5001)).toThrow("5%");
  expect(() => check(4000, 1001)).toThrow("5%");
  expect(() => check(0, 1, now, 0)).toThrow();
  expect(() => check(0, 1, cutover - 1)).not.toThrow();
  expect(() => check(0, 1, cutover)).toThrow("chuyển tiếp");
  file.effective = cutover;
  expect(() => check(0, 1, cutover + 1)).toThrow("hồ sơ mới");
});
it("pháp chế báo thiếu thì chặn cọc dù vẫn được tư vấn", () => {
  const id = hold();
  run({ type: "file", project: "stillwater", complete: false }, "legal");
  expect(() => pay(id)).toThrow("422");
  expect(state.payments).toHaveLength(0);
  run({ type: "file", project: "stillwater", complete: true }, "legal");
  pay(id);
  expect(state.payments).toHaveLength(1);
});
it("đã duyệt hoàn vẫn khóa căn cho đến khi tài chính ghi nhận kết quả", () => {
  const p = pay(hold());
  run({ type: "refund", id: p, reason: "Thay đổi kế hoạch" });
  const command = {
    type: "approve" as const,
    id: state.approvals[0].id,
    approve: true,
    reason: "Đã kiểm",
  };
  expect(() => run(command, "manager")).toThrow();
  run(command, "finance");
  expect(state.payments[0].status).toBe("REFUND_APPROVED");
  const u = () => state.properties.find((p) => p.id === "A0302")!;
  expect(u().availability).toBe("RESERVED");
  const settle = { type: "settle" as const, id: p, key: "end1" };
  run(settle, "finance");
  run(settle, "finance");
  expect(u().availability).toBe("AVAILABLE");
  expect(state.payments[0].status).toBe("REFUNDED");
});
it("phân công hai người tài chính độc lập", () => {
  const id = pay(hold());
  run(
    { type: "adjustment", id, amount: 110000000, reason: "Sai số" },
    "finance",
  );
  const command = {
    type: "approve" as const,
    id: state.approvals[0].id,
    approve: true,
    reason: "Đã kiểm",
  };
  expect(() => run(command, "finance")).toThrow();
  run(command, "finance", "staff-finance-2");
  expect(state.payments[0].amount).toBe(110000000);
});
it("Support cập nhật phiên bản cũ nhận 409, báo giá mới khóa giữ đến khi chấp nhận", () => {
  const update = (status: string, revision: string) => ({
    type: "save" as const,
    entity: "appointments" as const,
    values: { ...state.appointments[0], revision, status },
  });
  run(update("Đã check-in", "1"), "sales");
  expect(() => run(update("Đã xác nhận", "1"), "support")).toThrow("409");
  run(update("Đã hoàn thành", "2"), "sales");
  const id = run(
    { type: "quote", visit: "visit-1", price: price(), key: "quote1" },
    "sales",
  );
  expect(() => hold()).toThrow("báo giá");
  run({ type: "answer", id, decision: "yes" });
  expect(hold()).toBeTruthy();
});
it("hỗ trợ kỹ thuật không cấp quyền giao dịch", () => {
  const id = run(
    { type: "support-access", action: "request", reason: "Kiểm tra lưu" },
    "platform",
  );
  run({ type: "support-access", action: "grant", id }, "admin");
  expect(state.technical?.until).toBe(now + 900000);
  expect(canModule("platform", "crm", "customers")).toBe(false);
  expect(canWrite("leader", "campaigns")).toBe(false);
  expect(canApprove("admin", "contract")).toBe(false);
  expect(() =>
    run({ type: "refund", id: "missing", reason: "test" }, "platform"),
  ).toThrow("403");
});

it("chặn hợp đồng khi chờ hoàn và mở lại sau từ chối", () => {
  const id = hold();
  const payment = pay(id);
  run({type:"refund", id:payment, reason:"Xem xét lại"});
  const draft = {type:"contract" as const, action:"draft" as const, id};
  expect(() => run(draft, "legal")).toThrow("409");
  run({type:"approve", id:state.approvals[0].id, approve:false, reason:"Khách tiếp tục"}, "finance");
  expect(run(draft,"legal")).toBeTruthy();
});
it("hồ sơ bị rút sau khi yêu cầu điều chỉnh phải được kiểm lại lúc duyệt", () => {
  const id = pay(hold());
  run({type:"adjustment",id,amount:110000000,reason:"Kiểm tra"}, "finance");
  run({type:"file",project:"stillwater",complete:false},"legal");
  expect(()=>run({type:"approve",id:state.approvals[0].id,approve:true,reason:"Duyệt"},
    "finance","staff-finance-2")).toThrow("422");
  expect(state.approvals[0].status).toBe("PENDING");
});

it("nạp mẫu cần Admin xác nhận, khoản thiếu không được cộng và từ chối không ghi trùng", () => {
  const cmd = {type:"reset" as const, sample:"difference" as const, confirmed:true};
  expect(()=>run(cmd,"sales")).toThrow();
  expect(()=>run({...cmd,confirmed:false},"admin")).toThrow();
  run(cmd,"admin");
  const p = state.payments[0];
  expect(p.reportedAmount).toBe(p.amount - 1000000);
  const check = {type:"reconcile" as const,id:p.id,confirmed:true};
  expect(()=>run(check,"finance")).toThrow("409");
  run({...check,confirmed:false},"finance");
  expect(()=>run(check,"finance")).toThrow();
  expect(state.payments[0].status).toBe("FAILED");
  run({...cmd,sample:"refund"},"admin");
  expect(state.payments[0].status).toBe("REFUND_REQUESTED");
  run({...cmd,sample:"missing"},"admin");
  expect(()=>pay(hold())).toThrow("422");
  run({...cmd,sample:"support"},"admin");
  expect(state.tickets[0].title).toContain("A0302");
  run({type:"reset",confirmed:true},"admin");
  expect(state.rehearsal).toBeUndefined();
  expect(state.payments).toHaveLength(0);
});

it("hoàn từng phần, lặp kết quả, thất bại và hoàn nốt", () => {
  const id = pay(hold());
  const original = state.payments[0].amount;
  const ask = (amount:number) => run({type:"refund",id,amount,reason:"Đối chiếu"});
  const approve = (order:string) => run({type:"approve",id:order,approve:true,reason:"Đồng ý"},"finance");
  const settle = (approvalId:string,failure?:string) => run({type:"settle",id,approvalId,
    key:"ref-"+approvalId,failure},"finance");
  expect(()=>ask(-1)).toThrow("422");
  expect(()=>ask(0.5)).toThrow("422");
  expect(()=>ask(original+1)).toThrow("422");
  const first = ask(500000);
  approve(first);
  settle(first);
  settle(first);
  expect(state.payments[0].amount).toBe(original);
  expect(state.payments[0].refundLedger).toHaveLength(1);
  expect(state.reservations[0].amount).toBe(original-500000);
  expect(state.properties.find(p=>p.id==="A0302")?.availability).toBe("RESERVED");
  expect(()=>ask(original-499999)).toThrow("422");
  const second = ask(original-500000);
  approve(second);
  expect(()=>settle("obsolete")).toThrow("409");
  settle(second,"Bị trả lại");
  expect(state.reservations[0].amount).toBe(original-500000);
  const final = ask(original-500000);
  approve(final);
  settle(final);
  expect(state.payments[0].status).toBe("REFUNDED");
  expect(state.properties.find(p=>p.id==="A0302")?.availability).toBe("AVAILABLE");
});

it("đối soát thất bại không mở lại căn đã bán cho người khác", () => {
  const reservation = hold();
  const id = run({type:"pay",id:reservation,key:"pending",result:"pending",method:"Thẻ mô phỏng",accepted:true});
  const after = state.reservations[0].expiresAt + 100;
  state.properties.find(p=>p.id==="A0302")!.availability = "SOLD";
  expect(()=>run({type:"reconcile",id,confirmed:true},"finance","staff-finance",after)).toThrow("409");
  run({type:"reconcile",id,confirmed:false},"finance","staff-finance",after);
  expect(state.properties.find(p=>p.id==="A0302")?.availability).toBe("SOLD");
});

it("quá hạn đúng mốc, ghi chú riêng, chuyển cấp một lần, mở lại giữ vết", () => {
  const id = "ticket-1", due = state.tickets[0].createdAt + 86400000;
  const command = {type:"triage", action:"escalate", id, revision:"1", key:"late", reason:"Tra tổ bảo trì"} as const;
  expect(()=>run(command,"buyer")).toThrow(/403/);
  expect(()=>run(command,"support",undefined,due-1)).toThrow(/409/);
  expect(()=>run({...command,reason:" "},"support",undefined,due)).toThrow(/422/);
  run(command,"support",undefined,due);
  run(command,"support",undefined,due);
  expect(state.ticketNotes?.[id]).toHaveLength(1);
  expect(state.tickets[0]).toMatchObject({status:"Chuyển cấp",assignee:"staff-manager",revision:"2"});
  expect(JSON.stringify(state.tickets)).not.toContain(command.reason);
  expect(()=>run({...command,key:"other"},"support",undefined,due)).toThrow(/409/);
  expect(()=>run({...command,revision:"2",key:"other"},"support",undefined,due)).toThrow(/409/);
  expect(()=>run({type:"ticket-message",id,revision:"1",text:"Cũ"})).toThrow(/409/);
  const values = {id, title:"Bàn giao", status:"Đã giải quyết", revision:"2", assignee:"staff-manager"};
  run({type:"save",entity:"tickets",values},"manager",undefined,due+1);
  run({type:"save",entity:"tickets",values:{...values,revision:"3",status:"Mở lại"}},"buyer",undefined,due+2);
  expect(state.tickets[0]).toMatchObject({revision:"4",status:"Mở lại",slaAt:due+2+86400000});
  expect(state.ticketNotes?.[id]).toHaveLength(1);
  expect(state.tickets[0].escalatedAt).toBeUndefined();
});

it("phục hồi nội dung thành bản mới, giữ tổ chức, từ chối bản cũ và vai không được phép",()=>{
  const old = state.cms.headline;
  run({type:"cms",values:{headline:"Căn hộ bên sông",company:"Văn phòng A"},revision:1},"admin");
  const restore = {type:"cms-restore",version:1,key:"r",revision:2} as const;
  expect(()=>run(restore,"sales")).toThrow();
  expect(()=>run({...restore,version:8},"admin")).toThrow(/422/);
  expect(()=>run({type:"cms",values:{headline:"Cũ"},revision:1},"admin")).toThrow(/409/);
  run(restore,"admin");
  run(restore,"admin");
  expect(state.cmsHistory).toHaveLength(3);
  expect(state.cms).toMatchObject({company:"Văn phòng A",headline:old});
  expect(state.cmsHistory?.[1].content.headline).toBe("Căn hộ bên sông");
});

it("khóa mọi đường sửa khi chờ duyệt và bắt duyệt lại bản thay thế",()=>{
  const reservation = hold();
  pay(reservation);
  expect(()=>run({type:"contract",action:"draft",id:reservation},"manager")).toThrow(/403/);
  const id = run({type:"contract",action:"draft",id:reservation},"legal");
  const save = {type:"save",entity:"contracts",values:{id,version:"1",checklist:"Căn, Hồ sơ, Hồ sơ"}} as const;
  run(save,"legal");
  expect(state.contracts[0].checklist).toEqual(["Căn","Hồ sơ"]);
  expect(()=>run(save,"legal")).toThrow(/409/);
  const review = {type:"contract",action:"review",version:2,id} as const;
  expect(()=>run(review,"legal","staff-legal-2")).toThrow(/403/);
  run(review,"legal");
  const change = {type:"contract",action:"comment",version:2,id,text:"Đổi bản"} as const;
  expect(()=>run(change,"legal")).toThrow(/409/);
  expect(()=>run({type:"request",kind:"contract",id,value:"2",reason:"Trùng"},"legal")).toThrow(/422/);
  const decision = {type:"approve",id:state.approvals[0].id,approve:true,reason:"Đã kiểm"} as const;
  expect(()=>run(decision,"legal")).toThrow(/tự phê duyệt/);
  run(decision,"legal","staff-legal-2");
  expect(()=>run(change,"legal")).toThrow(/409/);
  run({...change,action:"revise"},"legal",undefined,now+100);
  expect(state.contracts[0].approvedVersion).toBeUndefined();
  expect(state.contracts[0].versions?.at(-1)).toMatchObject({status:"Chờ ký",version:2});
  expect(()=>run({...review,action:"sign"},"legal")).toThrow(/409/);
  expect(()=>run({...review,action:"sign",version:3},"legal")).toThrow(/chưa được/);
  run({...review,version:3},"legal",undefined,now+200);
  run({...decision,id:state.approvals[0].id},"legal","staff-legal-2",now+300);
  run({...review,action:"sign",version:3},"legal",undefined,now+400);
  expect(state.contracts[0].status).toBe("Đã ký demo");
});

it("chỉ gộp hai lead vẫn còn trong phạm vi và khớp bản xem trước",()=>{
  const [a,b]=state.leads;
  a.assignee=b.assignee="staff-sales";
  const cmd={type:"merge" as const,sourceId:a.id,targetId:b.id,expectedPair:JSON.stringify([a,b])};
  const visits=structuredClone(state.appointments);
  b.assignee="staff-sales-2";
  expect(()=>run(cmd,"sales")).toThrow("phạm vi");
  b.assignee=a.assignee;
  const initial=b.status;
  b.status="Đã hợp nhất";
  expect(()=>run(cmd,"sales")).toThrow("409");
  b.status=initial;
  b.notes+="*";
  expect(()=>run(cmd,"sales")).toThrow("409");
  b.notes=b.notes.slice(0,-1);
  run(cmd,"sales");
  expect(state.appointments).toEqual(visits);
  expect(()=>run(cmd,"sales")).toThrow();
});
it("không khóa hoặc hạ vai trò admin cuối và không chuyển lịch vượt nhóm",()=>{
  const e=state.employees.find(e=>e.role==="admin")!;
  for(const [active,role] of [["false","admin"],["true","sales"]])
    expect(()=>run({type:"save",entity:"employees",values:{id:e.id,name:e.name,team:e.team,role,active}},"admin")).toThrow("cuối cùng");
  expect(()=>run({type:"transfer",from:"staff-sales",to:"staff-finance"},"leader")).toThrow("403");
});
it("không đối soát tiền thừa, mã bị trùng hay thiếu số báo",()=>{
  run({type:"reset",sample:"difference",confirmed:true},"admin");
  const p=state.payments[0], cmd={type:"reconcile" as const,id:p.id,confirmed:true};
  p.reportedAmount=p.amount+1;
  expect(()=>run(cmd,"finance")).toThrow("409");
  delete p.reportedAmount;
  expect(()=>run(cmd,"finance")).toThrow("409");
  p.reportedAmount=p.amount;
  state.payments.push({...p,id:"duplicate"});
  expect(()=>run(cmd,"finance")).toThrow("Trùng");
  state.payments.pop();
  run(cmd,"finance");
  expect(()=>run(cmd,"finance")).toThrow();
});
it("tổ chức thử không thay đổi giao dịch và yêu cầu hỗ trợ của tổ chức chính",()=>{
  run({type:"reset",sample:"difference",confirmed:true},"admin");
  run({type:"support-access",action:"request",reason:"Kiểm tra giao diện"},"platform");
  const before=structuredClone(state);
  const pause={type:"lab-service" as const,workspace:"sandbox-02" as const,paused:true,revision:0};
  expect(()=>run(pause,"admin")).toThrow("403");
  run(pause,"platform");
  expect(()=>run(pause,"platform")).toThrow("409");
  expect(state.technical).toEqual(before.technical);
  expect(state.payments).toEqual(before.payments);
  expect(state.labWorkspace?.paused).toBe(true);
  expect(()=>run({type:"reconcile",id:state.payments[0].id,confirmed:true},"platform")).toThrow("403");
});

it("vô hiệu phiên cũ khi khóa, đổi quyền hoặc dùng sai mã nhân viên", () => {
  const staff = state.employees.find(e => e.id === "staff-platform")!;
  const action = {type:"lab-service", workspace:"sandbox-02", paused:true, revision:0} as const;
  staff.active = false;
  expect(() => run(action, "platform")).toThrow("403");
  staff.active = true;
  staff.role = "sales";
  expect(() => run(action, "platform")).toThrow("403");
  expect(() => run(action, "platform", "unknown")).toThrow("403");
  expect(state.labWorkspace).toBeUndefined();
});
