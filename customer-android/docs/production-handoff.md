# Customer Android V2 production handoff

Prepared 2026-11-28. Scope: independent native Kotlin/Jetpack Compose app in `customer-android/`. Preserve all 24 routes, existing state/ViewModel contract, and the current native Compose design direction. This document is a release checklist, not a release approval.

## Release verdict and evidence

The Android entry point uses the HTTPS customer adapter, Firebase Email/Password sign-in, and the supplied logo. The production release requires V2 hosted integration checks, private release signing and physical-device acceptance. Local debug build and fixture results must be recorded against the exact candidate.

| Gate | Status when this handoff was drafted | Required evidence |
|---|---|---|
| Gradle sync and debug build | Await current run evidence | Exact command/task, environment, exit result, output |
| Unit/regression checks | Await current run evidence | Test names, count, result, candidate identity |
| Independent code review | Await current run evidence | Reviewed candidate/diff, findings, repairs |
| Real customer backend | Adapter in source; hosted verification pending | Staging integration, server permission tests |
| 24-route functional QA | Not tested by this documentation task | Route/action matrix with actual outcomes |
| Device/RTL/accessibility | Not tested by this documentation task | Device, Android version, language, evidence |
| Logo and launcher icons | In-app logo wired; launcher icon approval pending | Installed-device branding inspection |
| Signed release and distribution | Not prepared/verified by this task | Signed artifact identity and install/update evidence |
| Staging/UAT and rollback | Pending | Owner acceptance and rehearsed recovery |

Use only `Passed`, `Failed`, `Blocked`, `Not tested`, or `Not implemented` for test outcomes. Record the reason and supporting evidence. Source inspection is not a functional pass.

## Boundaries and configuration

- Work only inside `customer-android/`. Do not change sibling Android/staff/website applications.
- V2 testing uses its own database and document root. Verify the target before external operations. Never test state-changing workflows against V1.
- No deployment, publication, commits, pushes, database reset, or customer-data migration is implied by this handoff.
- See the [Android README](../README.md) for the V2 testing URL and Firebase configuration, and [Customer API v1](../../docs/api/customer-v1.md) for the shared contract.
- Obtain an approved HTTPS staging URL and non-secret environment settings. Keep staging and production identities explicit in the adapter/configuration and release record.
- Keep passwords, signing material, service-account keys, private setup files, tokens, and customer data outside source and uploadable artifacts. Do not embed server secrets in an APK.
- Use fictional accounts and records for tests. Log safe error codes without credentials or personal data.

## Declared Android toolchain and verification commands

The source Gradle configuration declares SDK 35, Java/JVM target 17, minimum SDK 24, application ID/namespace `com.attaieproperties.v2`, versionCode `1`, and versionName `0.1.0` at handoff drafting. Re-read configuration before releasing. Tool availability and build success require current evidence.

The production-preparation run specifies Kotlin 2.0.21, AGP 8.7.2, and Gradle wrapper 8.9. Verify wrapper distribution/JAR provenance and current files. Never fabricate wrapper JAR bytes.

Open `customer-android/` directly in Android Studio. Select JDK 17 for Gradle, install Android SDK Platform 35 and required build tools, then run sync. From PowerShell in this directory, use the actual checked-in wrapper:

```powershell
.\gradlew.bat --version
.\gradlew.bat :app:assembleDebug
.\gradlew.bat :app:testDebugUnitTest
.\gradlew.bat :app:lintDebug
```

If instrumented tests exist and an authorized emulator/device is connected:

```powershell
.\gradlew.bat :app:connectedDebugAndroidTest
```

A task with no test sources is not proof of route coverage. Record dependency/network/toolchain failures as blockers. Inspect actual task output paths instead of assuming an artifact exists. Existing build/cache folders can be stale.

## All 24 routes and action acceptance groups

Every row below is an acceptance target. No row is marked passed here. Backend-dependent acceptance requires the configured V2 service, Firebase email delivery, and disposable test accounts. Local navigation can be tested separately and must have its own recorded result.

