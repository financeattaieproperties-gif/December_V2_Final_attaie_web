# Recovered Android design requirements and web corrections

Date: 2026-11-28. Status: recovered evidence for correcting the rejected landing-page exploration. This supersedes the visual recommendations in `2026-11-28-customer-and-staff-platform-design.md`; it does not approve an implementation or change the existing Android design.

Latest owner update after recovery: build three variants; use exact neutral palette `#FFFFFF #F6F8FA #171A1F #545454 #298FCE #19A64F`; **blue primary actions**, sparse green positive states, restrained decoration; extend the design system to property/project discovery, inquiries, auth, customer dashboards and native Android. Preferred composition: Variant 01 plus Variant 02's cinematic project carousel. These explicit current choices supersede the historical green-primary and typography-inheritance assumptions below. Revised previews live in `docs/previews/customer-platform/revised/`, and shared tokens in `packages/customer-design-system`. The recovered enterprise structure is recorded in `docs/architecture/2026-11-28-recovered-enterprise-structure.md`.

## What the owner corrected in this chat

- Build both the customer platform and staff platform.
- The existing 24 Android screens must retain their format and style; carry that same style onto customer web.
- Make access free for now.
- Reject the three proposed Explore/Welcome/Marketplace previews: they look too AI-generated. Search the Android development sessions for the original requirements instead.
- Apply Matt Pocock, brainstorming and frontend-design workflows. The Carousel Growth Engine agent was subsequently tagged; its assignment here is critique of the recovered design direction, not a social publishing task.

The rejected previews must not be presented as selected, approved or ready to integrate. Browser/build checks only proved those previews rendered and operated locally; they did not establish design acceptance.

## Recovered source trail

| Evidence | Exact location | What it establishes |
|---|---|---|
| Original source conversation | ChatGPT `Android App Breakdown`, ID `6b082b34-9528-83eb-a1f6-4acebe4fbb39` | Original master prompt and later platform discussion |
| Saved read of original chat | `C:/Users/RoheenAhmadi/.codex/sessions/2026/11/27/rollout-2026-11-27T13-34-02-01a21eed-f0e9-7fe1-a802-c8f34aa0344a.jsonl`, line 34 | Actual cached tool result, including the 24-screen master prompt and user request to generate the screens |
| Master-prompt turn | `2910888f-8ff8-44b6-ba83-41926bb07e8a` in that cached read | User: "give complete prompt to create all the screens . i will create them and give them to you"; assistant supplies the design brief later used to generate the uploaded prototype |
| Later original-chat read | `C:/Users/RoheenAhmadi/.codex/sessions/2026/11/28/rollout-2026-11-28T10-26-24-01a22368-8826-72a1-868c-3b32ae82808f.jsonl`, line 41 | Direct PHP/MySQL request and later Android discussion; separates proposed 46-experience expansion from existing 24 screens |
| User web-parity correction | Same November 28 rollout, line 224 | "the website will also can do everything that andoid app can yes?" |
| Individual/company/Firebase requirements | `C:/Users/RoheenAhmadi/.codex/sessions/2026/11/26/rollout-2026-11-26T21-38-52-01a21b83-7e85-7d41-982c-938499956e33.jsonl`, lines 89–189 | Firebase, common backend, desktop website access, mobile apps, account types, contact/company documents and original quota/subscription intent |
| Actual complete visual artifact | `C:/Users/RoheenAhmadi/Downloads/attaie_properties_v2_complete_24_screen_android_design_system.html` | Full English 24-screen design, typography, photo hierarchy and annotations |
| Bilingual artifact caveat | Similarly named `...design_system (1).html` | Earlier audit found it truncated. Never treat the complete English artifact as proof of completed bilingual/RTL delivery. Current EN/Dari requirement remains. |
| Kotlin implementation | `customer-android/app/src/main/java/com/attaieproperties/v2/MainActivity.kt` | Existing screen/state contracts and accessible adjusted colors; preserve concurrent implementation work |
| Historical screenshot evidence | `C:/Users/RoheenAhmadi/Documents/Codex/2026-11-27/referenced-chatgpt-conversation-this-is-an-2/outputs/evidence/01.png`, `06.png`, `10.png`, `12.png` | Screenshots of the original HTML reference from its audit, not Android runtime or new browser verification |

