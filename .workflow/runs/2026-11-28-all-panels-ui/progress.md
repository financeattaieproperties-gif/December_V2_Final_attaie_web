# SDD ledger — plan: docs/superpowers/plans/2026-11-28-all-panels-architectural-ui.md

Owner handoff: apply current approved UI to all existing panels. Owner correction: preserve current project section/carousels/explorers; no proposed cinematic replacement. Latest palette and scope override historical dashboard color standard, while keeping split-rail structure.

Baseline: existing checkout currently on `feature/customer-android-production-prep-20261128`, parent base `1d0870f`; untracked previews/shared tokens/Android predate this implementation. Preserve all. No branch switch, reset or native Android edits.

## Preflight

| Task(s) | Shared file/interface | Finding and ruling |
|---|---|---|
| Foundation/public/staff/admin | Shared CSS import and six palette tokens | Parent owns package; workers consume only. No shared file overlap. |
| Website/project preservation | Existing `src/components/project`, project pages, expanding/cards/carousels | Excluded from redesign ownership; presentation inheritance may change typography but functions/modules remain. |
| Website/customer Android | Shared design intention | Native Android concurrently edited; exclude native source and report native parity separately. |
| Staff/Admin | Separate React19 vs React18 apps | Shared CSS/assets only; no cross-import React components. |
| Staff/wrappers | Generated web bundles | Worker changes source; parent builds/syncs sequentially after source freezes. |
| All UI/backend | API/auth/role state contracts | Preserve contracts; UI request does not justify unverified backend rewrites. |
| Foundation self | Scoped CSS vs defaults | Opt-in data attribute avoids changing previews/unrelated apps accidentally. |
| Public self | Style changes vs existing behavior | Keep API-driven content, translations, valid URLs and forms. |
| Staff self | Color changes vs permissions | No role/data changes; test role routes/domain regressions. |
| Admin self | Shared styles vs Electron React18 | Use CSS only, retain native bridge and auth. |

Ruling: reuse current suitable feature checkout — owner wants current codebase and concurrent Android work must remain; cost if wrong is visual work must later be moved to another branch.
Ruling: treat latest handoff as all-existing-panel UI integration — preserve backend workflows and report absent customer application rather than inventing a whole backend in a styling pass; cost if wrong is a later scoped customer feature phase.
Ruling: keep error/warning semantics while limiting decorative colors — destructive and validation states remain recognizable; cost if wrong is owner may request stricter monochrome semantics.

## Status

Latest owner authorization: after achieving the goal, test all screens/components, capture screenshots, prepare website deployment and Android app, rerun all tests, then commit/push all appropriate new/changed files to remote GitHub, and only then shut down the computer. Commits/push are now authorized, superseding prior no-commit restriction for this run. Native install/release/live backend evidence must remain explicit. Shutdown is conditional on completed verification and successful push; do not shut down with unresolved required blockers.

Known prerequisite: concurrent customer Android production-prep still reports unconfigured backend and active refactor/QA. Do not falsely equate web styling or a debug APK with complete functional release readiness. Coordinate through source/status and preserve native edits.

- Foundation: pending.
- Website: pending.
- Staff: pending.
- Admin: pending.
- Integration/build/browser QA: pending.
- Fresh review: pending.
- Handoff: pending.

## Integration evidence — 28 November 2026