| # / route | Actions to exercise | Required checks and failure cases |
|---|---|---|
| 01 WELCOME | Language toggle; start; sign in; browse | English/Dari layout, system Back, no preview authentication |
| 02 LOGIN | Email login; password visibility; remember me; recovery | Validation, invalid/expired credentials, throttling, network error, no false success |
| 03 CREATE_ACCOUNT | Fields; password confirmation; consent; submit | Terms/privacy destinations, duplicate identity, safe error, no premature verified access |
| 04 VERIFICATION | Firebase email link; check and resend | Real challenge, expiry/replay/cooldown, unverified response rejected, destination ownership |
| 05 ACCOUNT_TYPE | Individual/agency selection; continue | Server persistence required; selection cannot grant agency approval or privileged role |
| 06 HOME | Deal toggle; cards; see all; tabs | Only public published records; loading, empty/error/retry, no private-owner record leakage |
| 07 SEARCH | Query; recent query; clear; submit | English/Dari tokens, whitespace, keyboard/IME, empty search, persistence decision |
| 08 SEARCH_RESULTS | Sort; list/map mode; filters; card | Correct set/order, empty results, selection/back state, map accuracy limits |
| 09 ADVANCED_FILTERS | Edit; clear; apply; back | Draft/applied separation, reversed price range, numeric validation, RTL fields |
| 10 PROPERTY_DETAILS | Save; gallery; buyer inquiry; contact/map actions | Missing/deleted record, visible listing permissions, validated phone, actual send failure/success |
| 11 SAVED | Toggle/remove; open; empty state | Correct public IDs, account isolation, restart/sync policy, unavailable property |
| 12 DASHBOARD | KPI/status links; add listing; agency links | Verified identity/owner scope, truthful totals, partial-load errors, no samples |
| 13 MY_PROPERTIES | Status tabs; edit; review; sold/rented action | Server ownership and durable status mutation; unsupported mutation unavailable |
| 14 ADD_EDIT_PROPERTY | Six steps; photos; save draft; submit; edit/resubmit | Required fields, actual media bytes, durable draft ID, duplicate submit, cancellation, rejection correction |
| 15 LISTING_REVIEW_STATUS | Status/notes; correct/resubmit; refresh/back | Server-owned review decision, wrong-owner/missing ID, restart consistency |
| 16 AGENCY_REGISTRATION | Business/registration/address/representative | Validation, authenticated owner, draft persistence and permitted account type |
| 17 AGENCY_CONTACTS | Business email/phone; continue/back | Contact validation, server identity vs editable business contact, lost-session behavior |
| 18 AGENCY_DOCUMENTS | Tazkira, portrait, licence, and optional registration pickers; upload retry; submit | Real stream upload, MIME/size/access, cancellation, only server upload IDs count as complete |
| 19 AGENCY_STATUS | Refresh; history; resume/correct/dashboard | Server review state, stale/error response, approval separate from listing publication |
| 20 AGENCY_CORRECTION | Edit rejected fields; replace documents; resubmit | Revision ID/history, corrected file ownership, duplicate resubmit, server validation |
| 21 INQUIRIES | Inbox; unread/filter state; open | Buyer and seller participant records, empty/error handling, account-switch isolation |
| 22 INQUIRY_DETAILS | Read; reply; call/contact | Buyer contact only for received inquiries; seller-only reply authorization and delivery |
| 23 NOTIFICATIONS | Read/open; target navigation | Authorized target record, missing/invalid target, read persistence, stale account isolation |
| 24 PROFILE | Guest/auth state; edit; language; preferences; logout | Durable update contract, contact reverification, unsupported actions fail closed, private-state cleanup |

Also exercise every bottom tab, system Back, repeated taps, login redirect, protected route access, notification target, configuration change, and app restart. Test guest, unverified individual, verified individual, pending/rejected/approved agency, expired session, and two distinct owners.

## Device, language, and accessibility matrix

Record each cell against the exact candidate. The initial status for every cell here is `Not tested`. Use disposable data.

| Dimension | Required coverage | Evidence to capture |
|---|---|---|
| Android versions | API 24 minimum; representative intermediate version; API 35 target | Model/emulator, API, OS build, install/start result |
| Hardware | At least one physical phone; small and large phone; tablet/foldable if supported | Screen size/density, navigation mode, screenshots |
| Language/layout | English LTR and Dari RTL on all 24 routes | Text clipping, order, mixed email/phone/numbers, alignment |
| Accessibility | TalkBack focus/labels, meaningful icon names, touch targets, contrast, large font/display scale | Action and finding per route; remediation and retest |
| System UI | Gesture/three-button navigation, edge-to-edge/insets, keyboard, landscape if supported | Bottom actions remain reachable; no overlap |
| Lifecycle | Rotation, background/foreground, process recreation, logout/account switch during requests | No private data resurfacing, no stale response overwrite |
| Network/files | Offline, latency, disconnect/reconnect, server errors, picker cancellation/lost URI | No false success, bounded loading, recoverable retry |
| Identity/security | Guest, unverified, expired/revoked token, owner A/B, unauthorized IDs | Client handling and independent server denial evidence |
| Notifications/contact | Permission denied, notification target, unavailable dialer/browser, invalid phone | Graceful failure; user-authorized external action |

