# Final UAT handoff: product-team dry run log

**This is the product team's own walkthrough of `docs/uat/final-uat-handoff.md` on a local build. It is NOT the independent UAT. It is not a UAT result, it does not fill any result field, and it says nothing about the deployed service or the production database.** Its only purpose is to make the steps, labels and expected values of the handoff match the real application.

## Environment

| Item | Value |
|---|---|
| Date | 13 December 2026 |
| Commit | `64db815` (head of `staging`; the working branch `docs/uat-final` was created from it, application code unchanged) |
| Application | Server run from source (`tsx src/index.ts`, port 3000), client run with Vite (port 5173, proxying `/api`) |
| Database | Local PostgreSQL 16, a fresh database created for this dry run, migrations applied with `prisma migrate deploy` (all migrations through `20261211103000_add_delegation_audit_actions`), then the demo seed |
| `/api/version` | `{"commit":"unknown"}` (no release commit is set locally) |
| `/api/ready` | 200, `{"status":"ready","db":"connected"}` |
| Browser | Chromium driven by a throwaway Playwright script outside the repository (one browser context per account, so up to five sessions at once) |
| Data at start | Empty database with the five demo accounts, so every baseline count was 0 |

The cases were walked in the order UAT-01 to UAT-12 on one database, following the steps of the handoff. The walkthrough was scripted: each step was executed and the text on the page, the status values, counts and totals were read back and compared with the expected results. The tester-only parts (file dialog, device toolbar, spreadsheet) were not executed by a person; see "Not verified".

## Per case

| Case | Walked | Corrections made to the handoff | Mismatch with the contract |
|---|---|---|---|
| UAT-01 Sprint 1 regression | Yes | The total is displayed as `฿1,351.50` (baht sign, thousands separator), not `1,351.50 THB`; the confirmation text is `Approve PR-…, [UAT] Laptop stand, for ฿1,351.50?`; Nattapong sees the text `Request not found.` | None |
| UAT-02 Multi-step and amount | Yes | Thresholds checked at `10000.00` (no sentence), `10000.01` (2), `100000.00` (2), `100000.01` (3). **Add approver** pre-selects the first free approver (Malee), so Step 1 must be changed to Somchai; Step 2 then pre-selects Malee. The step list shows `Step 1 of 2: Somchai` plus a status badge, with the words `Planned`, `Waiting`, `Current`, `Approved`. Malee gets no `[UAT] Monitors` notification until step 1 is approved (checked) | None |
| UAT-03 Comments, return, resubmit, reject | Yes | Return error is `A return reason is required (5 to 500 characters).` (empty and 2 characters); reject error is `A rejection needs a reason of at least 5 characters.`; after return the approver lands on **Review queue** with `PR-… was returned to the requester.` and gets `Request not found.` on the old address. The 1001-character comment error (`Please correct the highlighted fields. Enter a comment of 1 to 1000 characters.`) was seen but is not a step in the handoff because it is hard to type | None |
| UAT-04 Cancel | Yes | Confirmation text `Cancel PR-…? This cannot be undone.`; buttons **Confirm cancellation** and **Keep request**; a draft owner also sees **Cancel request** (checked, not a step) | None |
| UAT-05 Attachments | Yes (files supplied to the form by script, not through a native file dialog) | Type error text is `Please correct the highlighted fields. Only PDF, PNG or JPG files are allowed, and the content must match the file name.` for both a `.txt` file and a text file named `.pdf`; size error `The file is larger than 5 MB.` for a 6,000,000 byte file; delete confirmation `Delete <name>?` with **Confirm delete** and **Keep file**; 5 files give `This request already has 5 attachments.` and disable input and **Upload**; after submit the owner and the approver see **Download** only | None |
| UAT-06 Delegation | Yes | Validation texts recorded: `Choose another active approver.`, `Use a real date in YYYY-MM-DD format.`, `Start date cannot be before today in Thailand.`, `A delegation can last at most 30 days.`, `End date cannot be before start date.`, overlap `The delegation period overlaps another delegation.`. Delegate wording on the request: `You are acting for Somchai.`, `Decided by Malee for Somchai.`, history `Approved by Malee for Somchai`. Focus after **Keep delegation** is on **Cancel**, after **Confirm cancel** on the **Delegated by you** heading (checked). A requester opening `/delegations` is sent to **My requests** | None |
| UAT-07 Notifications | Yes | Message texts and recipients as in the handoff. Malee gets no notification for `[UAT] Delegation A` (submitted before the delegation existed) but does for `[UAT] Delegation B`. The unread number in the navigation has the accessible name `Notifications, N unread`; **Mark as read** lowered it by exactly 1 and moved focus to the `View PR-…` link; opening a request through the link marked it read; **Mark all as read** removed the number and the button. Admin has no link and `/notifications` goes to **Users** | None |
| UAT-08 Search, filters, dashboard | Yes | Status and Category options in the filter are shown in capitals (`SUBMITTED`, `EQUIPMENT`), but the table and dashboard use `Submitted`, `Equipment`. Result announcement text is `N results`. After reload, Clear and Back the address and results behaved as stated. Ploy's dashboard after all cases: Draft 1, Submitted 1, Approved 4, Rejected 1, Cancelled 1; Somchai: own counts 0, **Waiting for review** 1; Admin: same five numbers as Ploy; Nattapong: all 0 | None |
| UAT-09 Departments and users | Yes | Validation texts `Please correct the highlighted fields.`, `Code must be 2 to 12 letters, digits or hyphens.`, `Name must contain 1 to 100 visible characters.`, duplicate `Department code already exists.`; code `uat-dept` is stored as `UAT-DEPT`; seeded user counts on a fresh database are GENERAL 2, IT 1, PROC 2; deactivated user sees `Invalid email or password.`; the Admin row shows `Your own account cannot be changed`; requester opening `/admin/departments` goes to **My requests** | None |
| UAT-10 Reports and CSV | Yes | Totals computed by hand before the run and matched the page: 8 requests, `฿22,351.50`; by status 500.00, 2,500.00, 14,951.50, 3,600.00, 800.00; by category 16,951.50, 500.00, 2,500.00, 1,600.00, 800.00, 0.00; Somchai 7 and `฿21,851.50`; Admin 8; Nattapong empty. The downloaded file was read: file name `purchase-requests-2026-12-13.csv`, byte order mark, CR LF line ends, header line as in the contract, 8 rows newest first, Bangkok times (14:xx while the screen showed 07:xx because this machine runs in UTC). From later than To gives `The end date is before the start date.` under **To** | None |
| UAT-11 Audit log | Yes | The action names are shown in capitals with a space (`REQUEST SUBMITTED`), not in title case; the dropdown has no `REQUEST CREATED` entry (the contract lists it as optional). Counts after UAT-01 to UAT-10: 24 events (8 submitted, 4 approved, 1 step approved, 1 returned, 1 rejected, 1 cancelled, 1 delegation created, 1 delegation cancelled, 1 department created, 1 department changed, 4 user changed). Context texts as quoted in the handoff. From tomorrow and Actor ID `99999` give `No audit events match these filters.` Ploy calling the audit API gets 403 and opening the page is redirected | None |
| UAT-12 Accessibility and phone width | Yes (keyboard simulated by a script; no screen reader; no human judgement of the focus ring) | Tab order on **Departments** as written. Keyboard create with Enter in **Name**: `Department created.` and focus on **Add department**. After **Save changes** and after **Cancel**, focus is on the row's **Edit** button. Arrow keys on **Department of Nattapong**: `Nattapong updated.`, focus stays on the select. At 375 px the page width was 375 (no horizontal page scroll) on Users, Departments, Audit log and Reports; the Users table scrolled inside its box (817 px of content in 351 px). Focus indicator exists (outline on links, glow ring on fields and buttons) | See observation 1 |

