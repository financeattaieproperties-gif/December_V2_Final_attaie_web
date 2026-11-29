# Session safety implementation report

Scope: Customer Android V2 only. No sibling source, backend, database, deployment, credentials, commits, or production refactor changed.

## Exact files changed

- app/src/main/java/com/attaieproperties/v2/MainActivity.kt
- app/build.gradle.kts (test dependencies only)
- app/src/test/java/com/attaieproperties/v2/SessionSafetyTest.kt (new)
- .workflow/runs/2026-11-28-production-prep/session-safety-report.md (this report)

## Original behavior versus candidate

1. Previously logout awaited remote sign-out before clearing local state. Candidate increments a session generation and immediately replaces local state before launching revocation. Credentials, registration and verification forms, private records, document state, drafts, selections and back stack clear synchronously. Language and public catalog remain. Delayed or failed revocation never clears a newer login.

2. Previously owner data, authentication, registration, verification, listing saves/submissions, document upload progress/completion, agency operations and inquiry callbacks updated state without checking which session initiated them. Candidate captures generation before launching each operation. Session-guarded updates, messages and navigation reject stale completions and stale finally blocks. Every auth attempt and logout advances generation, including same-user relogin. Replacing authenticated identity clears existing private workspace. Upload progress callbacks use the same guard. Owner refresh checks generation between suspended calls, so an old response cannot start subsequent requests under a replacement repository token. Owner Result.failure values produce a bilingual partial-load error.

3. Previously a non-null session was treated as authenticated, unverified sign-in navigated home, and owner refresh accepted any supplied owner ID. Candidate requires isVerified for authenticated state, protected route resolution, owner refresh and repository mutations. Unverified login opens verification and does not fetch private workspace. Owner refresh requires the current verified user's ID. Navigation, bottom tabs and back navigation resolve protected destinations through the guard; the Compose host retains its existing auth gate.

4. Previously any verification success replaced the session. Candidate accepts verification only when the returned user ID matches the initiating registration session and isVerified is true. Invalid results preserve the original unverified session and show an error. Valid verification enables the workspace and account-type route. Stale verification cannot restore a logged-out session.

5. Previously selectAccountType, updateProfile and markOwnerListingStatus updated local server-owned values and claimed success with no repository persistence. Candidate leaves values unchanged and emits bilingual unavailable messages. Repository contract remains unchanged; a future approved persistence adapter still needs explicit implementation.

6. Candidate checks returned listing owner IDs before applying save/submission responses. Inquiry replies require a current owner inbox record. Local owner draft/agency editors and actions require a verified session; this also prevents a late file-picker draft callback from restoring private document URIs after logout. Notification opening requires a notification in the current workspace.

7. Login identifier validation now checks the existing pure Kotlin phone predicate before Android email Patterns. Boolean acceptance remains unchanged. Regression tests use synthetic phone identifiers, avoiding Android Patterns in local JVM execution.

All 24 route enum entries, existing public ViewModel methods, StateFlow/SharedFlow interfaces and state fields remain in place. Production source stays in its original file.

## Regression coverage added

SessionSafetyTest defines 12 deterministic coroutine/JUnit cases using a fake repository and CompletableDeferred responses:

- Immediate private-state cleanup while sign-out remains suspended; remote failure cannot undo cleanup.
- Delayed owner response after logout, including absence of subsequent inquiry/notification requests.
- Owner Result.failure is surfaced and loading ends.
- Delayed authentication response after logout.
- Old owner response after logout and same-user relogin.
- Delayed draft-save completion after logout.
- Late upload progress and completion after logout.
- Unverified login routing, protected navigation, owner fetch and mutation denial.
- Verification for a different user and an unverified result.
- Delayed verification completion after logout.
- Unavailable account-type/profile/status persistence does not change server-owned state.
- Valid matching verification enables the protected workspace.

Test-only dependencies: junit:junit:4.13.2 and org.jetbrains.kotlinx:kotlinx-coroutines-test:1.9.0. No Android mocking or permissive production auth added.

## Validation status and assumptions

Parent owns all shell, Gradle and runtime execution. Worker has not run a build or tests. Tests are added, not claimed passing; parent must record actual :app:testDebugUnitTest and assembleDebug results against the frozen candidate. Worker used Android Studio file tools exclusively for reads and edits.

The ViewModel is intended to be called from the Android main thread. Generation visibility is volatile for upload progress callbacks; StateFlow updates remain atomic. Server authorization, secure token storage, session expiration and backend response authenticity remain backend/adapter responsibilities. Client guards are not server permission checks.

UnconfiguredAttaieRepository remains the production dependency and fails closed. Real authentication, listings, uploads, inquiry delivery and persistence remain unavailable until an approved backend adapter is implemented and tested. No endpoint or auth provider contract was invented. Release signing, official logo, physical-device acceptance and real backend verification remain outside this patch.

## Fix round 1: draft workflow isolation

Fresh QA found that session isolation did not cover two draft workflows inside the same session. A delayed save of draft A could attach its ID to draft B. A delayed submission could discard B and redirect its editor. Same-owner responses for the wrong edit ID were also accepted.

Changed MainActivity.kt to maintain a private draft revision and navigation revision without changing public state or method contracts. Starting a new/edit/resubmit workflow, editing draft values and advancing the draft step advance the draft revision. Listing requests capture their draft revision at dispatch. Save completion may refresh the owner record, but attaches an ID only to the unchanged initiating draft. Submission completion clears the draft and selects its review only for the unchanged initiating draft; navigation also requires the initiating navigation revision. A later workflow remains untouched even when its field values equal the earlier draft. Save and submit now reject response IDs that differ from a non-null requested edit ID, including responses owned by the same user.

The shared listing loading flag is now set synchronously before launching the request, so repeated calls before the coroutine starts cannot dispatch duplicate save/submission operations.

Added five deferred-response regression tests to SessionSafetyTest.kt (17 total cases):
- Saving A then opening/editing B preserves B and sends B's next save without A's ID.
- Submitting A then opening/editing B preserves B, navigation, back stack and review selection.
- Restarting a workflow with identical draft values still rejects an old save's ID attachment.
- Navigating elsewhere during submission prevents its late navigation.
- Both save and submission reject a different same-owner listing ID for an edit.

No test dependency changes in this round. No shell or build execution by worker. Parent must rerun tests and assembleDebug against this frozen revision.
