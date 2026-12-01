# Attaie Properties CEO and Staff Task Improvement Plan

**Date** 2 December 2026 · **Repository** [December V2 Final Attaie Web](https://github.com/financeattaieproperties-gif/December_V2_Final_attaie_web/tree/2eac752f584f05e6f79499b610a78763c689cb15) · **Status** Design and implementation plan

## 1. Scope and current behavior

Improve the existing shared Management Task workflow in Staff → My Tasks and CEO → Team Tasks. The staff React app already supports assignment, a task detail dialog, and Start and Complete actions. The PHP task endpoint accepts versioned status writes. MySQL holds the assignment, priority, deadline, status, and completion timestamp. Task updates already have an offline replay path to account for. The general workspace and module workspace use different Team Tasks scoping rules.

Management Tasks are the focus of this delivery. CRM follow-ups, engineering deliverables, and website publishing each have their own workflow. Keep their records and controls in their existing workspaces. [Staff app](../../../apps/staff/src/main.tsx) · [Staff API client](../../../apps/staff/src/api.ts) · [Task endpoint](../../../staff-service/src/App.php) · [Module workspace](../../../staff-service/src/Completion.php) · [Schema](../../../staff-service/database/001-core.sql)

## 2. Approved product decisions

| Decision | Required behavior |
|---|---|
| Staff updates | The assignee can add a comment, update progress, or combine the two in one update. Staff can report a delay immediately with a required reason and may propose a new date. |
| Work stages | To do, In progress, and Completed form the core flow. Preserve the existing Cancelled state for historical records. |
| Delay and overdue | Reported delay is independent of the work stage and progress. Overdue is calculated when an unfinished task passes its effective deadline. Both can appear together. Resuming clears the current delay and keeps the reason in history. |
| Progress | Staff enter the percentage. Completing the task sets it to 100%. |
| Deadline approval | Reporting a delay keeps the original deadline in effect. A CEO or authorized Manager approves any requested change. Retain the original deadline for history after approval. |
| Access | The CEO sees all branches. Managers see their assigned branch. Assignees see and update their assigned tasks. Each employee has exactly one assigned role. |

[Glossary](../../../GLOSSARY.md) · [Decision record](../../adr/0001-track-task-delays-separately.md)

## 3. Workflow and operating rules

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

## 4. UI and UX

### Staff My Tasks

- Put **Update progress**, **Mark delayed**, and **Complete** within reach from task details. Show **Resume work** on delayed tasks.
- Keep the task card focused on title, priority, deadline, progress, and current flags. Add search and quick filters for In progress, Delayed, Overdue, and Completed.
- In the update form, pair a numeric percentage input with a preview bar. Provide an optional comment field and a clear save result. Keep the entered draft visible after a failed save.
- In the delay form, show the current deadline and require a reason. Put the proposed new date in an optional field. After saving, show the reason, submission time, and approval status if a date was proposed.

### CEO Team Tasks and Manager team view

- Lead with counts for open, delayed, overdue, and completed tasks. Use the same visibility rules for counts, list results, detail views, and search.
- Show assignee, branch, priority, effective deadline, progress, and stage in the desktop list. Provide filters by branch, assignee, stage, schedule status, and priority. Show a filtered empty state.
- Open a detail drawer with task instructions, progress, current delay, timeline, and pending due-date requests. Present the old and proposed deadlines together before approval.
- Use list rows and a detail drawer on desktop. Use stacked cards and full-screen details on mobile. Maintain the existing split-rail dashboard, official logo, and blue, green, and slate gray tokens. Use labels and icons so color is supplementary.
- Support keyboard navigation, focus restoration, screen-reader progress values, zoom, reduced motion, and full English/Dari RTL. Translate form errors, timeline actions, and date labels. [Dashboard visual standard](../../ui-variant-1-implementation-plan.md)

## 5. Data, API, and compatibility

1. **MySQL.** Add a migration for nullable progress on legacy open tasks, original deadline, and fields needed to query active delays. Backfill completed tasks to 100%, To do tasks to 0%, and preserve unknown progress for legacy In progress records. Show “Progress pending” until the first reported value. Preserve task IDs, assignment, deadlines, and existing statuses.
2. **History.** Store append-only task activity with task ID, author, time, action, and relevant before/after values. Persist the delay reason and deadline decision history. Index task activity by task and time, and validate indexing for branch and assignee filters using representative test data.
3. **PHP.** Build a shared task scope for list, counts, details and activity. Keep authorization on the server for each action. Scope CEO globally, Manager by branch, and staff by task assignment. Apply the same branch constraints to approval and assignment actions. Reuse the current version check and retry conventions.
4. **Writes.** Update the task and append its event in one transaction. Use version checks to prevent stale writes and idempotency to prevent duplicate timeline entries on retries. Return the saved task or refresh it after the write. If two updates conflict, show the current record and retain the user's draft.
5. **Client.** Extend shared task types and fixtures. Preserve the current Start and Complete callers during rollout. Review offline storage and replay before enabling comments and delay reasons. Proposed first release: keep these new writes online-only with a clear connection state until secure queuing, duplicate submission, and stale-version behavior are verified.
6. **Reporting and privacy.** Treat task comments and delay reasons as internal. Keep them behind task-level access. Include newly delayed tasks in open-work counts and staff deactivation checks. Use plain-text rendering for comments and reasons. Parameterize queries and validate input lengths, dates, and task transitions.

## 6. Additional features and priorities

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

## 7. Implementation sequence

| Phase | Work | Exit condition |
|---|---|---|
| 1. Data and access | Add the migration, shared task scope, event model, transition validation, and approval checks. Update task filters and counts. | Legacy records remain readable. CEO, Manager, and assignee rules hold in both workspace query paths. |
| 2. Staff workflow | Build progress updates, comments, delay reason, resume, and the timeline. Cover connection errors and conflict recovery. | A staff member can record and resume a delay without losing progress or history. |
| 3. CEO and Manager workflow | Build the shared Team Tasks filters, detail drawer, counts, and deadline decision controls. Polish mobile and Dari RTL. | A scoped reviewer can find a delay, see why it occurred, and approve a new due date in the appropriate branch. |
| 4. V2 staging | Exercise the migration on a copy of the V2 test database with fictional fixtures. Build the staff workspaces and package the staff app, staff API, and SQL for the V2 test deployment. | Staff and CEO acceptance passes against the deployed V2 test service and its separate database. |
| 5. Follow-on releases | Implement approved P1 features, then select P2 work based on daily usage. | Each feature has an agreed owner, permissions, and acceptance scenarios. |

## 8. Acceptance and deployment checklist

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

## 9. Next design round

1. **Completion review.** Can routine tasks close when the assignee completes them, with manager sign-off configured only for selected task types? **Recommendation:** Yes. Add Needs review and Changes requested only to those configured tasks.
2. **Notifications.** Can the first release use in-panel alerts for the assigner and responsible Manager when staff mark a delay, with delayed and overdue tasks always visible in the CEO's queue? **Recommendation:** Yes. Give the CEO an aggregate view and allow direct alerts for urgent tasks.
3. **Reassignment and reopening.** Can the CEO and authorized Managers perform these actions within their task scope with a required reason and full history? **Recommendation:** Yes. Notify the original and new assignees on reassignment.
