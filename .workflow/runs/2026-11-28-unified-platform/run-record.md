# Customer and staff platform run

## Latest candidate: revised architectural variants

Owner requested three new variants using the recovered original Android design. Current palette: white `#FFFFFF`, canvas `#F6F8FA`, ink `#171A1F`, muted `#545454`, primary blue `#298FCE`, sparse positive green `#19A64F`. This supersedes historical green-primary advice. Preferred composition is Variant 01 plus Variant 02's cinematic project carousel; that hybrid is the new default.

New candidate is `docs/previews/customer-platform/revised/`; isolated output `docs/previews/customer-platform/compiled/revised/`. URLs: `/revised/#architectural`, `#cinematic`, `#editorial` on local loopback port 5318. All three use original-reference Unsplash photographs, self-hosted licensed Inter/Manrope/Vazirmatn, unmodified official logo, manual Motion carousel and neutral surfaces. No generated imagery, CSS gradients or fabricated business statistics. The old rejected variants below are historical evidence only.

The owner also requested recovery/application of the agreed app structure. Read-only explorer found `origin/architecture/enterprise-platform-foundation` commit `378b6160acfb7ce1d951632752e5dea5dd841212` in the existing PR audit clone. Its owning architecture document records an approved target: one repo, independent route apps, shared versioned packages, PHP/MySQL/Firebase, separate database ownership, cPanel and retained native/desktop apps. Original acceptance message was not recovered. Current checkout predates that branch; no merge/cherry-pick performed. Source and current gaps are recorded in `docs/architecture/2026-11-28-recovered-enterprise-structure.md`.

Applied shared-package ownership by adding private `packages/customer-design-system` version 0.1.0 and importing its tokens into the revised previews. Future `apps/customer`, `/portal/` and department builds remain implementation work; no claim that full enterprise migration is complete. Native customer Android source and concurrent work were preserved.

Latest verification:

- `node docs/previews/customer-platform/revised/build.mjs`: PASS, exit 0.
- `node node_modules/typescript/bin/tsc -p docs/previews/customer-platform/revised/tsconfig.json`: PASS, exit 0.
- `node docs/previews/customer-platform/revised/check.mjs`: PASS, exit 0, all three variants, no browser errors. Covers carousel controls/selection, search/deal/category, saved properties, detail/inquiry views, keyboard dialog focus/Escape, mobile menus, EN/Dari and 320–1440 px overflow, reduced and normal motion.
- Initial keyboard test found native dialog focus could reach body during Tab cycling. Added explicit first/last focus cycling and reran the checks successfully.
- Owner-tagged Carousel Growth Engine reviewed desktop first views and relevant source: PASS for revised visual direction; no material defect. Its verdict is limited to desktop design, not backend/release QA. Parent performed browser and mobile/RTL checks.
- Screenshots and results: `docs/previews/customer-platform/revised/evidence/`.
- 21st CLI search/retrieval of Wheel Carousel component 31538 was used as research; no registry code copied. Rotating-wheel behavior not adopted. Local Motion used; MCP tools unavailable. No hosted generation or new dependency installation.

Latest SHA256 candidate digests:

- Revised `main.tsx`: `086FCFE826ED614BEB6840602AC3A95359175EC083DFB2BB9296F8FF69BF6F8E`
- Revised `styles.css`: `D3B0073394C17AB92E159D08C39F321030103DC3271C0521CD3C520D7D2BBE27`
- Revised compiled `index.html`: `2C0BC694D0D5CB0A44F5656AF1163CE993FB1250D49AE9924E4D9DDF0FC93256`
- Shared `tokens.json`: `8AC3B7AC0EE7E9780D9D1D506B6134D9CF88D9547DC80D3470EDC8F91EC0C023`

Current handoff scope: three verified design previews, shared tokens and recovered app-structure analysis. Sign-in/inquiry actions are explicitly unconnected previews; complete authenticated customer/staff backend implementation, native adapters, independent release QA and deployment remain outstanding. No V1/external database operations, commits, pushes or deployment occurred.

## Current owner correction

The owner REJECTED the three landing directions as "very ai" and requested recovery of Android development-session requirements. The previous approval question is resolved as rejection, not pending approval. Do not integrate the rejected previews. Recovered the actual master-prompt turn from a saved successful read of `Android App Breakdown`, plus direct user requirements and original HTML/screenshots. Recorded source locations and design corrections in `docs/superpowers/specs/2026-11-28-recovered-android-design-requirements.md`. Current access remains free; the old individual cap was not explicitly removed by that pricing change. The earlier disabled-cap builder default is withdrawn.

User tagged Carousel Growth Engine; assigned it read-only critique of original-versus-rejected visual direction. No social publishing task, external writes or Android source edits were authorized by that tag. Existing candidate digests below refer to the rejected exploration; the design-document digest is superseded by this recovery update.

