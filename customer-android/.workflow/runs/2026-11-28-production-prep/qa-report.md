# Independent QA — Customer Android V2 security candidate

Reviewed: 2026-11-28. Reviewer is a fresh agent that did not implement the candidate. Scope was read-only source review; only this report was written. No shell, build, device, backend, V1, credentials, commit, or deployment operations were performed.

## Verdict

**FAIL for the reviewed client candidate; BLOCKED for production release.** One high-priority correctness defect remains in asynchronous listing workflow identity. Session-generation protection is substantially improved, but it does not protect a newer draft in the same authenticated session. Production adapter/auth contract, real upload contract, branding/signing, and installed-device acceptance remain missing.

This verdict applies to the file snapshot read during review. Parent must attach its SHA-256 manifest and invalidate this verdict if source changes. No exact commit or digest was supplied to this reviewer. Parent baseline in run-record.md is 1d0870fd35cfda6b2dd1a044688e6459150ed1fd; customer-android is recorded as untracked, so that commit alone does not identify this candidate.

Candidate reviewed:
- app/src/main/java/com/attaieproperties/v2/MainActivity.kt
- app/src/test/java/com/attaieproperties/v2/SessionSafetyTest.kt
- app/build.gradle.kts

Requirements/evidence reviewed: AGENTS.md; .workflow/runs/2026-11-28-production-prep/run-record.md; session-safety-report.md; docs/customer-api-requirements.md; docs/production-handoff.md. Implementation claims were checked against source rather than accepted as test evidence.

## Findings

### QA-01 — High: delayed listing completion changes a different active draft

Owner: Android implementation. Evidence: MainActivity.kt:1511-1540 and 1545-1574; startNewListing at 1444-1448 and startEditListing at 1450-1486. Screen14's top Back action is available during submission (4127-4130); the ViewModel permits replacing/editing a draft while a request is suspended.

Reproduction with a synthetic repository and deferred save:
1. Authenticate verified owner A. Start draft A and call saveListingDraft(); keep the repository response suspended.
2. Call startNewListing() and updateDraft() to create draft B in the same session.
3. Complete A's response with listing ID A and the correct owner ID.
4. Observe B retains its content but receives A's editingListingId at line 1529. Saving B next can overwrite A.

Equivalent submit reproduction: suspend submitListing() for A, create/edit B, complete A. Lines 1563-1565 discard B and force navigation to A's review route.

Expected: A's result may update its owner-list record, but must not relabel, clear, or navigate away from a newer editing workflow. Actual: sessionGeneration matches for both drafts, so the completion acts on curr.draft without identifying the initiating draft.

Also, an edit request for listing A accepts a response for different listing B when both have the same owner (1522 and 1556 check only ownerId). Returned identity should match the requested editingListingId for updates.

Suggested repair: capture a draft/workflow revision and requested listing ID; validate response identity; apply active-draft and navigation effects only while that workflow remains current. Add deferred-response regression tests for save A/start B/complete A, submit A/start B/complete A, and same-owner mismatched result ID. Existing 12 tests cover logout boundaries, not these same-session workflow changes.

### QA-02 — Release blocker: no authenticated production integration

Evidence: MainActivity.kt:622-648, 1814-1835; docs/customer-api-requirements.md. MainActivity injects UnconfiguredAttaieRepository. Authentication, catalog, owner reads, verification, uploads and inquiries deliberately fail closed. No approved customer endpoint/auth/token-expiry contract exists. Server authorization, cross-account denial and durable writes cannot be tested. Agency pickers pass a derived filename rather than content bytes (4535-4544, 4719-4728); current interface cannot implement real uploads without an approved contract change.

Expected release behavior requires real staging integration and permission tests. This is an acknowledged implementation gap, not a request to add demo behavior or use sibling/V1 APIs.

### QA-03 — Release blocker: missing artifact/device acceptance

Build, test and Gradle-sync success was not established when this review ran. run-record.md records sync ERROR / skipped and build in progress. Parent must add actual results against the final digest. Official logo remains null at MainActivity.kt:1835. Signed artifact identity, physical-device installation, all-route UAT, RTL/accessibility and lifecycle evidence are absent. A passing JVM suite or debug build cannot substitute for these gates.

## Requirement assessment

| Requirement | Source assessment | Runtime outcome |
|---|---|---|
| Immediate logout | Passed: generation increments and private state resets before remote sign-out, 1315-1332 | Not tested by reviewer |
| Late auth/read/mutation results across logout or same-user relogin | Passed in source: generation captured; updates/navigation/messages/finally guarded; owner refresh checks between requests | Not tested; 12 tests added, execution pending |
| Verified-only route navigation | Passed in source: requiresAuth enum, authorizedRoute, bottom-tab and Back resolution, host gate | Not tested |
| Verified owner reads/mutations | Passed in source: verified owner identity checked; foreign owner listings/inquiries filtered | Server enforcement Not implemented |
| Verification result identity | Passed in source: same userId and isVerified required | Not tested |
| Listing result/workflow identity | Failed: QA-01 | Not tested; deterministic reproduction above |
| Unsupported profile/account-type/listing-status writes | Passed: no state mutation or false success; unavailable message | Not implemented persistence |
| Production mock isolation | Passed in source: MainActivity injects fail-closed adapter; PreviewAttaieRepository instantiated only in three @Preview functions, 5172-5208 | Built artifact inspection Not tested |
| All 24 routes | Passed: enum 344-369 and exhaustive host mapping 1898-1921 | All-route runtime Not tested |
| Existing public state/ViewModel contract | Passed for source presence; state and public methods retained | Compilation/compatibility pending parent |
| Scope/secrets/V1 boundary | No violation observed in reviewed files; test data is synthetic | No external operations performed |

