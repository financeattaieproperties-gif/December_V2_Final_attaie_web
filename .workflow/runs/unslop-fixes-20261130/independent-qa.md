# Independent QA — Unslop fixes

**Authoritative final verdict: PASS for the approved local Unslop fixes.** Final reviewer: `/root/final_unslop_qa`. Source SHA-256 `dae32206d9402a12fe836feb76985ffd3f46d18ea6c8102f48b68fa455d27876` (66 files); production-build SHA-256 `d392cff3a427c71fb693b47d6f379a7969d42a81346501a91afecc279febe506` (309 files). Every listed hash and byte count was independently verified. The final closure below supersedes the earlier pending/FAIL verdicts, retained as review history. Hosted services and native applications remain outside this verdict; no deployment approval is implied.

Reviewer: `/root/independent_unslop_qa`, separate context with no implementation writes.

Scope: approved November 30 fixes to public website, Website Admin, customer portal and staff web workspaces. Read-only source review and isolated local tests. No live API requests, customer/business data writes, credential reads, publishing, commits or deployment.

Baseline: `578168c1a1d916a617bdb1b8b1293ebaa66a1500`. Unrelated Android build/debug and gallery-preview work excluded.

## Candidate and verdict

An intermediate frozen manifest was independently verified: source `dc4a10ae683f826cb4482f887505a5cfea488faa3dfe4893bb5c043a1a3b8770` (57 files), build `2505e16d49ab686ce46df8020051b11cb0472123f080a39197beb5a94ffc2f85` (308 files). Every listed file hash and byte count matched disk.

Subsequent visual review found two remaining public localization defects below. These have been returned to implementation, so that manifest is **superseded for final QA**. **Final verdict pending** until corrected source and rebuilt clients are identified and retested. No release approval is implied.

## Executed independent checks

| Criterion | Method | Result |
| --- | --- | --- |
| U1 attribution denominator, unknown sources, ties and distinct recorded channels | `node node_modules/vitest/vitest.mjs run --config tests/admin/vitest.config.ts --reporter=dot` | Passed — 5 tests, exit 0 |
| U6 customer API lifecycle, digit policy, distinct translated form actions | `node node_modules/vitest/vitest.mjs run --config tests/customer-web/vitest.config.ts --reporter=dot` | Passed — 11 tests, exit 0 |
| U1/U5 staff data, role regressions, collapsed roster and currency-separated finance | `node --test tests/staff/domain/*.test.mjs` | Passed — 85 tests, exit 0; seven new Unslop component/finance regressions included |
| Frozen staff/public/inventory/sitemap/walkthrough regression candidate | `node --test tests/staff/domain/*.test.mjs tests/public-unit-inventory.test.mjs tests/public-unslop-state.test.mjs tests/public-inventory-states.test.mjs tests/website/sitemap-records.test.mjs tests/walkthrough-video.test.mjs` | Passed — 117 tests, exit 0, including staff localization follow-up (87 staff tests) |
| Default frontend suite on frozen candidate | `npm.cmd test -- --reporter=dot` | Passed — 29 tests, exit 0 |
| U2 calendar SSR labels/date alignment/direction/all events | In-memory TypeScript transpilation and React 18 server rendering with five fictional events in English and `fa-AF`; icon components stubbed only to avoid cross-version React during this isolated SSR check | Passed in both locales; all five events retained; target Gregorian date present; controls localized and direction correct |
| Admin/customer source | Compared implementation diff with current API contracts and accepted audit | No confirmed high-severity defect at preliminary stage; complete candidate still pending |
| Staff source | Reviewed metric snapshots, roster/navigation changes and read-only financial aggregation | No confirmed high-severity defect at preliminary stage; complete candidate still pending |
| Admin/customer sampled screenshots | Independently inspected `admin-calendar-375.png` and `customer-individual-fa-profile-390.png` | Seven weekday/date columns; narrow month controls; mirrored Dari form; isolated phone/email; distinct save hierarchy; no visual blocker in these samples |
| Production browser checks | Root integration harness against actual built clients | Pending final candidate/results |
| Hosted APIs, Firebase provider, PHP/MySQL, native wrappers | Not exercised by local fixtures | Not tested |