Automated unit checks cannot replace installed-device acceptance. Accessibility colors/names in source require runtime verification.

## Branding and release signing

- [x] App uses the supplied logo in `app/src/main/res/drawable-nodpi/attaie_logo.png`.
- [ ] Generate approved launcher/adaptive/monochrome icon resources and wire manifest icons. Inspect launcher, splash, app info, and RTL screens on a device.
- [ ] Confirm final app name, package identity, distribution channel, support details, screenshots, and version policy.
- [ ] Configure release signing through private local/CI credentials. Keep keystore, alias passwords, and credentials outside the repository and artifacts.
- [ ] Owner retains secure backups and signing-key custody. Confirm certificate continuity for updates.
- [ ] Build `:app:assembleRelease` and/or `:app:bundleRelease` only after private signing configuration and integration gates are resolved. A release task may produce an unsigned artifact; inspect it.

## Release artifact identity procedure

1. Record candidate commit when available, branch, clean/dirty status, and a changed-file inventory. If uncommitted, identify the exact source snapshot and hashes; do not imply a commit exists.
2. Record JDK, SDK/build-tools, Gradle, AGP/Kotlin versions, build task, timestamp, environment, and sanitized result.
3. Locate the produced APK/AAB. Record absolute output path, filename, size, SHA-256, package ID, versionCode/name, min/target SDK, and debug/release variant.
4. Verify the APK with Android SDK `apksigner verify --print-certs`; record the signing certificate fingerprint. For AAB, verify the bundle/signature with the appropriate official tooling and record results.
5. Inspect the built artifact configuration to confirm approved environment and absence of secrets/preview injection. Record inspection method.
6. Install that exact artifact on a physical device. Record clean-install and upgrade-path results, launch, permissions, and 24-route/UAT evidence. Hash the distributed copy again.
7. Keep release notes, checksums, sanitized configuration, known issues, rollback candidate, and owner approval together outside public/private-secret mixing.

## Staging and UAT sequence

- [ ] Verify hosted V2 customer service, Firebase project alignment, and disposable buyer, company, seller and reviewer accounts.
- [x] Android uses the customer v1 adapter for ownership, durable writes and media upload.
- [ ] Verify server authentication, verified-state/role checks, record ownership, rate limits, and private document handling.
- [ ] Run the route/action and device matrix against the exact staged candidate. Record passed/failed/blocked separately.
- [ ] Owner accepts bilingual workflows, agency review rules, inquiry delivery, branding, and recovery behavior.
- [ ] Resolve critical findings, retest affected flows, and repeat independent review for material changes.
- [ ] Owner approves a concrete signed artifact and destination. Staging preparation does not authorize production publication.

## Rollback and recovery

Before rollout, retain the last verified signed artifact, source/configuration record, signing certificate identity, and compatible backend contract version. Record who can halt distribution and disable a faulty feature. Back up V2 data before any separately authorized schema change; destructive changes require explicit approval.

For failure, stop distribution, preserve sanitized evidence, and restore a compatible backend/configuration through its owner. Android generally rejects installing a lower versionCode over a newer installed app. Prefer a corrective build with a higher versionCode and the same signing identity. Uninstall/reinstall can lose local data and is not the default recovery path.

Re-run install, authentication, account isolation, and critical inquiry/upload workflows after recovery. Never roll V2 changes into V1 as a workaround.

## Remaining owner and backend inputs

1. Confirm Firebase email delivery and the hosted V2 customer environment.
2. Confirm the configured intake branch and individual active-listing allowance, then exercise the review rules with disposable records.
3. Confirm evidence retention and backup policy and exercise private evidence handling.
4. Exercise inquiry phone visibility, owner replies and in-app notification preferences on the hosted environment.
5. Approved launcher icon, app/package/version identity, private signing custodian, and distribution channel.
6. Privacy policy, terms, data collection/store declarations, retention, account deletion/export, and support contacts. These are unresolved product/backend decisions.
7. Physical test devices, UAT participants, acceptance owner, release/rollback operator, and evidence locations.

Keep this checklist current with observed results. Do not replace unresolved requirements with demo behavior or claim hosted/device readiness from documentation.
