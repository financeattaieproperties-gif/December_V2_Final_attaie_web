# Attaie Properties — Unslop fixes and verification

Date: November 30, 2026

Scope: the public website, Website Admin, customer portal, and all twelve staff web roles in the existing V2 repository. The owner authorized implementation of the audit findings without further approval prompts. This run preserves the current brand, typography, neutral surfaces, blue actions, semantic green, and split-rail workspaces.

**Local development result:** DEV_READY for the scoped Unslop web fixes.

**Independent QA:** PASS for the scoped local web fixes. All known reviewed findings are closed. The exact candidate is recorded in [the hash manifest](../test-results/unslop-fixes-20261130/candidate-sha256.json). Git delivery target: `main` in `financeattaieproperties-gif/December_V2_Final_attaie_web`. The verified fix run made no deployment or live business-data changes.

## Corrections

| Area | Result |
| --- | --- |
| Staff metrics | Removed preset Marketing, Engineering, and Finance KPI trend graphics. Current snapshots no longer imply historical measurements; unavailable history is stated explicitly. Real dated cashflow remains available. |
| Finance | Summary totals and chart series are separated by USD/AFN. Draft/cancelled obligations do not become scheduled cashflow. Posted receipts retain their historical payment dates; cents-based aggregation and Kabul month boundaries are tested. |
| Website Admin Overview | Attribution uses recorded sources with all loaded inquiries in its denominator, including unknown sources. Zero inquiries, tied sources, and load failures have distinct honest states. Removed hardcoded SEO and 100% attribution claims. Visit history no longer includes property additions. |
| Website Admin calendar | Added explicit scoped seven-column CSS, responsive navigation, localized Gregorian date labels, keyboard access, and access to every event instead of an inaccessible “more” count. |
| Admin upload feedback | Replaced the missing decorative wave asset and unsupported utility-only styling with a native, accessible progress indicator using existing design tokens. |
| CEO tasks and shared staff shell | Roster details start collapsed, Assign task leads, and New entry is secondary. Removed redundant navigation metadata, repeated roster content, and database-oriented publishing language. Improved small-label readability and shared Dari navigation/role labels. |
| Customer portal | Separated email verification from company approval guidance. Profile/preferences have distinct actions and confirmations. Received/Sent inquiries are explained. Saved account language is distinguished from the current display language, including reload behavior. Touched UI uses a consistent Western-digit policy in both languages; user content is preserved. |
| Public directory and About | Removed fabricated advisors, unconditional verification badges, unsupported trust totals, and invented branch fallback content. Directory loading, API failure/retry, empty inventory, and filter mismatch remain distinct. Missing portraits use a neutral state. |
| Public task access and Dari | Removed redundant property-purpose controls, corrected empty-catalog guidance, added direct Contact form access, and prevented the mobile chat control from covering search. Completed affected About/Agents/Contact/project/unit/map labels; isolated footer/contact numbers and email, and removed Arabic tracking. |
| Project inventory and media | Removed fabricated apartments, floors, prices, dimensions, room specifications, amenities, and assumed payment schedules. Missing uploaded plans/photos stay unavailable. API pagination rejects malformed, repeated, partial, or truncated results rather than presenting invented/complete inventory. API errors remain distinct from missing records. Example payment calculations are explicitly illustrative. |
| Project prices and status charts | Raw listing prices are labeled as listed prices, not official appraisals. AFN-only floors do not produce synthetic USD prices. The combined sold/rented series is labeled consistently in cards, pie, bar, and tooltip. |
| Maps | Removed sample offices, opening hours, generic exact-coordinate claims, verification claims, and marker jitter. Contact uses API-backed branches with loading/error/retry/empty/record states. Unlocated addresses remain unlocated; region centers are not presented as office/property coordinates. Map controls and provider language follow English/Dari. |
| Sitemap | Empty or unavailable catalogs no longer generate example properties, careers, or advisors. Only the configured API is queried, and unavailable catalogs are recorded explicitly in the status file. |

## Executed verification

| Check | Result |
| --- | --- |
| Node regressions: public states/inventory/maps/charts/media, staff domain, sitemap and existing root tests | **140 passed, 0 failed** |
| Default Vitest suite | **29 passed, 0 failed** |
| Admin attribution suite | **5 passed, 0 failed** |
| Customer API/format/guidance suite | **11 passed, 0 failed** |
| Public, Admin, staff and customer TypeScript | Passed |
| Full application build and separate customer build | Passed; affected public/Admin clients rebuilt after the final corrections |
| Scoped whitespace check | Passed; Windows line-ending notices are not test failures |
| Final production-client browser matrix | **73 passed, 0 failed**, with no unexpected mutations |
| Independent source, hash, regression and screenshot review | **PASS**; all 66 source and 309 built files verified; all known reviewed findings closed |