The first ad-hoc SSR attempts exposed harness-only problems (missing esbuild, React 18/19 icon resolution, PowerShell non-ASCII pipe encoding). Final SSR command used installed TypeScript, Admin React 18, icon-only stubs and ASCII Unicode escapes; it passed. These attempts are not reported as product failures.

## Review feedback returned to integration

- Strengthen calendar browser assertion: exercise fifth event and keyboard activation, rather than only first-event visibility and mouse navigation.
- Make public filtering fixture/assertion demonstrate a real mismatch; a generic successful page is insufficient.
- Require expected staff workspace content rather than merely absence of a password field.
- Describe customer saved language restoring after full reload as well as a new sign-in.
- Remove fabricated project floorplans, structural/room specifications and floor marketing labels in addition to fabricated inventory records. Ensure a unit without published room/plan data cannot crash the explorer after those fallbacks are removed.
- Bare `esbuild` import is unavailable in this checkout. Root replaced it with Vite's installed SSR loader; no dependency installation needed.

Root confirmed fixes to calendar keyboard/fifth-event assertions, the blank-document initialization error in the harness, and saved-language reload wording. The first browser reports are intermediate debugging runs; they are not final candidate evidence. The customer conversation fixture initially lacked a required phone field, which must be corrected before final results are accepted.

## Defects and retest tracking

| ID / severity | Expected versus observed | Owner/status |
| --- | --- | --- |
| QA-01 / high | Missing apartment plans, rooms and floors must remain unavailable; original helpers fabricated blueprints, room finishes, floor classifications and measurements | Public implementer corrected. Independent source and 22 public tests passed. Final rebuilt UI retest pending |
| QA-02 / medium | AFN-only or unpriced floors must not display `$0k+` in Premium explorer floor overlay | Public implementer corrected final missed overlay guard. Source rechecked; final UI state evidence pending |
| QA-03 / medium | Public footer phone must retain `+93 782 222 279` order in RTL; `Footer.tsx:243` used an unisolated span and the Dari project screenshot visibly reordered it | Returned to public implementer; pending correction/rebuild/retest |
| QA-04 / medium | Newly covered populated Project Detail and unit list must translate interface-owned headings, filters and labels in Dari; screenshot retained `Project Overview`, `Project Features & Amenities`, `Available Apartments & Units`, `All/Available/Reserved/Sold` | Returned to public implementer; pending correction/rebuild/retest |
| QA-05 / evidence quality | Full-page screenshot must settle offscreen `whileInView` content; initial captures contained blank animated sections without scrolling through them | Root updating capture helper and rerunning final suite |

The stale literal-English walkthrough test was independently checked against `HEAD`: the original Property Detail already called `t('propertyDetail.video')` and `t('propertyDetail.videoTitle', { title: property.title })`. The corrected test asserts those existing localized contracts plus both locale strings and placeholder. Six walkthrough regressions passed independently; this is a valid test repair, not a weakened product requirement.

## Final matrix

Pending candidate freeze, all-client build evidence, browser result inspection and final source recheck.

## Fresh independent review after runtime continuation

Reviewer: `/root/final_unslop_qa`, fresh context with no application writes. The review retains all prior evidence above; it does not inherit earlier live process handles.

Candidate independently verified on disk:

- Source SHA-256: `f73ba9d4648537e443107e2b8976e262e014710bbed3612df3bebf1f3665197f`, 62 files.
- Built-client SHA-256: `0875a5b588a5193114f26b1074d9286008dff9a47cd52e380bbf9506be63df54`, 308 files.
- Every listed SHA-256 and byte count matched. No missing `projectUi` Dari keys were found relative to English.
- Independently reran the relevant staff/public/unit/sitemap/walkthrough Node suite: **118 passed, zero failed**, exit 0. Evidence: `test-results/unslop-fixes-20261130/independent-node-final.log`.

The updated browser harness serves actual built files with `route.fulfill()` at an isolated virtual localhost origin. It does not modify production files. Auth and API records are explicit fictional fixtures, unknown external requests are blocked, and service workers are disabled. This is valid client-side UI evidence despite loopback TCP being unavailable; it does not test hosted networking, PHP/MySQL, real Firebase, provider maps, or deployment.

