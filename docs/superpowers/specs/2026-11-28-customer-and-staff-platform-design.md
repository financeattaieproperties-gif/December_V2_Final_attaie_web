# Customer and staff platform design

Date: 2026-11-28. Status: visual proposals REJECTED by owner; architecture remains unapproved. See `2026-11-28-recovered-android-design-requirements.md` for the recovered master prompt and source evidence. Do not implement or seek approval of the three rejected directions. This document does not establish implementation or deployment readiness.

## Owner direction

Build both the customer platform and staff CRM, including frontend and backend, with one shared business backend across web, Android and iOS. Preserve the owner's existing 24 customer Android screens and use the same format and style for customer web. Show three landing-page variants within that visual system. Existing staff applications retain UI Variant 1.

Earlier customer requirements confirmed again in this chat: Firebase Authentication; Individual versus Real Estate Company signup; company/owner details, address, Tazkira, portrait, licence and company background. Owner update in this chat: "for now make it free." Both account types therefore have no payment/subscription gate for this release. Recovery correction: the original Individual listing cap remains unspecified; free pricing does not prove unlimited listings. The earlier builder default disabling caps is withdrawn pending an actual quota decision.

## Current source and integration boundaries

- Baseline: parent Git commit `1d0870fd35cfda6b2dd1a044688e6459150ed1fd`. `customer-android/` was already untracked and contains another production-preparation run. Preserve all of it and coordinate before changing its source. Its README is older than that run.
- Public site uses React 19, Vite, TypeScript, Motion and bilingual i18next. `src/App.tsx` has public routes but no customer account workspace. `src/components/auth/FirebaseProvider.tsx` exists, but its Google Workspace authentication helpers request broader staff/Workspace scopes. Customer authentication must use a separate minimal provider without Drive/Calendar permissions.
- `customer-android/app/src/main/java/com/attaieproperties/v2/MainActivity.kt` implements the 24 routes, models and `AttaieRepository`. `UnconfiguredAttaieRepository` remains the injected fail-closed adapter. UI existence does not mean server-backed authentication or mutations work.
- Existing staff frontend `apps/staff/src/main.tsx` and components cover sales, call center, management, CEO, finance, marketing and engineering. `staff-service/src/App.php` serves `/staff-api/v1`, using MySQL, Firebase verification, sessions, CSRF, role/branch permissions, idempotency and auditing.
- `staff-service/src/Completion.php` customer reviews concern shared access to duplicate CRM customers. They are not agency verification or customer listing moderation. New queues must have separate routes, types and labels.
- `public/api/admin/submissions.php` already has marketing approval/publication logic. Preserve its database ownership and use its idempotent publication mapping as a reference.
- Customer API requirements already exist at `customer-android/docs/customer-api-requirements.md`. Reuse that gap inventory; do not overwrite it or treat it as an approved HTTP contract.
- Existing staff native wrappers stay intact. Customer iOS source was not established by this discovery.

## Approach

Three approaches were considered:

1. **Extend existing V2 services and frontends (recommended).** Add customer domain APIs and shared contracts beside existing staff APIs. Adapt web to the Android design and connect existing native Android through an adapter. Reuse staff modules and add the missing customer operations. Lowest duplication and best fit with shared cPanel PHP/MySQL hosting.
2. **Build an independent customer backend.** Easier isolation initially but duplicates catalogue, identity policy and moderation integration. Requires eventual reconciliation with the existing staff system.
3. **Replace the whole platform.** Creates needless migration risk for existing staff workflows and data. No replacement is proposed.

The builder recommends approach 1. The owner has confirmed both platforms and the Android design reference; this document's architecture and business-rule defaults are proposals, not prior owner decisions.

## Customer visual system

The Kotlin source is canonical for customer layout and interaction. Use the existing website fonts as available web equivalents without adding remote font dependencies. Preserve system-style sans-serif hierarchy, then tune against actual Android screenshots.