- Public worker: source type check, 4 fictional-browser flow checks and 9 prior regressions passed. Current project/explorer/carousel modules remained unchanged.
- Admin worker: React18 Electron build/typecheck and focused fixture navigation passed. Parent expanded route smoke to 25 routes at desktop/mobile; final run pending.
- Staff: 8 login panels and 13 role/panel combinations passed every allowed page, profile, drawer, RTL and mobile navigation in `tests/staff/browser/all-panels-roles.mjs`. 127 fictional screenshots recorded under `test-results/staff/screens`. Earlier test assumptions about login headings and CEO/Manager inventory creation were stale; updated them against current owner role rules. These are UI fixture checks, not hosted auth proof.
- Repaired duplicate React runtimes across staff/shared chart imports through `scripts/staff-react-resolve.mjs`. Fixed Sales Leader accidentally registering Sales service worker; 3 functional regressions passed. Disabled shared HTTP caching of authenticated CRM data; per-user offline snapshots remain.
- Root Vitest: 29 tests passed. Website inquiry HTTP/MySQL: 67 assertions passed. Private chat HTTP: 26 assertions passed. Existing Admin follow-up browser: 7 assertions passed; updated a stale expected display status to match canonical `in_progress` mapping. Browser executable selection now supports installed Edge.
- Customer PHP: private service, additive schema, authenticated owner endpoints, media, review, favorites, inquiry/reply and notification flows implemented. Independent review initially failed replacement evidence visibility, outage classification and pagination; repair round 1 fixed all three plus explicit HTTPS enforcement. Independent scoped re-review PASS, 44 auth assertions plus customer unit checks. Disposable MariaDB lifecycle fixture passed. Hosted HTTPS/Firebase remains unverified.
- Customer native: actual Firebase/customer API adapter, official logo, URI-byte uploads and Compose motion/pager added. Debug APK + instrumentation APK build succeeded in 6m59s; 18 session unit tests passed. Connected 48-screen EN/Dari fixture run pending. Client review found API-revocation invalidation, currency sorting and translated-draft validation defects; repairs assigned to native implementer before final rerun.
- Customer web: real Firebase/API app implemented and typed/built; three API adapter tests passed. Browser fixture is being rerun after fixes. Client review P1 for server invalidation and a private download/logout race assigned to web implementer; final source freeze pending.
- Vault: discovered existing manual-locator, CSRF and cPanel path defects. Worker now repairs actual storage/auth/download behavior; parent added private `vault_store` configuration/package and early Apache raw-vault denial. Actual fixture tests pending.
- New deployment guide: `docs/deployment/2026-11-28-cpanel-and-android.md`; staging packager extended with customer app/API/private service, fourth database, preview-disabled staff apps and a Sales service worker. First build is intermediate; rerun after final client/vault freeze. No upload or live database operation performed.

Final source checks, packaged SQL rehearsal, complete browser reruns, native emulator screenshots, independent final review, secret/diff inspection, commit/push and conditional shutdown remain. Do not claim release completion from this intermediate record.

## Scope extension — customer backend and release

## Final verification update — 29 November 2026

All implementation sources are frozen. Independent final scoped re-review passed all three Vault/upgrade findings and verified all 17 hashes. Final regression rerun passed every suite: root29, customer adapter8, staff77, customer input/auth/MySQL, staff verifier20/login15, website inquiry67/chat26, Vault MySQL/browser3/Electron. The one initial Node-only staff test lacked a browser EventTarget; its fixture now models login/logout session-ending events and the full77 rerun passed. Electron smoke uses the verified temporary Electron31.7.7 runtime, not a nonexistent npm dist path.

Final customer Android build and22unit tests passed after blue-primary/neutral-hint corrections. Both direct instrumentation suites passed again and captured24EN+24Dari PNGs after transition/frame settlement. Harness controls screen wake/focus; it does not alter production auth. Gradle uninstalls test apps, so screenshots were retained by a direct repeat on installed APKs before cache extraction. Actual visual inspection confirms HOME and Dari PROFILE captures show the correct route rather than the outgoing transition frame.

Website public14routes×2widths28captures, Admin25×2=50, staff127, customerweb25, native48:278fictional screenshots total. Static package44route/viewport checks passed. Final testing kit `releases/manual-staging-dashboard-completion-20261129T081340Z`; four packaged schemas imported on local MariaDB11.4.5 (24/46/4/13tables), empty catalogs/accounts confirmed. Source vault/verifier hashes matched packaged copies. Sales debug build passed and web wrappers rebuilt. No live or V1 operations.

Remaining release work: final secret/index audit, commit/push and delivery report. Hosted Firebase/cPanel/physical-device/release-signing acceptance remains owner-run per guide. No claim of live installation or store acceptance.

Owner now explicitly authorizes all missing backend/PHP endpoints, Android Studio build guide and manual cPanel/MySQL deployment guide. The UI-only boundary above is superseded for the next phase. Preserve existing public/staff endpoints and extend through a private versioned customer service, real customer web integration and native contract integration after concurrent file ownership clears. No V1 or live database writes.

Ruling: retain PHP/MySQL/Firebase and add `/customer-api/v1` — this matches the recovered approved architecture and hosting — cost if wrong is a reversible adapter change.
Ruling: do not overwrite concurrent Android Studio buffers or active native refactors — another user-owned chat is still enhancing the same project — cost is native integration waits for a frozen source.
Ruling: keep accounts free and listing cap configurable with explicit setup requirement — owner did not choose a numeric Individual cap — cost is launch needs that setting.

Environment: PHP 8.3.36 CLI present but no php.ini/extensions loaded by default. MySQL PDO, cURL, OpenSSL and fileinfo DLLs exist and can be enabled through a task-local CLI configuration. No live database operations performed.
