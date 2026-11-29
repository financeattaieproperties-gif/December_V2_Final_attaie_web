# Independent final candidate review

**Verdict: changes required before push.** Reviewed the working candidate based on 1d0870fd35cfda6b2dd1a044688e6459150ed1fd. The findings below apply to the hashed inputs. This was a source and evidence review. The parent owns the final package and native test runs.

## Important findings

1. **Vault reads inherit credentialed CORS outside the Vault trust list.** At public/api/vault.php:413 the unmarked path calls the website CORS helper, and the actor fallback at line 427 accepts the staff session on that path. At public/api/bootstrap.php:84 the bootstrap has already set credentialed headers for any Attaie sibling, including on explicitly marked staff requests. The check at public/api/vault.php:108 restricts mutations only. Same-site sibling origins can send existing Lax or Strict session cookies, and the packaged website helper also accepts a run.app wildcard and some opaque desktop requests. Apply a Vault-specific exact origin policy to GET and preflight before dispatch. Remove inherited credentialed headers, reject untrusted and opaque origins, preserve legitimate same-origin or originless requests, and cover both kinds of session and unmarked fallback. For the installed Admin app that currently calls loadFile at admin-panel/electron/main/index.ts:227, use a trusted same-origin transport or constrained authenticated main-process bridge. A renderer-controlled desktop header cannot establish origin identity. Verify the resulting installed-client request path.
2. **A private Vault download survives logout.** At shared/DigitalVault.tsx:126 the request and body read run asynchronously. The continuation clicks its download link even after the owning component unmounts. A delayed file can therefore be saved after the operator signed out. Bind downloads to the actor/view lifetime, abort outstanding reads during cleanup, and check that lifetime after reading the blob before creating the link. Cover a delayed response and actor change.

## Other observations

The customer web API reuses the write key on its single retry, gates successful results on current identity, and rechecks private evidence before downloading. Android routes authenticated calls through the handle-bound retry helper. Its corrected price and bilingual draft behavior has focused regression coverage. The backend review addendum records a passing scoped re-review for the earlier findings. Vault storage checks real paths against the public roots, authenticates streams, limits inline types, and stages filesystem deletes around the database transaction. The staging packager builds distinct React clients and includes separate SQL inputs. The manual guide explicitly names four databases and the testing domain.

**Minor.** The generated upgrade README inside scripts/package-dashboard-completion.mjs:156 still describes backing up three databases. Specify the new fourth database where it already exists and explain first-time customer schema setup to an existing V2 installation.

## Declined to judge

- Hosted Firebase, cPanel origin/header behavior and existing customer upgrades require the owner's isolated hosted setup.
- Physical device behavior, screen-reader usability and release signing require separate verification.
- Native connected run, packaged SQL rehearsal, final artifact checks and push belong to the parent. Existing fixture and browser counts are reported evidence only.
- The visual review relied on the existing coverage ledger. It does not establish a fresh pixel-by-pixel review of every panel.

## SHA-256 at review

- 516D0E931B321CA9D9276DEDD342FB790598B10F14B6B52930576B4A0E93EBD3  public/api/vault.php
- FEDAC23EA22F8D8E0DEC210014663222217F2B8F829E92EA046451BBE34E3DE6  public/api/bootstrap.php
- 408150B2F155278C0DC046D15F926787FE7F9DCBC8D8D5D13E8D41C132812223  public/api/db.example.php
- 1675A02C5F103D5D99FB57E8DE711CEFDA468F8F192B719641576C611F608818  shared/DigitalVault.tsx
- 10C875A06596ECF185A384763AB9CB1FAF5D26A74A4D2CF07854069A323539DE  apps/customer/src/api.ts
- 6F709DBA20484BC8D1A9C940C86A12EB1087951A28083ABBD26F9FAAF4E3085F  apps/customer/src/session.tsx
- 06667E3E73B08FA88CE4415D2B3D9A1002FCACD377580854C2F252D2924557FD  apps/customer/src/uploads.tsx
- 0203F99DE237328FF905DBF53EB5D51F78F55689DD7CA69AA05F5930155B0028  customer-android/app/src/main/java/com/attaieproperties/v2/CustomerApiRepository.kt
- 09ECA7E91803909C013336FD9D2989C2FBC484BBFD914A7DE0068BAB0ECD8096  customer-android/app/src/main/java/com/attaieproperties/v2/CustomerTransport.kt
- CC65E67D617A6C755DFD20082A5A08D87BAD69FAF995E693CA2258B779FD5EAF  scripts/package-dashboard-completion.mjs

## Final fix wave

Implemented all three findings. Vault applies the same strict origin policy before any actor selection. Same-origin requests and explicitly configured native wrappers retain access. The generated website configuration names the packaged Android and iOS origins exactly. Opaque origins are denied even if an allowlist includes them. Originless authenticated GET remains available for navigation.

The bundled Admin Electron renderer uses a main-process bridge for the Vault endpoint. The bridge uses the existing Chromium login session, validates the top-level renderer, restricts the deployed target to the V2 testing origin, scopes the route and methods, and rejects redirects. A loopback target is available only in unpackaged development with explicit configuration. An Admin Desktop configured for a different server shows a Vault error until switched to the V2 testing server. Other Admin requests keep their configured server behavior.

Download requests check the current session and abort on sign-out, account change, transport changes, or unmount. The generated upgrade instructions now cover backups for all existing V2 databases and first-time installation of the separate CUSTOMER schema.

