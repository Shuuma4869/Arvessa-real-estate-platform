---
name: enterprise-frontend-architecture
description: Hexagonal frontend adapter architecture, typed command envelopes, HTTP/mock parity, Core Web Vitals budgets, and multi-workspace engineering rules for ARVESSA. Use when building or refactoring service adapters, Zustand store actions, API contracts, cross-workspace navigation, error handling, or backend-ready integration seams.
---

# ARVESSA · Enterprise Frontend Architecture

Design the frontend to operate as a faithful enterprise application today while preserving zero-rewrite migration paths to a real REST/OpenAPI backend and PostgreSQL database tomorrow.

## 1. Hexagonal Adapter Seam
- **UI & Components** never access `localStorage`, mutate domain entities directly, or construct fake success responses. They dispatch typed `Command` objects through the unified store (`useDemo().run(command)`).
- **Gateway Contract (`services/contracts/gateway.ts`):**
  - Every command travels inside a `CommandEnvelope<T>` carrying `organizationId`, `correlationId`, `idempotencyKey`, optional `expectedVersion`, `actor`, and `command`.
  - Define canonical `ApiErrorCode` mapping to HTTP semantics:
    - `FORBIDDEN` (`403`) — unauthorized role, wrong owner, cross-tenant, self-approval.
    - `NOT_FOUND` (`404`) — missing record or hidden outside actor scope.
    - `CONFLICT` (`409`) — stale version/revision, active hold collision, concurrent mutation.
    - `UNPROCESSABLE` (`422`) — business rule violation (cap exceeded, missing legal file, invalid VND amount).
    - `UNAVAILABLE` (`503`) — transient network/backend outage (retryable with same `idempotencyKey`).
- **Dual Adapter Parity:**
  - `MockGatewayAdapter`: wraps the local deterministic state engine (`executeCommand`) for demo/offline/preview environments.
  - `HttpGatewayAdapter`: maps every `Command` to its REST endpoint from `openapi.json`, sending `X-Organization-Id`, `X-Correlation-Id`, `Idempotency-Key`, and `If-Match` headers and throwing typed `ApiError`.
  - Select via environment config (`NEXT_PUBLIC_ARVESSA_API_MODE=http|mock`).

## 2. State & Clock Discipline
- **Single Source of Truth:** Public showcase, 3D Showroom, Buyer Portal, CRM, and Management Console share one `DemoState` schema (`version: 1` with additive optional migrations — never destroy existing buyer state on minor upgrades).
- **Controlled Clock:** Use `effectiveNow(data.demoClock)` instead of raw `Date.now()` in expiration, SLA, and legal cutover checks so simulations are deterministic and reproducible.
- **Role Switch Hygiene:** Switching roles invalidates private UI caches and re-evaluates permissions immediately while preserving shared business records.

## 3. UI Quality, Accessibility & Performance Budgets
- **Core Web Vitals Targets:** LCP ≤ 2.5 s (hero images use `fetchPriority="high"` and zero render-blocking overlays), CLS ≤ 0.1 (reserve aspect-ratio boxes for media and 3D canvases), INP-friendly interactions.
- **Tabular Numerals:** Apply `font-variant-numeric: tabular-nums` to all currency, area, counts, percentages, and timestamps.
- **Touch & Responsive Floor:** Minimum `44 × 44` CSS px interactive targets on mobile; zero horizontal overflow at `360px`, `390px`, `768px`, `1280px`, `1440px`.
- **WCAG 2.1 AA:** Contrast ≥ 4.5:1 (normal text) and ≥ 3:1 (large text & controls). Never rely solely on color to communicate inventory, payment, or SLA status — always pair with label text and/or icons.
- **WebGL & Fallback Safety:** Dispose Three.js geometries, materials, textures, and listeners on unmount. Always provide 2D list/plan fallback when WebGL context fails or is unavailable.
- **Honest Simulation Labeling:** Clearly mark operational data as simulated without cluttering headers with developer debug jargon.

## 4. Migration Checklist (Mock → Real Backend)
1. Swap `NEXT_PUBLIC_ARVESSA_API_MODE=http` and set `NEXT_PUBLIC_ARVESSA_API_URL`.
2. Replace `sessionStorage` demo role switcher with IdP-backed HttpOnly session cookies + MFA for privileged roles.
3. Enforce `organizationId`, RBAC, `FOR UPDATE` row locks, `clock_timestamp()`, unique idempotency keys, and immutable audit/ledger tables server-side in PostgreSQL.
4. Keep UI components, routes, and domain calculators unchanged.
