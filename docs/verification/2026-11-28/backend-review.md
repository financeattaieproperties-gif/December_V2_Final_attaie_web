# Independent V2 customer backend review

**Verdict — FAIL.** One privacy defect blocks release of this candidate. Two additional API defects affect failure recovery and pagination. Independent read-only source review and customer pure-unit tests, 28 November 2026. Parent supplied earlier fixture, verifier and smoke results. This reviewer made no database or hosted requests.

1. **High — Private corrections become eligible for staff download before submission.** In customer-service/src/Media.php lines 68 and 73, reviewer access follows the current attachments of changes-requested and rejected records. Saving a correction replaces those attachments at Listings.php lines 172–186 and 86–90, while the record keeps its prior decision and assigned branch. A new identity document attached to a private correction therefore passes the staff authorization predicate before its owner submits that revision. Access still requires an authorized staff role, branch scope and the opaque file ID. Restrict review evidence to pending submissions, or authorize explicitly recorded attachment IDs from submitted revisions. Cover replacement uploads before and after resubmission in the database fixture.
2. **Medium — Firebase outages invalidate otherwise valid sessions in API responses.** staff-service/src/FirebaseAuth.php lines 33–36 maps provider transport failures, missing PHP cURL and invalid credentials to one exception. customer-service/src/Http.php lines 60–63 always emits 401 AUTH_INVALID. Return a distinct temporary-unavailability exception and HTTP 503 for transport, capacity and server failures, preserving authentication failure for invalid or revoked tokens. Test the distinction with dependency callbacks.
3. **Low — Collection responses can return an unusable next page.** customer-service/src/Store.php line 36 can emit nextOffset above 10000. Http.php line 173 and Service.php line 79 reject it. Apply the same limit when generating the continuation or support the returned offset.

**Reviewed controls.** Customer SQL identity columns use VARBINARY and bound queries. The public projection lists permitted fields. Public media requires a published owning attachment. Verified email gates submission, file upload, terminal decisions and messaging. Account locks serialize quota, idempotency and lifecycle writes. Staff requests pass session and CSRF checks before the customer bridge, and actor scope comes from staff storage. Private destinations use realpath checks. File reads are capped for upload and single-record downloads fetch whole blobs; no peak-memory benchmark was run.

**Verification limits.** php tests/customer/unit.php passed. Static inspection covered schema, request routing, projections, rate limiting, history and transaction paths. Actual cPanel rewrite/header propagation, provider outage behavior, peak PHP memory for maximum file sizes, signed-in HTTP staff integration and simultaneous database writers remain independently unverified. Existing fixture checks initial private evidence, branch mismatch, stale version and replay; these do not exercise replacement documents in a correction. Staff-review queue responses for listings expose owner-only image URLs as well as photo IDs; staff clients must use the evidence endpoint with the ID.

**Candidate.** Git base 1d0870fd35cfda6b2dd1a044688e6459150ed1fd with workspace files below. Each entry is the SHA-256 of the reviewed bytes.

