# Unslop Fixes Implementation Plan

> **For agentic workers:** Execute the approved fixes with separate file ownership, then integrate and independently review the final candidate.

**Goal:** Correct every actionable finding in the November 30 Unslop audit across the public website, Website Admin, customer portal, and staff web workspaces.

**Architecture:** Preserve existing React applications, API contracts, authorization and branding. Derive displays from recorded data; use explicit unavailable states when historical measurements do not exist. Repair the Admin calendar with scoped CSS rather than introducing a new CSS framework.

**Tech stack:** Existing Vite, React 18/19, TypeScript, i18next, PHP/MySQL contracts and Firebase clients. No new dependencies or schema changes planned.

**Spec:** `releases/manual-production-dashboard-completion-20261129T090623Z/live-panel-qa/live-full-panel-retest/design-audit/UNSLOP-DESIGN-AUDIT-20261130.md`

## Global constraints

- Owner explicitly authorized implementation without further permission prompts.
- Preserve neutral surfaces, logo blue actions, restrained semantic green, existing fonts, English/Dari support and split-rail dashboards.
- Keep production data and hosting unchanged. Test locally using fictional records and intercepted requests.
- Preserve unrelated changes in `customer-android/app/build.gradle.kts`, `customer-android/app/src/debug/` and `docs/previews/gallery-studio/`.
- No unsupported business claims, synthetic production trends, fabricated advisors or cinematic project carousel.
- Scope is the audited web clients. Native app execution and hosted verification require their actual environments and are reported separately.

## Review focus

1. Zero totals, unknown inquiry sources and failed requests must not imply success or attribution.
2. Historical stock counts must not be reconstructed from current status snapshots.
3. Empty catalogs, API failure and active-filter mismatch need distinct guidance.
4. Long mixed-script contact details and translated controls must remain usable at 375px and in RTL.
5. Calendar dates, navigation and multiple same-day events must remain reachable with keyboard and narrow layouts.

## Task 1: Public content and task access

**Files:** `src/pages/{AboutPage,AgentsPage,PropertiesPage}.tsx`, public About/Contact/directory components, locale JSON, public styles and behavioral tests as needed.

- [x] Replace fabricated advisor fallbacks with honest loading/error/empty states; display supported identity information only.
- [x] Replace unsupported hardcoded business totals with factual nonnumeric content.
- [x] Complete interface-owned Dari translations, isolate mixed-direction contacts and remove Arabic tracking.
- [x] Distinguish catalog emptiness from filter mismatch; reduce redundant purpose controls.
- [x] Provide a direct Contact form anchor and prevent the mobile chat control from covering search controls.
- [x] Verify empty/error/populated public states and representative English/Dari layouts.

## Task 2: Staff data and hierarchy

**Files:** `apps/staff/src/components/{MarketingWorkspace,EngineeringWorkspace,FinanceWorkspace,DepartmentRosterStrip}.tsx`, staff shell/styles/locales and staff tests.

- [x] Test unavailable history and actual dated transaction series before changing metric behavior.
- [x] Remove preset stage-history graphics; label unavailable history. Use recorded transactions only where their dates support the chart.
- [x] Collapse verbose CEO roster details by default and prioritize Assign task on Team Tasks.
- [x] Reduce repeated navigation tags and implementation terminology; improve small label readability.
- [x] Verify all twelve role layouts with fictional records; keep branch/role authorization unchanged.

## Task 3: Admin and customer clarity

**Files:** `admin-panel/src/components/ui/FullscreenCalendar.tsx`, Admin CSS and Overview; `apps/customer/src/{account,listings,session,i18n,ui}.tsx/ts` as applicable; regression tests.

- [x] Repair calendar grid using scoped styles, localized labels, responsive controls and accessible event overflow.
- [x] Calculate inquiry attribution from recognized source records with an explicit denominator; show unavailable state when needed.
- [x] Explain customer verification and company approval separately.
- [x] Distinguish profile/preferences save actions, success feedback, Received/Sent inquiries and current versus saved language.
- [x] Apply an intentional locale numeral policy to touched views.
- [x] Run relevant typechecks/tests and local browser checks.

## Task 4: Integration and verification

**Files:** `scripts/qa/unslop-browser.mjs`, `.workflow/runs/unslop-fixes-20261130/`, completion report.

- [x] Run existing Vitest, customer API and Node workflow regression suites.
- [x] Build public, Website Admin, customer and staff production clients.
- [x] Exercise actual built clients against isolated browser fixtures, covering desktop/mobile, English/Dari, empty/error/populated data and critical actions.
- [x] Have a fresh reviewer independently inspect the exact candidate; repair and retest material defects.
- [x] Record file hashes, test outcomes, screenshots, coverage gaps and deployment status. Do not equate local fixture checks with hosted or native readiness.

No commit, push or deployment is part of this implementation request. Deliver reviewable local changes and verification evidence.
