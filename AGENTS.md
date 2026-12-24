# ARVESSA — Engineering & Agent Operating Guide

**Brand:** ARVESSA — *Architecture · Vision · Experience*  
**Repository:** `https://github.com/Shuuma4869/Arvessa-real-estate-platform.git`  
**Live Production:** `https://arvessa-platform.vercel.app/`

## 1. Branching & Release Governance

- **Active Development Branch:** `nguyen-trong-tuan/frontend-demo` (all upgrades, fixes, and features land here first).
- **Production Branch:** `main` (auto-deploys to Vercel on push; updated exclusively by clean merge from `nguyen-trong-tuan/frontend-demo`).
- **GitHub Visibility Rule:** Only `main` and `nguyen-trong-tuan/frontend-demo` exist on `origin`. Do not push temporary or legacy branches (`design/*`, `frontend-v4*`, `frontend-v5*`).
- **Asset Protection:** Never commit `.agent-work/`, raw reference images/videos, secrets, `.env`, or large `.blend` source files (`assets/spatial-sources/`).

## 2. Project Structure

- `apps/web/` — Unified Next.js 16 + React 19 + TypeScript 6 application (Public Showcase, Spatial 3D Showroom, Buyer Portal, 14-module Secure CRM, 8-module Management Console).
- `brand/` & `design/` — Brand identity system (`Architectural Aperture`), SVG marks, and spatial pipeline scripts.
- `docs/` — Clean canonical enterprise documentation suite (`README.md`, `01`–`05`).
- `.agents/skills/` — 23 curated project skills for UI, Spatial 3D, Blender, Business Rules, and Enterprise Architecture.

## 3. Skill Routing (`.agents/skills/`)

Load only the 1–2 skills relevant to the current task:

| Area | Skill |
|---|---|
| Business rules, legal gates, maker-checker, ledger invariants | `arvessa-business-rules` |
| Service adapters, API contracts, Vitest/state architecture | `enterprise-frontend-architecture` |
| Task flow, states, density, tables, accessibility | `ui-ux-pro-max` |
| Visual hierarchy, composition, Vietnamese microcopy | `design-taste-frontend` |
| React/Next.js implementation, WCAG 2.1 AA, responsive polish | `frontend-ui-engineering` |
| Three.js lighting, HDR/PMREM, shadows, dusk balance | `threejs-lighting` |
| Three.js PBR, transparency, glass, color space, UV | `threejs-materials` |
| Three.js camera, raycasting, controls, transitions | `threejs-interaction` |
| Three.js frame pacing, disposal, LOD, memory | `threejs-performance` |
| Three.js / WebGL verification across GPUs & fallback | `threejs-testing` |
| Blender source modeling/baking/QA (offline only, disabled autoexec) | `blender-core` + specialist `blender-*` |

## 4. Standard Verification Commands

Run from `D:\ARVESSA` (PowerShell 5.1; use `;` instead of `&&`):

```powershell
npm run typecheck
npm run lint
npm test
npm run build
```

For Playwright E2E against a production server (start server in a separate terminal first; never build over a live `.next` directory):

```powershell
$env:ARVESSA_TEST_PORT = '3050'
npm run test:e2e
Remove-Item Env:ARVESSA_TEST_PORT
```

## 5. Non-Negotiable Quality Standards

- Preserve zero regressions across all existing unit and E2E tests.
- Keep default seed (`createSeed()`) counts compatible with existing automated tests; expose full operational datasets via the `live-ops` rehearsal preset.
- Keep simulation honesty visible (`Dữ liệu mô phỏng vận hành`) — never claim real bank transfers, real e-signatures, or server-side security until the backend phase is deployed.
- Keep `main` and `nguyen-trong-tuan/frontend-demo` cleanly synchronized and verified on Vercel before declaring work complete.