```
4b988259d15781149583a4f4127f889b665f85295cb3bb2b7e2af605f0bb3ec9  customer-service/config.example.php
e10054140a36f79c68ed44099d0ce8103f3ffe65307d333c4a015f28b58a271d  customer-service/database/001-customer.sql
c27faef2a3d4a5974025e299d7a073932a00d6afd6d572997b1c90b418685886  customer-service/src/ApiError.php
39499fa069f62d836ff071089d378ad67cda79ce8ffa22466e05659d5e7596a1  customer-service/src/Bootstrap.php
0042edf7b952ec5482a4286d4f3342288fb5ec3b4535c46064e78cd06d658159  customer-service/src/Community.php
beb9cdf6227733100a4f6d1328b455caf0cef63a71195130ba7ea23351c75569  customer-service/src/Http.php
dbfeeabf544e719c94b0aee9fe6a33ecfbf0c1aed8e15dbb3e25aa762a8d5945  customer-service/src/Input.php
f7cfda80677d9a4c517d302f9a89c37164407c1948228a94350fb25305002ee4  customer-service/src/Listings.php
69dbbe8f7b558ceeb436c7a2adb47c477e0007c229ca40dbb1a3603037abad51  customer-service/src/Media.php
2d4605393e4feef716c89f56aa9b0115a8cd0b3c5ab49ef937df8921a930e8aa  customer-service/src/Service.php
9701c4bc7efb0c74be87b34adaa2ba50daad74df60a33f70450ca15725c05fc0  customer-service/src/Store.php
1868ee6ebff0188583f3f77a0da0ded530b1d87c1bafd2d1ce5ea7a1eaa51626  docs/api/customer-v1.md
0067dbc6f96ec075006ece045ae11d04ed754702ad598f7796366547ec00e9c9  public/.htaccess
43311c216c699a45020f030c32bc5f6c4e36a36f47d5e41eda1b37b99af73255  public/customer-api/.htaccess
bb037200bd8099d47ae7d0a147f9601df186b85dbc02ea528483935f20428ee0  public/customer-api/index.php
a0e1b930eef59e0e063373c7ff9a60b23448edb2ae36736c3695fadf95cb0332  public/customer-api/paths.example.php
a91eb1d98bb3a8a54287fc78c6103e13a3cf01262d0b1776fd5dbcf1ddf075f8  staff-service/src/App.php
da50892a28d65fee812121acbf4eeed594b64f687740ee1062e5bdee6f1693cb  staff-service/src/CustomerReview.php
116563428d66a3a4759e2ae70f00b2b448cdfc772fec1cb56f1460efdf55d13b  staff-service/src/FirebaseAuth.php
b141cd628a5cd5d4f1550d043ee868122eb18e7dea4bc4c85263290e22c48d93  tests/customer/mariadb-fixture.php
00a5c4dd994926c18d2a317bba76d8c2c2f9874510ab6177d736d5bef24d8ab6  tests/customer/unit.php
```

## Round 1 fixes and verification

Implementation candidate for scoped independent re-review.

