# Integrated project explorer — execution ledger

Scope: owner authorized December V2 Final as fallback after the private latest V2 repository returned 404. Feature branch only; never deploy to V1 or alter V1 data. Existing AGENTS.md identifies the testing deployment and separate V2 database.

## Implemented in this branch
- Read-only source-manifest validator and TypeScript contract in shared/.
- Existing admin ProjectForm includes ProjectImportReviewPanel, not a separate portal. File stays local in the browser. Shows inventory, source page references, assumptions, area reconciliation and payment schedules. No writes or public publication.
- Validator rejects duplicate unit IDs/positions, invalid level links, commercial claims on unverified input, invalid source page references, unsafe image paths, and inconsistent payment or area totals. Template totals recomputed using individual levels.
- Node test suite and private CLI (asset presence and safe resolved paths). This schema is tailored to source format 1.0, where type IDs identify positions within a floor template. Future repeated identical layouts on the same floor require separate position IDs or a revised contract.
- No raw developer PDF, image package, production credentials, or actual source catalog committed to this public repository.

## Evidence and limits
- Initial validator: ten direct JavaScript cases passed in execution environment; additional independent reconciliation valid/invalid checks passed.
- Reconstructed Deyaar manifest from extracted layout rows: 51 units, 16 layouts, 12 levels, 4 duplexes, 40 inferred units, 31 image references (checked against initial validator).
- Original Deyaar ZIP passed existing Python package consistency validation; its ten tests passed with explicit ZIP argument.
- Full clone, npm build, browser tests, PHP/MySQL integration and server verification not performed: network DNS blocked in local sandbox; GitHub connector supports source read/write but not shell builds. CLI added but not executed in this repository. The new panel is English-only in this increment.
- The review's publication flag is a UI/report statement, NOT a server-side publication gate. Existing public project endpoints expose current projects/units and have no verified draft gate for this importer. Do not insert unknown units or use Coming Soon as a private draft substitute.

## Usage in a checked-out V2 branch
Keep the Deyaar ZIP and extracted manifest/assets in a private directory outside public/. 
Run:
```sh
node --test tests/website/project-import-review.test.mjs
node scripts/review-project-import.mjs /path/to/private/deyaar.json
npm run build:admin
npm run build
```
In existing Admin > Projects > New Project, select deyaar.json under Review a project import. Review only: no records are saved.

## Next implementation dependencies
1. Inspect all existing catalog reads (public API, sitemap, staff, mobile) and add a server-side publication boundary; build migrations and transaction-safe idempotent draft import in the existing V2 database. Preserve existing records and role model.
2. Map approved media and per-level inventory into existing project units/visual-config. Existing polygon editor, PremiumProjectExplorer, facade/plan components and payment comparison are reuse targets; verify their actual behavior. Do not duplicate records for duplex levels or fake geometry.
3. Integrate approved payments, comparison, 3D asset loading, CRM, reservation concurrency, construction, customer portal, analytics, Android and n8n as requested. Implement only against existing contracts.
4. Execute full regression, role, browser and hosted tests. Verify cPanel target and backup before deployment. This chat has no cPanel MCP connection.
5. Keep Deyaar private until actual business inventory, prices, status, IDs, area differences, geometry and media rights are verified.