The sitemap regression subprocess also uses a test-only fetch transport in a temporary directory. The production generator still receives no fixture hook or bundled catalog. The modal harness's explicit React binding correctly supports its classic JSX transpilation without changing product behavior.

Visual inspection of the rebuilt `project-no-plan-fa.png` and `public-contact-rtl.png` confirms the footer phone/email order, translated project headings/unit filters, honest missing-plan state, actual inventory figures, and settled offscreen sections. However, the screenshots expose the shared map fallback defects below.

| ID / severity | Evidence and expected behavior | Current status |
| --- | --- | --- |
| QA-06 / medium | `ProjectUnitsSection.tsx:182` labels raw `unit.price` as **Official Valuation** in English. The unit API/model provides a listing price, not appraisal evidence. Dari already uses recorded-price wording. Both locales should describe the recorded/asking price consistently. | Returned to root for correction |
| QA-07 / high credibility, medium localization | `AttaieGoogleMap.tsx:98-128` contains three static office records and opening hours; line 1162 selects them when office mode receives no items. Contact passes no items. The empty-fixture Dari Contact screenshot therefore advertises those offices. The no-key map fallback at lines 1179-1223 also retains English UI, claims verified listings, and presents generic precise coordinates. Branch cards must come from supplied/published records; no-record and unavailable states must be explicit; UI chrome must translate; unsupported verification/exact-location claims must be removed. | Returned to root for correction |

**Current candidate verdict: FAIL pending correction of QA-06 and QA-07.** This is a scoped local UI/data-truth verdict, not a statement about hosted backend or native readiness. The final 70-scenario browser result and subsequent corrected candidate are still pending.

Fresh-context Vitest reruns also passed independently: default frontend 29/29, Admin attribution 5/5, customer API/format/guidance 11/11; all exited 0. The English valuation text has since been changed to **Listed price** in source, resolving QA-06 semantically; its rebuilt UI still needs the final candidate check.

Two related map/metric findings were returned during the same review:

- `AttaieGoogleMap.tsx:486-494` adds artificial deterministic latitude/longitude jitter to every resolved listing after the first. Pins should retain returned coordinates rather than inventing a displacement.
- `ProjectUnitsOccupancyChart.tsx:91` combines `sold` and `rented` records, while pie/bar/tooltip labels use **Sold**. A combined metric must be labeled **Sold or rented** consistently, or separate the statuses. A mixed-status regression should pin the chosen behavior.

These are concrete data-presentation issues in the reviewed surfaces, not recommendations for a replacement UI or new backend feature.

The occupancy correction was independently checked in source and rerun with `node --test tests/public-occupancy-truth.test.mjs`: **2/2 passed**, exit 0. A fixture containing one sold, one rented, one available and one reserved unit produces a 50% combined series labeled **Sold or rented** consistently in the card, pie, bar and tooltip; empty records produce no chart. This finding is resolved in source, pending the rebuilt final browser case.

The map correction was independently reviewed and tested with `node --test tests/public-map-states.test.mjs`: **4/4 passed**, exit 0. Office mode no longer has a default office dataset, Contact supplies API-backed branches with loading/error/retry states, the fallback shows only supplied records, and both keyed controls and the fallback use the current English/Dari language. Geocoded coordinates are retained without artificial offsets. All 43 `mapUi` string keys and interpolation parameters match between English and Dari. These map findings are resolved in source, pending the rebuilt final browser cases.

The final build also identified an actual missing decorative wave asset in Admin upload progress. The replacement `LiquidProgressBar` uses a native `<progress>` with an accessible name, max/value, inline existing design tokens and a readable percentage. Independent rendering with the Admin React 18 runtime passed six progress boundaries (`-10`, `0`, `25.4`, `120`, `NaN`, `Infinity`): values clamp correctly and no retired image reference remains. Upload transport and callbacks are unchanged. This limited component fix introduced no review blocker.

At this point no known product blocker remains in the corrected source within the agreed Unslop scope. Final QA still requires the corrected build manifest and completed final browser matrix; this sentence does not supersede those pending gates.

## Final closure — November 30, 2026

**PASS within the approved local scope.** No known reviewed defect remains open. QA made no application-source changes.