1. Staff evidence requires `pending_review` or `published` on a listing and `submitted` or `approved` on an agency. Branch and owner predicates still apply. The MariaDB fixture replaces a photo on a changes-requested listing and a Tazkira on a rejected agency application. Owners can read the exact replacement bytes during editing. Both manager and CEO receive 404 before resubmission. A scoped manager receives the exact replacement bytes after resubmission and after approval, and the other branch receives 404. Before the fix, the listing fixture failed at line 127. With the listing predicate corrected, the agency fixture failed at line 198.
2. Firebase verification distinguishes transport, configuration, certificate, provider rate limit and server failures from rejected credentials. Customer HTTP returns 503 `AUTH_UNAVAILABLE` for the former and 401 `AUTH_INVALID` for invalid or revoked credentials. The staff sign-in handler continues to catch the base exception and returns its existing error message and status. The callback regression originally received `FirebaseAuthException` where it expected `FirebaseAuthUnavailableException`. The HTTP fixture uses isolated cURL responses and a locally signed token to test the production classifier and HTTP dispatch. Firebase documents `INVALID_ID_TOKEN` and `USER_NOT_FOUND` for account lookup. [Firebase Auth REST API](https://firebase.google.com/docs/reference/rest/auth/#section-get-account-info)
3. Customer HTTP input, staff queue input and continuation generation share `Store::MAX_OFFSET`. A next page can start at 10,000. The continuation is null if it would start above 10,000. Before the fix, the MariaDB boundary check failed at line 52.
4. Additional transport fix. Customer HTTP now requires the server HTTPS flag before parsing any bearer token. The local override is opt-in and requires PHP’s built-in server with both a loopback listener and a loopback client. The regression failed before the guard was added. A live PHP 8.3.36 built-in-server probe returned HTTP 403 `HTTPS_REQUIRED` for a default plaintext request with `X-Forwarded-Proto: https`. Enabling the local option on a `127.0.0.1` listener returned HTTP 401 `AUTH_REQUIRED` for an unauthenticated request, including with a different `Host` header.

PowerShell commands run with PHP 8.3.36 and MariaDB on `127.0.0.1:3397`. The MariaDB fixture created and removed its randomly named test database.

```powershell
$taskPhpDir = Split-Path (Get-Command php).Source
& php -d "extension_dir=$taskPhpDir/ext" -d extension=php_pdo_mysql.dll -d extension=php_curl.dll -d extension=php_openssl.dll -d extension=php_fileinfo.dll tests/customer/mariadb-fixture.php
& php -d "extension_dir=$taskPhpDir/ext" -d extension=php_curl.dll -d extension=php_openssl.dll tests/customer/http-auth.php
& php -d "extension_dir=$taskPhpDir/ext" -d extension=php_curl.dll -d extension=php_openssl.dll staff-service/tests/firebase.php
& php -d "extension_dir=$taskPhpDir/ext" -d extension=php_curl.dll -d extension=php_openssl.dll staff-service/tests/firebase-login.php
php tests/customer/unit.php
git diff --check -- staff-service/src/FirebaseAuth.php staff-service/tests/firebase.php
```

```text
Customer MariaDB lifecycle fixture passed.
9 customer HTTP authentication and transport assertions passed.
20 Firebase verification assertions passed
15 Firebase login/provisioning assertions passed
Customer input and staff scope checks passed.
```

PHP lint passed for all nine PHP files listed below. The tracked-file whitespace check exited 0. The release still needs hosted HTTPS and Firebase verification on V2.

```text
5c541d82b2aebc908dec55f8236740072b284975720dcd6adb916723abba61ee  customer-service/config.example.php
c66a86ec0d65421d8c239314d6ed10c3c97b1d3ed4fd21901b9e5ca495fa1328  customer-service/src/Http.php
ed1451f48e1529927e1622d30a4064efcf987d56fda43c64335af32853056dd1  customer-service/src/Media.php
fd1dc48d014bb1aca4717f1c938e0c122e824a7d5c622e7af2ff4d065fdc880b  customer-service/src/Service.php
73f85e65d76c4136e63e096aa171d17d691d94a3f646ee161b573d57d22a2680  customer-service/src/Store.php
2abe99a7af8cc8c338f4d877d37993bfeef2159ac1c62ffe42c522ffa78b3433  staff-service/src/FirebaseAuth.php
abd9c20da3fb62ec999b1124fc96fca6bd1fc72fecbfb50e96ab1927004fada2  staff-service/tests/firebase.php
7f9587d1a0c9f096b4fbcdf78ceb1e4b27655b94ac027a1599ef2e8bb89ae661  tests/customer/http-auth.php
1536836b73d12569d9966156a14517a6c4061765ca5e23913394c64873c29e5e  tests/customer/mariadb-fixture.php
ae014f1eb04476caa778c2d6118608a18acfd197c224bae27a738aa7fb8795da  docs/api/customer-v1.md
```

## Independent scoped re-review — round 1

**PASS for the four reviewed changes.** All ten SHA-256 hashes in the implementation handoff matched the workspace. The original three findings are ADDRESSED. The HTTPS guard passed scoped review.

- **Replacement evidence — ADDRESSED.** Both media branches restrict evidence to submitted or approved records. A rejected or returned revision remains private while the customer changes attachments. The revised database fixture covers returned listing photos and rejected identity documents before and after resubmission. Its database result is implementation-reported. This reviewer inspected the fixture without running database writes.
- **Authentication outages — ADDRESSED.** The customer handler catches provider unavailability before invalid credentials. Independent runs passed 9 HTTP authentication/transport assertions, 20 Firebase verifier assertions and 15 staff login/provisioning assertions using the documented cURL and OpenSSL extensions. An additional run with cURL omitted failed staff sign-in as expected for a missing runtime dependency.
- **Pagination — ADDRESSED.** Continuation generation accepts 10000 and suppresses larger offsets, matching customer input validation and the staff service limit.
- **Transport guard — PASS.** The guard runs before authentication. The local exception requires explicit opt-in, the PHP development server, a loopback listener and a loopback client. Forwarded headers do not enable it. Customer unit checks also passed independently.

No new defect identified in these changes. Hosted V2 HTTPS and real Firebase remain unverified.
