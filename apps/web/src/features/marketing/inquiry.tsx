"use client";
import { useState } from "react";
import { useDemo } from "@/services/store";
import { Action, Button, Field } from "@/components/ui";
export function Inquiry({ propertyId }: { propertyId: string }) {
  const run = useDemo((s) => s.run);
  const [name, setName] = useState(""),
    [email, setEmail] = useState(""),
    [message, setMessage] = useState(""),
    [sent, setSent] = useState(false);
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
          <p>Tư vấn căn {propertyId} · Chỉ dùng dữ liệu giả lập.</p>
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
              await run({
                type: "inquiry",
                name: name.trim(),
                email: email.trim(),
                message: `[${propertyId}] ${message.trim()}`,
                propertyId,
              });
              setSent(true);
            }}
          />
        </>
      )}
    </div>
  );
}
