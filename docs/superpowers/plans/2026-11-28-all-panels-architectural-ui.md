# All-panel architectural UX/UI implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Apply the owner-approved neutral architectural UI consistently to the current public website, every existing admin/staff panel and shared web-wrapper sources, preserving the existing project experience and all working behavior.

**Architecture:** One repository, route-based app ownership and shared versioned design package. Extend `packages/customer-design-system` into an opt-in shared web style foundation; adapt each existing application at its owning source. Existing PHP/MySQL, Firebase, staff role routing, database isolation and wrapper entry points remain.

**Tech Stack:** Existing React/Vite/TypeScript, Motion, self-hosted Inter/Manrope/Vazirmatn, PHP/MySQL/Firebase contracts unchanged.

**Spec:** Latest owner instructions in current chat; recovered design `docs/superpowers/specs/2026-11-28-recovered-android-design-requirements.md`; recovered app structure `docs/architecture/2026-11-28-recovered-enterprise-structure.md`.

## Global constraints

- Exact core palette: `#FFFFFF #F6F8FA #171A1F #545454 #298FCE #19A64F`; neutral surfaces dominate, blue primary actions, sparse green positive states. Preserve semantic destructive/error/warning indicators where necessary.
- Preserve the CURRENT project section, expanding project cards, project carousel and project explorers. Do not introduce the proposed cinematic carousel or replace those modules.
- Apply format/UX/UI to every existing panel: Admin, CEO, Management, Sales Leader, Sales, Call Center, Finance, Marketing, Engineering, unified dashboard and their web-based wrappers. Inventory customer UI honestly; a missing application is not a verified panel.
- Retain split-rail navigation, permissions and working forms/tables; the new owner palette supersedes old UI Variant 1 colors. No navigation emojis, sign-in logo entrance, unrelated gradients, glow or decorative animations.
- Keep EN/Dari, RTL, reduced motion, keyboard focus, loading/empty/error states and responsive layouts. Do not remove functional actions to simplify visuals.
- V2 only; no V1, database operations, private configuration reads, commits, pushes or deployment. Preserve concurrent untracked customer Android work and current branch.
- No fictional preview data enters production. Missing production APIs fail honestly. This UI pass does not authorize inventing financial rules, real billing or fake authentication.
- Latest owner addition: use GSAP and Motion for scoped, reduced-motion-aware web/WebView transitions and Swiper for appropriate touch galleries/navigation. Keep ordinary page/table scrolling native, preserve current project carousel implementation, and use native Compose equivalents for customer Android rather than JavaScript libraries in Kotlin.

## Review focus

1. Existing project interactions retain their original components, routes and data behavior.
2. Every staff role resolves its correct workspace after shared visual changes.
3. Inline component colors do not defeat the shared palette or unreadable primary button labels.
4. Mobile drawers/forms/tables and RTL layouts do not overflow or hide primary actions.
5. Generated web bundles and wrapper sources receive changes through builds rather than manual edits to minified output; native/device claims require actual evidence.

## Task 1: Shared design foundation (parent)

Files: `packages/customer-design-system/`, `shared/alabaster-dashboard.css` if necessary, run ledger.

- [ ] Add scoped shared CSS/fonts to the private versioned package and expose stable tokens/classes. Use normal-size dark ink on exact blue primary backgrounds for contrast.
- [ ] Preserve semantic error/warning appearance and existing app-specific layout contracts.
- [ ] Validate CSS/package imports through real application builds, not tests that only duplicate token constants.

## Task 2: Public website integration (website worker)

Ownership: `src/` and `src/i18n/` excluding project/explorer/carousel implementation modules, public font assets only if needed, focused public UI/browser tests.

- [ ] Inspect existing public routes and nearest UI. Apply approved architectural typography/surfaces/buttons, header/hero/search, property discovery/detail/inquiry styling; preserve existing functional widgets and sections.
- [ ] Keep existing project rendering and explorer modules unchanged. No new cinematic carousel. Search must continue to navigate/apply real filters.
- [ ] Reuse current API/i18n/form contracts. Add only missing UI controls/states necessary for consistent usable screens.
- [ ] Run public type checks and focused behavioral checks; report missing customer workspace separately, without fake success or mock production auth.

## Task 3: Every staff panel (staff worker)

