# Historical Android backend requirements

This document records the pre-integration Android requirements. The implemented HTTPS contract is [Customer API v1](../../docs/api/customer-v1.md). The [Android README](../README.md) covers the Firebase client and build configuration.

## Existing Kotlin interface

The following signatures are the existing application contract. They are Kotlin methods, not deployed endpoints. Preserve the public ViewModel/state contract when introducing an adapter.

```kotlin
interface AttaieRepository {
    suspend fun fetchPublicListings(): Result<List<PropertyListing>>
    suspend fun fetchOwnerListings(ownerId: String): Result<List<PropertyListing>>
    suspend fun fetchOwnerInquiries(ownerId: String): Result<List<PropertyInquiry>>
    suspend fun fetchNotifications(ownerId: String): Result<List<AppNotification>>
    suspend fun signIn(identifier: String, password: String, rememberMe: Boolean): Result<AuthSession>
    suspend fun createAccount(form: RegisterFormState): Result<AuthSession>
    suspend fun verifyAccount(userId: String, code: String, isOtp: Boolean): Result<AuthSession>
    suspend fun resendVerification(userId: String, isOtp: Boolean): Result<Unit>
    suspend fun requestPasswordReset(identifier: String): Result<Unit>
    suspend fun signOut(sessionToken: String): Result<Unit>
    suspend fun saveDraftListing(ownerId: String, draft: ListingDraft): Result<PropertyListing>
    suspend fun submitListingForReview(ownerId: String, draft: ListingDraft): Result<PropertyListing>
    suspend fun uploadAgencyDocument(ownerId: String, fileName: String, onProgress: (Float) -> Unit): Result<String>
    suspend fun submitAgencyApplication(ownerId: String, app: AgencyApplication): Result<AgencyApplication>
    suspend fun refreshAgencyStatus(ownerId: String): Result<AgencyApplication>
    suspend fun sendBuyerInquiry(propertyId: String, senderName: String, senderPhone: String, message: String): Result<Unit>
    suspend fun replyToInquiry(inquiryId: String, replyMessage: String): Result<Unit>
}
```

## Proposed requirements awaiting an approved backend contract

All requirements below remain unimplemented integration requirements unless linked to verified candidate evidence. They do not authorize adding sibling backend code or establish server behavior.

### Identity, sessions, and verification

- Choose the customer identity provider and supported email/phone login, registration, recovery, OTP, and email-link flows.
- Define token type, issuer, audience, expiry, refresh/revocation, clock tolerance, and logout semantics. `AuthSession` has `userId`, `sessionToken`, `fullName`, `email`, `phone`, `accountType`, and `isVerified`; it has no expiry or refresh field.
- Specify how every protected request carries credentials. Most Kotlin methods take an owner ID but no token. An adapter needs an authenticated session provider rather than treating an owner ID as authorization.
- Derive user identity, verified state, agency membership, role, permissions, and allowed actions on the server. An account-type selection must never grant approval or administrative privilege.
- Specify what an unverified registration session may access. A non-null session alone must not authorize verified-only mutations.
- Define challenge IDs, channel/destination ownership, code expiry, attempt limits, resend cooldown, replay prevention, and email-link completion. Reject a response that remains unverified or changes identity unexpectedly.
- Define “remember me,” secure storage, process restart, session expiry, account switching, and remote revoke failure. Never store passwords. Clear private state and ignore stale responses after logout or identity changes.
- Use safe error codes/messages for invalid credentials, expired sessions, forbidden actions, validation, conflicts, throttling, and outages. Avoid leaking account existence or server internals.

### Catalog, ownership, and review

- Public responses must contain only server-approved public records and public fields. Client-side `PUBLISHED` filtering is defense in depth.
- Authenticate owner listings, inquiries, notifications, draft IDs, uploads, and agency records. Test cross-account IDs and forged `ownerId` on the server.
- Define stable IDs, pagination, ordering, timestamps/time zones, currency/price precision, enum mapping, bilingual fields, and unknown/missing-field handling.
- `ListingDraft` carries one title/description while `PropertyListing` has English and Dari fields. Decide how translation is authored and stored.
- Define create/edit/resubmit rules, draft durability, validation, duplicate-submit handling, conflicts, review notes, and listing state transitions.
- No repository method currently persists owner listing status changes such as sold/rented. Do not present a local state change as server success.
- Agency approval and listing publication are separate server decisions. Verify the permitted transition graph and preserve review history.
- Define listing quota/subscription rules, payment decisions, and agency permissions if applicable; none is established by this interface.
- Map coordinates are presentation fractions, not geographic coordinates. Decide whether geographic search/maps are in scope before claiming real map accuracy.

