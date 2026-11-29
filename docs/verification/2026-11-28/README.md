# V2 local verification and delivery

Work is on `feature/customer-android-production-prep-20261128`, based on `1d0870f`. Target: `https://website.attaieproperties.com`, separate from V1. No live database or deployment was changed. The existing project carousel and explorer source were preserved.

## Implemented

Shared architectural UI, GSAP/Motion/Swiper web interactions, a real customer web application and PHP/MySQL service, Firebase authentication, owned listing lifecycle, company evidence and review, favorites, conversations, notifications and preferences. The native customer app preserves all 24 routes and uses Compose motion, encrypted refresh credentials and actual file uploads. Digital Vault now uses private storage, authenticated downloads, exact-origin rules, cancellation and a constrained Admin Electron bridge. Accounts remain free; the Individual publishing allowance is configurable.

## Local checks

| Area | Evidence |
| --- | --- |
| Root / staff / customer adapter | 29 / 77 / 8 tests passed |
| Website | 5 browser checks; 14 routes at desktop/mobile |
| Admin | 25 routes at desktop/mobile; navigation/focus/search controls |
| Staff | 8 login panels and 13 role/panel combinations; every allowed view, RTL and mobile |
| Customer web | 24 screens and mobile Dari; auth, listing, evidence, messaging, preferences and failure/revocation flows |
| Customer PHP | Unit/input, 9 auth/transport assertions and disposable MariaDB lifecycle fixture |
| Staff Firebase | 20 verifier and 15 login/provisioning assertions |
| Website backend | 67 inquiry and 26 private-chat HTTP/MySQL assertions |
| Vault | Real PHP/MariaDB workflow/origin/rollback checks, 3 browser cancellation checks and bundled Electron smoke |
| Packaged SQL | Four fresh schemas imported on MariaDB 11.4.5: 24 website, 46 staff, 4 submission, 13 customer tables; temporary databases removed |
| Packaged UI | 44 route/viewport startup cases with API unavailability explicitly simulated |
| Android | 22 unit tests and both 24-route language suites passed after final button-color and frame-settlement fixes; 48 fresh device screenshots retained |
| Sales Android | Refreshed web assets and debug APK build passed |

[Screenshot gallery](screenshots/index.html) · [Backend review](backend-review.md) · [Client initial review](client-review.md) · [Final independent review](final-review.md)

[cPanel/MySQL and Android Studio guide](../../deployment/2026-11-28-cpanel-and-android.md) · [Endpoint contract](../../api/customer-v1.md) · [Android setup](../../../customer-android/README.md) · [Customer web setup](../../../apps/customer/README.md)

Screenshots contain fictional fixtures. Hosted Firebase/Google and email delivery, cPanel headers/routing, the host's exact database engine, physical devices and private release signing remain manual acceptance checks. Debug APKs and local tests do not establish a live installation or store acceptance. Configure private credentials, an active intake branch and the Individual listing allowance before hosted testing. Migrate existing Vault files through the documented private-storage procedure. Vite emitted size warnings; builds succeeded.