The automated unit/component/contract total is **185 tests**. The final browser run passed **73 scenarios**. Independent browser retests passed five focused map/project/chart cases plus two built-modal cases in English/Dari with missing measurements and listed-price labels. Earlier intermediate browser reports are debugging evidence and do not supersede the final report.

## Browser coverage and limits

The final matrix exercises actual built clients with fictional API/auth responses, fulfilled production files in a virtual localhost origin, and blocked external requests. It does not install fixture behavior in application code. Screenshots scroll through lazy/viewport entrances before capture.

| Client | Routes/states exercised |
| --- | --- |
| Public | Home, Properties, Projects, About, Contact, Agents and Careers at desktop/mobile widths; affected Dari samples; empty/error/retry/filter mismatch, real advisor records, direct form anchor, chat/search positioning, real/empty branch map states, project units without uploaded plans, AFN-only inventory, and mixed sold/rented inventory |
| Staff | All twelve roles on desktop and mobile; representative zero-record English/Dari Finance, Marketing, Engineering and CEO Team Tasks; currency switching, roster collapse and task-action hierarchy |
| Website Admin | Overview with zero and mixed known/unknown inquiry sources; calendar at 375/768/1024/1440px, keyboard month navigation, and access to the fifth same-day event |
| Customer | Individual/company Dashboard, Profile and Inquiries on desktop/mobile in English/Dari; profile/preferences saves against disposable fixtures, conversation display and listing entry |

The staff roles covered are CEO, Manager, Call Center, Sales Agent, Sales Team Leader, Finance Manager, Marketing Manager, Videographer, Editor, Architect, Graphic Designer, and 3D Visualization Engineer.

The existing audit’s other Admin modules were not all freshly exercised in this fix run. Full screen-reader/contrast/performance auditing, every validation/modal/workflow state, real Google/Firebase providers, hosted PHP/MySQL behavior, and native Android/iOS/Desktop execution remain **not tested by these local fixtures**. Sales wrapper web assets were regenerated by the existing build, which does not establish a rebuilt or device-tested APK/iOS/Desktop application.

## Evidence and handoff

- [Final browser results](../test-results/unslop-fixes-20261130/browser-results.json)
- [Screenshot gallery](../test-results/unslop-fixes-20261130/screenshots.html)
- [Independent built-modal results](../test-results/unslop-fixes-20261130/browser-results-independent-built-unit-modal.json)
- [Browser execution log](../test-results/unslop-fixes-20261130/browser-run.log)
- [Node regression log](../test-results/unslop-fixes-20261130/node-regression.log)
- [Public build log](../test-results/unslop-fixes-20261130/public-build.log)
- [Admin build log](../test-results/unslop-fixes-20261130/admin-build.log)
- [Candidate source/build hash manifest](../test-results/unslop-fixes-20261130/candidate-sha256.json)
- [Independent QA review](../.workflow/runs/unslop-fixes-20261130/independent-qa.md)
- [Implementation plan](superpowers/plans/2026-11-30-unslop-fixes.md)

Curated final evidence in `test-results/unslop-fixes-20261130/` is explicitly versioned for this delivery despite the directory’s general Git ignore rule. Intermediate diagnostics remain local. No credentials or real customer records were used as fixtures. Existing unrelated changes in `customer-android/app/build.gradle.kts`, `customer-android/app/src/debug/`, and `docs/previews/gallery-studio/` were preserved.

The build environment could not query the hosted catalogs, so the generated sitemap contains seven static routes and reports all catalog sources as unavailable. Regenerate/verify it against the intended environment before any later deployment. Builds retain bundle-size warnings; this run does not certify a performance budget.

No schema migration, backend contract change, dependency installation, hosting upload, or production business-data change was performed. Owner-requested Git publication is separate from website deployment. Deployment/native/provider readiness is separate from this local development result. Global Codex memory was not changed.

Method credit: Unslop by Damir Sokolovsky, https://heydamir.design/unslop, CC BY 4.0, applied within Attaie’s existing design constraints.