| Element | Canonical value/behavior |
|---|---|
| Brand blue | `#298FCE` for accents; `#186A9C` for accessible buttons/text |
| Brand green | `#19A64F` for accents; `#117838` for accessible actions |
| Soft surfaces | Blue `#EAF4FB`, green `#E8F7EE` |
| Canvas / card / ink / border | `#F6F8FA` / `#FFFFFF` / `#171A1F` / `#E4E8EE` |
| Radius | 16–18 px forms/search; 20–22 px property cards; circular save/notification buttons |
| Property cards | Image, deal badge, heart action, price overlay, title, location, beds/baths/area |
| Navigation | Home, Search, Saved, Dashboard, Profile; bottom tabs on mobile; same order/meaning on desktop |
| Search | Elevated rounded capsule with blue filter trigger; Buy/Rent segmented controls |
| Welcome | Screen 01's dark welcome composition may be adapted for the Welcome landing option. Customer dashboards remain light. |
| Motion | Brief changes in layout/state, no logo entrance or decorative loops, reduced motion respected |
| Accessibility | Visible focus, labeled controls, keyboard dialogs, semantic headings, 44–48 px touch targets, validation/error focus |
| Language | English and Afghan Dari, document direction per locale, logical CSS properties, numbers/media correctly oriented |

### Three comparable landing directions

All three are isolated, fictional-data previews in `docs/previews/customer-platform/`, outside production routes.

| Direction | Main idea | Meaningful differences | Best fit / risks |
|---|---|---|---|
| Explore (recommended) | Direct desktop adaptation of Android screen 06 | Search before cards; familiar five-item horizontal navigation; broad three-column catalogue | Strongest Android continuity and fast property discovery. Desktop nav must collapse to bottom tabs on smaller screens. |
| Welcome | Adapt screen 01 into a split introduction/search composition | Architectural welcome image and story on one side; search/account entry on the other; catalogue follows | First-time visitors. Extra introduction delays catalogue access; retain direct search and avoid text on unclear photography. |
| Marketplace | Adapt screens 06/12 for frequent buyers and owners | Persistent desktop navigation sidebar; denser two-column catalogue; adjacent listing/account panel | Returning customers and agencies. Sidebars stack on mobile; preserve card readability and avoid implying a guest has account data. |

References: existing Kotlin screens 01, 06, 10 and 12; 21st Real Estate Search Hero (`@felipemenezes098/hero-09`, component 19080) retrieved via CLI for search/architecture composition. No component source was copied. The 3D hero search result was not adopted because it would depart from the owner's Android style. Motion library and official accessibility guidance supply interaction behavior. Hosted 21st AI generation is disabled on the current account; local previews are authored by this coding agent.

## Customer web route parity

Base `/customer`. Public marketing routes retain their current URLs. The selected landing direction is integrated only after selection; the other preview concepts stay outside production.

| Android | Web route | Behavior |
|---|---|---|
| 01 WELCOME | `/customer/welcome` | Welcome, language and entry actions |
| 02 LOGIN | `/customer/login` | Firebase login and password recovery |
| 03 CREATE_ACCOUNT | `/customer/register` | Name/contact details and Firebase registration |
| 04 VERIFICATION | `/customer/verify` | Email verification; phone verification only if separately configured |
| 05 ACCOUNT_TYPE | `/customer/account-type` | Individual or agency selection; no privilege escalation |
| 06 HOME | `/customer` | Published properties, search and Buy/Rent |
| 07 SEARCH | `/customer/search` | Query and recent searches |
| 08 SEARCH_RESULTS | `/customer/results` | Sort/filter/pagination and result navigation |
| 09 ADVANCED_FILTERS | `/customer/filters` | Separate draft and applied filters |
| 10 PROPERTY_DETAILS | `/customer/properties/:id` | Public property and inquiry entry |
| 11 SAVED | `/customer/saved` | Authorized saved properties, empty state |
| 12 DASHBOARD | `/customer/dashboard` | Owner totals and next actions from server |
| 13 MY_PROPERTIES | `/customer/listings` | Owner records and status tabs |
| 14 ADD_EDIT_PROPERTY | `/customer/listings/new`, `/customer/listings/:id/edit` | Existing six-step flow, durable drafts/photos |
| 15 LISTING_REVIEW_STATUS | `/customer/listings/:id/review` | Server review state, reasons and resubmission |
| 16 AGENCY_REGISTRATION | `/customer/agency/details` | Company/owner/registration/address/background |
| 17 AGENCY_CONTACTS | `/customer/agency/contacts` | Business contacts and validation |
| 18 AGENCY_DOCUMENTS | `/customer/agency/documents` | Durable private document uploads |
| 19 AGENCY_STATUS | `/customer/agency/status` | Review state/history and free access policy |
| 20 AGENCY_CORRECTION | `/customer/agency/corrections` | Requested corrections and new revision |
| 21 INQUIRIES | `/customer/inquiries` | Authorized inbox |
| 22 INQUIRY_DETAILS | `/customer/inquiries/:id` | Authorized conversation and durable replies |
| 23 NOTIFICATIONS | `/customer/notifications` | Read state and permission-checked destinations |
| 24 PROFILE | `/customer/profile` | Profile, locale/preferences, re-verification, logout |