Ownership: `apps/staff/src/` and staff-local style/tests. No shared package/alabaster edits or generated wrapper bundles.

- [ ] Apply shared palette/fonts to common shell, login, mobile navigation, forms, data tables, drawers, badges and role-specific workspaces.
- [ ] Cover CEO, Management/HR, Sales Leader, Sales, Call Center, Finance, Marketing/Editor/Videographer, Engineering/Architect/Graphic/3D and unified dashboard.
- [ ] Preserve role/branch authorization, API calls, offline state, notifications and all existing navigation/actions.
- [ ] Use focused behavioral regression tests for new interactions; reversible styling does not need implementation-mirroring tests. Run staff type/domain checks.

## Task 4: Admin web/Electron and wrapper inventory (admin worker)

Ownership: `admin-panel/src/` and admin-local UI tests, read-only wrapper build inventory.

- [ ] Apply shared foundation to Admin layout/login/all pages, tables, filters, editors, approval/detail forms and dialogs while retaining React18 isolation.
- [ ] Preserve authentication, APIs, upload behavior and Electron sandbox/bridge.
- [ ] Identify exact sales Android/iOS, sales desktop and call-center desktop build/sync sources. Do not edit generated assets or native customer Android.
- [ ] Run admin type/build checks and return wrapper commands/coverage.

## Task 5: Integration and verification (parent)

- [ ] Run root lint/tests, staff domain tests and affected admin/staff/public builds sequentially where outputs overlap.
- [ ] Start isolated local UI servers. Use fictional fixture data only for browser QA, with preview explicitly enabled only in local QA. Verify every existing panel login and representative role/page controls across desktop/mobile/RTL.
- [ ] Verify project component paths/checksums untouched and existing project navigation remains intact.
- [ ] Obtain fresh independent review of exact changed files; fix verified defects and run appropriate regression checks.
- [ ] Update dashboard-by-dashboard tracker with current evidence, without treating historical checkmarks as fresh proof. Record wrapper/native/backend/hosting limits honestly.

## Handoff

## Owner scope extension: customer platform backend and release preparation

The owner explicitly requested the complete backend and PHP endpoints, Android Studio build instructions, and manual cPanel/MySQL deployment instructions. This supersedes the earlier UI-only restriction above. Existing staff/public APIs remain owned by their existing applications; add the missing versioned customer service and real clients without replacing current working workflows.

- [ ] Implement customer Firebase bearer authentication, profiles, Individual/Company accounts, owned listings and draft/review lifecycle, agency applications and private evidence uploads, favorites, inquiries/replies, notifications and preferences. Authorize ownership on the server. Accounts remain free. Keep the unspecified Individual listing cap configurable and explicitly documented.
- [ ] Add MySQL schema and fictional fixture integration tests. Keep customer credentials, uploads and sessions outside the web root. Preserve V2 data and all V1 boundaries.
- [ ] Integrate a customer web application at `/customer/` using the approved design package and existing website catalog. Preserve actual error and loading states; do not ship simulated authentication or success responses.
- [ ] Integrate native Android against the agreed contract only after its concurrent owner freezes its files; preserve all 24 screens and native transitions. Record external ownership conflicts rather than overwriting active IDE work.
- [ ] Supply endpoint contract, configuration examples, incremental SQL/import order, Android Studio debug/release signing steps, and manual cPanel deployment/verification/rollback steps. Prepare a fresh staging package, with SQL and private templates outside upload contents.
- [ ] Run backend authorization/lifecycle regressions, all affected web checks/builds, browser screens and Android checks available in this environment. Capture screenshots and report unavailable hosted/device evidence explicitly.
- [ ] Inspect the complete staged diff for secrets/private data; commit and push authorized source and evidence to the configured remote. Only shut down after the requested goal and verification succeed. Do not merge or deploy to V1/main domain.

Implementation choices: keep existing PHP/MySQL and Firebase; add a private customer service behind `/customer-api/v1`. Reuse verified Firebase signature validation, never trust client owner IDs, and keep staff moderation behind existing staff authentication. Free accounts do not silently become unlimited Individual publishing. No billing integration is needed now.

Report source changes, covered panels, actual build/tests/browser evidence, current project preservation and remaining uncertainty. No full backend, native installation or deployment success may be inferred from this UI integration.
