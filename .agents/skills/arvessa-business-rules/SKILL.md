---
name: arvessa-business-rules
description: Enterprise business rules, legal compliance gates, maker-checker governance, financial invariants, and post-sale lifecycle rules for ARVESSA real estate platform. Use when adding, reviewing, or modifying domain logic, mock engine commands, approval workflows, payment reconciliation, contracts, receivables, commissions, handover/warranty, or privacy/PDPL controls.
---

# ARVESSA · Enterprise Business Rules & Compliance Governance

Synthesized from the ARVESSA Enterprise Analysis & Design Dossier (`Policy_Handbook.md`, `State_Transitions.csv`, `Architecture_ADR.md`, and QA Findings `Q-01`–`Q-10`).

## Non-Negotiable Domain Invariants

### 1. Inventory & Hold Atomicity (`INV` / `SAL`)
- **Single Active Hold:** At most one active reservation (`HOLD_REQUESTED`, `TEMPORARILY_HELD`, `EXTENSION_REQUESTED`, `PAYMENT_PENDING`, `PAYMENT_FAILED`, `PAYMENT_VERIFICATION`, `DEPOSIT_CONFIRMED`, `CONTRACT_PENDING`, `CONTRACT_COMPLETED`) per `propertyId` at any time.
- **Half-Open Validity Interval:** Hold validity is strictly `[start, expiresAt)`. At `now >= expiresAt`, extension requests must be rejected and the hold expires once.
- **Bounded Extension:** Maximum **1 extension** requested strictly *before* expiration with an explicit reason; never auto-extend or extend when a payment is under verification.
- **Zero Disguised Deposits:** Temporary holds never collect money directly. Deposit collection requires legal eligibility verification + price snapshot acceptance + valid agreement.
- **Unit Protection Under Dispute/Late Money:** If money arrives after hold expiry, route it to reconciliation exception handling (`PAYMENT_VERIFICATION` / late-arrival queue) — never re-allocate a unit already held or reserved by another buyer.

### 2. Maker-Checker Independence & RBAC (`APR`)
- **Deny-by-Default:** Reject any command lacking explicit role, actor identity, and scope authorization (`403`).
- **Creator !== Approver:** Compare immutable actor **IDs** (`requestedById !== actor.id`), never just role names. Test with two distinct users sharing the same role (e.g., `staff-finance` vs `staff-finance-2`, `staff-legal` vs `staff-legal-2`).
- **Separation of Duties:**
  - `extension`: requested by Buyer/Sales → approved by `leader` (or `manager`).
  - `refund` & `adjustment` / ledger reversal: approved exclusively by an independent `finance` actor.
  - `contract` approval: approved exclusively by an independent `legal` actor (binding to an immutable contract `version`; any edit creates a new draft version and invalidates prior approval).
  - `admin` and `platform` are **strictly excluded** from approving financial disbursements, refunds, adjustments, or legal contracts.
  - `platform` operates tenant/sandbox service lifecycle and time-boxed support access only; never reads customer/deal/payment records by default.
- **Re-Validate Actor State:** Re-check active employee status and role before executing idempotency replay keys or mutations.

### 3. Shared Payment Balance Pool & Immutable Ledger (`DEP` / `PAY` / `REF` / `DUE`)
- **Exact Integer VND:** Every monetary amount must satisfy `Number.isSafeInteger(amount) && amount >= 0` (or `>= 1` for positive credits/debits). Use half-up rounding to the exact đồng once per calculation step; never allow negative balances or fractional VND.
- **Shared Pool Invariant (QA `Q-04`):** A single confirmed payment funds both installment allocations and refunds from **one shared balance pool**:
  `allocatedTotal + pendingOrSettledRefundTotal <= confirmedAmount`
  Any allocation or refund exceeding remaining pool balance by even **1 đồng** must fail with `422`.
