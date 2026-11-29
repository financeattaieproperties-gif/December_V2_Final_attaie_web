# Recovered enterprise app structure

Date: 2026-11-28. Applies to the V2 testing platform. Owner requested that the previously agreed app structure be recovered and applied alongside the landing-page work.

## Owning source

Existing local audit clone:

`C:/Users/RoheenAhmadi/Documents/Codex/2026-11-28/referenced-chatgpt-conversation-this-is-an/work/pr2-review`

Ref: `origin/architecture/enterprise-platform-foundation`.

Commit: `378b6160acfb7ce1d951632752e5dea5dd841212`.

Owning documents: `docs/architecture/enterprise-platform.md` and `deployment/enterprise/applications.json`. The architecture document states **"Status: approved target; incremental migration."** The original owner acceptance message was not recovered from currently accessible chat records. This document therefore distinguishes the recorded approved target from the incomplete history receipt. The owner now explicitly asks to apply that structure.

## Structure to preserve and follow

- One repository, route-based independently deployable applications, shared versioned packages.
- Existing React/Vite, native Kotlin/Compose, PHP/MySQL and Firebase identity. No framework rewrite or microservice migration for launch.
- Existing Apache `.htaccess` gateway and manual cPanel workflow. No new Nginx/SSH requirement.
- Each app eventually owns its source, tests, `AGENTS.md`, build and release pipeline. Separate packaging first; extract existing shared staff source incrementally.
- One logical backend does not mean one merged database. Preserve website, CRM and submissions ownership, database permissions and private configuration. Use additive migrations and backward-compatible contracts.
- Universal staff portal routes by the authenticated, active MySQL-backed role. API authorization still enforces actor, permissions, branch/ownership and state. Customer and Website Admin identity are separate scopes.
- Keep existing customer Android, staff Android, iOS and desktop applications until replacement workflows pass acceptance. Do not silently consolidate them or replace the existing 24-screen customer app with an assistant-proposed 46-screen inventory.
- HR remains within Management unless explicit role/permission migration is authorized. Do not revive retired roles through client navigation.

## Recovered app map

| Application | Route | Recovered source/target | Current evidence |
|---|---|---|---|
| Public website | `/` | `src/` | Existing; independent extraction not established |
| Staff portal | `/portal/` | `apps/portal` | Planned in owning manifest, absent current checkout |
| Customer web | `/customer/` | `apps/customer` | Planned; 24-screen web parity still outstanding |
| Website Admin | `/admin/` | `admin-panel` | Existing, separate authentication migration scope |
| CEO | `/ceo/` | Existing `apps/staff`; isolated `apps/ceo/build.mjs` pilot | Pilot exists on recovered branch, absent current checkout |
| Management | `/management/` | Existing shared `apps/staff` | Existing |
| Sales Leader | `/sales-leader/` | Existing shared `apps/staff` | Existing |
| Sales | `/sales/` | Existing shared `apps/staff` | Existing |
| Call Center | `/callcenter/` | Existing shared `apps/staff` | Existing |
| Finance Manager | `/finance/` | Existing shared `apps/staff` | Existing |
| Marketing | `/marketing/` | Existing shared `apps/staff` | Existing |
| Engineering | `/engineering/` | Existing shared `apps/staff` | Existing |
| Customer Android | Native app | `customer-android` | Existing, concurrent preparation; preserve all 24 routes |

Current parent checkout baseline is `1d0870fd35cfda6b2dd1a044688e6459150ed1fd`. It does not contain the recovered enterprise architecture document, manifest, CEO build entry or staff routing helper. Their presence on the branch is not proof of integration, build success or deployment. No merge/cherry-pick was performed in this work.

## Application to current landing work

1. Keep all three design previews isolated in `docs/previews/customer-platform/revised/`; their build writes only `docs/previews/customer-platform/compiled/revised/`. It does not regenerate sibling dashboards or copy a backend.
2. Introduce private versioned `packages/customer-design-system` for the owner-confirmed palette/semantic tokens. The revised previews consume it directly. This is the beginning of shared design ownership, not a completed component library.
3. Retain public property/project discovery and public website navigation on the landing page. Account, inquiry and customer dashboard journeys belong to the customer application and must share the design system without being merged into a staff-like homepage.
4. Native Android will map the shared token contract to native resources/Compose; its source remains unchanged in this task. Existing staff UI Variant 1 remains its own visual contract.
5. Full implementation must establish the app boundaries and isolated build entry points deliberately. Root `npm run build` is not evidence that independent release ownership exists.

## Owner's latest visual decision

Exact palette: `#FFFFFF`, `#F6F8FA`, `#171A1F`, `#545454`, `#298FCE`, `#19A64F`. Neutral surfaces dominate; blue is the primary action color; green appears sparingly in positive states. This supersedes older green-primary recommendations. Preferred landing composition is Variant 01 combined with Variant 02's cinematic project carousel.

Three new previews compare architectural/search-first, cinematic/project-first and editorial/featured-residence layouts. They are not the rejected Explore/Welcome/Marketplace variants. Preserve original Android hierarchy, logo and photography principles across future property discovery, project details, inquiries, sign-in, registration and customer dashboards.

## Release and evidence boundaries

The recovered branch selected CEO as the first isolated packaging pilot, with preview disabled and a SHA-256 manifest. Its ledger still recorded build/tests, portal, customer/admin migration and independent app boundaries as pending. Verify current candidate/source before adopting it. Manual V2 testing upload follows CI/staging acceptance and rollback preparation. No V1/main-domain deployment, destructive migration, merge or app-store release is authorized by the current preview work.
