# Attaie Properties - Unslop design audit

Date: November 30, 2026

Candidate: `feature/customer-android-production-prep-20261128`, commit `bf0aa81`

Live pages reviewed: `https://attaieproperties.com`

Scope: read-only screen analysis. No application source edits, publishing, messages, uploads, preference saves, database changes, or deployment.

## Assessment

The existing visual foundation should stay. Neutral surfaces, blue primary actions, restrained green status colors, real property context, and the split-rail staff navigation already provide a coherent system. Most screens need focused correction and polish. A replacement theme would not resolve the main problems: misleading data graphics, incomplete Dari content, content credibility, and task hierarchy.

The public homepage has a clear Kabul-specific headline and relevant property imagery. Customer screens are calmer and more complete after their requests settle than the earlier captures suggested. The largest confirmed layout defect is Website Admin's Site Visits calendar.

## Evidence and method

- Reviewed the saved staff, customer, public, and Website Admin comparison sheets in this directory.
- Rechecked relevant source without editing it.
- Captured 43 settled live views: 14 public desktop/mobile views, 20 customer desktop/mobile views, three public RTL views, and six customer mobile RTL views.
- Public desktop viewport: 1440 x 960. Customer desktop: 1440 x 950. Mobile: 390 x 844.
- All 34 settled English captures reported no horizontal document overflow, no detected loading placeholders, and no failed visible images at capture time. All nine RTL samples reported no horizontal document overflow.
- Customer data mutations were blocked during the new browser review. Only existing fictional QA accounts were used. The disabled temporary CEO was not used or re-enabled.
- Reduced motion was requested. This is not a complete normal-motion, keyboard, screen-reader, or contrast audit.
- Staff and authenticated Website Admin findings use the existing saved evidence and source. Those authenticated panels were not freshly retested in this continuation.
- `settled/results.json` records the English run. `settled/customer-rtl-results.json` is authoritative for customer RTL. The customer entries in the earlier `settled/rtl-results.json` were captured after reload restored English and must not be counted as RTL verification. Their PNGs were subsequently replaced with confirmed RTL captures.

## Prioritized findings

### P1 - Correct misleading metrics before visual polish

Marketing and Engineering display preset historical sparkline points, including points forced to at least one when current counts are zero. Finance also uses fixed SVG point strings for KPI trends. These graphics imply measured history that the source does not supply.

Evidence: `apps/staff/src/components/MarketingWorkspace.tsx:247`, `EngineeringWorkspace.tsx:205`, and `FinanceWorkspace.tsx:136`; saved `staff-2.jpg`.

Website Admin Overview always renders `100% Attributed` and `Primary Inbound Driver: Attaie Portal (SEO)`, including the saved zero-inquiry state. These assertions are hardcoded in `admin-panel/src/pages/Overview.tsx:745` and `:764`.

Recommendation: retain the required KPI/chart design, but derive every line, attribution percentage, and primary source from actual records and a named period. With no usable history or denominator, show a neutral unavailable state. Do not substitute synthetic trends for empty data.

### P1 - Repair Website Admin's calendar layout

The authenticated Site Visits review confirmed that weekdays and dates stack vertically in Calendar View. List View opened successfully. The calendar depends on `grid grid-cols-7` classes in `admin-panel/src/components/ui/FullscreenCalendar.tsx:100` and `:106`.

Recommendation: verify that the deployed admin stylesheet supplies the calendar grid rules, then check weekday/date alignment and narrow-screen behavior. Missing or overridden grid CSS is a hypothesis; the root cause was not established by this audit.

### P1 - Complete public Dari content and mixed-text direction

The fresh RTL samples set `dir=rtl` and mirror the broad layout, but content remains incomplete:

- Agents retains its English hero, profiles, filters, verification badges, and actions.
- About retains English timeline descriptions and portfolio captions.
- Contact retains English contact details, form content, and office-directory headings.
- Phone-number groups and the plus sign reorder in several RTL contact and agent sections.
- About mixes Western metric digits with Persian dates and translated numerals.
- Computed Dari letter spacing is nonzero in several headings and labels. Examples include 3.6px on About's location label, -1.2px on its heading, and 3px on Contact's eyebrow.

Evidence: `settled/desktop-about-rtl.png`, `desktop-agents-rtl.png`, and `mobile-contact-rtl.png`; untranslated strings in `src/pages/AgentsPage.tsx`, `src/components/about/AgentsDirectoryContent.tsx`, and `ContactSectionContent.tsx`.

Recommendation: translate interface-owned text, keep Tajawal, set Dari tracking to zero, use adequate script line height, choose a consistent numeral policy, and isolate phone numbers with LTR direction. User-entered names and listing titles may legitimately remain in their original language.

