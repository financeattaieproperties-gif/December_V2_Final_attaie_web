# Attaie Properties V2 · CEO and Staff App Improvement Plan

**2 December 2026** · [Reviewed repository revision](https://github.com/financeattaieproperties-gif/December_V2_Final_attaie_web/tree/2eac752f584f05e6f79499b610a78763c689cb15)

This plan covers the entire internal CEO and staff app, from login and daily work to branch oversight, finance, documents, and reporting. The four approved task decisions remain the first deliverable. The CEO dashboard layout in Section 2 is also approved. Other improvements are proposed for review. The public website and customer app enter scope at the points where they hand inquiries, submissions, or published inventory to or from staff. The sales mobile and staff desktop wrappers should be tested wherever they load an affected staff workflow.

## 1. Repository baseline and scope

The reviewed source contains a shared React staff app, role-specific dashboards, Firebase staff sign-in, a PHP staff service and MySQL schema. Existing components cover Overview, CRM records, finance, contracts, marketing, engineering, inventory, customer review, and the Digital Vault. Those files show what exists in source. Establish live behavior, real integration availability, and baseline response times on V2 staging before deciding which screens need repair versus enhancement.

| Area | Read first |
|---|---|
| Staff application and navigation | [Staff entry point](https://github.com/financeattaieproperties-gif/December_V2_Final_attaie_web/blob/2eac752f584f05e6f79499b610a78763c689cb15/apps/staff/src/main.tsx) · [Workspace components](https://github.com/financeattaieproperties-gif/December_V2_Final_attaie_web/tree/2eac752f584f05e6f79499b610a78763c689cb15/apps/staff/src/components) |
| Roles and branch boundaries | [Dashboard role map](https://github.com/financeattaieproperties-gif/December_V2_Final_attaie_web/blob/2eac752f584f05e6f79499b610a78763c689cb15/packages/staff-contracts/role-preference.mjs) · [CEO and Manager design](https://github.com/financeattaieproperties-gif/December_V2_Final_attaie_web/blob/2eac752f584f05e6f79499b610a78763c689cb15/docs/superpowers/specs/2026-11-12-ceo-manager-role-model-design.md) |
| Server and database | [Staff routes](https://github.com/financeattaieproperties-gif/December_V2_Final_attaie_web/blob/2eac752f584f05e6f79499b610a78763c689cb15/staff-service/src/App.php) · [Module routes](https://github.com/financeattaieproperties-gif/December_V2_Final_attaie_web/blob/2eac752f584f05e6f79499b610a78763c689cb15/staff-service/src/Completion.php) · [Migrations](https://github.com/financeattaieproperties-gif/December_V2_Final_attaie_web/tree/2eac752f584f05e6f79499b610a78763c689cb15/staff-service/database) |
| Customer handoff and design | [Customer and staff platform design](https://github.com/financeattaieproperties-gif/December_V2_Final_attaie_web/blob/2eac752f584f05e6f79499b610a78763c689cb15/docs/superpowers/specs/2026-11-28-customer-and-staff-platform-design.md) · [Dashboard visual standard](https://github.com/financeattaieproperties-gif/December_V2_Final_attaie_web/blob/2eac752f584f05e6f79499b610a78763c689cb15/docs/ui-variant-1-implementation-plan.md) |

## 2. Shared experience across the app

**Approved CEO home layout.** Lead with revenue, sales pipeline, and branch performance. Follow the business overview with a compact approvals and alerts section.

- **Navigation.** Group work into Overview, Customers and Sales, Projects and Operations, and Tasks and Account. Show only permitted destinations. Maintain meaningful deep links and keep list filters and scroll position on return from details. Preserve each role's primary action on mobile.
- **Page composition.** Use the existing split rail, official logo, and Attaie blue, green, and gray palette. Standardize tables, mobile cards, filters, status labels, detail drawers, form validation, empty states, and error recovery. Show approved Attaie property imagery where it identifies a project or unit, with renders labeled as such.
- **Search and notifications.** Propose scoped search across tasks, leads, customers, and projects. Group in-app alerts by assignment, approvals, deadlines, and items that need action. Link every result or alert to the permitted record and apply the same permissions on arrival.
- **Accessibility and language.** Verify English/Dari, RTL layouts, keyboard navigation, focus restoration, readable charts and status text, and usable touch targets. Present working deadlines in Kabul time. Add text summaries or tables for charts needed to make decisions.
- **Low-bandwidth operation.** Load lists in pages, defer large charts and images, show refresh status and pending writes, and preserve failed drafts. Test login redirects, reconnect, duplicate retries, and account switching in the PWA and affected wrappers. Clear scoped cached data on logout or role change.

## 3. Workspace improvements and acceptance

| Workspace | Proposed improvement | Acceptance scenario |
|---|---|---|
| CEO overview | Lead with revenue, sales pipeline, and branch performance. Place compact approvals and alerts below. Provide branch and date filters and link KPI values to authorized records. | The business overview appears first on desktop and mobile. Each KPI reconciles with its detail view for the selected branch and date range. |
| Manager overview | Branch queue for stalled leads, upcoming visits, delayed tasks, and approvals. Add workload by assignee and an auditable assignment path. | A Manager can resolve an exception in their branch. A deep link into another branch is denied. |
| Staff overview, profile, and account | Show next actions, due today, and recent updates. Simplify login recovery, profile editing, language preferences, and sign-out. Keep role and branch administrative. | A staff member can sign in, resume a draft, and update their preferred language without access changing. |
| My Tasks and Team Tasks | Deliver progress, comments, delay reasons, deadline requests, and timeline as Phase 1. See Appendix A for the full specification. | Staff report a delay at 60%. The CEO can see it. The assignee resumes with the progress and history intact. |
| Call center and follow-ups | Triage website inquiries, improve duplicate review, and make the next follow-up date, outcome, and owner visible. Keep call result, lead status, and scheduled next action connected. | A website inquiry becomes a scoped lead, and a call outcome creates the next follow-up without creating a duplicate. |
| Sales, customers, visits, and leaderboard | Consolidate customer history, lead ownership, booked visits, outcomes, and qualified handoffs. Add date and branch filters to leaderboards, with metric definitions and recorded corrections. | A referral follows the existing authorized ownership transfer policy. A completed visit appears once in the history and applicable performance metric. |
| Projects and property inventory | Improve project-to-unit navigation, bulk validation, availability updates, and the inventory wizard. Show approved floor plans and project media, with publication status reflected in the UI. | Conflicting unit changes surface a refresh prompt. An approved availability update reaches the correct website integration through its existing publication boundary. |
| Finance and payments | Add scoped receivables, due date filters, statement drilldown, and documented corrections. Identify the source for each total before adding CEO financial KPIs. | A filtered total reconciles with its entries. Unauthorized users cannot retrieve financial detail or exports. |
| HR, contracts, and agreement verification | Surface preparation, review, verification, and expiry queues. Record who verified each document and show access-controlled originals and versions. | An authorized reviewer can verify a document version and see its trail. Access to the underlying file follows the same scope. |
| Marketing and submissions | Show production milestones, review comments, approved assets, and publication handoff. Give failed transfers a visible retry path. | A submission can be corrected and resubmitted, with its former decision visible in history. Website publication still passes through Website Admin. |
| Engineering | Add milestone views, versioned deliverables, review comments, and project links. Use management tasks for assignments that need cross-team visibility and link back to the deliverable. | An approved version remains traceable after a revised upload. Project access controls govern both links and files. |
| Digital Vault and integrations | Make files searchable by authorized project or record. Show upload outcomes, versions, and related records. Inventory Google Workspace integration capabilities before surfacing actions. | A staff member can find a permitted file from its associated project and cannot retrieve an out-of-scope file through its URL. |
| CEO reporting and staff administration | Provide scoped exports, audited role and branch changes, access deactivation, and a branch activity log. Agree the export columns and metric definitions before release. | A staff transfer changes access predictably. An export matches the user's scope and contains only approved columns. |

## 4. Delivery roadmap

| Phase | Work and dependencies | Exit evidence |
|---|---|---|
| 0 · Baseline | Inventory routes by role, verify staging identity and MySQL target, capture mobile and desktop screenshots, map integrations, and agree a small set of priority fixture scenarios. | Checked route and permission matrix, baseline measurements, approved staging dataset, and source references. |
| 1 · Tasks | Implement Appendix A and extract shared list, status, form, and timeline patterns when both panels need them. | Staff and CEO task journeys pass with a separate Manager account and staging data. |
| 2 · App shell and daily work | Apply shared navigation and responsive UX. Deliver CEO and Manager overview, staff home and account, and scoped filters. Design alerts with task and CRM owners. | English/Dari and mobile usability pass. Overview counts reconcile with detail lists. |
| 3 · Customer operations | Deliver call-center triage, follow-ups, customers, sales, visits and referral handoffs. Coordinate with website inquiry and publication owners. | Inquiry-to-follow-up and referral flows pass end to end with no duplicate records. |
| 4 · Projects and departments | Improve inventory, engineering, marketing, submissions, contracts, finance, and vault by department. Agree record status and approval rules before changing individual modules. | Each department signs off its workflow and verifies its boundaries with neighboring modules. |
| 5 · Reporting and rollout | Add reviewed exports and cross-module reporting, verify wrappers and integrations, rehearse rollback, and stage rollout by role or branch. | Release checklist signed, prior build and backup identified, staging evidence complete, and named owner for production sign-off. |

## 5. Technical and release requirements

- Keep Firebase staff identity tied to the single assigned role and branch in MySQL. Centralize server authorization for reads, writes, search, exports, and file access. Review role changes and deactivation in both existing sessions and fresh logins.
- Deliver additive, versioned migrations with backfill rules. Test existing records, mixed-version rollout, concurrent writes, retry behavior, and practical rollback. Keep immutable history for approvals and sensitive changes.
- Inventory actual integration endpoints with fictional fixtures. Test permission boundaries and record ownership between the staff app, Website Admin, public website, and customer app. Keep pending, approved, and public records distinguishable in the data and UI.
- Define baselines for list loads, searches, and writes on a representative mobile connection and dataset. Agree budgets before setting pass thresholds. Capture failures, retry counts, and slow requests without logging private comments or documents.
- Validate on the separate V2 testing deployment and database. Verify backups and restoration, build the correct staff bundles and PHP package, and check login, role boundaries, and key workflows after deployment. Gather English/Dari screenshots, API and migration results, and role-by-role staging sign-off.
- Optional OpenAI summaries remain a separate proposal. Decide which text may be used and who may request summaries before any integration. Staff retain authority over approvals and record changes.

## 6. Next design round

1. **Manager authority.** Should Managers handle routine approvals within their branch, with cross-branch decisions reserved for the CEO? **Recommendation:** Yes, subject to the existing workflow-specific referral and financial permissions.
2. **Delivery order after tasks.** Should Overview and the shared navigation come next, followed by Call Center and Sales? **Recommendation:** Yes. This improves daily work before deeper departmental changes.

## Appendix A · Detailed task implementation

The appendix retains the earlier task design, its approved decisions, detailed technical steps, and test cases. Its phase numbering applies to the task workstream inside Phase 1 above.

### A1. Scope and current behavior

Improve the existing shared Management Task workflow in Staff → My Tasks and CEO → Team Tasks. The staff React app already supports assignment, a task detail dialog, and Start and Complete actions. The PHP task endpoint accepts versioned status writes. MySQL holds the assignment, priority, deadline, status, and completion timestamp. Task updates already have an offline replay path to account for. The general workspace and module workspace use different Team Tasks scoping rules.

Management Tasks are the focus of this workstream. CRM follow-ups, engineering deliverables, and website publishing each have their own workflow. Keep their records and controls in their existing workspaces. [Staff app](https://github.com/financeattaieproperties-gif/December_V2_Final_attaie_web/blob/2eac752f584f05e6f79499b610a78763c689cb15/apps/staff/src/main.tsx) · [Staff API client](https://github.com/financeattaieproperties-gif/December_V2_Final_attaie_web/blob/2eac752f584f05e6f79499b610a78763c689cb15/apps/staff/src/api.ts) · [Task endpoint](https://github.com/financeattaieproperties-gif/December_V2_Final_attaie_web/blob/2eac752f584f05e6f79499b610a78763c689cb15/staff-service/src/App.php) · [Module workspace](https://github.com/financeattaieproperties-gif/December_V2_Final_attaie_web/blob/2eac752f584f05e6f79499b610a78763c689cb15/staff-service/src/Completion.php) · [Schema](https://github.com/financeattaieproperties-gif/December_V2_Final_attaie_web/blob/2eac752f584f05e6f79499b610a78763c689cb15/staff-service/database/001-core.sql)

### A2. Approved product decisions

| Decision | Required behavior |
|---|---|
| Staff updates | The assignee can add a comment, update progress, or combine the two in one update. Staff can report a delay immediately with a required reason and may propose a new date. |
| Work stages | To do, In progress, and Completed form the core flow. Preserve the existing Cancelled state for historical records. |
| Delay and overdue | Reported delay is independent of the work stage and progress. Overdue is calculated when an unfinished task passes its effective deadline. Both can appear together. Resuming clears the current delay and keeps the reason in history. |
| Progress | Staff enter the percentage. Completing the task sets it to 100%. |
| Deadline approval | Reporting a delay keeps the original deadline in effect. A CEO or authorized Manager approves any requested change. Retain the original deadline for history after approval. |
| Access | The CEO sees all branches. Managers see their assigned branch. Assignees see and update their assigned tasks. Each employee has exactly one assigned role. |

A **Management Task** is an internal work assignment. A **Reported Delay** records an interruption with a reason, independently of progress and the due date. A **Deadline Change Request** is a proposed new deadline awaiting approval.

### A3. Workflow and operating rules

| Action | Who | Expected result |
|---|---|---|
| Assign | Existing authorized assigners | Save assignee, branch, title, instructions, priority, and due date. Start the task at To do. |
| Start | Assignee | Move To do to In progress. Record who started it and when. |
| Post update | Assignee | Save the comment or progress change and add one dated timeline entry. |
| Mark delayed | Assignee | Require a reason. Keep the work stage, percentage, and deadline. Optionally submit a new date for approval. |
| Resume | Assignee | Clear the active delay and record the resumption. Preserve the earlier reason and any separately pending date request. |
| Approve new date | CEO or authorized Manager in scope | Set the effective deadline to the approved date and record the actor and old and new values. Recalculate overdue from the effective deadline. |
| Complete | Assignee | Set Completed and 100%, record completion time, close the active delay, and preserve its history. |
| Review activity | Assignee, CEO, and Manager with applicable access | See comments and a timeline of assignment, changes in progress, delays, resumption, and due-date decisions. |

**Proposed validation details**

- Accept whole-number progress from 0 to 99 for unfinished tasks. Reserve 100% for completion. A positive update from To do moves the task to In progress. Allow a downward correction with an explanation.
- Allow one pending deadline request per task. A replacement request preserves earlier proposals in history. Require a reason when rejecting a change. Close a pending request automatically on completion or cancellation, with a timeline entry.
- Treat Cancelled as terminal. Keep existing completed and cancelled history readable. Management cancellation, reopening, and reassignment controls require a separate decision on permissions and history.
- Display dates in Kabul time. Use the service's authoritative clock for overdue and test the exact due-time boundary. A completed task may show a historical late-completion indicator.
- Example: a videographer reaches 60% and loses building access. The CEO sees **In progress · 60% · Delayed**. If the deadline passes before approval, it also shows **Overdue**. An approved future deadline clears the overdue indicator while the delay remains active until staff resumes.

### A4. UI and UX

#### Staff My Tasks

- Put **Update progress**, **Mark delayed**, and **Complete** within reach from task details. Show **Resume work** on delayed tasks.
- Keep the task card focused on title, priority, deadline, progress, and current flags. Add search and quick filters for In progress, Delayed, Overdue, and Completed.
- In the update form, pair a numeric percentage input with a preview bar. Provide an optional comment field and a clear save result. Keep the entered draft visible after a failed save.
- In the delay form, show the current deadline and require a reason. Put the proposed new date in an optional field. After saving, show the reason, submission time, and approval status if a date was proposed.

#### CEO Team Tasks and Manager team view

- Lead with counts for open, delayed, overdue, and completed tasks. Use the same visibility rules for counts, list results, detail views, and search.
- Show assignee, branch, priority, effective deadline, progress, and stage in the desktop list. Provide filters by branch, assignee, stage, schedule status, and priority. Show a filtered empty state.
- Open a detail drawer with task instructions, progress, current delay, timeline, and pending due-date requests. Present the old and proposed deadlines together before approval.
- Use list rows and a detail drawer on desktop. Use stacked cards and full-screen details on mobile. Maintain the existing split-rail dashboard, official logo, and blue, green, and slate gray tokens. Use labels and icons so color is supplementary.
- Support keyboard navigation, focus restoration, screen-reader progress values, zoom, reduced motion, and full English/Dari RTL. Translate form errors, timeline actions, and date labels. [Dashboard visual standard](https://github.com/financeattaieproperties-gif/December_V2_Final_attaie_web/blob/2eac752f584f05e6f79499b610a78763c689cb15/docs/ui-variant-1-implementation-plan.md)

### A5. Data, API, and compatibility

1. **MySQL.** Add a migration for nullable progress on legacy open tasks, original deadline, and fields needed to query active delays. Backfill completed tasks to 100%, To do tasks to 0%, and preserve unknown progress for legacy In progress records. Show “Progress pending” until the first reported value. Preserve task IDs, assignment, deadlines, and existing statuses.
2. **History.** Store append-only task activity with task ID, author, time, action, and relevant before/after values. Persist the delay reason and deadline decision history. Index task activity by task and time, and validate indexing for branch and assignee filters using representative test data.
3. **PHP.** Build a shared task scope for list, counts, details and activity. Keep authorization on the server for each action. Scope CEO globally, Manager by branch, and staff by task assignment. Apply the same branch constraints to approval and assignment actions. Reuse the current version check and retry conventions.
4. **Writes.** Update the task and append its event in one transaction. Use version checks to prevent stale writes and idempotency to prevent duplicate timeline entries on retries. Return the saved task or refresh it after the write. If two updates conflict, show the current record and retain the user's draft.
5. **Client.** Extend shared task types and fixtures. Preserve the current Start and Complete callers during rollout. Review offline storage and replay before enabling comments and delay reasons. Proposed first release: keep these new writes online-only with a clear connection state until secure queuing, duplicate submission, and stale-version behavior are verified.
6. **Reporting and privacy.** Treat task comments and delay reasons as internal. Keep them behind task-level access. Include newly delayed tasks in open-work counts and staff deactivation checks. Use plain-text rendering for comments and reasons. Parameterize queries and validate input lengths, dates, and task transitions.

### A6. Additional features and priorities

| Priority | Proposed feature | Dependency or decision |
|---|---|---|
| P1 | In-app notifications for assignment, reported delay, deadline approval or rejection, and approaching due dates | Decide recipients, timing, and notification preferences. Deduplicate reminders on retries. |
| P1 | Needs review and Changes requested stages | Decide which task types require sign-off and who can review across branch boundaries. Preserve a simple completion path for routine assignments. |
| P1 | Reassign, reopen, and cancel with reason | Confirm authorized roles, notification rules, and treatment of existing progress and delays. |
| P1 | Delay reason categories plus free text | Learn which causes recur across teams before using categories in reports. |
| P2 | Task templates and optional checklists for filming, engineering, sales, and office work | Decide whether a checklist is informational or can drive progress for an individual template. |
| P2 | Recurring assignments and links to projects or CRM records | Define recurrence ownership and require authorization for linked records. |
| P2 | Snapshot export and workload reporting | Define access, fields, reporting windows, and how on-time completion is measured after a deadline change. |
| Explore | Optional OpenAI-assisted summaries of task updates | Requires a separate decision about data handling and opt-in. Start with summaries for human review and keep task status, deadline, and approvals under staff control. |

### A7. Implementation sequence

| Phase | Work | Exit condition |
|---|---|---|
| 1. Data and access | Add the migration, shared task scope, event model, transition validation, and approval checks. Update task filters and counts. | Legacy records remain readable. CEO, Manager, and assignee rules hold in both workspace query paths. |
| 2. Staff workflow | Build progress updates, comments, delay reason, resume, and the timeline. Cover connection errors and conflict recovery. | A staff member can record and resume a delay without losing progress or history. |
| 3. CEO and Manager workflow | Build the shared Team Tasks filters, detail drawer, counts, and deadline decision controls. Polish mobile and Dari RTL. | A scoped reviewer can find a delay, see why it occurred, and approve a new due date in the appropriate branch. |
| 4. V2 staging | Exercise the migration on a copy of the V2 test database with fictional fixtures. Build the staff workspaces and package the staff app, staff API, and SQL for the V2 test deployment. | Staff and CEO acceptance passes against the deployed V2 test service and its separate database. |
| 5. Follow-on releases | Implement approved P1 features, then select P2 work based on daily usage. | Each feature has an agreed owner, permissions, and acceptance scenarios. |

### A8. Acceptance and deployment checklist

- [ ] Assignee posts a comment alone and progress alone. A combined update creates one timeline entry.
- [ ] Blank or whitespace-only delay reasons are rejected. A valid delay immediately appears in the right CEO and Manager views and preserves percentage and deadline.
- [ ] A delayed task becomes overdue when its effective deadline passes. Resuming clears the delay and leaves overdue visible when applicable.
- [ ] An authorized approval records the original and approved dates. Rejection keeps the current date. No cross-branch Manager approval succeeds.
- [ ] Staff cannot read or modify another employee's task through a direct URL. CEO and Manager lists, details, counts, and search follow the same scope. Each employee keeps one assigned role.
- [ ] Completing sets progress to 100% and records completion time. Legacy open, completed, and cancelled tasks render correctly.
- [ ] Duplicate retries produce one event. Two simultaneous edits cannot silently overwrite one another. Failed network writes preserve the form draft.
- [ ] Verify login, assignment, updates, delayed and overdue views, and approvals with separate CEO, Manager, and staff accounts. Exercise English and Dari at phone and desktop widths, with keyboard-only navigation and a screen reader check.
- [ ] Back up the V2 test database and record the prior build. Verify the cPanel test document root and database before uploading or importing. Confirm rollback restores the prior app path and preserves task history. Record migration output, test results, and screenshots in the V2 release evidence.
- [ ] Obtain staging sign-off before production rollout.

### A9. Next design round

1. **Completion review.** Can routine tasks close when the assignee completes them, with manager sign-off configured only for selected task types? **Recommendation:** Yes. Add Needs review and Changes requested only to those configured tasks.
2. **Notifications.** Can the first release use in-panel alerts for the assigner and responsible Manager when staff mark a delay, with delayed and overdue tasks always visible in the CEO's queue? **Recommendation:** Yes. Give the CEO an aggregate view and allow direct alerts for urgent tasks.
3. **Reassignment and reopening.** Can the CEO and authorized Managers perform these actions within their task scope with a required reason and full history? **Recommendation:** Yes. Notify the original and new assignees on reassignment.