The final manifest identifies source `dae32206d9402a12fe836feb76985ffd3f46d18ea6c8102f48b68fa455d27876` and built files `d392cff3a427c71fb693b47d6f379a7969d42a81346501a91afecc279febe506`. All 66 source and 309 built entries match disk, including byte counts and aggregate hashes. The preceding tested source was `fac770f32d2ae7d95670be308482ca5de027e831d151540711aef9d92b4d5944`. Replacing only the final plan's completed checkboxes with their prior unchecked form reproduces that preceding source hash exactly. This independently confirms the final refresh changed only plan checkboxes; runtime bytes did not change.

| Reviewed surface | Final status | Evidence |
| --- | --- | --- |
| Public pages and task access | Passed | Built desktop/mobile routes; sampled English/Dari; honest loading/error/empty/populated advisor and catalog states; filter mismatch; Contact anchor; search/chat overlap checks |
| Public project/unit data truth | Passed | Missing plans and measurements remain unavailable; EN/FA published-unit cases; API failure and AFN-only pricing; mixed sold/rented availability labels |
| Public maps and contacts | Passed | Empty office and API-backed fictional branch in Dari; fallback contains supplied records only; neutral translated controls; phone/email order; coordinate regression preserves returned coordinates |
| Website Admin | Passed | Attribution tests and known/unknown/zero records; calendar at 375/768/1024/1440 pixels; seven columns, fifth event and keyboard navigation/activation; accessible upload-progress boundary rendering |
| Staff workspaces | Passed | All twelve roles at desktop/mobile sizes; representative unavailable-history and Dari states; CEO roster/task hierarchy and currency-separated finance |
| Customer portal | Passed | Both account types, English/Dari Dashboard/Profile/Inquiries, desktop/mobile; isolated save actions, conversations and listing step one |
| Independent regression and evidence quality | Passed | Source review, manifest verification, independent test reruns and actual built modal proof; settled full-page captures; blocked external network and explicit fictional API/auth fixtures |

Final main browser evidence is `test-results/unslop-fixes-20261130/browser-results.json` and `browser-run.log`: **73 distinct cases passed, zero failed**, independently inspected. No unexpected mutation was recorded. Four permitted profile/preferences PUTs were intercepted against disposable fictional data; no live data was written. The harness fulfills actual production files at a virtual localhost origin, with service workers disabled and unknown external requests blocked. Its fixture results establish client behavior only.

The integration test total is **185 passing automated tests**: Node 140, default Vitest 29, Admin Vitest 5 and customer Vitest 11. Fresh independent reruns covered 124 selected Node tests (118 main regressions, two occupancy and four map tests) and the same 45 Vitest tests; these overlap the integration total and are not additional distinct tests. The independent five-case built-browser subset also passed. Root's final public typecheck/build and Admin build completed successfully, with the missing decorative wave warning removed.

Supplemental independent proof exercised the actual built apartment modal in English desktop and Dari mobile, with all four measurement fields set to null in fictional records. **Two cases passed**: the modal uses `Listed price` / `قیمت ثبت‌شده`, contains no `Official Valuation`, shows five localized unavailable values including the floor, retains the actual USD 95,000 listing price, and closes with keyboard activation. Evidence is kept separate in `test-results/unslop-fixes-20261130/independent-modal-browser.mjs`, `browser-results-independent-built-unit-modal.json`, `independent-built-modal-en.png` and `independent-built-modal-fa.png`. Both settled viewport screenshots were visually inspected.

QA-01 through QA-07 are closed by source review, regressions and rebuilt UI evidence. The related coordinate-jitter, combined sold/rented label and Admin upload-progress findings are also closed. The inspected final screenshots include the populated no-plan Dari project, full Dari Contact page, recorded branch directory, mixed-occupancy chart and both apartment modals. Earlier harness-only React/encoding/animation-settling issues were corrected in evidence tooling and are not counted as product defects.

**Not tested:** real hosted PHP/MySQL APIs, real Firebase authentication, Google Maps/geocoder provider behavior, deployment, and native Android/iOS/Desktop execution. Sampled keyboard, responsive, RTL and reduced-motion checks do not certify every screen-reader path, contrast combination, normal-motion transition or performance target. These limits do not block the scoped local fixes, and this PASS does not claim production or native release readiness.