### P1 - Remove unsupported trust presentation from fallback content

The live Agents page presents three named advisors using a building exterior, an apartment interior, and a villa image as portraits. It labels them `Verified Senior Advisor` or `Verified Specialist`. Source initializes and restores these fallback records when the API is empty or fails (`src/components/about/AgentsDirectoryContent.tsx:11-65`). The badges are unconditional.

Recommendation: use approved staff records and portraits, or an honest directory-empty state. Display verification only when backed by an actual verification state. An API failure should not silently become a populated, apparently verified directory.

About's `500+` properties and `1,200+` families/investors are hardcoded (`src/pages/AboutPage.tsx:264-265`). They may represent historical business totals; an empty current catalog does not disprove them. Their provenance was not verified. Confirm their source and period before retaining them as trust evidence.

### P2 - Put CEO work ahead of the expanded roster

In the saved CEO Team Tasks view, the expanded roster occupies most of the first screen and pushes the task queue below it. Names repeat across the roster and department breakdown. Role, branch, and authority pills compete with the work itself.

`DepartmentRosterStrip.tsx:293` expands the breakdown by default on Team Tasks. `apps/staff/src/main.tsx:1540-1558` gives Assign task and New entry the same primary button class.

Recommendation: prioritize the task queue; keep a compact roster summary with an explicit expansion control. Keep role/branch context available without repeating it on every surface. On Team Tasks, Assign task should lead and New entry should be secondary.

### P2 - Improve public task access and empty-state accuracy

- Properties repeats Buy/Rent/Commercial controls in the header and filter panel. Its unfiltered zero-result state says filters caused the absence and leads with Clear All. Distinguish no published inventory from a filter mismatch.
- Projects settles correctly to zero developments. The populated project presentation and detail explorer could not be judged against real records. Keep the user's rejection of the cinematic project carousel as a constraint for future work.
- On mobile Contact, the inquiry form begins roughly 1,500px down the page, after social links, hours, and callback content. The hero promises a form below but gives no direct jump to it. Offer a clear form anchor or prioritize the form in a separately scoped layout change.
- The floating chat control overlaps the Home search panel in the 390px capture. Its fixed placement should avoid key filter controls.
- Large patterned mastheads, repeated uppercase eyebrows, broad claims, and repeated social-link groups add visual weight across About, Agents, and Contact. Reduce decoration and repeated copy without erasing Kabul context or useful contact information.

### P2 - Clarify customer next steps without redesigning the portal

Settled Dashboard, Profile, and Inquiries screens loaded for both account types. The earlier Loading captures were premature; they do not establish a persistent loading bug.

Dashboard already has one clear blue Add listing action and an outlined email-verification action. Keep that hierarchy. Explain what email verification enables and, for companies, separate company approval status from ordinary workspace links. The company verification link currently has the same treatment as My listings, Inquiries, and Notifications.

Profile has separate account-details and preference forms, both with an equally prominent `Save changes` button. Use distinct labels such as Save profile and Save preferences, with form-specific confirmation. Inquiries has a valid empty state but no explanation of received versus sent inquiries; add one brief contextual sentence. Saved already supplies a useful explanation and Explore properties action.

Customer mobile RTL correctly mirrored the sampled Dashboard, Profile, and Inquiries screens, including bottom navigation and the back arrow. Long QA email addresses wrapped without document overflow. Metric digits remained Western while dates used Persian forms; apply an intentional numeral policy. The header language choice reverted to the saved English preference after full reload in the initial attempt; clarify temporary versus saved language behavior without changing preferences during an audit.

### P3 - Reduce repeated staff chrome and technical copy

The split-rail foundation is consistent across the role samples. The contextual links plus All Modules list repeat navigation, while small Core/CRM/Ops/Work tags add scanning work. Preserve the required two-tier navigation, but reduce redundant metadata and clarify contextual versus global groups.

Marketing repeatedly exposes implementation terms such as `Submissions DB` and `Isolated Third Database`. Use operational wording such as Published submissions when database architecture does not affect the user's decision. Department banners, dense uppercase labels, repeated summary pills, and 11px table labels deserve a shared readability pass. Green should distinguish actual positive status or change; zero counts do not need automatic celebratory treatment.

## Coverage by screen

