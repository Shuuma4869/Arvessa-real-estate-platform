import type { Contract } from "@/domain/types";

export function ContractChanges({ contract }: { contract:Contract }) {
  const previous = contract.versions?.at(-1);
  const fields = [
    ["Hạn xử lý", previous?.dueDate, contract.dueDate],
    ["Hồ sơ", previous?.checklist.join(", "), contract.checklist.join(", ")],
    ["Nhận xét", previous?.comment, contract.comment],
    ["Tệp demo", previous?.attachment, contract.attachment],
  ];
  return <section aria-label="Đối chiếu hồ sơ" style={{overflowWrap:"anywhere"}}>
    <h3>Đối chiếu hồ sơ</h3>
    <div style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:12}}>
      <strong>{previous ? "Bản "+previous.version : "Chưa có bản trước"}</strong>
      <strong>Bản {contract.version}</strong>
      {fields.map(([label, before, after])=>
        <div key={label} style={{gridColumn:"1 / -1",borderTop:"1px solid currentColor",paddingTop:8}}>
          <small>{label}{(before || "") !== (after || "") && " · Đã đổi"}</small>
          <div style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:12}}>
            <span>{before || "—"}</span>
            <span>{after || "—"}</span>
          </div>
        </div>)}
    </div>
  </section>;
}