No hidden production authentication bypass or permissive production mock was found in reviewed source. Preview mutation simulations exist explicitly in PreviewAttaieRepository, which remains in main source; review of the built artifact is still required. This was not a repository-wide secrets/dependency scan.

## Route/action/role/device matrix

Every route has an enum value and host destination. “Passed” below refers only to that source wiring. All device/runtime cells are **Not tested**. Backend-dependent success remains **Blocked** or **Not implemented**, as stated.

| Route | Actions / roles reviewed | Source wiring | Functional status | Device |
|---|---|---|---|---|
| 01 WELCOME | Guest language/start/login/browse | Passed | Not tested | Not tested |
| 02 LOGIN | Guest, verified/unverified response, recovery | Passed | Blocked: auth adapter | Not tested |
| 03 CREATE_ACCOUNT | Guest registration/consent | Passed | Blocked: registration adapter | Not tested |
| 04 VERIFICATION | Unverified user, matching/mismatched results, resend | Passed | Blocked: challenge service | Not tested |
| 05 ACCOUNT_TYPE | Verified individual/agency selection | Passed | Not implemented: durable selection | Not tested |
| 06 HOME | Guest/verified public published catalog | Passed | Blocked: catalog adapter | Not tested |
| 07 SEARCH | Guest/verified query/recent/clear | Passed | Not tested | Not tested |
| 08 SEARCH_RESULTS | Guest/verified sorting/list-map/cards | Passed | Not tested | Not tested |
| 09 ADVANCED_FILTERS | Guest/verified draft/apply/clear | Passed | Not tested | Not tested |
| 10 PROPERTY_DETAILS | Guest/verified save; verified buyer inquiry | Passed | Blocked: real data/inquiry service | Not tested |
| 11 SAVED | Guest/verified local saved IDs | Passed | Not tested; server sync Not implemented | Not tested |
| 12 DASHBOARD | Verified owner; guest/unverified denied | Passed | Blocked: owner service | Not tested |
| 13 MY_PROPERTIES | Verified owner tabs/edit/review/status | Passed | Blocked: owner service; status persistence Not implemented | Not tested |
| 14 ADD_EDIT_PROPERTY | Verified owner save/edit/submit/media | Passed | Failed: QA-01; backend/media Blocked | Not tested |
| 15 LISTING_REVIEW_STATUS | Verified owner review/resubmit | Passed | Blocked: review service | Not tested |
| 16 AGENCY_REGISTRATION | Verified applicant, business fields | Passed | Blocked: durable agency service | Not tested |
| 17 AGENCY_CONTACTS | Verified applicant contact validation | Passed | Not tested; durable service Blocked | Not tested |
| 18 AGENCY_DOCUMENTS | Verified applicant pick/upload/submit | Passed | Blocked: filename-only upload interface | Not tested |
| 19 AGENCY_STATUS | Pending/rejected/approved applicant refresh/history | Passed | Blocked: agency service | Not tested |
| 20 AGENCY_CORRECTION | Rejected applicant replace/resubmit | Passed | Blocked: upload/revision contract | Not tested |
| 21 INQUIRIES | Verified seller inbox, owner A/B filtering | Passed | Blocked: inbox service | Not tested |
| 22 INQUIRY_DETAILS | Verified seller read/reply/contact | Passed | Blocked: reply/contact contract | Not tested |
| 23 NOTIFICATIONS | Verified owner current-workspace ID/open target | Passed | Blocked: notifications/target permissions | Not tested |
| 24 PROFILE | Guest/auth display; unavailable edits; logout | Passed | Not tested; durable edits Not implemented | Not tested |

| Cross-cutting acceptance | Roles / devices | Outcome |
|---|---|---|
| Authentication generation, immediate cleanup, same-user relogin | Synthetic owner A; JVM tests present | Not tested by reviewer; parent execution pending |
| Different owners and expired/revoked tokens | Owner A/B; unverified/verified; real server | Blocked: no adapter/staging contract |
| Agency role/approval permissions | Individual, pending/rejected/approved agency | Blocked: no server role contract |
| System Back, every tab, repeated taps, configuration/process recreation | API 24, intermediate API, API 35 | Not tested |
| English LTR / Dari RTL, TalkBack, font scaling, insets, keyboard | Small/large physical phone; optional tablet | Not tested |
| Offline/latency/errors/file cancellation | Real adapter and Android file provider | Blocked / Not tested |
| Release signing, clean install, upgrade/rollback | Exact signed APK/AAB and physical device | Blocked |

## Coverage and limitations

24/24 route declarations and host mappings reviewed; 0/24 routes executed by this reviewer. Twelve synthetic regression tests reviewed, zero executed by this reviewer. One high-priority client defect found; two groups of release blockers recorded. No runtime passes inferred from source, reports, docs or scaffold presence.

Tools: Android Studio studio_read_file and studio_code_search through MCP. Indexed search returned no matches while sync was in progress; full MainActivity.kt was read through studio_read_file instead. No source patch, runtime substitution, external scan or data mutation occurred.

Retest QA-01 on a newly frozen, hashed candidate and rerun affected unit/build checks. Production verdict remains BLOCKED until integration, branding/signing and device/UAT gates are evidenced. QA does not authorize release.
