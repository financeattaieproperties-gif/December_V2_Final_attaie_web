# Customer landing-page exploration

**REJECTED EXPLORATION:** The owner rejected all three directions as too AI-generated. Do not integrate them or treat the successful browser checks as design acceptance. The recovered Android master prompt and corrections are in `docs/superpowers/specs/2026-11-28-recovered-android-design-requirements.md`.

Three isolated previews adapt the existing 24-screen customer Android visual system to web. These are fictional-data design prototypes, not production routes or backend integrations. No sign-in, account creation, file upload, inquiry delivery, database write or payment takes place.

## View

From repository root:

```powershell
node docs/previews/customer-platform/build.mjs
python -m http.server 5318 --bind 127.0.0.1 --directory docs/previews/customer-platform/compiled
```

Open `http://127.0.0.1:5318/#explore`, `#welcome` or `#marketplace`. The page picker switches designs. Search, deal/type filters, saved state, sample details and locale changes operate locally. State does not represent a real customer account and resets on refresh.

## Directions

- **Explore:** closest adaptation of Android screen 06; horizontal desktop navigation, prominent search and three-column catalogue.
- **Welcome:** screen 01 introduction adapted to a desktop split hero with search; catalogue follows.
- **Marketplace:** persistent desktop customer navigation, two-column catalogue and owner account panel, adapted from screens 06/12.

All reuse the Kotlin brand palette, search/filter capsule, property card structure, rounded surfaces and five-tab mobile navigation. DM Sans/Tajawal fonts and photography are reused from existing project assets. Photography and sample listing facts do not assert real availability.

## Verification

```powershell
node node_modules/typescript/bin/tsc -p docs/previews/customer-platform/tsconfig.json
node docs/previews/customer-platform/check-preview.mjs
```

The browser script uses locally installed Microsoft Edge through Playwright. Set `ATTAIE_PREVIEW_BROWSER_CHANNEL` to another installed Playwright-supported channel if needed. It requires the preview server above. The script checks filters/search/saved navigation, sample details/Escape, Dari RTL, responsive overflow at 320/390/768/1024/1440 px, reduced-motion rendering and browser errors. Screenshots and `checks.json` are saved in `evidence/`. These checks do not prove full accessibility, mobile-device behavior, backend correctness or production readiness.

## References and tools

- Canonical customer design: `customer-android/app/src/main/java/com/attaieproperties/v2/MainActivity.kt`.
- 21st CLI: usage, search and retrieval of component 19080, Real Estate Search Hero by felipemenezes098: https://21st.dev/@felipemenezes098/components/hero-09. Used as composition research; no component source copied or dependencies installed. Current account reports hosted AI generation disabled.
- Motion installed package `motion/react`; reduced-motion guidance: https://motion.dev/docs/react-accessibility and https://motion.dev/docs/react-use-reduced-motion.
- Motion/21st MCP tools were not exposed during this run. CLI and local-library fallbacks were used explicitly.
- Matt Pocock codebase-design, brainstorming and frontend-design were applied to the proposed architecture/design. Two read-only source inventories and a separate design-builder review informed the design document.

The proposed full implementation design is `docs/superpowers/specs/2026-11-28-customer-and-staff-platform-design.md`. Production customer/backend/staff changes have not been made by this preview work. Concurrent Android source was preserved.