- Date: 2026-11-28.
- Mode/scope: PROFESSIONAL / FULL requested; current candidate is discovery, proposed design and isolated landing previews.
- Owner: user confirmed both customer and staff platforms. User's 24 customer Android screens are canonical for customer web design. Staff UI Variant 1 retained.
- Baseline: `1d0870fd35cfda6b2dd1a044688e6459150ed1fd`; pre-existing untracked `customer-android/` contains concurrent production preparation. No edits to that folder.
- Environment: local Windows checkout. No V1, external writes, databases or deployment operations.
- Completion gate: production implementation awaits review of concrete design and resolution of consequential business rules. Preview code is a throwaway exploration explicitly requested by the user, not a real backend/client implementation.

## Tools and decisions

| Capability | Actual use | Limit |
|---|---|---|
| Startup/Caveman/brainstorming | Loaded in order at session start | Design approval required for full implementation; previews use spike exception |
| Fullstack development | Discovery, boundaries, run record, two read-only explorers | No full implementation/QA verdict yet |
| 21st UI exploration/CLI | `usage --json`, search, retrieve component 19080 | MCP not exposed; hosted AI explicitly disabled; no generated design claim |
| Motion | Existing local `motion/react`, reduced-motion-aware preview interactions; official docs checked | Motion MCP not exposed |
| Read-only staff explorer | Inventory of staff routes/modules/gaps | No staff implementation changes |
| Read-only customer explorer | Android route/repository and concurrent-run inventory | No Android implementation changes |

## Candidate files

- `docs/previews/customer-platform/main.tsx`, `styles.css`, `build.mjs`: isolated fictional-data landing previews, not imported by production source.
- `docs/superpowers/specs/2026-11-28-customer-and-staff-platform-design.md`: proposed full platform design, route map, contracts, data/auth/migration/QA/release boundaries.
- This run record.

## Verification

| Check | Command / evidence | Result |
|---|---|---|
| Preview production build | `node docs/previews/customer-platform/build.mjs` | PASS, exit 0; Vite build isolated from production root config/public directory |
| Preview strict types | `node node_modules/typescript/bin/tsc -p docs/previews/customer-platform/tsconfig.json` | PASS, exit 0 |
| Browser interactions/responsive/locale | `node docs/previews/customer-platform/check-preview.mjs` using installed Edge | PASS, exit 0; all 3 variants; zero console/page errors; `evidence/checks.json` |
| Screenshots | `docs/previews/customer-platform/evidence/` | Desktop, mobile EN and mobile Dari for each variant; visual inspection performed |
| Earlier failed check | Browser launch lacked bundled Chromium; then favicon 404 | Used existing installed Edge; added data favicon and re-ran successfully |
| Design builder check | Fresh reviewer returned 4 consequential questions | Resolved/proposed in design: existing-property inquiries keep CRM routing; no expiry during free phase; branch-scoped Manager and CEO permissions; provider Etisalat integration explicitly unavailable until configured/tested |

Scope of browser checks: sample catalogue, Buy/Rent, type/query filters, saved navigation, details modal/Escape, language/RTL, horizontal overflow at 320/390/768/1024/1440 px and reduced-motion rendering. No complete accessibility audit or physical-device test claimed.

Frontend critique repaired skip-link leakage, added self-hosted DM Sans/Tajawal, isolated LTR price text and trapped dialog focus. Build/type/browser checks were rerun after these changes.

No full-platform test or deployment success claimed. Full-app QA gate remains pending; self-performed preview checks are not independent release QA.

## Skill application

Owner explicitly requested Matt Pocock, brainstorming and frontend design. Read the plugin's codebase-design SKILL.md and the other two SKILL.md files. Added deep Module/Interface/Seam/Adapter design and test surfaces to the proposed design; retained Android styling instead of a new generic design. Removed unnecessary free-phase billing/entitlement endpoints and tables. Required full design approval remains outstanding under brainstorming's hard gate. Three previews are the requested isolated exploration.

Follow-up builder review after free-policy and interface revisions: "Nothing important left"; no material contradiction found for planning. This is a design-builder review, not implementation QA.

## Candidate digests

SHA256 at handoff:

- `docs/previews/customer-platform/main.tsx`: `6A62F07988FA77B6987130AB63C6CC6C911B533599DF64A860B2C26911DE0939`
- `docs/previews/customer-platform/styles.css`: `6669D42055FC24D9024C130A71E053B168FAED07C87EF3D18A0E46E2A52CEE44`
- `docs/previews/customer-platform/compiled/index.html`: `BE9A1F43C8FB73D02994CA0F19F9223E826016668ACAB883597898D23A19A50B`
- `docs/superpowers/specs/2026-11-28-customer-and-staff-platform-design.md`: `E3C6AB698966144261C3DE72AAA5A0A6B5FCB747415724B068F107A29FDC80A2`

The compiled index references its hashed JS/CSS/assets. Digests identify the design preview candidate only; they are not a release manifest or full-platform readiness claim.

## Open items

- Owner resolved pricing: free for now. Both account types have no subscription/payment gate. Builder default stated in chat: listing caps disabled during the free phase. Agency verification and listing review remain required.
- Selected landing direction and review of proposed full design/iOS approach remain open.
- Full implementation, native adapters, customer/staff integration, QA and release packet are outstanding.
- Preserve the Android work and coordinate before integration. Avoid old README assertions when current run evidence differs.
