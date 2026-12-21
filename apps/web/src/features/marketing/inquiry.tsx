"use client";
import { useState } from "react";
import { useDemo } from "@/services/store";
import { Action, Button, Field } from "@/components/ui";
export function Inquiry({ propertyId }: { propertyId?: string }) {
  const run = useDemo((s) => s.run);
  const [name, setName] = useState(""),
    [email, setEmail] = useState(""),
    [message, setMessage] = useState(""),
    [sent, setSent] = useState(false);
  const properties = useDemo((s) => s.data.properties);
  const [choice, setChoice] = useState("");
  const words = new Set(message.toUpperCase().split(/[^A-Z0-9]+/));
  const matches = properties.filter((p) => words.has(p.id));
  const selected =
    propertyId || choice || (matches.length === 1 ? matches[0].id : "");
  return (
    <div className="panel form-stack">
      {sent ? (
        <>
          <h2 role="status">Đã ghi nhận trong demo.</h2>
          <p>Yêu cầu đã xuất hiện ở module Khách hàng tiềm năng của CRM.</p>
          <Button className="secondary" onClick={() => setSent(false)}>
            Tạo yêu cầu khác
          </Button>
        </>
      ) : (
        <>
          <p>
            {selected
              ? "Tư vấn căn " + selected
              : "Chọn căn hoặc ghi một mã căn trong nội dung"}{" "}
            · Chỉ dùng dữ liệu giả lập.
          </p>
          {!propertyId && (
            <Field label="Căn cần tư vấn">
              <select
                value={choice}
                onChange={(e) => setChoice(e.target.value)}
              >
                <option value="">Theo mã trong nội dung</option>
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.id} · {p.name}
                  </option>
                ))}
              </select>
            </Field>
          )}
          <Field label="Tên demo">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Người dùng demo"
            />
          </Field>
          <Field label="Email demo">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="demo@example.test"
            />
          </Field>
          <Field label="Bạn muốn tìm hiểu điều gì?">
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </Field>
          <Action
            label="Lưu yêu cầu tư vấn demo"
            className=""
            action={async () => {
              if (
                !name.trim() ||
                !message.trim() ||
                !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
              )
                throw new Error(
                  "Vui lòng nhập tên, email hợp lệ và nội dung cần tư vấn.",
                );
              if (!selected)
                throw new Error("Chọn một căn cần tư vấn trước khi gửi.");
              await run({
                type: "inquiry",
                name: name.trim(),
                email: email.trim(),
                message: `[${selected}] ${message.trim()}`,
                propertyId: selected,
              });
              setSent(true);
            }}
          />
        </>
      )}
    </div>
  );
}
