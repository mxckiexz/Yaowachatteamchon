# Part A. Final working product

This part has the completion table of all 20 features, the selected demonstrations of the running product, and the backend evidence for persistence and access restriction. Items that are not done are marked PENDING or open.

**What was run.** All figures in A.2 to A.5 were captured on 13 December 2026 against a local build of the branch `docs/final-delivery` at commit `0922b00`. The application code (`server/`, `client/`, `e2e/`) at `0922b00` is identical to commit `0f1ac89` (checked with `git diff 0f1ac89 0922b00 -- server client e2e prisma`, empty). The database was new: dropped and created, then `prisma migrate deploy` and `prisma:seed`. The API ran on port 3000 and the Vite client on port 5173. Screenshots are 1280 by 800 pixels. Long pages are captured full length. The figures were not captured again after the later changes of `staging`. Between `0922b00` and the current branch only these application and test files changed: `client/package.json` and `client/package-lock.json` (React Router 6 to 7.18.7, D.5 FD-14) and three browser test files under `e2e/` (D.5 FD-15, FD-16 and the TEST-409 evidence step). The server code is the same. The screens in the figures therefore show the client built with React Router 6.

**Not shown here.** The figures of A.2 to A.5 are from a local build, not from the deployed application. The release `5b16187` (tag `final-release`) was deployed on 13 December 2026 at 12:09 UTC (see the front page and Part D, section D.7). The partner team ran four UAT cases on the deployed release and accepted them (Part D, section D.3, with four of their screenshots); the product team has not repeated these journeys on the deployed application with automated signed-in checks.

**Test accounts.** Synthetic demo accounts created by the seed: Ploy and Nattapong (requesters), Somchai and Malee (approvers), Admin (administrator). The password is the local demo value of `SEED_DEFAULT_PASSWORD`. It is not printed in this PDF.

## A.1 Feature completion table

Status is Complete when the behaviour of the contract is implemented, merged into `staging` and its tests passed in the final run. Where something is open, the reason is in the last column. Sources: `docs/sprints/sprint-1/results.md`, `docs/sprints/sprint-2/results.md`, `docs/sprints/sprint-3/results.md`, `docs/sprints/sprint-3/test-output/f20/release-readiness/` (final run), `docs/sprints/sprint-3/test-output/staging-final/` (earlier full run) and `docs/sprints/sprint-3/test-output/browser-full-f19-ac409.txt`.

The final run is on `staging` at `06216db`, on a new empty database: server 327 passed (37 files), client 20 passed (5 files), client build passed, Playwright 91 of 91 passed (`docs/sprints/sprint-3/test-output/f20/release-readiness/`). The application and test code of `06216db` is the same as `staging` `5b1984e`, the release candidate, and as this branch. An earlier full run at `e4d7c7e` passed 90 of 90 browser tests; on `feature/F-19-ac409` at `8c88b31` Playwright passed 91 of 91 (the added test is TEST-409). No test was skipped in these runs. These runs are on `staging`, not on the release commit `5b16187` on `main`; its tree is identical to `staging` `40df471` and its application code is the same as `5b1984e`. CI passed on the release commit in the deploy workflow (run 49107183022). The full browser suite was not run on the `main` commit; it passed 91 of 91 at `fa8cf56` on macOS and on Linux. Details are in Part D.