Every route needs loading, empty, error, expired-session and permission states. Private state is cleared on account switch/logout. Async responses from an earlier session must not populate the next account.

## Matt Pocock codebase-design application

Keep a small **Interface** for each deep **Module**, with genuine **Seams** where web/native transport or external storage varies. Share business rules once; do not create a PHP-method-per-screen layer or a second independent staff implementation.

| Module | External Interface and invariant | Implementation hidden from callers |
|---|---|---|
| Customer identity | Current verified account, refresh credentials, sign out; caller never passes an authoritative owner ID | Firebase refresh/verification, account lookup, revocation checks, stale-response cancellation |
| Customer listings | Read catalogue/owned listings, save draft, submit revision, permitted lifecycle decision | Ownership checks, validation, private/public projection, transaction/idempotency/version enforcement, review history |
| Agency applications | Read/save application, attach durable media, submit revision, staff decision | Field/document validation, branch access, private storage, correction history, approval state machine |
| Customer messaging | Authorized conversation list/detail/send/read | Actual recipient resolution, rate limiting, participant checks, delivery outbox and notification creation |
| Media | Upload bytes with purpose; return opaque owned media ID | Android content resolver versus web File Adapter, MIME/size inspection, storage paths, access control, retention |
| Staff review | Branch-scoped queue and versioned decision | Role policy, private-document access, audit history, publication/outbox coordination |

The Interface is the test surface. Test owner isolation, review/publication and file access by crossing the same Interface as the caller. Internal clock, Firebase verifier and storage Adapters can vary for deterministic fictional fixtures; avoid configurable seams with only hypothetical uses. Do not add a generic `command(name,payload)` escape hatch that removes type safety.

For native Android, retain the existing public ViewModel contract and satisfy its repository Seam through an HTTP Adapter. Add only missing operations needed for durable behavior, coordinating any unavoidable upload-interface change. Customer web crosses a typed HTTP Adapter, while both clients receive the same canonical states/errors. Existing staff CSRF/session callers keep their Interface rather than being forced into customer bearer-token behavior.

Deletion test: removing a listing/review Module would force ownership, review-state, idempotency and projection rules into web, Android and staff callers. Keeping those rules together earns the Module's depth and concentrates fixes/tests. A wrapper that only forwards one `fetch` call without hiding policy is not a reason to invent another abstraction layer.

## Identity and authorization details

- Customer Firebase Email/Password and Google sign-in are proposed initial methods. Use Firebase email verification; do not emulate an OTP screen or verification result. Phone OTP remains disabled until the provider/configuration and channel-specific rules are confirmed.
- Reuse audited Firebase JWT verification behavior from `staff-service/src/FirebaseAuth.php`; enforce signature, issuer, audience, expiry and active/revoked account checks. Customer requests carry refreshed Bearer tokens. Never authorize by submitted owner ID.
- Existing staff sessions and CSRF protections remain. A customer account never gets staff access by changing profile/account-type fields. Staff roles remain explicitly provisioned and mapped by exact Firebase UID.
- Public APIs return only published public fields. Private agency identity documents never appear in public catalogue responses or public upload paths.
- Contact changes clear applicable verification state. Recent authentication is required for sensitive account changes. Passwords are handled by Firebase and never sent to the PHP application or stored in MySQL.
- Use a minimal customer auth provider, separate from the existing broad Google Workspace OAuth scopes.

## Shared backend contract (proposed)

Customer namespace `/customer-api/v1`, staff namespace `/staff-api/v1`. Both are modules of the V2 PHP business backend; API namespace separation does not create duplicate domain data. JSON responses use `{data, requestId}` or `{error:{code,message,fields?},requestId}`. Page responses have `items` and cursor metadata. Stable IDs are opaque strings, timestamps are UTC ISO 8601, money uses decimal strings and explicit currency.

