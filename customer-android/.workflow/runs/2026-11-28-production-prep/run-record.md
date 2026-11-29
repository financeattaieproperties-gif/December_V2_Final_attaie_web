# Customer Android V2 production preparation

Mode: PROFESSIONAL / FULL. Owner requested fullstack-development, subagent-driven implementation, independent QA and production handoff.
Baseline parent repository: 1d0870fd35cfda6b2dd1a044688e6459150ed1fd. customer-android is untracked in parent repository; preserve all existing files. No commits, merges, pushes or deployment authorized.

## Scope and acceptance
Only customer-android may change. Preserve all 24 routes and public ViewModel state contract. Kotlin 2.0.21, AGP 8.7.2, Gradle wrapper 8.9, SDK 35, JVM target 17. Production repository currently UnconfiguredAttaieRepository. No real backend success may be claimed. No V1 operations, credentials, signing keys or personal data.

A1: Establish real assembleDebug baseline before refactoring.
A2: Fix verified session isolation and verification defects with synthetic regression tests.
A3: Preserve routes and fail closed for unimplemented server mutations.
A4: Refactor only after compilation is established; preserve behavior and API contract.
A5: Independently review exact candidate; report route/action/device coverage honestly.
A6: Produce configuration, release, rollback and outstanding backend requirements handoff. Release readiness requires actual integration/device/signing evidence.

## Plan and rulings
1. Discover source, build environment and existing contracts. Parent owns all shell/build execution.
2. Implement verified client security defects through worker, retaining existing UI and all route names. New backend integration depends on approved endpoint/auth contracts; do not invent endpoints or demo login.
3. Add meaningful unit regression coverage. Build and run available local checks. After compilation, mechanically extract theme/localization, navigation/host, data, ViewModel/state, shared components and five screen groups. Keep package/FQNs, all comments, routes, public API and behavior. Move preview adapter and @Preview entry points together to debug source set so release code has no preview adapter. Refactor worker must wait until current test command finishes before writes.
4. Fresh independent QA context reviews candidate, route matrix and evidence; repair verified client defects and retest.
5. Prepare production handoff and candid gate verdict.

Ruling: user requested implementation using existing 24-screen source and repository next steps; preserve that direction without unrelated design work. Missing customer backend contract is a release blocker, not permission to alter sibling backends.
Ruling: use project-local .workflow run record instead of shell-generating a git-root SDD workspace outside the authorized folder. Use IDE file tools exclusively for edits. No automatic commits.

## Preflight dependency and conflict scan

| Tasks | Interface / shared files | Finding and ruling |
|---|---|---|
| Discovery / security | MainActivity and repository signatures | Read-only discovery; security worker owns source changes after report. |
| Security / tests | MainActivity, app/build.gradle.kts, app/src/test | One worker owns all three; preserve public interface and default fail-closed adapter. |
| Security / refactor | MainActivity | Refactor waits for successful compilation and worker handoff; never overlap edits. |
| Backend / Android | AttaieRepository | No approved customer server contract exists in scope. Adapter implementation blocked; document exact gaps. |
| Docs / implementation | docs only vs production source | Separate ownership; parent updates current evidence after frozen candidate. |
| QA / implementation | Frozen source and test reports | QA must start after implementation stops; findings return to worker for repair. |
| Build / tests / shell | Gradle/cache/device state | Parent alone executes sequential commands. |
| Each task / constraints | Scope, route/state preservation, credentials | All tasks remain inside customer-android and no external writes. Release and backend readiness require actual evidence. |

Ruling: no Hilt or screenshot framework added merely for unit testing. Existing constructor-injected repository and ViewModel factory already provide a test seam; retain them.

## Tools and agents
Android Studio studio_ tools for all file, shell, Gradle and device operations. Actual collaboration agent discovery performs read-only source/route inspection. Fullstack-development and subagent-driven-development workflows applied, with separate fresh QA planned. Global memory read for historical audit pointers only; current source supersedes those snapshots. No global memory edits.

## Evidence
Gradle sync tool: ERROR, Sync skipped. Initial IDE build call produced no response and was terminated at orchestration layer. Wrapper shell-4 was stopped during daemon startup. Wrapper shell-5 using JBR 21.0.11, --no-daemon --max-workers=2 completed :app:assembleDebug successfully in 6m27s, 35 tasks (10 executed,25 up-to-date). Debug signing validation passed. Terminal session was lost during IDE project reload; final success recovered through studio_read_file of shell-5.log. APK exists at app/build/outputs/apk/debug/app-debug.apk, 16,759,966 bytes. This is an intermediate candidate; rebuild after QA fixes/refactor.

Connected device inventory: emulator-5554, sdk_gphone64_x86_64. No physical device observed; no device tests yet.

Intermediate source identities (before QA-01 repair): MainActivity.kt 2BB5531517F798D551528795638F4A690602028AC545D94DBFFE0FD19CC6F2EF; app/build.gradle.kts 94EAB19A68C868FCF0EE95A88201282FD1E5415CE27658E06CD778CE13979396; SessionSafetyTest.kt 01C5831745544F1D7800E4B10B9B4110B4D83B208094B3AE020E6579A8B5EE08. These hashes do not identify the final candidate.

## Gates
Discovery complete. Initial client build PASS. Independent source QA found QA-01 High: delayed listing save/submit affects a newer same-session draft, and update result ID mismatch is accepted. Fix round 1 assigned to original worker with deferred-response regressions. Original QA verdict FAIL for client snapshot, production BLOCKED. Unit tests pending execution. Production backend, logo, private release signing and device acceptance unverified.