| Area | Screens reviewed | Evidence and limits |
| --- | --- | --- |
| Public Home | Desktop and mobile, full page | Fresh settled capture; clear Kabul positioning; empty catalogs; chat/search overlap on mobile |
| Public Properties | Desktop and mobile | Fresh settled empty result; populated cards, map interaction, and property detail remain untested |
| Public Projects | Desktop and mobile | Fresh settled empty catalog; populated carousel and project/unit explorer remain untested |
| Public About | Desktop/mobile English; desktop Dari | Fresh settled captures; hardcoded claims, English timeline, tracking and number-direction findings |
| Public Contact | Desktop/mobile English; mobile Dari | Fresh settled captures; form depth and translation gaps; nothing submitted |
| Public Agents | Desktop/mobile English; desktop Dari | Fresh settled fallback directory; no profile contact action was triggered |
| Public Careers | Desktop and mobile English | Fresh settled empty announcements; detail/application screens not tested |
| Customer individual and company | Dashboard, My listings, Saved, Inquiries, Notifications, Add listing step 1, Profile | Seven fresh desktop screens per account; existing fictional draft visible; no records changed |
| Customer mobile | Dashboard, Profile, Inquiries for both account types | Fresh English and confirmed RTL samples; other mobile routes not tested |
| CEO | Overview and Team Tasks | Saved authenticated screen evidence; no fresh CEO session |
| Manager | Overview and shared workspaces; Tasks, Contracts, Vault examples | Saved screenshots; Vault example still shows loading, so its settled content is not rated |
| Call Center | Follow-ups and shared CRM shell | Saved role comparison; empty records limit row-density judgments |
| Sales agent | Leads, pipeline, shared navigation | Saved role comparison; notification prompts compete with the work |
| Sales team leader | Leads analytics and Weekly Leaderboard | Saved role comparison and leaderboard capture; mostly zero data |
| Finance manager | Finance Ledger, KPIs, cashflow and approval tables | Saved role comparison and source; fixed KPI sparkline finding |
| Marketing manager | Marketing pipeline, entry form, channel chart | Saved role comparison and source |
| Videographer | Marketing pipeline and shared shell | Saved role comparison and shared implementation |
| Editor | Marketing pipeline and shared shell | Saved role comparison; submissions navigation exists; populated editing states not rated |
| Architect | Engineering deliverables and review region | Saved role comparison and shared implementation |
| Graphic designer | Engineering deliverables and review region | Saved role comparison and shared implementation |
| 3D visualization engineer | Engineering deliverables and review region | Saved role comparison and shared implementation |

## Website Admin module coverage

The earlier authenticated note records all 13 modules opening. This is module-open evidence, not verification of every populated, edit, or responsive state.

| Module | Observed state / audit limit |
| --- | --- |
| Overview | Saved rendered dashboard; misleading attribution claims confirmed in source |
| Properties | Empty list opened; populated cards/forms not rated |
| Projects | Empty list and occupancy state opened; populated explorer not rated |
| Digital Vault | Empty root after refresh; file previews/uploads not rated |
| Tasks (Submissions) | Existing synthetic Submitted record appeared; approval workflow not exercised |
| Leads | Empty pipeline/list opened; populated funnel not rated |
| Live Chat | Inbox/listener opened; no messages sent; conversation density not rated |
| Site Visits | List opened; Calendar grid failed |
| Agents & Employees | Empty directory opened; contrasted with the public fallback directory |
| Branches | Empty list opened; edit/detail states not rated |
| Careers | Empty announcements opened; application workflow not rated |
| SEO & Metadata | Editor and sitemap monitor opened; save behavior not exercised |
| Settings | Settings and hero preview opened; nothing saved |

## Retained direction

- Product: property discovery and coordinated property work for Kabul customers and Attaie staff.
- Character: local, calm, accountable.
- World: Kabul districts, buildings, plans, documents, and actual customer work.
- Moments: property imagery publicly; accurate work queues and real data graphics inside accounts.
- Signature: district, project, and unit context attached consistently to the relevant property or task.

Keep the logo, neutral surfaces, blue actions, restrained green status treatment, self-hosted fonts, English/Dari support, and dashboard split-rail. Do not apply generic AI-template decoration or introduce a cinematic carousel.

## Recommended order and remaining gaps

First fix data truth, fallback credibility, the calendar grid, and public Dari defects. Then improve CEO task priority, public mobile contact access, empty-state guidance, and customer form labels. Finish with shared spacing, type, contrast, and restrained motion.

Staff/Website Admin mobile and full RTL visual coverage remains incomplete. Populated public property/project details, populated customer conversations, later listing steps, review drawers, validation/error states, keyboard/screen-reader behavior, normal-motion behavior, and native Android/iOS/Desktop wrappers were not established by this audit. Prior functional pass counts are not design approval.

Application files changed: none. Git working tree remained clean. Only local audit screenshots, result metadata, and this report were generated. No build or deployment was performed.

Method credit: Unslop by Damir Sokolovsky, https://heydamir.design/unslop, CC BY 4.0. This report applies its audit method within Attaie's existing design constraints.