| Customer endpoint | Methods | Contract |
|---|---|---|
| `/catalog`, `/catalog/:id` | GET | Published-only listing projection, bounded filters/pagination |
| `/me`, `/me/preferences` | GET, PATCH | Authenticated identity-derived profile/preferences; free access policy included in profile |
| `/me/account-type` | POST | Choose individual/agency, validated against current application state |
| `/me/listings`, `/me/listings/:id` | GET, POST, PATCH | Owned records, versioned draft saves; never assign published status directly |
| `/me/listings/:id/submit` | POST | Validate ownership, verified account/agency policy and content; queue new review revision |
| `/me/listings/:id/status` | POST | Valid owner terminal transitions such as sold/rented/withdrawn |
| `/me/saved/:listingId` | PUT, DELETE | Idempotent favorite update, published-record validation |
| `/me/saved` | GET | Saved visible properties |
| `/me/agency`, `/me/agency/submit` | GET, PATCH, POST | Durable draft/application revisions and server-owned review status |
| `/me/uploads`, `/me/uploads/:id` | POST, GET | Real multipart bytes, purpose/type/size validation; owner-scoped private retrieval |
| `/me/inquiries`, `/me/inquiries/:id` | GET | Authorized inbox/conversation |
| `/catalog/:id/inquiries` | POST | Verified authenticated sender, recipient derived from property; rate limits and idempotency |
| `/me/inquiries/:id/replies` | POST | Conversation participant authorization and durable message |
| `/me/notifications`, `/me/notifications/:id/read` | GET, POST | Owner-targeted records and read state |

Every write validates server-side. Use idempotency keys on creates/submissions/replies, with request hashing and owner scope; reusing a key with another body returns conflict. Optimistic version checks prevent stale edits. No quota-counting or payment lock is needed while access is free and listing caps are disabled.

### Staff extensions

Add customer listing review, agency verification and customer inquiry oversight where authorized to existing CRM navigation/components. Keep new contracts in the shared packages. Manager and CEO are proposed initial moderators; role changes remain explicitly audited. Listing ownership stays customer-scoped; sales lead assignment does not transfer listing ownership. No billing-management or payment-verification screens are needed for the free phase.

Proposed staff routes: `/customer-listing-reviews`, `/customer-listing-reviews/:id/decision`, `/agency-reviews`, `/agency-reviews/:id/decision`. Decisions must specify expected revision/version, reason and valid action. A stale or repeated decision must not overwrite a later revision. Review history is append-only.

Reuse actual CRM modules after regression verification. Do not count a generic `{queued:true}` response as completed retry work. Existing `submissions/retry` behavior and disconnected automatic Etisalat capture require explicit verification/repair if included in completion acceptance.

Builder-check resolutions proposed for owner review:

- Existing staff/marketing properties without a customer owner keep their current inquiry-to-CRM path; they never create a conversation attributed to an arbitrary customer. Customer-owned properties use the new authorized owner inbox. Preserve the source/reference so call-center follow-up can link a customer inquiry without copying private agency documents.
- Subscription expiry is not applicable to the owner-confirmed free phase. Do not introduce payment-related publication blocking or automatic hiding.
- Customer listing/agency records receive a configured V2 branch at intake. Managers see/review only their branch; CEO has explicit cross-branch access. Missing branch policy fails closed for submission rather than giving every Manager access to identity documents.
- Combined-platform staff acceptance includes regression verification of the existing CRM, inventory, contracts, finance, marketing and engineering workflows plus the new customer queues. Fix observed false-success retry behavior when that workflow is exercised. Automatic Etisalat call capture requires separate provider configuration and a real authorized call test; keep it visibly unavailable until verified and list it as an external-integration limitation, never as a completed feature.

## Data model and publication

New customer tables (names provisional): `customer_accounts`, `customer_preferences`, `customer_listings`, `customer_listing_revisions`, `customer_media`, `customer_agencies`, `customer_agency_revisions`, `customer_review_decisions`, `customer_saved`, `customer_inquiries`, `customer_messages`, `customer_notifications`, `customer_idempotency`, `customer_outbox`, `customer_audit`.

- Foreign keys, owner indexes, revision/version constraints and unique saved `(account,listing)` pairs enforce invariants. Distinguish Firebase UID, database account ID and agency ID.
- Listing states: draft, pending_review, changes_requested, approved, published, rejected, withdrawn, sold, rented. Only authorized staff may approve/publish; owner edits to public content require a fresh revision without silently publishing changes.
- Agency states: draft, submitted, changes_requested, approved, rejected, suspended. Approval is a verification decision; both account types remain free.
- Keep customer review source records in their owning V2 store. Published catalogue projection uses explicit server-controlled fields and a stable source mapping. Preserve existing public property/project IDs and marketing submissions.
- Where publication crosses existing V2 databases, use an idempotent outbox/retry worker or operator-invoked processing action. Do not claim cross-database atomicity. A pending projection is visible to staff and must not display a false publication success.
- Additive migrations only; never reset existing V2 data. New testing fixtures are fictional, project and unit catalogues remain empty in upload packages. Do not bundle historical project artwork/data.
- Identity documents remain outside the web root, with opaque IDs, owner/reviewer authorization, MIME/content/size checks and safe download headers. Public listing media is a separate purpose. Upload filename alone is never proof of content upload.