## Observations and possible defects (not hidden)

None of these changes a contract result that the handoff asserts, but the product team should look at them.

1. **Keyboard focus after Edit (Departments), possible minor accessibility defect.** Pressing Enter on a row's **Edit** button moves the focus to **Save changes**, so the **Code** and **Name** fields of the row are before the focus and a keyboard user must press Shift+Tab to reach them. F-19 AC-406 and AC-407 only require focus after a successful or cancelled action, so this is not a contract violation, but it is awkward. The handoff does not call it a known limitation, so independent testers may log it; step 3 of UAT-12 tells them to use Tab and Shift+Tab.
2. **Delegations page, an action error shows a Retry button (cosmetic).** After the overlap error (`The delegation period overlaps another delegation.`) the alert also shows **Retry**, which reloads the page data and does not repeat the action. It could mislead a user.
3. **Time zones differ between screens (by design).** Request pages, notifications and lists use the browser's time zone; the audit log and the CSV use Thailand time. The handoff tells the testers.
4. **Audit action labels are shown as `REQUEST SUBMITTED` (capitals).** The contract does not fix the wording; the handoff uses what the application shows.
5. **No contract mismatch was found in any step that was walked.** Every expected value in the handoff was observed on the local build.

## Not verified

- Anything on the deployed service. The production database is unavailable and no Sprint 3 release exists on `main`, so this dry run says nothing about production; the handoff gate (section 3) will decide.
- A native file dialog, the hidden `.txt` file in the dialog filter, and a real download folder (the script supplied files to the input and read the download stream).
- The 375 px check was a script viewport in Chromium, not browser developer tools, a real phone or other browsers. No screen reader was used.
- Opening the CSV in Excel or another spreadsheet program (the file content was read as text; the product team's earlier manual Excel check is in `docs/sprints/sprint-3/results.md`).
- The Windows command for the 6,000,000 byte file (`fsutil file createnew`); the Linux command (`head -c`) was used to make the file.
- A request above ฿100,000.00 being submitted (needs a third approver; only the notice was checked).
- The Thai handoff message was written by the drafter and should be read by a Thai speaker on the team.
- Timing: the handoff estimates (about 90 minutes) are estimates by the drafter; the script ran in minutes and says nothing about human time.
- Elapsed-time or date edge cases: delegation dates were created on the day of the run only; the Bangkok day boundary in reports was not tested around midnight.