| Verification command | Result |
| --- | --- |
| `node tests/vault/http.mjs` with `VAULT_TEST_PHP_EXT` | Passed against disposable localhost MariaDB. The exact-origin matrix covered 36 rejected requests across Admin, staff fallback, and explicitly marked staff, including read, preflight, and write. Trusted wrappers, originless authenticated GET, storage, and rollback cases passed. |
| `node --test tests/vault/browser.mjs` with `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` | 3 passed. Chromium observed cancellation and zero extra download clicks on sign-out, unmount, and account switch while the response body was held open. |
| `npm --prefix admin-panel run typecheck` and `npm --prefix apps/staff run typecheck` | Both passed. |
| `npm --prefix admin-panel run build` | Passed. Electron main, ES-module preload, and renderer built. |
| `node tests/vault/electron.mjs` with `VAULT_ELECTRON_EXECUTABLE` | Passed using Electron 31.7.7 and the bundled file renderer. The bridge sent the existing session cookie for reads and multipart writes. It forwarded the write token, rejected a different route, host, and redirect, and canceled a pending request. |
| `php -l public/api/vault.php` and scoped `git diff --check HEAD` | Passed. |

Hosted cPanel headers, device wrapper networking, and installer execution remain release checks. Verification used local fixtures and the Admin Electron runtime.

### SHA-256 after fixes

- 8CF056459B0C763B59BB6CA71016DD320E8168DA903B55E9DA859BC5F27CCD07  public/api/vault.php
- 76E0A8A6480B1814C08FD4A0101FF041BE34AFF7D5B39C41657147A85E488A5A  public/api/db.example.php
- 1F82692C11CF459E1B7555CE365626D907FA539B78BA9B4F5A35DFA3EF78FAF3  shared/DigitalVault.tsx
- 90FE0AF852A5E9301E1F7EBDD1F366CC869595B1908A13D05AD1D87422FCCBBD  admin-panel/electron/main/index.ts
- 0916BCF66A95C1DC71ED6EE7FEE0AC491D99F47A99780D401CD5078981FD90F9  admin-panel/electron/preload/index.ts
- F4BD36FAD6285DB0729285AB792AB02D47368D0DBC86E72012D5B4E618E593BD  admin-panel/src/api.ts
- 0CE49E89EDCFA13B2D7B84B9E003B863214B88C064231C8918BFEE49CC655EA7  admin-panel/src/pages/VaultPage.tsx
- AB511AECF15EF939B8435455563EFCF7F6CEA8911B09EE3B6E96F1A48A79B07D  admin-panel/src/electron.d.ts
- A1366715BBB13AFFD085F371DA2B1DEA15F07422C4A10F7AD92F303E3DA5327F  apps/staff/src/api.ts
- F0B8886474E9598D08120E1F0A70B4BBB024A5DD02983B8681D96F521A87BF68  apps/staff/src/main.tsx
- F97984D25A238D7A35B6810664CD42260642AE985BD807A803E9BAFF556C1973  scripts/package-dashboard-completion.mjs
- 57829055B2D48BA72C13C6F6AD87EE217944FADB05031234B88481E7A313FCC6  tests/vault/http.mjs
- EC03F4D3DA162DF2F50EC736B65184CCC6707E45DF6B52B33C36066DFCBFA5CC  tests/vault/browser.mjs
- A911536482448A5A4F0CFA5710BB540DDA85F8EE2593E04FB909FAD7DF069C0C  tests/vault/browser.fixture.tsx
- 0EF337185B4C964F921022F870267E5F1E1B899B566F4EE7F666E99C6E4C8F3E  tests/vault/electron.mjs
- CC7D5F8CB352DF2DEFB8BE9265D8A378C1FA68FC957CDCA8D836E87823F2761A  admin-panel/out/main/index.js
- 0E7D7F34C222D702F2E467F4ABDEFF9646C085399ADBF85BA10E49B13679BD2E  admin-panel/out/preload/index.mjs

## Independent re-review of the final fixes

**Verdict: all three findings addressed for this candidate.** Independently recomputed SHA-256 for each of the 17 paths under “SHA-256 after fixes”. All 17 matched exactly, including both compiled Electron files.

1. **ADDRESSED — Vault origins and desktop transport.** The endpoint clears inherited credentialed CORS headers and validates every supplied origin before preflight or actor selection. Missing Origin still requires an authenticated actor for reads. The installed desktop bridge checks the owning window, main frame, renderer document, destination origin, exact endpoint, method and query keys. Chromium supplies session cookies. The bridge rejects redirects, constructs its own outbound headers, and returns only status, content type and body. The loopback exception requires an unpackaged app and explicit configuration.
2. **ADDRESSED — delayed private downloads.** Both client integrations supply an identity-bound session key. The shared view aborts pending reads on session-ending events and layout cleanup. It checks the same live controller after reading bytes and before clicking the download link. The recorded three browser cases cover sign-out, view removal and account replacement.
3. **ADDRESSED — upgrade backup instructions.** The generated guide names all four existing V2 databases, makes CUSTOMER backup conditional on prior installation, and directs first-time setup to a separate empty CUSTOMER database.

This pass independently checked source, test coverage and candidate hashes. Runtime results above were recorded by the implementer. Hosted authentication, cPanel/proxy header behavior, physical wrappers and installer execution remain unverified here.