- **Immutable Append-Only Ledger:** Never mutate or delete a confirmed payment or ledger entry. Corrections require a linked `REVERSAL` entry referencing the original `referenceId`, a mandatory reason, and independent Finance approval.
- **Refund Lifecycle Separation:** `REFUND_REQUESTED` → `REFUND_APPROVED` (holds unit & locks contract, does NOT release inventory!) → `REFUNDED` (settled only upon explicit confirmation; releases inventory only when balance reaches 0 and no other active reservation holds the unit). Failed refunds preserve balance and require a new request.

### 4. Receivables Installment Schedule & Deposit Offset (`DUE`)
- **Standard 4-Milestone Schedule:** `30% / 40% / 25% / 5%` of exact unit price. Milestone 4 absorbs any integer rounding remainder so `sum(plannedAmount) === unitPrice` exactly.
- **One-Time Deposit Offset:** Confirmed deposit applies once to Milestone 1 (`allocatedAmount`). Total remaining receivable equals `unitPrice - depositAllocated`.
- **Overdue Detection:** A milestone is `OVERDUE` when `dueDate < effectiveNow` and `allocatedAmount < plannedAmount`. Do not auto-apply penalty interest.

### 5. Commission Accrual & Split (`COM`)
- **Accrual Gate:** Commission pool (`rateBps`, default `100` bps = `1%` of eligible contract base price) moves to `ACCRUED` **only** when the contract is signed/effective **AND** deposit payment is confirmed.
- **60/40 Split Rule:** Primary sales consultant receives `60%`, team leader receives `40%`, with any integer rounding remainder assigned to the primary earner so `sum(splits) === totalPool`.
- **Approval vs Payout:** Separate `ACCRUED` → `APPROVED` (independent Finance) → `PAID` (payout reference recorded). Post-payout cancellation creates a linked `CLAWBACK` entry; never delete paid records.

### 6. Handover, Snag List & Warranty (`CS` / `DEL`)
- **Precondition:** Handover scheduling requires a signed/completed contract.
- **Snag Resolution:** Buyers and Support may log room-scoped snags (`LOW` / `MEDIUM` / `HIGH`). Support/Manager resolves snags with timestamps; completed delivery records `deliveredAt` and activates a 24-month warranty window.
- **Internal vs Public Notes:** Support internal triage notes (`ticketNotes`) must remain strictly separated from customer-visible replies (`ticket.messages`). Overdue SLA tickets escalate visibly to active managers.

### 7. Vietnam Legal Compliance Controls (Reference Baseline: Dec 2026)
- **Law 29/2023/QH15 Art. 23–25 (Off-Plan Developer Deposits):** Require complete project legal file (`seller`, `type`, `scope`, `revision`, `effective`, `source`, `reviewer`, `disclosure`, `eligibility`). Cap cumulative deposit at `floor(price / 20)` (`<= 5%`). Never generalize 5% to non-off-plan assets without legal config.
- **Law 48/2026/QH16 Art. 62–63 (Transitional Cutover):** Effective `2027-07-01T00:00:00+07:00`. At or after cutover, block new deposits on legacy files pending legal transition review.
- **PDPL 91/2025/QH15 Art. 9–10 (Personal Data Protection):** Never infer marketing consent from silence or legacy boolean fallbacks. Store explicit purpose, channel (`email`, `sms`, `analytics`), notice version, method, timestamp, and withdrawal state. Support a Data Subject Request (DSR) queue (`ACCESS`, `RECTIFY`, `RESTRICT`, `ERASURE`) with statutory retention exceptions (`RETAINED_BY_LAW`) when active contracts or accounting records exist.

## Pre-Commit Verification Checklist
- [ ] All monetary math uses safe integer VND with exact sum checks.
- [ ] Maker-checker checks compare actor `id` strings, not roles.
- [ ] State transitions validate against allowed edges and reject stale versions (`409`).
- [ ] Cross-organization requests fail closed (`403`).
- [ ] Audit log entries record actor, actorId, action, and recordId without leaking PII or raw credentials.
- [ ] Unit tests cover happy path, threshold boundary (±1 VND), stale version (`409`), unauthorized actor (`403`), and idempotency replay.