| Feature | Name | Sprint | Status | Open items and reasons |
|---|---|---|---|---|
| F-01 | Authentication and sessions | 1 | Complete | None recorded. |
| F-02 | Create, edit and submit a request | 1 | Complete | None recorded. |
| F-03 | Approve or reject a request | 1 | Complete | None recorded. |
| F-04 | Lists, detail and history | 1 | Complete | None recorded. |
| F-05 | Administrator user management | 1 | Complete | Administrator users page not checked on the deployed release (Part D, FD-02); the partner team used the administrator for All requests and approval chains. |
| F-06 | Cancel a request | 2 | Complete | None recorded. |
| F-07 | Search and filter | 2 | Complete | None recorded. |
| F-08 | Dashboard counts | 2 | Complete | None recorded. |
| F-09 | Attachments | 2 | Complete | None recorded. |
| F-10 | Comments | 2 | Complete | None recorded. |
| F-11 | Return for editing | 2 | Complete | None recorded. |
| F-12 | In-app notifications | 2 | Complete | None recorded. |
| F-13 | Multi-step approval | 3 | Behaviour complete, Definition of Done INCOMPLETE | Test coverage gaps stated in `sprint-3/results.md`, not verified: notification recipients and actors on submit and intermediate approval; return and reject by a non-current approver; F-05 changes after cancel, reject and return; parts of AC-202, AC-215 and AC-217. The concurrent-decision test does not fail when the row lock is removed. |
| F-14 | Approval by amount | 3 | Complete | None recorded. No schema change. |
| F-15 | Departments | 3 | Behaviour complete, Definition of Done INCOMPLETE | Test coverage gaps stated in `sprint-3/results.md`: TEST-389, TEST-396, TEST-397 and parts of TEST-399 to TEST-403 need more cases; the existing-data migration evidence is a snapshot on an already migrated database. The fixed-code department test fails on a reused database (Low, FD-13 in D.5). |
| F-16 | Delegation | 3 | Behaviour complete, Definition of Done INCOMPLETE | Behaviour implemented (PR #105, fixes in PR #108); API tests TEST-368 to TEST-383 and browser tests TEST-384 to TEST-388 pass. Open: red output for most F-16 tests, the mutation check of TEST-379. Delegation is on the deployed release `5b16187`; the partner team created and used a delegation in UAT-06. |
| F-17 | Reports and CSV export | 3 | Complete | Limits: CSV only, at most 5,000 rows per export. |
| F-18 | Audit log | 3 | Complete | Browser tests TEST-429a to TEST-431 pass (PR #108). |
| F-19 | Accessibility and responsive hardening | 3 | Behaviour complete, Definition of Done INCOMPLETE | AC-409 asks for the full suite on the release commit; it passed 91 of 91 at `8c88b31` and again at `06216db` on `staging` (PR #111 is merged); it was not run on the release commit on `main`, but passed 91 of 91 at `fa8cf56`, which has the application code of the release. Moderate and minor axe findings are recorded, not fixed: `landmark-one-main`, `region`, `empty-table-header` (`docs/sprints/sprint-3/F-19-ac409-limitations.md`). |
| F-20 | Deployment preparation and release verification | 3 | Partly complete | Released and deployed: release commit `5b16187` on `main` (PR #114 merged 13 December 2026, tag `final-release`), revision `sad61263d-00010-cgz`. Met: AC-410 (CI passed on the release commit, run 49107183022), AC-413 and AC-414 (deployed `/api/ready` 200, `/api/version` equals the release commit). Open: AC-411 passed on a local container only. AC-412: the migration job passed on the deployment database, but that existing rows are unchanged was checked in the local rehearsal only, not signed-in on the deployed database. AC-415 partly: 401 without a session passed; the smoke test skipped sign-in (no smoke account) and the product team ran no signed-in automated checks, but the partner team signed in with all 5 demo accounts in a browser. AC-416: partner UAT accepted for 4 of 12 handoff cases (limited scope). AC-417 partly: the release record is written; the post-release acknowledgement of Thanwarat is open (the release acceptance rule was not met). AC-418: the PDF front page names the release commit; the video link is still to be added. |

Summary: 19 of 20 features have their behaviour implemented and tested; F-20 is Partly complete. F-13, F-15, F-16 and F-19 have an open Definition of Done (Part C marks those rows INCOMPLETE).

## A.2 Selected program demonstrations

Each figure has a record table: feature and acceptance criterion, role, starting condition, steps, expected result, actual result and tested version. The version is `0922b00` for all figures. The figures were captured by one script run (scratch Playwright script, outside `e2e/`) in this order, so later figures use data created by earlier ones.

The journeys cover the three sprints: create, validation, submit, approve, reject, return (Sprint 1 and 2); attachments and comments (Sprint 2); amount rule, approval chain, delegation, departments, reports, audit log (Sprint 3).

### A.2.1 Login, create, submit and validation

**Figure A-1.** Login page after a wrong password.

![Figure A-1. Login page after a wrong password](img/fig-01-login-refused.png)

| Item | Value |
|---|---|
| Feature and AC | F-01, AC-02 |
| Role | Anonymous (account ploy@purchaseflow.test) |
| Starting condition | Fresh database, seeded demo accounts, no session |
| Steps | Open /login. Enter the e-mail of a demo account and a wrong password. Press Log in. |
| Expected | The login is refused with the standard message and no session is created. |
| Actual | The page shows the alert "Invalid email or password." and stays on /login. |
| Version | `0922b00` (application code identical to `0f1ac89`) |

**Figure A-2.** My requests page of a requester after login.

![Figure A-2. My requests page of a requester after login](img/fig-02-requester-home.png)

| Item | Value |
|---|---|
| Feature and AC | F-01, AC-12 |
| Role | Requester (Ploy) |
| Starting condition | Fresh database, no requests yet |
| Steps | Open /login. Enter the e-mail and the demo password. Press Log in. |
| Expected | The requester reaches My requests. There is no Review queue link. |
| Actual | My requests opens with the text "You have no requests yet." and the links My requests, Dashboard, Reports and Notifications. |
| Version | `0922b00` (application code identical to `0f1ac89`) |

**Figure A-3.** Draft request with the submit refusal naming the missing fields.

![Figure A-3. Draft request with the submit refusal naming the missing fields](img/fig-03-submit-refused-incomplete.png)

| Item | Value |
|---|---|
| Feature and AC | F-02, AC-19, AC-23 |
| Role | Requester (Ploy) |
| Starting condition | No requests |
| Steps | Open New request. Fill item name, description, quantity 2 and unit price 4500. Leave reason and category empty. Press Save draft. Press Submit request. |
| Expected | The server refuses the submit with 422 INCOMPLETE and names the missing fields. The request stays a draft. |
| Actual | The alert reads "The request is incomplete" and lists "Reason is required to submit." and "Category is required to submit.". The estimated total is 9,000.00 baht. |
| Version | `0922b00` (application code identical to `0f1ac89`) |

**Figure A-4.** Submitted request PR-2026-0001 with its history.

![Figure A-4. Submitted request PR-2026-0001 with its history](img/fig-04-submitted-with-history.png)

| Item | Value |
|---|---|
| Feature and AC | F-02, AC-13, AC-16; F-04, AC-35 |
| Role | Requester (Ploy) |
| Starting condition | Draft from the previous figure |
| Steps | Fill reason and category. Press Save changes. Press Submit request. |
| Expected | Status Submitted. The total is calculated by the server. History has Created and Submitted. |
| Actual | The badge shows Submitted, the total is 9,000.00 baht, and the history lists Created and Submitted by Ploy. |
| Version | `0922b00` (application code identical to `0f1ac89`) |

### A.2.2 Approver decisions and return

**Figure A-5.** Review queue of an approver.

![Figure A-5. Review queue of an approver](img/fig-05-review-queue.png)

| Item | Value |
|---|---|
| Feature and AC | F-04, AC-34 |
| Role | Approver (Somchai) |
| Starting condition | Ploy has submitted three requests (Monitor 27 inch, Standing desk, Office chair) |
| Steps | Log in as the approver. Open Review queue. |
| Expected | The queue lists the submitted requests of other users. |
| Actual | The queue lists the three submitted requests with the requester name Ploy. |
| Version | `0922b00` (application code identical to `0f1ac89`) |

**Figure A-6.** Approval confirmation panel with a comment.

![Figure A-6. Approval confirmation panel with a comment](img/fig-06-approve-confirm.png)

| Item | Value |
|---|---|
| Feature and AC | F-03, AC-32 |
| Role | Approver (Somchai) |
| Starting condition | PR-2026-0001 is Submitted |
| Steps | Open PR-2026-0001. Press Approve. Type the comment "Approved, order this month". |
| Expected | A confirmation step shows the item and amount before the decision is stored. |
| Actual | The panel asks "Approve PR-2026-0001, Monitor 27 inch, for 9,000.00 baht?" and shows the comment, the button Confirm approval and the button Cancel. |
| Version | `0922b00` (application code identical to `0f1ac89`) |

**Figure A-7.** Request PR-2026-0001 after approval.

![Figure A-7. Request PR-2026-0001 after approval](img/fig-07-approved.png)

| Item | Value |
|---|---|
| Feature and AC | F-03, AC-24, AC-32 |
| Role | Approver (Somchai) |
| Starting condition | Confirmation panel open |
| Steps | Press Confirm approval. |
| Expected | Status Approved. The decision and comment appear in the history. The decision buttons disappear. |
| Actual | The badge shows Approved. The history has a third row for the approval with the comment. Approve and Reject are no longer shown. |
| Version | `0922b00` (application code identical to `0f1ac89`) |

**Figure A-8.** Rejection refused because the reason is missing.

![Figure A-8. Rejection refused because the reason is missing](img/fig-08-reject-refused-no-reason.png)

| Item | Value |
|---|---|
| Feature and AC | F-03, AC-25 (rejection needs a reason), BR rule on rejection reason |
| Role | Approver (Somchai) |
| Starting condition | PR-2026-0002 (Standing desk, 8,900.00 baht) is Submitted |
| Steps | Open PR-2026-0002. Press Reject. Press Confirm rejection with an empty reason. |
| Expected | The server refuses with 422. The status stays Submitted. |
| Actual | The alert reads "A rejection needs a reason of at least 5 characters." The status badge still shows Submitted. |
| Version | `0922b00` (application code identical to `0f1ac89`) |

**Figure A-9.** Request PR-2026-0002 after rejection with a reason.

![Figure A-9. Request PR-2026-0002 after rejection with a reason](img/fig-09-rejected-with-reason.png)

| Item | Value |
|---|---|
| Feature and AC | F-03, AC-25, AC-32 |
| Role | Approver (Somchai) |
| Starting condition | Rejection panel open with the alert |
| Steps | Type "Over budget this month". Press Confirm rejection. |
| Expected | Status Rejected. The reason is stored and shown. History has a rejection row. |
| Actual | The badge shows Rejected, the reason "Over budget this month" is shown, and the history lists the rejection. |
| Version | `0922b00` (application code identical to `0f1ac89`) |

**Figure A-10.** Requester view of a request returned for editing.

![Figure A-10. Requester view of a request returned for editing](img/fig-10-returned-to-requester.png)

| Item | Value |
|---|---|
| Feature and AC | F-11, AC-171, AC-172 |
| Role | Approver (Somchai) returns, requester (Ploy) views |
| Starting condition | PR-2026-0003 (Office chair) is Submitted |
| Steps | As Somchai open PR-2026-0003. Press Return for editing. Type "Please reduce the quantity to 2". Press Confirm return. As Ploy open PR-2026-0003. |
| Expected | The request goes back to the owner as an editable draft with the reason in the history. It leaves the review queue. |
| Actual | Ploy sees the request as Draft with the edit form, and the history shows the return reason "Please reduce the quantity to 2". |
| Version | `0922b00` (application code identical to `0f1ac89`) |

### A.2.3 Amount rule and multi-step approval

**Figure A-11.** Submit refused by the amount rule for a 12,000.00 baht request.

![Figure A-11. Submit refused by the amount rule for a 12,000.00 baht request](img/fig-11-amount-rule-refused.png)

| Item | Value |
|---|---|
| Feature and AC | F-14, AC-323, AC-334 (BR-42) |
| Role | Requester (Ploy) |
| Starting condition | Draft PR-2026-0004 (Laser printer, 2 x 6,000.00 = 12,000.00) with no approval steps saved |
| Steps | Open the draft. Press Submit request. |
| Expected | A total above 10,000.00 baht needs at least 2 approval steps. The submit is refused with 422 and the request stays a draft. |
| Actual | The page shows "This amount needs at least 2 approval steps. Saved steps: 0. Ask the administrator to set them before you submit." and an alert with "This amount needs at least 2 approval steps. Ask the administrator to set them." |
| Version | `0922b00` (application code identical to `0f1ac89`) |

**Figure A-12.** Administrator editor with a saved two-step approval chain.

![Figure A-12. Administrator editor with a saved two-step approval chain](img/fig-12-admin-approval-chain.png)

| Item | Value |
|---|---|
| Feature and AC | F-13, AC-201, AC-217; F-14, AC-333 |
| Role | Administrator |
| Starting condition | Draft PR-2026-0004 with no steps |
| Steps | Log in as the administrator. Open PR-2026-0004. Press Add approver twice. Choose Somchai for step 1 and Malee for step 2. Press Save approval chain. |
| Expected | The chain is saved in order. The notice shows 2 saved steps. |
| Actual | The editor lists Step 1 Somchai and Step 2 Malee, the notice reads "Saved steps: 2.", and the Approval steps block shows both steps as Planned. |
| Version | `0922b00` (application code identical to `0f1ac89`) |

**Figure A-13.** Request PR-2026-0004 after the first of two approval steps.

![Figure A-13. Request PR-2026-0004 after the first of two approval steps](img/fig-13-chain-step-1-approved.png)

| Item | Value |
|---|---|
| Feature and AC | F-13, AC-206, AC-213; F-14, AC-323 |
| Role | Requester submits, approver (Somchai) decides step 1 |
| Starting condition | Chain Somchai then Malee saved |
| Steps | As Ploy press Submit request. As Somchai open PR-2026-0004. Press Approve. Press Confirm approval. |
| Expected | The submit is accepted with 2 steps. One approval advances one step. The request stays Submitted. |
| Actual | The badge shows Submitted. Step 1 Somchai is Approved, Step 2 Malee is Current. The history has Created, Submitted and Approval step approved. |
| Version | `0922b00` (application code identical to `0f1ac89`) |

**Figure A-14.** Request PR-2026-0004 after the second approval step.

![Figure A-14. Request PR-2026-0004 after the second approval step](img/fig-14-chain-step-2-approved.png)

| Item | Value |
|---|---|
| Feature and AC | F-13, AC-209 |
| Role | Approver (Malee) |
| Starting condition | Step 1 approved, step 2 current |
| Steps | Log in as Malee. Open PR-2026-0004. Press Approve. Press Confirm approval. |
| Expected | The final approval changes the status to Approved. |
| Actual | The badge shows Approved and both steps are Approved. |
| Version | `0922b00` (application code identical to `0f1ac89`) |

### A.2.4 Delegation

**Figure A-15.** Delegations page after Somchai delegates to Malee.

![Figure A-15. Delegations page after Somchai delegates to Malee](img/fig-15-delegation-created.png)

| Item | Value |
|---|---|
| Feature and AC | F-16, AC-337, AC-353 |
| Role | Approver (Somchai) |
| Starting condition | Somchai has no delegation |
| Steps | Open Delegations. Choose delegate Malee, start date 13 Dec 2026, end date 16 Dec 2026. Press Delegate. |
| Expected | The delegation is stored and listed as Active. |
| Actual | The status message reads "Delegation created." and the table Delegated by you lists Malee from 2026-12-13 to 2026-12-16. |
| Version | `0922b00` (application code identical to `0f1ac89`) |

**Figure A-16.** Request PR-2026-0005 opened by the delegate Malee.

![Figure A-16. Request PR-2026-0005 opened by the delegate Malee](img/fig-16-delegate-acting-for.png)

| Item | Value |
|---|---|
| Feature and AC | F-16, AC-343, AC-346; F-13, AC-207 |
| Role | Approver (Malee) as delegate |
| Starting condition | PR-2026-0005 (Whiteboard, 3,000.00 baht) submitted with a one-step chain assigned to Somchai; delegation to Malee active |
| Steps | Log in as Malee. Open PR-2026-0005. |
| Expected | The delegate sees the decision controls for the delegator's current step and the page says who is being represented. |
| Actual | The page shows "You are acting for Somchai." with Approve and Reject. Step 1 Somchai is Current. |
| Version | `0922b00` (application code identical to `0f1ac89`) |

**Figure A-17.** Request PR-2026-0005 after approval by the delegate.

![Figure A-17. Request PR-2026-0005 after approval by the delegate](img/fig-17-delegated-approval-history.png)

| Item | Value |
|---|---|
| Feature and AC | F-16, AC-346 |
| Role | Approver (Malee) as delegate |
| Starting condition | Previous figure |
| Steps | Press Approve. Press Confirm approval. |
| Expected | The request is approved. The history names the delegate and the delegator. |
| Actual | The badge shows Approved. The step reads "Decided by Malee for Somchai." and the history reads "Approved by Malee for Somchai". |
| Version | `0922b00` (application code identical to `0f1ac89`) |

### A.2.5 Attachments, comments, administration, audit log and reports

**Figure A-18.** Request PR-2026-0006 with one attachment and two comments.

![Figure A-18. Request PR-2026-0006 with one attachment and two comments](img/fig-18-attachments-and-comments.png)

| Item | Value |
|---|---|
| Feature and AC | F-09, AC-136; F-10, AC-155 |
| Role | Requester (Ploy) uploads and comments, approver (Somchai) replies |
| Starting condition | Draft PR-2026-0006 (Desk lamp) |
| Steps | As Ploy upload quotation.pdf on the draft. Submit. Post the comment "Which model is needed? The 2025 one?". As Somchai open the request and post "Yes, the 2025 model." |
| Expected | The file is listed with its uploader. Both comments appear in time order. |
| Actual | The Attachments block lists quotation.pdf uploaded by Ploy with a Download link. The Comments block shows the two comments by Ploy and Somchai. |
| Version | `0922b00` (application code identical to `0f1ac89`) |

**Figure A-19.** Administrator Users page with a deactivated user.

![Figure A-19. Administrator Users page with a deactivated user](img/fig-19-admin-users.png)

| Item | Value |
|---|---|
| Feature and AC | F-05, AC-39, AC-44 |
| Role | Administrator |
| Starting condition | All five demo users active |
| Steps | Log in as the administrator. Open Users. Press Deactivate Nattapong. |
| Expected | The user shows Inactive. The own row cannot be changed. |
| Actual | The message reads "Nattapong updated." and the row of Nattapong shows Inactive with an Activate button. The row of Admin reads "Your own account cannot be changed". The user was activated again after the capture. |
| Version | `0922b00` (application code identical to `0f1ac89`) |

**Figure A-20.** Administrator Departments page after creating a department.

![Figure A-20. Administrator Departments page after creating a department](img/fig-20-admin-departments.png)

| Item | Value |
|---|---|
| Feature and AC | F-15, AC-390, AC-399 |
| Role | Administrator |
| Starting condition | Seeded departments GENERAL, IT and PROC |
| Steps | Open Departments. Enter code FIN and name Finance. Press Add department. |
| Expected | The department is created and listed. |
| Actual | The status message reads "Department created." and the table lists FIN Finance. |
| Version | `0922b00` (application code identical to `0f1ac89`) |

**Figure A-21.** Departments page with a refused department code.

![Figure A-21. Departments page with a refused department code](img/fig-21-department-code-refused.png)

| Item | Value |
|---|---|
| Feature and AC | F-15, AC-391, AC-400 |
| Role | Administrator |
| Starting condition | Previous figure |
| Steps | Enter code "--" and name "Bad code". Press Add department. |
| Expected | The code is refused with a field message. The typed values stay. |
| Actual | The page shows "Please correct the highlighted fields." and "Code must be 2 to 12 letters, digits or hyphens." The fields still hold the typed values. No row is added. |
| Version | `0922b00` (application code identical to `0f1ac89`) |

**Figure A-22.** Audit log filtered by action and from-date.

![Figure A-22. Audit log filtered by action and from-date](img/fig-22-audit-log-filtered.png)

| Item | Value |
|---|---|
| Feature and AC | F-18, AC-427, AC-429 |
| Role | Administrator |
| Starting condition | Delegation created in figure 15 |
| Steps | Open Audit log. Set From to 13 Dec 2026 and Action to DELEGATION CREATED. Press Apply filters. |
| Expected | Only matching events are listed. The From filter returns 200 (the earlier 422 defect is fixed in PR #108). |
| Actual | One row is listed: DELEGATION CREATED by Somchai on delegation #1. |
| Version | `0922b00` (application code identical to `0f1ac89`) |

**Figure A-23.** Reports page with totals by status and by category.

![Figure A-23. Reports page with totals by status and by category](img/fig-23-reports.png)

| Item | Value |
|---|---|
| Feature and AC | F-17, AC-300 to AC-303, AC-315 |
| Role | Administrator |
| Starting condition | Six requests exist: 1 draft, 1 submitted, 3 approved, 1 rejected |
| Steps | Open Reports. |
| Expected | The totals equal the stored requests. The administrator sees all requests. |
| Actual | The page shows Requests: 6, total 41,800.00 baht. By status: Draft 1, Submitted 1, Approved 3, Rejected 1, Cancelled 0. The Export CSV button is shown. |
| Version | `0922b00` (application code identical to `0f1ac89`) |

### A.2.6 Access restriction in the browser

**Figure A-24.** My requests page shown to a requester who opened the administrator Users address.

![Figure A-24. My requests page shown to a requester who opened the administrator Users address](img/fig-24-requester-redirected-from-admin.png)

| Item | Value |
|---|---|
| Feature and AC | F-05, AC-44 |
| Role | Requester (Ploy) |
| Starting condition | Logged in as Ploy |
| Steps | Open /admin/users in the browser. |
| Expected | The requester is sent back to My requests. The Users page is not shown. |
| Actual | The browser ends on /requests (recorded by the capture script as http://localhost:5173/requests) and shows My requests. The API refusal is in the access check below. |
| Version | `0922b00` (application code identical to `0f1ac89`) |

**Figure A-25.** Request page opened by a requester who does not own the request.

![Figure A-25. Request page opened by a requester who does not own the request](img/fig-25-other-requester-not-found.png)

| Item | Value |
|---|---|
| Feature and AC | F-04, AC-35 (BR-12) |
| Role | Requester (Nattapong) |
| Starting condition | PR-2026-0001 belongs to Ploy |
| Steps | Log in as Nattapong. Open the address of PR-2026-0001. |
| Expected | The other user's request is not disclosed. |
| Actual | The page shows "Request not found." with no request data. |
| Version | `0922b00` (application code identical to `0f1ac89`) |

## A.3 Persistence after a restart

The API process was stopped and started again. The PostgreSQL data was not touched. Row counts were read with `psql` before and after:

| Table | Rows before the restart | Rows after the restart |
|---|---|---|
| PurchaseRequest | 6 | 6 |
| RequestHistory | 18 | 18 |
| AuditEvent | 16 | 16 |

Commands: stop the `tsx watch` process, check that `/api/health` no longer answers, start `npm run dev` in `server/`, check that `/api/health` answers `{"status":"ok"}` with HTTP 200, then log in again. Figures A-26 and A-27 show the stored requests after the restart.

**Figure A-26.** My requests of Ploy after the API process was stopped and started again.

![Figure A-26. My requests of Ploy after the API process was stopped and started again](img/fig-26-after-restart-list.png)

| Item | Value |
|---|---|
| Feature and AC | F-04, AC-35 (persistence) |
| Role | Requester (Ploy) |
| Starting condition | Six requests stored; API process stopped and started again |
| Steps | Log in as Ploy after the restart. Open My requests. |
| Expected | The stored requests are listed. |
| Actual | The six requests PR-2026-0001 to PR-2026-0006 are listed with their statuses. |
| Version | `0922b00` (application code identical to `0f1ac89`) |

**Figure A-27.** Request PR-2026-0001 opened after the API restart.

![Figure A-27. Request PR-2026-0001 opened after the API restart](img/fig-27-after-restart-detail.png)

| Item | Value |
|---|---|
| Feature and AC | F-04, AC-35 |
| Role | Requester (Ploy) |
| Starting condition | Previous figure |
| Steps | Open PR-2026-0001. |
| Expected | Status, total and history are the same as before the restart. |
| Actual | The badge shows Approved and the history contains the approval comment "Approved, order this month". |
| Version | `0922b00` (application code identical to `0f1ac89`) |

Persistence on the deployed release after a restart or redeploy was not checked. Lab 7 recorded that requests made before the deployment of 1 December 2026 were still listed after it (`docs/labs/lab-07/deploy/README.md`, PROD-02 and PROD-13, deployed commit `f51a15b`). On the deployed release `5b16187` the partner team created requests PR-2026-0012 to PR-2026-0015 and the older test requests PR-2026-0001 to PR-2026-0011 were still listed (Part D, D.3), but no restart or redeploy was done after that.

## A.4 Backend access restriction

These checks call the API directly with curl against the local build at `0922b00`. Each user logs in through `POST /api/auth/login` and keeps the session cookie. The password is read from the environment and is not printed. A role selector or a hidden control does not matter here: the server answers. The request used in the checks is PR-2026-0001 (id 1), owned by Ploy. Raw output: `docs/final/img/api-access-check.txt`. Script: the scratch script `api-access.sh` (not committed).

```text
who        method path                               -> status error
anonymous  GET    /api/requests                      -> 401 Authentication required.
anonymous  GET    /api/reports/summary               -> 401 Authentication required.
anonymous  GET    /api/delegations                   -> 401 Authentication required.
anonymous  GET    /api/admin/audit-log               -> 401 Authentication required.
anonymous  POST   /api/requests/1/approve            -> 401 Authentication required.
ploy       GET    /api/admin/users                   -> 403 FORBIDDEN
ploy       GET    /api/admin/departments             -> 403 FORBIDDEN
ploy       GET    /api/admin/audit-log               -> 403 FORBIDDEN
ploy       GET    /api/delegations                   -> 403 FORBIDDEN
ploy       GET    /api/requests?scope=review         -> 403 FORBIDDEN
ploy       POST   /api/requests/1/approve            -> 403 FORBIDDEN
ploy       PUT    /api/requests/1/approval-steps     -> 403 FORBIDDEN
somchai    GET    /api/admin/audit-log               -> 403 FORBIDDEN
somchai    GET    /api/admin/users                   -> 403 FORBIDDEN
admin      POST   /api/requests                      -> 403 FORBIDDEN
nat        GET    /api/requests/1                    -> 404 NOT_FOUND
nat        POST   /api/requests/1/cancel             -> 404 NOT_FOUND
ploy       GET    /api/requests/1                    -> 200 
admin      GET    /api/admin/audit-log               -> 200
```

What the output shows:

- Without a session every protected route answers 401, including routes added after Sprint 1 (`/api/reports/summary`, `/api/delegations`, `/api/admin/audit-log`) and the approve route.
- A requester gets 403 on the administrator routes (users, departments, audit log), on the approver routes (review queue, delegations, approve) and on the approval-chain route. An approver gets 403 on the administrator audit log and users.
- The administrator gets 403 when creating a request (BR-18).
- Another requester gets 404, not 403, for a request that is not theirs, so the record is not disclosed (BR-12). The same holds for the cancel route.
- The owner and the administrator get 200.

Not covered by this output: access checks on every endpoint. The test suites cover them endpoint by endpoint (for example TEST-425 in A.5 and Part D). The self-approval rule (403 SELF_APPROVAL, server test TEST-40) is not in this output.

## A.5 Rejected rules shown

- Missing fields on submit: Figure A-3 (F-02, AC-19, HTTP 422 INCOMPLETE).
- Rejection without a reason: Figure A-8 (F-03, AC-25).
- Amount above 10,000.00 baht without 2 approval steps: Figure A-11 (F-14, AC-323, BR-42).
- Invalid department code: Figure A-21 (F-15, AC-391).
- Wrong password: Figure A-1 (F-01, AC-02).
- Request of another user: Figure A-25 and the 404 lines in A.4.