The original ChatGPT conversation could not be opened directly through the current thread tool (durable-host lookup failed). Its earlier successful read receipts were recovered from local session records. This recovered source is stronger evidence than a remembered summary, but does not establish later changes not present in those receipts.

## Confirmed owner requirements versus earlier assistant proposals

Direct owner statements establish existing-screen preservation, customer web/Android parity, Firebase identity, PHP endpoints with MySQL, one shared backend, Individual/Company accounts, customer and staff scope, current free pricing and current rejection of the previews.

The 24-screen master prompt was assistant-authored in response to the owner's request and then used to generate the artifact the owner uploaded. Its design requirements are the relevant reference because the owner now explicitly says to retain those screens on web. It is not evidence that every suggested backend behavior was implemented.

The later **46 screens and experiences**, multi-module Gradle structure, single consolidated staff Android app and exact proposed PHP endpoint names were assistant recommendations. Do not silently promote them to owner-approved changes or replace the user's 24-screen app with them.

## Actual design brief recovered

Style name: **Modern Architectural Luxury**. Brand tagline: **Gateway of Transparent Dealings**.

The master prompt explicitly says: "Do not create generic templates. Do not copy competitors."

### Brand and visual rules

- Use the official Attaie logo image exactly as supplied. No hand-rebuilt wordmark, duplicated tiny logo plus a second invented brand label, recolored logo or oversized lockup. The prototype's hand-drawn SVG is a known artifact limitation, not the production logo source.
- Original logo hues: blue `#298FCE`, green `#19A64F`, gray `#666666`, white and quiet neutrals. Exact image sampling may supersede approximate values. Preserve accessible darker tones already introduced in Kotlin for normal-size text/buttons when contrast requires them.
- Blue expresses navigation and selection. **Green is the primary action color.** Gray carries secondary information.
- Sophisticated editorial composition, strong hierarchy, generous whitespace, balanced proportions, refined cards, subtle borders/shadows, clean icons and restrained motion.
- Architectural photography must lead. The brief asks for authentic-looking high-end property photography appropriate to Afghanistan; it does not authorize invented landmarks, AI-looking city panoramas, or false property availability.
- Prohibited in the reference brief: gold/champagne, purple/orange accents, unrelated decorative colors, random gradients, glow, cartoon illustrations, unnecessary skyline decoration, heavy shadows and generic template appearance.
- Do not make every screen an advertisement. Forms and workspaces should be functional, calm and precise.

### Typography, spacing and controls

- Original visual artifact: **Inter** body text and **Manrope** display headings; future Dari/Persian **Vazirmatn**. Existing website DM Sans/Tajawal are not evidence of the owner's Android typography choice.
- Current Kotlin uses Material 3 system typography. Web should match the visual reference intentionally; font changes must be explicit rather than an accidental inherited website default. Preserve existing EN/Dari/RTL support.
- Material 3 principles with custom premium styling. Original Android reference viewport 393 × 852 dp; 4 dp spacing grid; 16–24 dp horizontal margins.
- Green primary actions, blue outline/neutral secondary actions, minimal outlined fields, property-first photography, accessible sheets/dialogs, subtle skeletons and clear error/empty states.
- Five consistent main destinations: Home, Search, Saved, Dashboard, Profile. Authentication/onboarding screens hide the main bottom navigation.
- Desktop may adapt the layout to available space while retaining the same hierarchy, controls, language and user journeys. It should not become a staff-like customer workspace on the public homepage.

## Screen-specific visual requirements that the previews missed