### Files and media

- Agency pickers currently receive an Android content URI and pass only a derived filename to `uploadAgencyDocument`. A filename cannot upload content. The current signature is insufficient for a real document adapter.
- Agree an upload request model containing a readable stream/content URI, display name, MIME type, size, document purpose, cancellation, and ownership. Keep provider access in the Android layer.
- Agree a response containing an opaque server upload ID and metadata. Do not confuse a display filename with proof of a durable upload.
- Server must inspect content and enforce allowed types/sizes, authorization, retention, private access, and attachment ownership. Decide malware scanning and handling of unsupported files.
- Agency application must reference verified uploaded document IDs. `AgencyApplication` currently has names, progress, and local upload-state fields, without distinct durable upload IDs.
- `ListingDraft.attachedPhotoUris` contains local URI strings or existing URLs. No repository method uploads listing photos. Define upload, ordering, deletion, readable URI lifetime, and conversion to server media IDs/URLs.
- Local content URIs must never be published as remotely accessible image URLs. Define authenticated/private document retrieval separately from public listing images.
- Test picker cancellation, lost access, unavailable provider, oversized/corrupt file, network interruption, retry, and orphan-upload cleanup.

### Profile, preferences, and account type

- There are no repository methods to persist profile edits, account-type selection, notification preferences, saved listings, read flags, or account deletion.
- Before enabling success feedback, define server mutations and canonical responses for supported persistent features. Unsupported mutations must remain unavailable or fail closed.
- Confirm contact-change reverification and whether name/email/phone editing is permitted. Existing session fields are identity data, not an editable authority source.
- Decide which language/search/saved preferences are device-local, which survive process death, and which sync across accounts/devices.
- Specify data-export/deletion processes, required recent authentication, retention exceptions, document cleanup, and revocation. Product and backend decisions remain open.

### Inquiries and notifications

- Define whether buyer inquiries allow guests, require verified users, and require consent to share a phone number.
- Server must validate property visibility, resolve the actual recipient, normalize phone numbers, enforce rate limits, and prevent duplicate sends.
- `PropertyInquiry` has no sender phone field. Any contact/call action needs an approved model field and permission rule. Never dial a placeholder or derive a number from a display label.
- Define reply delivery channel, conversation history, recipient access, permitted ownership, read-state persistence, and error handling.
- Define notification IDs, pagination, read mutation, device permission/token lifecycle if push is required, and authorized target-record lookup.
- Treat notification targets as untrusted data. Route allowlisting does not establish record ownership; recheck permissions and missing/deleted records.

### Transport and configuration

- Owner/backend team must supply a versioned HTTPS staging contract, schemas, safe synthetic accounts, and allowed error responses.
- Specify timeouts, cancellation, bounded retry, idempotency, offline behavior, cache scope/expiry, and logout cache clearing.
- Keep staging and production configuration explicit. A public HTTPS base URL is configuration; passwords, API secrets, private keys, and service-account credentials do not belong in APK resources or source.
- Existing project has no approved base-URL setting or adapter. Any proposed config key must be documented as proposed until implemented.
- Sanitize logs and crash reports. Do not log tokens, passwords, OTPs, buyer phones, inquiry bodies, or uploaded documents.

## Required evidence before replacing the fail-closed default

- [ ] Approved customer authentication and endpoint contract, including every missing mutation above.
- [ ] Separate V2 staging target verified without exposing credentials.
- [ ] Real adapter reviewed against the existing ViewModel/state contract.
- [ ] Contract tests with fictional data for success, validation, expired/invalid credentials, forbidden cross-owner access, conflicts, throttling, and server failure.
- [ ] Restart, logout, account-switch, cancellation, and stale-response tests.
- [ ] Actual upload bytes and server attachment ownership verified.
- [ ] Device UAT for all 24 routes, bilingual/RTL behavior, errors, and accessibility.
- [ ] Privacy, deletion, store declarations, retention, and operational ownership resolved.
- [ ] Release artifact/configuration identity recorded and signing handled privately.

See `production-handoff.md` for the route matrix and release procedure.