## Free access policy

Owner update: make the platform free for now. Both Individuals and Real Estate Companies can use the platform without subscription payment. No checkout, paid receipt, payment collection, monthly expiry, entitlement purchase or payment-related publication gate belongs in this release.

Recovery correction: the owner originally required an Individual listing cap but never specified its value. Keep that configurable requirement separate from free pricing. Retain server review, validation, abuse rate limits and ownership checks. Agency publication still requires agency verification; free access does not make the agency approved. Future paid plans and billing integrations are separate changes requiring owner policy decisions.

## Android and iOS integration

- Preserve all Android composables/routes. Add an HTTP repository adapter only after the concurrent Android run is coordinated and a build baseline is recorded.
- Existing upload signature only receives a filename and must evolve compatibly to a content resolver/stream handle plus metadata. Update ViewModel callers and regression tests together; never ship local URIs as public image URLs.
- Add missing durable repository operations for account type, profile, favorites, preferences, listing lifecycle and notification read state. Keep public ViewModel state compatibility wherever possible; document additions.
- Android Firebase SDK owns sign-in/refresh/verification; token provider supplies the current token for every request. Store no password; wipe private state across account changes and logout.
- Proposed customer iOS first delivery: an independent Capacitor wrapper around the responsive customer web routes, sharing contracts/design and using a supported secure authentication integration. Native SwiftUI is a separate, larger alternative. This choice is not yet owner-approved. Staff iOS/Android wrappers remain their existing applications.
- Android build/APK verification, physical-device tests, iOS signing, Xcode/macOS build and app-store publication are separate evidence gates. Do not claim them from browser or source checks.

## Acceptance and implementation order

1. Freeze the selected design and contracts, apply the owner-confirmed free policy, and coordinate the existing Android run. Record baseline and changed-file ownership.
2. Add customer schema/domain validation/auth/API tests against an isolated disposable V2 fixture database. Verify forbidden owner IDs, roles, private-file access and concurrent review/edit handling before adding UI writes.
3. Deliver registration/verification/profile and the matching web routes with real API responses. Keep mock/demo adapters out of production entry points.
4. Deliver catalogue/saved/search/details, then durable owner drafts/media/submission/review states and the remaining customer routes.
5. Extend staff UI/API for listing and agency review, safe publication and authorized inquiry linkage. Re-test existing departmental workflows.
6. Integrate Android without redesigning it; prepare the separate customer iOS wrapper. Verify actual build and representative devices where tooling exists.
7. Run shared contract, PHP, browser, role/ownership, bilingual/RTL, keyboard/reduced-motion, race/idempotency, upload and regression tests. Independent QA reviews the exact candidate and observed results.
8. Prepare a dedicated manual-staging folder with upload contents, SQL and instructions kept separately. Owner uploads to `website.attaieproperties.com` and imports only the separate V2 database. Confirm hosted checks before calling it installed.

Definition of complete: all scoped customer routes and staff workflows perform durable authenticated operations, negative security paths pass, required builds and integration tests pass, remaining device/hosting/store limits are explicitly reported, and an exact candidate handoff exists. Preview success, scaffolding, documentation and a local build alone do not meet this definition.

## Builder-owned details

Folder decomposition, component names, typed API helper structure, normalized database indexes, internal test fixtures and short transition durations are builder choices. Preserve existing React package boundaries and do not introduce paid components or unrelated dependencies. No production deployment, database reset, merge/push or app-store submission is authorized by this design.

## Open decisions and evidence

- Owner: landing variant choice; customer iOS wrapper versus native SwiftUI. Pricing is resolved as free for now; no further billing clarification is needed for this release.
- Proposed defaults requiring design approval: verified users create inquiries; branch-scoped Manager/CEO moderation; email-first verification. Individual listing cap/value/counting remains unresolved; disabling it was not an owner decision.
- Existing Android progress and build records are concurrently changing. Reinspect their actual owner before integrating.
- MCP status: no Motion or 21st MCP tools were exposed during this work. 21st CLI search/retrieval worked; usage explicitly reports hosted AI disabled. Local Motion package and official documentation were used.
- No live database, hosted deployment, private credentials or real customer records were accessed.
