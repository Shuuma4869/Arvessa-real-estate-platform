"use client";
import { useState, useMemo } from "react";
import { money } from "@/domain/format";
import { buildInstallmentSchedule } from "@/domain/receivables";

export function PropertyValuationCard({
  propertyId,
  price,
  depositAmount,
}: {
  propertyId: string;
  price: number;
  depositAmount: number;
}) {
  const [downPercent, setDownPercent] = useState(30);
  const [years, setYears] = useState(20);
  const [annualRate, setAnnualRate] = useState(7.5);

  const downPayment = Math.round((price * downPercent) / 100);
  const principal = Math.max(0, price - downPayment);
  const monthlyRate = annualRate / 100 / 12;
  const months = years * 12;
  const monthlyPayment =
    monthlyRate > 0 && months > 0
      ? Math.round(
          (principal * (monthlyRate * Math.pow(1 + monthlyRate, months))) /
            (Math.pow(1 + monthlyRate, months) - 1),
        )
      : Math.round(principal / Math.max(1, months));

  const schedule = useMemo(
    () => buildInstallmentSchedule(propertyId, price, depositAmount),
    [propertyId, price, depositAmount],
  );

  return (
    <section className="valuation-card" aria-label="Bảng dự toán tài chính và lịch thanh toán minh họa">
      <div className="valuation-header">
        <div>
          <p className="eyebrow">VALUATION & PAYMENT SCHEDULE</p>
          <h2>Dự toán vay & tiến độ 4 đợt</h2>
        </div>
        <span className="valuation-badge">Minh họa · VND nguyên</span>
      </div>

      <div className="valuation-grid">
        <div className="valuation-panel">
          <h3>Ước tính khoản vay tham khảo</h3>
          <div className="valuation-controls">
            <label>
              <span>Trả trước ({downPercent}%)</span>
              <input
                type="range"
                min={20}
                max={70}
                step={5}
                value={downPercent}
                onChange={(e) => setDownPercent(Number(e.target.value))}
              />
            </label>
            <div className="valuation-row">
              <label>
                <span>Thời hạn (năm)</span>
                <select value={years} onChange={(e) => setYears(Number(e.target.value))}>
                  {[10, 15, 20, 25].map((y) => (
                    <option key={y} value={y}>{y} năm</option>
                  ))}
                </select>
              </label>
              <label>
                <span>Lãi suất tham khảo (%/năm)</span>
                <select value={annualRate} onChange={(e) => setAnnualRate(Number(e.target.value))}>
                  {[6.5, 7.5, 8.5, 9.5, 10.5].map((r) => (
                    <option key={r} value={r}>{r.toFixed(1)}%</option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="valuation-summary">
            <div>
              <small>Vốn tự có dự kiến</small>
              <strong>{money(downPayment)}</strong>
            </div>
            <div>
              <small>Khoản vay dự kiến</small>
              <strong>{money(principal)}</strong>
            </div>
            <div className="valuation-highlight">
              <small>Ước tính trả góp / tháng</small>
              <strong>{money(monthlyPayment)}</strong>
            </div>
          </div>
        </div>

        <div className="valuation-panel">
          <h3>Lịch thanh toán dự kiến {depositAmount>0?"· cấn trừ cọc một lần":"· chưa mở cọc"}</h3>
          <div className="installment-list">
            {schedule.map((item) => {
              const netAmount = Math.max(0, item.plannedAmount - item.allocatedAmount);
              return (
                <div key={item.id} className="installment-item">
                  <div>
                    <strong>{item.label}</strong>
                    <small>{item.percent}% giá trị · Dự kiến {item.dueDate}</small>
                  </div>
                  <div className="installment-amount">
                    <strong>{money(netAmount)}</strong>
                    {item.allocatedAmount > 0 && (
                      <small>
                        Tổng đợt {money(item.plannedAmount)} · Giả định cấn trừ cọc {money(item.allocatedAmount)}
                      </small>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <p className="fine-print">
        Số liệu ước tính phục vụ minh họa hành trình tài chính. Lãi suất, ân hạn nợ gốc và biểu phí thực tế phụ thuộc vào thỏa thuận tín dụng và hợp đồng chính thức.
      </p>
    </section>
  );
}
