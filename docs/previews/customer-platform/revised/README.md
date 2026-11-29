# Revised architectural landing variants

Owner-requested previews based on the recovered original 24-screen Android design. Current palette and action emphasis supersede the earlier prompt: neutral surfaces, blue primary actions, sparse positive green. The preferred direction is Variant 01 combined with Variant 02's cinematic project carousel, implemented as the first option below.

## View the three variants

While the local server runs:

- Variant 01, Architectural + cinematic carousel: `http://127.0.0.1:5318/revised/#architectural`
- Variant 02, Cinematic projects: `http://127.0.0.1:5318/revised/#cinematic`
- Variant 03, Editorial discovery: `http://127.0.0.1:5318/revised/#editorial`

The page picker switches variants. All use the original logo image, Inter/Manrope/Vazirmatn, shared six-color tokens, manual project carousel controls and restrained Motion transitions. No auto-advance, generated imagery, CSS gradients, inflated statistics or testimonials are used.

The architectural option balances everyday search with a large residence photograph and a subsequent panoramic project carousel. The cinematic option leads with project exploration before search. The editorial option puts a featured residence and compact recommendations first, then project exploration. All retain public website navigation; customer account workflows remain dedicated destinations rather than a homepage sidebar.

## Scope and truthful interactions

Search/deal/type filters, saving sample properties, carousel arrows/keyboard/swipe/selection, project/property detail dialogs, menu and language toggles operate locally. Sign-in and inquiry forms demonstrate shared styling and validation but explicitly report that no request was sent. These are fictional-data previews, not connected customer accounts or production backend workflows. Project studies do not create database records. Property photography does not assert actual location, availability or price.

## Shared package and app structure

`packages/customer-design-system` version 0.1.0 supplies the owner-confirmed palette. Revised previews consume its JSON tokens. The recovered enterprise target is documented at `docs/architecture/2026-11-28-recovered-enterprise-structure.md`: one repository, independently deployable applications, shared versioned packages, PHP/MySQL/Firebase, separate database permissions and retained native/desktop apps.

Customer Android was not edited. Native mapping of shared tokens and full customer/staff implementation remain separate work. The original green-primary brief is superseded by the user's latest blue-primary direction.

## Build and verify

From repository root:

```powershell
node docs/previews/customer-platform/revised/build.mjs
node node_modules/typescript/bin/tsc -p docs/previews/customer-platform/revised/tsconfig.json
python -m http.server 5318 --bind 127.0.0.1 --directory docs/previews/customer-platform/compiled
```

With the server running:

```powershell
node docs/previews/customer-platform/revised/check.mjs
```

The build is isolated from the repository's root Vite configuration and public API directory. The checks use installed Microsoft Edge via Playwright and cover carousel, filters, saved properties, detail/inquiry views, native-dialog focus/Escape, mobile menus, EN/Dari direction, horizontal overflow from 320 to 1440 px, reduced-motion rendering and a normal-motion transition. `evidence/checks.json` and screenshots record actual results. This is not a complete accessibility, device or backend audit.

## Sources and licensing

Photographs reuse the exact Unsplash image IDs from the original complete Android HTML reference, at appropriate preview resolutions. No new AI images were generated. Image/font source URLs and download outcomes are recorded in `assets/sources.json`. Inter, Manrope and Vazirmatn were obtained from Google Fonts' source repository and self-hosted here with their OFL licence files; rendering makes no remote font/image requests.

21st CLI search and retrieval were used for carousel research: Wheel Carousel by harshjadhavconnect, component 31538 (`https://21st.dev/@harshjadhavconnect/components/wheel-carousel`). No registry source was copied; its wheel/rotation treatment was not adopted because the owner requested restrained interactions. The previous Real Estate Search Hero retrieval and existing `src/components/ui/expanding-cards.tsx`/`MotionCarousel.tsx` informed component relationships. Local `motion/react` implements the preview. Motion and 21st MCP tools were not exposed; no hosted 21st AI generation was used.
