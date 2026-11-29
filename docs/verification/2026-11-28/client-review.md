# Independent customer client review

**Verdict: changes required for this source snapshot.** Static review only. No production account, database, emulator, browser or hosted deployment was exercised by this reviewer.

| Priority | Evidence and effect | Repair |
| --- | --- | --- |
| P1 | Android CustomerApiRepository.kt lines 459–467 retries a 401 with a refreshed token. If the API again returns AUTH_INVALID, the error escapes while the current login handle and saved refresh token remain. MainActivity.kt lines 1080–1084 resets private UI only on an invalidation event. | Invalidate only the requesting login handle on definitive repeated AUTH_INVALID. Retain the session on a temporary 503. |
| P1 | Web api.ts lines 51–56 returns the server error without refreshing or invalidating Firebase. session.tsx lines 50–51 only observe Firebase identity changes. A revoked account can consequently retain its prior profile and private screen until Firebase independently observes the change. | Retry an authenticated 401 once using fresh credentials and the same mutation key. On confirmed invalid credentials, end only the requesting session and clear its private UI. |
| P1 | Web uploads.tsx lines 73–79 creates a download link and clicks it after asynchronous private evidence retrieval. A logout or identity switch during the request does not cancel that action. | Cancel on unmount, check login generation again after blob retrieval, and suppress download or navigation from superseded sessions. |
| P2 | Android CustomerApiRepository.kt line 494 maps an AFN price to zero and truncates USD decimals. MainActivity.kt lines 1676–1677 and 1688–1689 filter and sort on this integer. A positive-priced AFN listing can appear below the cheapest USD listing or disappear under any positive minimum. | Compare decimal amounts with an explicit currency, and label range and sort behavior for mixed currencies. |
| P2 | Android MainActivity.kt lines 1759–1777 stores both languages, yet lines 1797–1798 and CustomerApiRepository.kt line 234 require text in the current editing language. A complete Dari-only draft opened in English requires redundant translated fields before submission. | Validate each field against either language, as specified in customer v1. |

The native store encrypts the refresh token using a project-specific Android Keystore alias and authenticated project data. Firebase replies undergo project, issuer and subject checks. The native HTTP client disables redirects. Android uploads read bounded bytes from content URIs and bind retry keys to purpose, name and byte digest. Web uploads use multipart bytes and retain the selected File on explicit retry. The web catalog sends legacy property links to the public website and customer links through the customer router. The Android instrumentation test enumerates 24 routes per language with fictional repositories, selects views via the view model, asserts visible markers and captures screenshots. Those checks do not exercise real Firebase login, device token persistence or HTTP writes. No independent visual or assistive-technology verdict was reached.

## SHA-256 inventory at report time

- 765B6FCF59EBD3F03B053C7211B65D4F776C8402D6EFCAFCB651FC84F2202064  .\apps\customer\src\account.tsx
- 38243EC0CEA417DDAE03286BB75D0AD38B027BBF79DC90324EAFFDDFCF1B188C  .\apps\customer\src\agency.tsx
- 10C875A06596ECF185A384763AB9CB1FAF5D26A74A4D2CF07854069A323539DE  .\apps\customer\src\api.ts
- 1E845D146BCA671171B114FE6F98B20A210A8CE3BAF7DAD2DBB13B87712C743B  .\apps\customer\src\auth.tsx
- 4186590A4C21E8F5323F0F2E0FD4D45071336A00FC41B6D55BDE1DF0F27FA886  .\apps\customer\src\catalog.tsx
- 9E24F2204BDACF39B6AF7AEF41698B486F36A8E02E540275F52B4090DF350281  .\apps\customer\src\customer.css
- 9A503F0A352805DDCD8E985FB0E39647C33C6DB65EB735EDCBF47977D399D3AF  .\apps\customer\src\i18n.ts
- 99F377BA8C3450C0B02CFB9FF3614EBD8044CD2F77E4C066395422DDBD4C8683  .\apps\customer\src\listings.tsx
- 1A51F062855EAB61270D2D543AF21316E3CE5C1E9E2AC002CD9B8A2EEAE3585D  .\apps\customer\src\main.tsx
- 9120C1EB9D403C0B5F0EC845D123CFEFBF24EA89D369237FBF549FE1297C7A2B  .\apps\customer\src\session.tsx
- E0BB7D45E6CD73D117ED4DAD2873D4A27B9AB536AB9CBD792A9B9B9410DE8E0E  .\apps\customer\src\ui.tsx
- 451107A05FAD145044D5D1421A2BA6A73856A5C8465A113F6FDA79E991CB187A  .\apps\customer\src\uploads.tsx
- 283790FF2916C6151AB26B79758323B4277B13A895C86F4C1360004A1F2B732B  .\customer-android\app\src\androidTest\java\com\attaieproperties\v2\CustomerScreenCoverageTest.kt
- 6475CC9FA91B46803471D016EB7F96E17778BA408BE330F7545E09F3A995C14F  .\customer-android\app\src\main\java\com\attaieproperties\v2\CustomerApiRepository.kt
- 535B10E818E1E456845ED5AF5FF3CC7AA5B3034452DAA93931F82B67BEF5F650  .\customer-android\app\src\main\java\com\attaieproperties\v2\CustomerTransport.kt
- AF8BC2F66B5D459D42DFB4B5F324CAA4B3BC6B4A748B7B3F4A48E298254BE15C  .\customer-android\app\src\main\java\com\attaieproperties\v2\MainActivity.kt
- 07F1BD1EDBBB8B2D493988503B2AD3BA70C929543D8D543D6432523F5D1B016E  .\customer-android\app\src\test\java\com\attaieproperties\v2\SessionSafetyTest.kt
- AE014F1EB04476CAA778C2D6118608A18ACFD197C224BAE27A738AA7FB8795DA  .\docs\api\customer-v1.md