| Reference | Actual hierarchy | Required correction |
|---|---|---|
| 01 Welcome | Full-bleed architectural photo; restrained official logo/tagline; short message; primary Explore Properties; secondary Sign In/Create Account; language selector | Restore the photographic introduction and entry-action hierarchy. Do not substitute a generic split form/account card for this composition. |
| 06 Home / Explore | Greeting/notifications; prominent search; Buy/Rent; featured architectural hero property; recommended properties; consistent navigation | Preserve featured-versus-recommended hierarchy. A row of three equally weighted cards loses the flagship editorial emphasis. |
| 10 Details | Cinematic large gallery; title/price/status/location; architectural specs; amenities; map/seller context; green Contact Seller | Photography remains the centerpiece; avoid a small generic modal as the final detail experience. |
| 12 Customer dashboard | Customer/verification; Draft/Pending/Published summary; Add Property; recent activity | Keep the owner workspace inside its customer route. Avoid chart clutter, sales slogans and promotion panels substituted for actual status/tasks. |
| 14 Listing editor | Six clear steps: information, location, pricing, specifications, photos, review/submit | Preserve the workflow, validation and durable drafts. It is not a generic single-form listing screen. |
| 16–20 Agency | Business details, separate verified owner/business contacts, actual uploads, status/history, correction/resubmission | Retain distinct steps and review states. Approval must not imply automatic listing publication. |

Other retained flows: login/registration/verification, search/results/advanced filters, saved listings, owned listings/status, inquiries/detail, notifications, profile/settings. Every action needs truthful loading/error/offline/empty behavior. Fictional data is limited to clearly marked design previews.

## Public website landing-page distinction

In the November 28 audit chat, the existing public homepage was described as: header; architectural hero; floating property search; signature projects; latest properties; promotional section; popular locations; services; offers; contact; footer. This was a source inspection by an assistant, not a new owner-approved redesign.

It establishes an important project distinction: the public homepage introduces the property brand and catalogue. Saved properties, agency onboarding and owner dashboards have dedicated customer routes. Do not turn the public homepage into an owner-dashboard layout to satisfy customer feature parity.

The revised variants should keep the original architectural identity and public website purpose while varying composition meaningfully. They must be assessed against the actual reference screenshots, not only a palette/radius checklist. Do not call any rejected variant the recommended/selected design.

## Business-rule correction

The original owner required a listing limit for Individuals and no equivalent cap for Companies. The numeric limit was never specified. Current "make it free" overrides the monthly payment requirement for now, but **does not establish that the individual cap is removed**. The earlier proposal disabling all listing caps was a builder inference; withdraw it as an asserted owner requirement. Keep the quota configurable and unresolved until its actual value/counting policy is selected.

Preserve company owner details, address, Tazkira, portrait, licence and background requirements, even where the initial 24-screen prototype only illustrated generic registration/licence uploads. Free access does not bypass verification or listing review.

## What changes next

The owner-tagged Carousel Growth Engine review independently identified the same seven concrete mismatches: flattened featured/recommended hierarchy, changed full-bleed welcome composition, blue primary CTAs and duplicated wordmark, incorrect reference typography, generic lifestyle copy, a customer-workspace model substituted for the public homepage, and repetitive idealized imagery. It proposed a restrained public header, architectural hero, original tagline/green Explore action, search/Buy-Rent, featured-plus-compact-recommendations, signature projects, quiet account entry and contact/footer. This is a critique and correction proposal, not design approval. No publications or external state changes occurred.

An exact local copy of the complete English HTML reference is available at `http://127.0.0.1:5318/android-reference.html` while the preview server is running. Original and copied HTML SHA256 both equal `e42e00a2d782868a56bf16f6e68d9e9a298785f6035a38f486662ebc404a88f6`. Its external CDN dependencies and original prototype behavior remain; it is not a working production application or proof of complete RTL support.

1. Retire the rejected visual proposals from the approval path; keep them only as rejected exploration evidence.
2. Base revised landing concepts on the recovered brief and actual screen 01/06 hierarchy, with the official logo and appropriate architectural photography.
3. Keep backend/staff architecture review separate from subjective landing approval. Existing staff UI Variant 1 remains unless separately authorized.
4. Preserve the native customer Android implementation and its concurrent production-preparation work. User wants its folder retained inside the existing repository and to build through Android Studio.
5. Review the corrected design against the recovered source before generating another approval request. The earlier design approval request was answered with rejection.
