# PurchaseFlow Final Release: Independent UAT Handoff

## 1. Purpose

This document is the handoff package for an independent UAT team. The partner team must test the final PurchaseFlow release as a real user, without using the product team as a step-by-step guide. The partner team records the actual result, evidence and any defect found.

This handoff covers the whole product:

- A short Sprint 1 regression: sign in, create, submit, approve, ownership and administrator read-only checks.
- Sprint 2 features: cancel (F-06), search and filter (F-07), dashboard (F-08), attachments (F-09), comments (F-10), return for editing (F-11) and notifications (F-12).
- Sprint 3 features: multi-step approval (F-13), approval by amount (F-14), departments (F-15), delegation (F-16), reports and CSV export (F-17), audit log (F-18) and accessibility and responsive hardening (F-19).

There are 12 cases, UAT-01 to UAT-12. One tester working with two or more browser sessions needs about 90 minutes for all of them (estimates are given for each case).

Please be aware that the product team's own records still list open evidence items for several Sprint 3 features (see `docs/sprints/sprint-3/results.md`). Independent testing is therefore expected to find things. Record what you see; do not assume a problem is already known unless it is listed in section 6.

The product team's own walkthrough of these steps on a local build is recorded in `docs/uat/final-uat-dry-run.md`. It is not a UAT result and says nothing about the deployed service.

## 2. Product and release under test

| Item | Value |
|---|---|
| Team | Yaowachatteamchon |
| Product | PurchaseFlow equipment purchase approval system |
| Repository | https://github.com/mxckiexz/Yaowachatteamchon |
| Release tag | **TO FILL by the product team** (no final release tag exists yet) |
| Release commit | **TO FILL by the product team** (no Sprint 3 release commit exists on `main` yet) |
| Deployed commit | **TO FILL** (the value shown by `/api/version` on the day of testing; it must equal the release commit) |
| Cloud Run revision | **TO FILL** (the revision serving 100% of traffic for the release) |
| Production URL | `https://sad61263d-4d7hbszvwq-as.a.run.app` |
| Test date/time | **TO FILL by the UAT tester** |

Honest status at the time this document was written (13 December 2026):

- No Sprint 3 release exists on `main`. The code intended for release is on the `staging` branch (head `64db815`, documented in `docs/sprints/sprint-3/F-20-release-record.md`). That is a candidate, not a release.
- The production database is reachable again. It was checked on 13 December 2026 at 08:17 UTC: `/api/ready` answered 200 and `/api/version` returned `b909a19`, which is the old revision, not the release. The earlier failure of the `main` deployment (its migration job) is not explained by this document.
- Release pull request #114 (`staging` into `main`) is open and has not been merged. So there is still no Sprint 3 release on `main`, and the release rows above stay **TO FILL**.
- Therefore the deployed service may still not contain the Sprint 2 and Sprint 3 features at all. This document makes no claim that any case works on production.

The product team must fill the first four rows above, with the real values, before it sends this document. If the deployed revision or URL changes, update this table before testing. Test only the commit named here. If `/api/version` shows anything else, follow section 3.

## 3. Before you start: readiness gate

Do this first, in a private browser window, and write down the date and time.

1. Open `https://sad61263d-4d7hbszvwq-as.a.run.app/api/ready`. Expected: HTTP status 200 and a body that says the application is ready and the database is connected (`{"status":"ready","db":"connected"}`).
2. Open `https://sad61263d-4d7hbszvwq-as.a.run.app/api/version`. Expected: a body of the form `{"commit":"<40 characters>"}` whose commit is exactly the release commit written in section 2.
3. Open the Production URL and confirm the login screen (heading **PurchaseFlow**, fields **E-mail** and **Password**, button **Log in**) is shown.

**If `/api/ready` does not return 200, or `/api/version` is not the release commit named in section 2, or section 2 still contains TO FILL for the release commit: stop.** Do not run any case. Mark every case in section 8 as BLOCKED, write the reason (what you opened, the status or body you saw, the time) and tell the product team (see section 4 for names). Do not retry for hours and do not mark anything PASS. A BLOCKED result is a correct and useful result.

At the time of writing this gate is expected to fail, because the release has not been published: the service answered with the old revision `b909a19` and section 2 still has no release commit. Run the gate again on the day of testing and trust only what you see then.

## 4. People and test accounts

### Product team

- Thanwarat Chanthana (`Thanwarat1303`), student ID 67070501025
- Aphisaimai Kulpaibutr (`mxckiexz`), student ID 67070501077

### Independent UAT team

Record the partner team and testers here before execution:

| Name | GitHub account | Role in UAT |
|---|---|---|
| **TO FILL** | **TO FILL** | UAT tester |
| **TO FILL** | **TO FILL** | UAT tester/reviewer |

### Accounts used during UAT

The passwords are shared privately and must never be committed to Git, put in this file, in screenshots, or in the PDF.

| Account (short name) | Email | Application role | Used for |
|---|---|---|---|
| Ploy | `ploy@purchaseflow.test` | REQUESTER | Creates and submits all `[UAT]` requests |
| Nattapong | `nattapong@purchaseflow.test` | REQUESTER | Visibility, department assignment, deactivation |
| Somchai | `somchai@purchaseflow.test` | APPROVER | Step 1 approver, delegator, review queue |
| Malee | `malee@purchaseflow.test` | APPROVER | Step 2 approver, delegate, second approver |
| Admin | `admin@purchaseflow.test` | ADMIN | Approval chains, users, departments, audit log |

Send the password for each account through a private channel only. If a login fails for an account, record it, tell the product team, and do not guess passwords. The production seed never resets an account that was changed, so an account may have been changed since this document was written.

## 5. Test setup and safety

### Browser sessions

Signing in as another user in the same browser window replaces the first user's session. To avoid constant logging in and out, use up to four separate sessions: for example a normal window and a private window in one browser, and a normal window and a private window in a second browser. Suggested use: Ploy in session 1, Somchai in session 2, Admin in session 3, and Malee in session 4 (or reuse session 2 when only one approver is needed at a time). Log out (**Logout**) when you reuse a session.

### Rules

1. Use only the supplied test accounts. Do not use personal accounts or real purchase information.
2. Prefix all newly created test data with `[UAT]`, exactly as the cases say, so it can be found later.
3. Take a screenshot after each important expected result. Do not include passwords, cookies or secrets in screenshots.
4. Record the exact account, time and URL for every case. Record the release commit once, from `/api/version`.
5. Do not change or delete existing data unless the case says so.
6. If a case fails, stop changing that test record, record the expected and actual result, and create a defect with reproduction steps. Then continue with the next case if it does not depend on the failed step; otherwise mark it BLOCKED and say why.
7. Times on request pages, notifications and the dashboard follow your browser's time zone. The audit log and the CSV export use Thailand time (UTC+7). Delegation dates and report dates are Thailand calendar days. Where a case says "today", use the current date in Thailand.

### Baseline to record before UAT-01

Dashboards count all existing requests, so write down the starting counts. Sign in as each account in turn, open **Dashboard**, and record the five counts (Draft, Submitted, Approved, Rejected, Cancelled). For Somchai also record the **Waiting for review** number. Then log out.

| Account | Draft | Submitted | Approved | Rejected | Cancelled | Waiting for review |
|---|---|---|---|---|---|---|
| Ploy | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** | not shown |
| Nattapong | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** | not shown |
| Somchai | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** |
| Admin (all requests) | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** | not shown |

Also write down which department Nattapong has now (**Users** page, column **Department**). You will restore it in UAT-09.

### Test order and dependencies

Run the cases in this order: **UAT-01, UAT-02, UAT-03, UAT-04, UAT-05, UAT-06, UAT-07, UAT-08, UAT-09, UAT-10, UAT-11, UAT-12**.

- UAT-01 to UAT-06 each create their own `[UAT]` requests and do not need each other.
- UAT-07 (notifications) needs the events of UAT-01 to UAT-06.
- UAT-08 (search and dashboard) and UAT-10 (reports) need all requests of UAT-01 to UAT-06 to exist in the states listed below; UAT-08 creates the last one.
- UAT-09 (departments and users) is independent, but UAT-11 (audit log) needs the events of UAT-01 to UAT-10.
- UAT-12 is last because it creates one more department and changes one user's department twice.

### Planned test data

All requests are created by Ploy. Write down the request number and the id (the number at the end of the address, `/requests/<id>`) as you create each one; UAT-11 uses the ids.

| Ref | Item name | Quantity x unit price | Total | Category | Created in | Planned final status | Request number and id |
|---|---|---|---|---|---|---|---|
| R1 | `[UAT] Laptop stand` | 3 x 450.50 | ฿1,351.50 | Equipment | UAT-01 | Approved | **TO FILL** |
| R2 | `[UAT] Monitors` | 4 x 3,000.00 | ฿12,000.00 | Equipment | UAT-02 | Approved | **TO FILL** |
| R3 | `[UAT] Headset` | 3 x 1,200.00 (first 2 x 1,200.00) | ฿3,600.00 | Equipment | UAT-03 | Rejected | **TO FILL** |
| R4 | `[UAT] Cancel test` | 1 x 800.00 | ฿800.00 | Other | UAT-04 | Cancelled | **TO FILL** |
| R5 | `[UAT] Attachment test` | 1 x 2,500.00 | ฿2,500.00 | Furniture | UAT-05 | Submitted | **TO FILL** |
| R6 | `[UAT] Delegation A` | 1 x 900.00 | ฿900.00 | Stationery | UAT-06 | Approved | **TO FILL** |
| R7 | `[UAT] Delegation B` | 1 x 700.00 | ฿700.00 | Stationery | UAT-06 | Approved | **TO FILL** |
| R8 | `[UAT] Licence draft` | 1 x 500.00 | ฿500.00 | Software | UAT-08 | Draft | **TO FILL** |

Totals of the plan: 8 requests, ฿22,351.50 (Draft 1, Submitted 1, Approved 4, Rejected 1, Cancelled 1). Amounts in the application are shown with the baht sign and thousands separators, for example `฿1,351.50`.

### Files you need for UAT-05

Prepare these five files in one folder before UAT-05. Do not use real documents.

| File | How to make it |
|---|---|
| `uat-quote.pdf` | Any small real PDF (for example print any page to PDF), under 5 MB |
| `uat-image.png` | Any small real PNG or JPG image (name it `uat-image.png` or keep its own name), under 5 MB |
| `uat-notes.txt` | A text file with the word `hello` in it |
| `uat-fake.pdf` | A copy of `uat-notes.txt` renamed to `uat-fake.pdf` (text content with a PDF name) |
| `uat-big.pdf` | A file of 6,000,000 bytes. macOS or Linux terminal: `head -c 6000000 /dev/zero > uat-big.pdf`. Windows PowerShell: `fsutil file createnew uat-big.pdf 6000000` |

### Reset and cleanup

Do the cleanup at the end of UAT-12 and note in section 8 that you did it.

- Do not delete seeded records. The application cannot delete requests. Leave all records whose item name starts with `[UAT]`.
- Nattapong must be **Active** again and back in the department you recorded (UAT-09 does this). Verify that Nattapong can sign in.
- Somchai's delegation must show **Cancelled** (UAT-06 does this). Verify on the **Delegations** page that there is no **Active** or **Scheduled** row.
- Two departments created for testing remain: `UAT-DEPT` and `KB-TEST`. The application cannot delete them and the screen cannot deactivate them. Tell the product team their codes in the defect or notes section so they can be removed or ignored.
- Optionally leave notifications as they are. Log out every account, close the private windows, and do not keep passwords in notes committed to the repository.

## 6. Known limitations (not defects)

The product team knows these limits. Do not log them as new defects. You may still add a comment on how much they affect you; mark it as a comment, not a defect.

**Release and environment**

- The Sprint 2 and Sprint 3 features may not be on the deployed service until the product team publishes the release (sections 2 and 3). At the time of writing the service still ran the old revision `b909a19`.
- The demo data has only two approver accounts (Somchai and Malee). A request above ฿100,000.00 needs three approval steps with three different approvers, so it cannot be submitted with the demo accounts. UAT only checks the notice shown for that amount (UAT-02).
- Delegation needs a delegate who is not part of the request's approval chain. With two approvers, delegation can only be shown on a chain that contains one approver (UAT-06).

**Approval by amount (F-14) and approval steps (F-13)**

- The administrator is not told that a draft needs steps. The notice about needed steps is shown only on the detail page of a saved draft, not on the **New request** form before saving.
- Thresholds are fixed in the application: up to and including ฿10,000.00 needs no steps, ฿10,000.01 to ฿100,000.00 needs at least 2, above ฿100,000.00 needs at least 3.

**Notifications (F-12)**

- Only the 50 newest visible notifications are listed. There are no live updates: the count in the navigation refreshes on a page change and after marking. There is no e-mail, push or browser notification. Comments, cancellation and attachments create no notification. Creating or cancelling a delegation creates no notification.

**Attachments (F-09), comments (F-10)**

- There is no virus scan. Files are stored in the database and limited to PDF, PNG or JPG, up to 5 MB, at most 5 per request. Only the owner of a draft can add or remove files.
- A comment cannot be edited or deleted and the list has no paging.

**Reports (F-17)**

- CSV only (no Excel or PDF file, no charts). At most 5,000 requests in one export. Formula protection covers text that starts with `=`, `+`, `-`, `@`, tab, CR or LF. Exports are not recorded in the audit log.

**Audit log (F-18)**

- The audit log records the listed mandatory actions. `REQUEST_CREATED` is optional and is not recorded. Failed validation, refused actions and anonymous login attempts create no event. The **Actor ID** filter takes a numeric id that is not shown on the Users page.

**Departments (F-15)**

- The screen can create and rename departments but cannot deactivate or delete them. Departments do not change who can see or approve a request.

**Accessibility and responsive (F-19)**

- Only the **Users** and **Departments** pages were scanned by the product team's automated checks, in Chromium only, as the administrator. No screen reader test, no real phone test, no zoom or forced-colours test was done.
- The automated scan reports these moderate or minor findings, which are known and not fixed: the page has no `main` landmark (`landmark-one-main`), content is outside landmarks (`region`), and the Departments table has an empty header cell in column 5 (`empty-table-header`). Other pages were not scanned, so findings there are welcome as defects.

**Sprint 1 limitations still in force**

- Login attempts are not limited (no lockout). There is no Content-Security-Policy or HSTS header. A deactivated user's already open page keeps showing until it calls the server, then it stops working.

## 7. Executable UAT cases

Labels in **bold** are the exact button, link, heading or field texts in the application. Texts in `code` style are values to type or messages to compare. A message in the expected result must match in meaning; exact wording matters most where it is quoted. Amounts are shown as the application shows them.

### UAT-01: Sprint 1 regression, create, submit and approve (about 7 minutes)

**Goal:** A requester can create a purchase request, submit it, and an approver can approve it. Other users cannot see it and the administrator can only read it.

**Features:** Sprint 1 (F-01 to F-05), regression only.

**References:** FR-01, FR-02, FR-03, FR-06, FR-07, FR-10, FR-11, FR-12; BR-01 to BR-09, BR-11, BR-12; AC-13, AC-16, AC-18, AC-24, AC-34, AC-35, AC-37, AC-38.

**Preconditions:** The gate in section 3 passed. Baseline in section 5 recorded. Accounts: Ploy, Somchai, Nattapong, Admin.

**Steps:**

1. Sign in as Ploy (**E-mail**, **Password**, **Log in**). The first screen is **My requests**.
2. Click **New request**. The heading is **New purchase request**.
3. Enter **Item name** `[UAT] Laptop stand`, **Description** `Laptop stand for office use`, **Quantity** `3`, **Unit price (THB)** `450.50`, **Reason (needed to submit)** `Ergonomic setup`, **Category (needed to submit)** `Equipment`. Look at **Estimated total**.
4. Click **Save draft**. Write down the request number and the id from the address.
5. Change **Description** to `Laptop stand for office use (adjustable)` and click **Save changes**.
6. Click **Submit request**.
7. Sign in as Nattapong (other session) and paste the address of Ploy's request.
8. Sign in as Somchai. Open **Review queue**, open the `[UAT] Laptop stand` request, click **Approve**, read the question, leave **Comment (optional)** empty, click **Confirm approval**.
9. In Ploy's session reload the request page.
10. Sign in as Admin. Open **All requests**, open the same request.

**Expected result:**

- Step 3: **Estimated total** shows `฿1,351.50`.
- Step 4: heading `PR-YYYY-NNNN: [UAT] Laptop stand` (year and four-digit number), status badge `Draft`, **Total** `฿1,351.50`.
- Step 5: the request number is unchanged and the new description is shown.
- Step 6: status badge `Submitted`. **History** lists `Created by Ploy` and `Submitted by Ploy`. The edit form is gone.
- Step 7: Nattapong sees only `Request not found.`
- Step 8: the request is listed in **Review queue** (Item `[UAT] Laptop stand`, Requester `Ploy`, Total `฿1,351.50`). The confirmation question reads `Approve PR-…, [UAT] Laptop stand, for ฿1,351.50?`. After confirming, the status is `Approved`.
- Step 9: status `Approved`, **Total** `฿1,351.50`, **History** in this order: `Created by Ploy`, `Submitted by Ploy`, `Approved by Somchai`. There is no **Submit request**, **Edit draft** or **Cancel request** control.
- Step 10: the **All requests (read only)** list shows the request; the detail page shows the same data and no approve, reject, edit, submit, cancel or comment-writing control.

**Evidence:** Screenshots of the form with the estimate, the saved draft, the submitted detail with history, Nattapong's `Request not found.`, the review queue, the approval confirmation, Ploy's final view and the administrator's read-only view.

### UAT-02: Multi-step approval and approval by amount (about 12 minutes)

**Goal:** A request above ฿10,000.00 cannot be submitted until the administrator sets enough approval steps. Then the approvers decide one after the other, and only the current approver can decide.

**Features:** F-13 Multi-step approval, F-14 Approval by amount.

**References:** FR-23, FR-24; BR-29, BR-42; AC-201, AC-205, AC-206, AC-207, AC-209, AC-213, AC-216, AC-217, AC-321, AC-323, AC-325, AC-333, AC-334.

**Preconditions:** Accounts Ploy, Admin, Somchai, Malee. Somchai and Malee are active approvers with no other work in the chain of this request.

**Steps:**

1. As Ploy click **New request** and enter **Item name** `[UAT] Monitors`, **Description** `Two monitors for dual screen work`, **Quantity** `1`, **Unit price (THB)** `10000.00`, **Reason (needed to submit)** `Dual screen work`, **Category (needed to submit)** `Equipment`. Click **Save draft**. Write down the request number and id. Look for a sentence beginning `This amount needs at least`.
2. In **Edit draft** change **Unit price (THB)** to `10000.01` and click **Save changes**. Read the sentence under the form.
3. Repeat with `100000.00`, then with `100000.01`, reading the sentence each time.
4. Set **Quantity** `4` and **Unit price (THB)** `3000.00` and click **Save changes**. The total is now `฿12,000.00`.
5. Click **Submit request**.
6. Sign in as Admin. Open **All requests**, find `[UAT] Monitors` (status filter `DRAFT` helps) and open it. Read the sentence in the **Approval chain** area.
7. Click **Add approver**. For **Step 1 approver** choose `Somchai (somchai@purchaseflow.test)`. Click **Add approver** again; for **Step 2 approver** check that `Malee (malee@purchaseflow.test)` is chosen (choose it if not). Click **Save approval chain**.
8. In Ploy's session reload the request. Read the sentence, then click **Submit request**.
9. As Malee open the request (from **Review queue**). Look for **Your decision**.
10. As Somchai open the request. Click **Approve**, click **Confirm approval**.
11. As Malee reload the request and look for **Your decision** again. Click **Approve**, enter **Comment (optional)** `Final approval`, click **Confirm approval**.
12. As Somchai reload the request.

**Expected result:**

- Step 1: no sentence is shown at `฿10,000.00` (no steps needed).
- Step 2 (`฿10,000.01`): `This amount needs at least 2 approval steps. Saved steps: 0. Ask the administrator to set them before you submit.`
- Step 3: at `100000.00` the sentence still says `at least 2 approval steps`; at `100000.01` it says `This amount needs at least 3 approval steps. Saved steps: 0.` followed by the same request to ask the administrator. The sentence follows each saved change without a page reload.
- Step 4: the sentence says `at least 2 approval steps`; the **Total** is `฿12,000.00` (4 x 3,000.00).
- Step 5: an alert `This amount needs at least 2 approval steps. Ask the administrator to set them.` The status stays `Draft` and the typed data is kept.
- Step 6: the administrator sees `This amount needs at least 2 approval steps. Saved steps: 0.` (without the sentence asking the administrator).
- Step 7: after saving, the sentence reads `…Saved steps: 2.` and an **Approval steps** section shows `Step 1 of 2: Somchai` with status `Planned` and `Step 2 of 2: Malee` with status `Planned`.
- Step 8: Ploy sees `Saved steps: 2.` without the ask-the-administrator sentence. After **Submit request** the status is `Submitted`; **Approval steps** shows `Step 1 of 2: Somchai` as `Current` and `Step 2 of 2: Malee` as `Waiting`.
- Step 9: Malee can read the request and the steps but sees no **Your decision** and no **Return for editing** control (step 2 is not current).
- Step 10: after Somchai confirms, the status badge stays `Submitted`; step 1 shows `Approved` with a time and step 2 shows `Current`. Somchai's decision controls are gone. **History** has `Approval step approved by Somchai`.
- Step 11: Malee now sees **Your decision**. After confirming, the status is `Approved`; both steps show `Approved`; **History** order is `Created by Ploy`, `Submitted by Ploy`, `Approval step approved by Somchai`, `Approved by Malee (Final approval)`.
- Step 12: Somchai has no decision controls.

**Evidence:** Screenshots of the sentence at each of the four amounts, the refused submit alert, the administrator's approval chain before and after saving, the steps list at `Planned`, `Current`/`Waiting`, after step 1, and after final approval, Malee's view without controls, and the final history.

### UAT-03: Comments, return for editing, reject and reopen (about 14 minutes)

**Goal:** Approver and requester can discuss a request in comments. An approver can send a request back for correction, the requester can fix and resubmit it, and another approver can reject it with a reason. The owner of a rejected request can then reopen it as a draft, correct it, submit it again, and the new submission goes through the approval flow from the first step.

**Features:** F-10 Comments, F-11 Return for editing (with the Sprint 1 reject rule), Lab 7 Reopen a rejected request (FR-29, with F-13 approval steps).

**References:** FR-20, FR-21, FR-08, FR-09; BR-24, BR-25, BR-26; AC-25, AC-141, AC-142, AC-149, AC-155, AC-156, AC-160, AC-162, AC-163, AC-166, AC-171, AC-172, AC-176; Lab 7 contract `docs/labs/lab-07-maintenance-contract.md` (L7-01 to L7-07, L7-09).

**Preconditions:** Accounts Ploy, Somchai, Malee, Nattapong, Admin.

**Steps:**

1. As Ploy create `[UAT] Headset`: **Description** `Headset for calls`, **Quantity** `2`, **Unit price (THB)** `1200.00`, **Reason (needed to submit)** `Daily calls`, **Category (needed to submit)** `Equipment`. Click **Save draft**, then **Submit request**. Write down the request number and id.
2. As Somchai open the request from **Review queue**. In **Comments**, look at **Post comment** while the box is empty. Enter `Which model do you need?` in **Add a comment** and click **Post comment**.
3. As Ploy reload the request and add the comment `The wireless one with a microphone.`
4. As Somchai reload and read **Comments**.
5. As Somchai click **Return for editing**. In **Reason** leave the box empty and click **Confirm return**. Then type `no` and click **Confirm return**. Click **Keep submitted**.
6. Click **Return for editing** again, enter `Please add the supplier quote reference.` and click **Confirm return**.
7. As Somchai open the same request address again.
8. As Ploy reload the request. Read the status and **History**.
9. As Ploy change **Quantity** to `3` and **Reason (needed to submit)** to `Daily calls; quote ref Q-1` and click **Save changes**. Do not submit yet.
10. As Admin open **All requests**, find `[UAT] Headset` (status filter `DRAFT`) and open it. In **Approval chain** click **Add approver**, choose `Malee (malee@purchaseflow.test)` for **Step 1 approver** and click **Save approval chain**. Read **Approval steps**.
11. As Ploy reload the request and click **Submit request**. Read the status and **Approval steps**.
12. As Somchai open the request address again. Look for **Approve**, **Reject** and **Return for editing**.
13. As Malee open the request. Click **Reject**, then **Confirm rejection** with the box empty. Type `abcd` and confirm. Type `Over budget this month` and click **Confirm rejection**.
14. Open the request address as Nattapong, then as Somchai, then as Admin. In each view look for a **Reopen request** panel. Then, as Ploy, reload the request.
15. As Ploy click **Reopen request**. Read the status, the history, **Approval steps** and the message announced on the page.
16. As Somchai, then as Malee, open the request address again.
17. As Admin open the request and read **Approval steps**.
18. As Ploy change **Reason (needed to submit)** to `Daily calls; quote ref Q-1; corrected`, click **Save changes**, then **Submit request**. Read the status, **Approval steps** and **History**.
19. As Malee reload the request, click **Reject**, enter `Still over budget after correction` and click **Confirm rejection**.
20. As Ploy reload the request.

**Expected result:**

- Step 1: **Total** `฿2,400.00`, status `Submitted`.
- Step 2: **Post comment** is disabled while the box is empty. After posting, the comment appears at once with `Somchai`, a time and the text; the box is cleared.
- Steps 3 and 4: both comments are listed oldest first (Somchai's, then Ploy's) for both users.
- Step 5: both attempts show an alert `A return reason is required (5 to 500 characters).` The request stays `Submitted`. **Keep submitted** closes the form.
- Step 6: Somchai is taken to **Review queue**, where the message `PR-… was returned to the requester.` is shown with that request number, and the request is no longer listed.
- Step 7: Somchai sees `Request not found.` (a returned draft is hidden from approvers).
- Step 8: status `Draft`. **History** lists `Created by Ploy`, `Submitted by Ploy`, `Returned for editing by Somchai (Please add the supplier quote reference.)`. Both comments are still there.
- Step 9: **Total** `฿3,600.00`, status `Draft`; the quantity and reason are saved.
- Step 10: Admin can see both comments and no **Add a comment** box. After saving, **Approval steps** shows `Step 1 of 1: Malee` with status `Planned`.
- Step 11: status `Submitted`, **Total** `฿3,600.00`; **Approval steps** shows `Step 1 of 1: Malee` as `Current`; **History** now ends `Submitted by Ploy`; comments are unchanged. Only Malee is notified of this submission (see UAT-07).
- Step 12: Somchai can open the request but is not the current approver, so no **Approve**, **Reject** or **Return for editing** control is shown.
- Step 13: the empty and four-character attempts both show `A rejection needs a reason of at least 5 characters.` and the request stays `Submitted`. The valid reason gives status `Rejected`, `Rejection reason: Over budget this month`, **Approval steps** shows `Step 1 of 1: Malee` as `Rejected` with the time and the reason, and **History** ends `Rejected by Malee (Over budget this month)`.
- Step 14: Nattapong sees `Request not found.` Somchai and Admin see the rejected request (status `Rejected`, the reason, the history) and no **Reopen request** panel and no button of that name. Only Ploy sees the **Reopen request** panel with the text `Reopen this request as a draft to correct it and submit it again. The rejection stays in the history. Approvers cannot see the draft until you submit it.` and the button **Reopen request**. The Reopen request control is for the owner only.
- Step 15: status `Draft` and the page shows the **Edit draft** form. The line `Rejection reason: Over budget this month` is gone. **History** keeps all earlier lines, including `Rejected by Malee (Over budget this month)`, and adds a last line `Reopened by Ploy` with a time. **Approval steps** shows `Step 1 of 1: Malee` as `Planned`, with no decision time and no comment (the earlier decision is cleared from the step, not from the history). The message `The request was reopened as a draft.` is announced and keyboard focus is on the heading **Edit draft**. The comments are unchanged.
- Step 16: both see `Request not found.` (approvers cannot see the draft until it is submitted again). No new notification was created by the reopen (check in UAT-07).
- Step 17: Admin sees the draft with **Approval steps** `Step 1 of 1: Malee` as `Planned`.
- Step 18: **Total** `฿3,600.00`; status `Submitted`; **Approval steps** shows `Step 1 of 1: Malee` as `Current` again (the chain starts again at step 1); **History** ends `Rejected by Malee (Over budget this month)`, `Reopened by Ploy`, `Submitted by Ploy`. Malee is notified of this submission.
- Step 19: status `Rejected`, `Rejection reason: Still over budget after correction`, step 1 `Rejected`, and **History** ends `Submitted by Ploy`, `Rejected by Malee (Still over budget after correction)`. The first rejection and the `Reopened` line are still in the history.
- Step 20: Ploy sees status `Rejected` and the new reason. The **Reopen request** panel is shown again; do not use it. The request is the final `Rejected` request of the plan (R3, ฿3,600.00).

**Evidence:** Screenshots of the disabled **Post comment**, the comment thread, the two return errors, the review-queue message, `Request not found.` for Somchai, the history after return, the chain set by Admin, the request after the first submit with the chain, the rejection errors, the first rejected request, the views of Nattapong, Somchai and Admin without the **Reopen request** panel, Ploy's **Reopen request** panel, the reopened draft (status, history with `Reopened by Ploy`, steps `Planned`), `Request not found.` for Somchai and Malee after the reopen, the second submission with step 1 `Current`, and the final rejected request.

### UAT-04: Cancel a request (about 4 minutes)

**Goal:** The owner can cancel a submitted request, after a confirmation, and nobody else can.

**Features:** F-06 Cancel a request.

**References:** FR-05; BR-21; AC-59, AC-60, AC-61, AC-70, AC-71, AC-72, AC-73.

**Preconditions:** Accounts Ploy and Somchai.

**Steps:**

1. As Ploy create `[UAT] Cancel test`: **Description** `Request to be cancelled`, **Quantity** `1`, **Unit price (THB)** `800.00`, **Reason (needed to submit)** `Testing cancel`, **Category (needed to submit)** `Other`. Click **Save draft**, then **Submit request**. Write down the request number and id.
2. As Somchai open **Review queue** and confirm the request is listed. Open it and look for a **Cancel request** button.
3. As Ploy click **Cancel request**. Read the question. Click **Keep request**.
4. Click **Cancel request** again and then **Confirm cancellation**.
5. As Somchai open **Review queue**, then open the request address directly.
6. As Ploy open `[UAT] Laptop stand` (R1, approved) and look for a **Cancel request** button.

**Expected result:**

- Step 2: the request is in the queue; Somchai has **Decision** controls but no **Cancel request** button.
- Step 3: the question reads `Cancel PR-…? This cannot be undone.` with **Confirm cancellation** and **Keep request**. After **Keep request** the status is still `Submitted`.
- Step 4: status `Cancelled`. Details (total `฿800.00`, category `Other`) are unchanged. **History** lists `Created by Ploy`, `Submitted by Ploy`, `Cancelled by Ploy`. No edit, submit or decision control remains.
- Step 5: the request is no longer in **Review queue**. Somchai can still read it, shown as `Cancelled`, with no decision controls.
- Step 6: no **Cancel request** button on an approved request.

**Evidence:** Screenshots of the confirmation question, the cancelled detail with history, the review queue without the request and the approved request without a cancel button.

### UAT-05: Attachments (about 7 minutes)

**Goal:** The owner of a draft can attach supporting files of allowed types, wrong or oversized files are refused, and others can only download.

**Features:** F-09 Attachments.

**References:** FR-19; BR-22, BR-23; AC-117, AC-118, AC-119, AC-120, AC-130, AC-132, AC-136, AC-137, AC-138, AC-139.

**Preconditions:** The five files of section 5 exist. Accounts Ploy and Somchai.

**Steps:**

1. As Ploy create `[UAT] Attachment test`: **Description** `Request with supporting files`, **Quantity** `1`, **Unit price (THB)** `2500.00`, **Reason (needed to submit)** `Supporting quote`, **Category (needed to submit)** `Furniture`. Click **Save draft**. Write down the request number and id. Look at the **Attachments** section.
2. Under **Add attachment** choose `uat-quote.pdf` and click **Upload**.
3. Choose `uat-image.png` and click **Upload**.
4. Choose `uat-notes.txt` (in the file dialog switch the type filter to all files if it hides it) and click **Upload**. Then choose `uat-fake.pdf` and click **Upload**.
5. Choose `uat-big.pdf` and click **Upload**.
6. Click the **Download** link of `uat-quote.pdf` and open the downloaded file.
7. Click **Delete** for `uat-image.png`. Click **Keep file**. Click **Delete** again and click **Confirm delete**.
8. Upload `uat-image.png` four more times, one after the other.
9. Click **Submit request**.
10. As Somchai open the request from **Review queue**.

**Expected result:**

- Step 1: `No attachments.`, the help text `PDF, PNG or JPG, up to 5 MB each, at most 5 files.`, and **Upload** disabled while no file is chosen.
- Steps 2 and 3: each file is listed as `<name> (<size> KB), uploaded by Ploy, <time>` with **Download** and **Delete**; the status message `Attachment uploaded` is announced.
- Step 4: for both files an alert `Please correct the highlighted fields. Only PDF, PNG or JPG files are allowed, and the content must match the file name.` The list does not change.
- Step 5: an alert `The file is larger than 5 MB.` The list does not change.
- Step 6: the downloaded file opens and is the same document you uploaded.
- Step 7: the question reads `Delete uat-image.png?`. **Keep file** keeps the file. **Confirm delete** removes it, announces `Attachment deleted`, and moves the focus to the **Attachments** heading.
- Step 8: with 5 files the text `This request already has 5 attachments.` is shown and the file input and **Upload** are disabled.
- Step 9: status `Submitted`; the list stays; **Add attachment**, **Upload** and **Delete** are gone and only **Download** links remain.
- Step 10: Somchai sees the five files with **Download** links and no add or delete control.

**Evidence:** Screenshots of the empty section, the list after two uploads, both type errors, the size error, the delete confirmation, the five-file state and Somchai's read-only view.

### UAT-06: Delegation (about 10 minutes)

**Goal:** An approver can hand their approval authority to another approver for a period; the delegate can decide for them while it lasts; and the delegator can cancel it so the right ends.

**Features:** F-16 Delegation (uses F-13 approval chains).

**References:** FR-26; BR-43, BR-44; AC-337, AC-338, AC-339, AC-341, AC-343, AC-344, AC-346, AC-353, AC-354, AC-355.

**Preconditions:** Accounts Ploy, Admin, Somchai, Malee. Somchai has no active delegation. "Today" is the date in Thailand.

**Steps:**

1. As Ploy create `[UAT] Delegation A`: **Description** `Delegation test`, **Quantity** `1`, **Unit price (THB)** `900.00`, **Reason (needed to submit)** `Delegation test`, **Category (needed to submit)** `Stationery`. Click **Save draft**. Write down the request number and id.
2. As Admin open the draft. In **Approval chain** click **Add approver**, choose `Somchai (somchai@purchaseflow.test)` for **Step 1 approver**, click **Save approval chain**.
3. As Ploy reload and click **Submit request**.
4. As Malee open the request. Look for **Your decision** and for the words `You are acting for`.
5. As Somchai open **Delegations**. Read the two empty tables. Click **Delegate** with nothing chosen.
6. Choose **Delegate** `Malee`. Enter **Start date** two days before today and **End date** two days after today, then click **Delegate**. Then set **Start date** today and **End date** 40 days after today and click **Delegate**. Then set **Start date** today and **End date** yesterday and click **Delegate**.
7. Set **Start date** today and **End date** 6 days after today (7 days in all, both days counted) and click **Delegate**.
8. Create a second delegation: **Delegate** `Malee`, **Start date** 2 days after today, **End date** 9 days after today, click **Delegate**.
9. As Malee open **Delegations**.
10. As Malee open `[UAT] Delegation A`. Read the page, click **Approve**, click **Confirm approval**.
11. As Somchai open the same request and read **Approval steps** and **History**.
12. As Ploy create `[UAT] Delegation B` (**Quantity** `1`, **Unit price (THB)** `700.00`, **Category (needed to submit)** `Stationery`, other fields as for A). As Admin set the chain `Somchai` only (as in step 2). As Ploy submit it. Write down the request number and id.
13. As Malee open `[UAT] Delegation B` and look at the page. Do not decide.
14. As Somchai open **Delegations**, click **Cancel** on the row. Read the buttons. Click **Keep delegation**. Click **Cancel** again and click **Confirm cancel**.
15. As Malee reload `[UAT] Delegation B`.
16. As Somchai open `[UAT] Delegation B`, click **Approve**, click **Confirm approval**.
17. As Ploy type the address `/delegations` in the browser address bar.

**Expected result:**

- Step 3: status `Submitted`; **Approval steps** shows `Step 1 of 1: Somchai` as `Current`.
- Step 4: before any delegation Malee has no **Your decision** and no `You are acting for`.
- Step 5: the text `Delegate your approval authority to another active approver for up to 30 days.`; `You have not delegated to anyone.` and `Nobody has delegated to you.`; with nothing chosen: `Choose another active approver.` under **Delegate** and `Use a real date in YYYY-MM-DD format.` under both date fields.
- Step 6: in order: `Start date cannot be before today in Thailand.`, `A delegation can last at most 30 days.`, `End date cannot be before start date.` Nothing is created and the typed values stay.
- Step 7: `Delegation created.` The table **Delegated by you** has one row: `Malee`, start and end dates (`YYYY-MM-DD`), status `Active`, and a **Cancel** button.
- Step 8: an alert `The delegation period overlaps another delegation.` and no new row.
- Step 9: **Delegated to you** shows `Somchai`, the same dates, status `Active`, with no action button.
- Step 10: Malee sees `You are acting for Somchai.` before **Your decision**. After confirming, the status is `Approved`, the step reads `Step 1 of 1: Somchai` as `Approved` with `Decided by Malee for Somchai.`, and **History** shows `Approved by Malee for Somchai`.
- Step 11: Somchai sees the same wording.
- Step 13: Malee sees `You are acting for Somchai.` and **Your decision** because the delegation is still active.
- Step 14: the row shows **Confirm cancel** and **Keep delegation**. **Keep delegation** returns to **Cancel** (focus on it). After **Confirm cancel**: `Delegation cancelled.`, the row stays with status `Cancelled` and no button, and focus is on the **Delegated by you** heading.
- Step 15: Malee has no `You are acting for` and no **Your decision**; the request is still `Submitted`.
- Step 16: status `Approved`; **History** shows `Approved by Somchai`, with no "for".
- Step 17: Ploy is sent to **My requests**; Ploy has no **Delegations** link.

**Evidence:** Screenshots of the empty page, each of the three date errors, the created row, the overlap alert, Malee's received row, Malee's delegate view and decision result, the steps and history wording, the cancel confirmation, the cancelled row, Malee's view after the cancel and the redirect for Ploy.

### UAT-07: Notifications (about 5 minutes)

**Goal:** Users are told about requests that need their attention and about decisions on their own requests, and can mark notifications as read.

**Features:** F-12 Notifications (with F-13 and F-16 recipients).

**References:** FR-22; BR-27, BR-28; AC-180, AC-182, AC-183, AC-188, AC-190, AC-192, AC-196, AC-198, AC-200, AC-347.

**Preconditions:** UAT-01 to UAT-06 done in the stated order. Accounts Ploy, Somchai, Malee, Admin.

**Steps:**

1. As Somchai open **Notifications** and read the list. Note the number beside **Notifications** in the navigation.
2. As Malee open **Notifications** and read the list.
3. As Ploy open **Notifications** and read the list.
4. As Somchai click **Mark as read** on one unread entry. Note the number in the navigation.
5. Click the link `View PR-…` of another unread entry. Go back to **Notifications**.
6. Click **Mark all as read**.
7. As Admin look at the navigation, then type `/notifications` in the address bar.

**Expected result:**

- Step 1: Somchai has an entry `Ploy submitted PR-…: <item> for review.` for each of `[UAT] Laptop stand`, `[UAT] Monitors`, `[UAT] Headset` (once: the first submit; the later submits were sent to the chain, so Somchai is not notified), `[UAT] Cancel test`, `[UAT] Attachment test`, `[UAT] Delegation A` and `[UAT] Delegation B`. Each unread entry shows the word `Unread`, a `View PR-…` link and **Mark as read**. The newest entry is first.
- Step 2: Malee has the same kinds of entries for `[UAT] Laptop stand`, `[UAT] Headset` (three times: the first submit, the submit after the chain was set, and the submit after the reopen), `[UAT] Cancel test`, `[UAT] Attachment test` and `[UAT] Delegation B`. Malee has an entry for `[UAT] Monitors` (it appeared only after Somchai approved step 1) and has no entry for `[UAT] Delegation A` (it was submitted before the delegation existed).
- Step 3: Ploy has `Somchai approved PR-…: [UAT] Laptop stand.`, `Malee approved PR-…: [UAT] Monitors.` (only the final approval, none for step 1), `Somchai returned PR-…: [UAT] Headset for editing.`, `Malee rejected PR-…: [UAT] Headset.` (twice, one for each rejection; the reopen itself creates no notification and there is no entry for it), `Malee approved PR-…: [UAT] Delegation A.` (the delegate is named as the actor) and `Somchai approved PR-…: [UAT] Delegation B.`
- Step 4: the entry loses `Unread` and its button, the number in the navigation drops by exactly 1, the message `Notification marked as read` is announced, and the focus moves to that entry's `View` link.
- Step 5: the request opens; back on the list that entry is no longer unread.
- Step 6: `All notifications marked as read` is announced, **Mark all as read** disappears, and no number is shown beside **Notifications**.
- Step 7: Admin has no **Notifications** link and `/notifications` sends Admin back to the **Users** page.

**Evidence:** Screenshots of each user's list, the navigation number before and after, and the administrator's navigation.

### UAT-08: Search, filters and dashboard counts (about 7 minutes)

**Goal:** Users can narrow their lists and the dashboard counts agree with the lists they open.

**Features:** F-07 Search and filter, F-08 Dashboard.

**References:** FR-17, FR-18; BR-12; AC-75, AC-76, AC-77, AC-78, AC-79, AC-81, AC-89, AC-90, AC-91, AC-99, AC-100, AC-102, AC-103, AC-107, AC-112, AC-116.

**Preconditions:** UAT-01 to UAT-07 done. Baseline of section 5 recorded. In the filter checks count only rows whose **Item** starts with `[UAT]`; the account may hold other earlier requests.

**Steps:**

1. As Ploy create `[UAT] Licence draft`: **Description** `Software licence`, **Quantity** `1`, **Unit price (THB)** `500.00`, leave **Reason (needed to submit)** empty, **Category (needed to submit)** `Software`. Click **Save draft** and leave it as a draft. Write down the request number and id.
2. Open **My requests**. Use the filter form (**Search text**, **Status**, **Category**, **Apply filters**, **Clear filters**) for each line below, clearing between lines:
   - a. **Search text** `headset`.
   - b. **Search text** the request number of `[UAT] Attachment test`.
   - c. **Status** `SUBMITTED`.
   - d. **Category** `EQUIPMENT`.
   - e. **Status** `APPROVED` and **Category** `STATIONERY`.
   - f. **Search text** `zzzz`.
   - g. **Search text** `[UAT]` and **Status** `DRAFT`.
3. After line g reload the page, then click **Clear filters**, then use the browser's Back button.
4. As Somchai open **Review queue** and read the filter form.
5. As Ploy open **Dashboard**. Compare the five counts with the baseline. Click the **Approved** card.
6. As Somchai open **Dashboard**. Read both groups. Click the **Waiting for review** card.
7. As Admin open **Dashboard** and click the **Approved** card. Compare all five counts with the rows in **All requests (read only)** (use the **Status** filter).
8. As Nattapong open **Dashboard** and **My requests**.

**Expected result:**

- Step 1: status `Draft` (the draft can be saved without a reason).
- Step 2 (among the `[UAT]` rows): a. only `[UAT] Headset`; b. only `[UAT] Attachment test`; c. only `[UAT] Attachment test`; d. `[UAT] Headset`, `[UAT] Monitors`, `[UAT] Laptop stand`; e. `[UAT] Delegation B` and `[UAT] Delegation A`; f. the message `No requests match these filters.`; g. only `[UAT] Licence draft`. The result count is announced (for example `1 results`). The address holds the filters, for example `?q=%5BUAT%5D&status=DRAFT`.
- Step 3: after the reload the same filtered result and address remain; **Clear filters** shows the full list with no parameters; Back restores the filtered result.
- Step 4: **Search text** and **Category** are shown, and no **Status** control. Among `[UAT]` rows only `[UAT] Attachment test` is listed.
- Step 5: Ploy's counts equal the baseline plus Draft 1, Submitted 1, Approved 4, Rejected 1, Cancelled 1 (from R1 to R8). The **Approved** card opens **My requests** filtered by `APPROVED`, and the number of rows equals the card number.
- Step 6: **My requests** shows five cards that equal Somchai's baseline (Somchai created no request). **Waiting for review** (`Submitted from other users`) equals the number of rows in **Review queue** and includes `[UAT] Attachment test`. The card opens **Review queue**.
- Step 7: the page says `Counts for all requests in the system.`; each card equals the number of rows listed for that status. The **Approved** card opens `All requests` filtered by `APPROVED`. The totals equal the administrator baseline plus the same changes as for Ploy.
- Step 8: Nattapong's counts equal the baseline and no `[UAT]` request is listed.

**Evidence:** Screenshots of each filter result with its address, the empty message, the review filter form, and the four dashboards with the baseline table next to them.

### UAT-09: Departments and user administration (about 8 minutes)

**Goal:** The administrator can create and rename a department, assign a user to it, and deactivate and reactivate a user. Others cannot reach these pages.

**Features:** F-15 Departments (with F-05 user administration).

**References:** FR-15, FR-16, FR-25; BR-13, BR-16, BR-45, BR-46; AC-39, AC-40, AC-41, AC-42, AC-44, AC-390, AC-391, AC-392, AC-395, AC-396, AC-399, AC-400, AC-401.

**Preconditions:** Account Admin. Nattapong's current department is written down (section 5).

**Steps:**

1. Sign in as Admin (first screen: **Users**). Open **Departments**. Read the table columns and rows.
2. In the **Add department** form leave **Name** empty, type `x` in **Code**, click **Add department**.
3. Enter **Code** `general` and **Name** `[UAT] Duplicate` and click **Add department**.
4. Enter **Code** `uat-dept` and **Name** `[UAT] Test Department` and click **Add department**.
5. Click **Edit UAT-DEPT** (the **Edit** button of that row). Change the name to `[UAT] Test Department renamed` and click **Save changes**. Click **Edit UAT-DEPT** again and click **Cancel**.
6. Open **Users**. For Nattapong choose `[UAT] Test Department renamed` in the select **Department of Nattapong**. Open **Departments** and read the **Users** column.
7. Open **Users** and set **Department of Nattapong** back to the department you wrote down. Read the Admin row.
8. Click **Deactivate Nattapong**. In another session try to sign in as Nattapong. Then click **Activate Nattapong** and sign in as Nattapong again.
9. As Ploy type `/admin/departments` in the address bar.

**Expected result:**

- Step 1: heading **Departments**; the **Add department** form (**Code**, **Name**); a table with columns **Code**, **Name**, **Status**, **Users** and an **Edit** button per row. On a fresh demo database the rows are `GENERAL General Active 2`, `IT Information Technology Active 1`, `PROC Procurement Active 2`; the live numbers may differ, write them down.
- Step 2: an alert `Please correct the highlighted fields.`; under **Code** `Code must be 2 to 12 letters, digits or hyphens.`; under **Name** `Name must contain 1 to 100 visible characters.` The typed values stay.
- Step 3: an alert `Department code already exists.` and no new row.
- Step 4: `Department created.` is announced; a new row `UAT-DEPT` (stored in upper case), `[UAT] Test Department`, `Active`, **Users** `0`; focus returns to **Add department**.
- Step 5: `Department updated.`; the row shows the new name. After **Cancel** nothing changes and focus is on that row's **Edit** button.
- Step 6: `Nattapong updated.`; the **Department** column shows the new department. On **Departments**, `UAT-DEPT` has **Users** `1` and Nattapong's old department has one user fewer.
- Step 7: `Nattapong updated.`; counts return to what they were. The Admin row shows `Your own account cannot be changed` instead of a deactivate button, and its role is plain text, not a select. No password data is shown anywhere.
- Step 8: after **Deactivate Nattapong** the status reads `Inactive` and the button becomes **Activate Nattapong**; the sign-in is refused with `Invalid email or password.`; after **Activate Nattapong** the status is `Active` and the sign-in succeeds (**My requests**).
- Step 9: Ploy is sent to **My requests** and has no **Departments** link.

**Evidence:** Screenshots of the departments table, the two error messages, the created and renamed rows, the user table with the department select, the department counts, the self-change text, the inactive status, the refused sign-in, and Ploy's redirect.

### UAT-10: Reports and CSV export (about 5 minutes)

**Goal:** Every user can see a summary of the requests they are allowed to see, narrow it by date, status and category, and export it as a CSV file.

**Features:** F-17 Reports and export.

**References:** FR-27; BR-12, BR-40, BR-41; AC-300, AC-301, AC-302, AC-303, AC-304, AC-306, AC-308, AC-311, AC-315, AC-316, AC-317, AC-320.

**Preconditions:** UAT-01 to UAT-08 done. Ploy had no other request on the days you created the `[UAT]` requests (otherwise compute the difference from the baseline). Use the Thailand date(s) on which you created R1 to R8; the examples assume one day.

**Steps:**

1. As Ploy open **Reports**. Read the form and the page.
2. Enter **From** and **To** as the UAT day (Thailand date) and click **Apply filters**. Read the total line and both tables.
3. Set **Status** `Approved` and **Category** `Stationery`, click **Apply filters**.
4. Set **From** to tomorrow and **To** to the day after, click **Apply filters**. Note the **Export CSV** button.
5. Set **From** to the day after tomorrow and **To** to today, click **Apply filters**.
6. Click **Clear filters**. Then enter the UAT day again, click **Apply filters**, and click **Export CSV**. Open the file in a spreadsheet or text editor.
7. As Somchai open **Reports**, apply the same UAT day.
8. As Admin do the same. As Nattapong do the same.

**Expected result:**

- Step 1: heading **Reports**; fields **From**, **To**, **Status**, **Category**; the note `Dates are Thailand time and use the day a request was created.`; **Apply filters**, **Clear filters**, **Export CSV**.
- Step 2: the address holds `from` and `to`. `Requests: 8, total ฿22,351.50`. **By status**: Draft 1 `฿500.00`, Submitted 1 `฿2,500.00`, Approved 4 `฿14,951.50`, Rejected 1 `฿3,600.00`, Cancelled 1 `฿800.00`. **By category**: Equipment 3 `฿16,951.50`, Software 1 `฿500.00`, Furniture 1 `฿2,500.00`, Stationery 2 `฿1,600.00`, Other 1 `฿800.00`, No category 0 `฿0.00`. The totals in each table add up to the total line.
- Step 3: `Requests: 2, total ฿1,600.00` (Delegation A and B).
- Step 4: `No requests match these filters.`, no tables, and **Export CSV** disabled.
- Step 5: an error message next to the **To** field: `The end date is before the start date.`; no report is shown.
- Step 6: after **Clear filters** the address has no filter parameters. The downloaded file is named `purchase-requests-YYYY-MM-DD.csv` (today's Thailand date) and `Report exported` is announced. The first line is `Request number,Item name,Category,Status,Quantity,Unit price (THB),Total (THB),Requester,Created at,Submitted at,Decided at`. There are 8 data rows, newest first (`[UAT] Licence draft` first, `[UAT] Laptop stand` last). Example rows: the Laptop stand row has `Equipment,Approved,3,450.50,1351.50,Ploy` and the Monitors row has `Equipment,Approved,4,3000.00,12000.00,Ploy`. Money has two decimals and no baht sign or separator, times are `YYYY-MM-DD HH:mm` in Thailand time, and the draft has empty `Submitted at` and `Decided at`. The file has no e-mail address, reason or description.
- Step 7: Somchai: `Requests: 7, total ฿21,851.50` (Ploy's draft is not visible to an approver).
- Step 8: Admin: `Requests: 8, total ฿22,351.50`. Nattapong: `No requests match these filters.`

**Evidence:** Screenshots of the report with the address, the tables, the empty state, the filter error, the CSV file contents, and the three other roles' totals.

### UAT-11: Audit log (about 5 minutes)

**Goal:** The administrator can see a record of the important actions done earlier in this UAT and can narrow it by filters.

**Features:** F-18 Audit log.

**References:** FR-28; BR-47; AC-420, AC-421, AC-422, AC-425, AC-426, AC-427, AC-428, AC-429, AC-430.

**Preconditions:** UAT-01 to UAT-10 done. The ids of R1 to R7 (section 5) are written down. Account Admin.

**Steps:**

1. As Admin open **Audit log**. Read the filters and the table.
2. Choose **Action** `REQUEST SUBMITTED` and click **Apply filters**. Repeat for `REQUEST APPROVED`, `STEP APPROVED`, `REQUEST RETURNED`, `REQUEST REOPENED`, `REQUEST REJECTED`, `REQUEST CANCELLED`, `DELEGATION CREATED`, `DELEGATION CANCELLED`, `DEPARTMENT CREATED`, `DEPARTMENT CHANGED` and `USER CHANGED`.
3. Set **Action** back to `All` and **Target type** `Department`; apply. Then **Target type** `Delegation`; apply.
4. Set **From** to tomorrow's date (Thailand), apply. Then clear **From**, type `99999` in **Actor ID**, apply.
5. Click **Clear filters**.
6. Read the **Context** column of several rows.
7. As Ploy type `/admin/audit-log` in the address bar.

**Expected result:**

- Step 1: heading **Audit log**; filters **Action**, **Actor ID**, **Target type**, **From**, **To**; **Apply filters**, **Clear filters**; a table **Audit events** with columns **Action**, **Actor**, **Target**, **Context**, **Time**; newest first; times in Thailand time; the message `Loaded N audit events.`
- Step 2 (each row shows the action in capitals, the actor name, `request #<id>` and a time): `REQUEST SUBMITTED` has rows by Ploy for R1, R2, R3 (three rows: first submit, resubmit after the return, resubmit after the reopen), R4, R5, R6 and R7 (9 rows in a clean run, at least 9 on a shared system; context `{"toStatus":"SUBMITTED","fromStatus":"DRAFT"}`). `REQUEST APPROVED` has Somchai for R1, Malee for R2, Malee for R6 (its context also holds an `onBehalfOfId`), Somchai for R7. `STEP APPROVED` has Somchai for R2. `REQUEST RETURNED` has Somchai for R3. `REQUEST REOPENED` has one row by Ploy for R3 (`request #<id>`, context `{"toStatus":"DRAFT","fromStatus":"REJECTED"}`). `REQUEST REJECTED` has two rows by Malee for R3 (before and after the reopen). `REQUEST CANCELLED` has Ploy for R4. `DELEGATION CREATED` has Somchai, target `delegation #<id>`, context with the start date, end date and `delegateId`. `DELEGATION CANCELLED` has Somchai, same delegation, context `{"cancelled":true}`. `DEPARTMENT CREATED` has Admin, `department #<id>`, context `{"code":"UAT-DEPT","name":"[UAT] Test Department"}`. `DEPARTMENT CHANGED` has Admin, context with `before` and `after` names and `"changed":["name"]`. `USER CHANGED` has four rows by Admin for Nattapong (`user #<id>`): department to the test department, department back, deactivated, reactivated, with `changed` holding `departmentId` or `isActive`.
- Step 3: only department events, then only the two delegation events. With no other changes on the system, the unfiltered log holds 27 events at this point (before UAT-12); treat the number only as a guide, because other users may add events.

  Expected count per action in a clean run, after UAT-01 to UAT-10 and before UAT-12:

  | Action | Count |
  |---|---|
  | `REQUEST SUBMITTED` | 9 |
  | `REQUEST APPROVED` | 4 |
  | `STEP APPROVED` | 1 |
  | `REQUEST RETURNED` | 1 |
  | `REQUEST REOPENED` | 1 |
  | `REQUEST REJECTED` | 2 |
  | `REQUEST CANCELLED` | 1 |
  | `DELEGATION CREATED` | 1 |
  | `DELEGATION CANCELLED` | 1 |
  | `DEPARTMENT CREATED` | 1 |
  | `DEPARTMENT CHANGED` | 1 |
  | `USER CHANGED` | 4 |
  | **Total** | **27** |

  UAT-12 adds 4 more events: 1 `DEPARTMENT CREATED`, 1 `DEPARTMENT CHANGED` and 2 `USER CHANGED`. That makes 31 after all cases.
- Step 4: `No audit events match these filters.` for both.
- Step 5: the full list returns.
- Step 6: no password, hash, session id, token or secret appears in any **Context**. There is no event for the failed sign-in of the deactivated Nattapong, nor for the refused alerts of earlier cases.
- Step 7: Ploy is sent to **My requests** and has no **Audit log** link.

**Evidence:** Screenshots of the unfiltered log, each filtered list with its rows, the empty-result message and Ploy's redirect.

### UAT-12: Accessibility and phone width (about 6 minutes)

**Goal:** The administrator pages for users and departments work with the keyboard alone and on a phone-width screen.

**Features:** F-19 Accessibility and responsive hardening (pages Users and Departments).

**References:** NFR-05, NFR-10; AC-404, AC-405, AC-406, AC-407.

**Preconditions:** Account Admin. Known limitations in section 6 (F-19) read. Do not use the mouse in steps 1 to 4.

**Steps:**

1. As Admin open **Departments**. Press Tab repeatedly from the top of the page and note the order of the elements that receive focus and whether a focus indicator (outline or glow) is visible each time.
2. With the keyboard only, go to **Code**, type `kb-test`, press Tab, type `[UAT] Keyboard department` in **Name**, and press Enter.
3. Tab to **Edit KB-TEST** and press Enter. Use Tab and Shift+Tab to reach **Cancel** and press Enter. Press Tab to **Edit KB-TEST**, press Enter again, change the **Name for KB-TEST** field to `[UAT] Keyboard department 2`, move to **Save changes** and press Enter.
4. Open **Users** with the keyboard. Tab to the **Department of Nattapong** select, change it to a different department with the arrow keys, then change it back to the original department.
5. Use the browser developer tools (device toolbar) or resize the window to a width of 375 pixels. Open **Users** and **Departments**. Scroll the page, then scroll the table. Open the navigation links.
6. Optional exploratory check at 375 pixels: **Dashboard**, **Reports**, **Audit log** and a request detail page.
7. Do the cleanup of section 5 and verify Nattapong, the delegation and the department list.

**Expected result:**

- Step 1: the focus order is: `PurchaseFlow`, `All requests`, `Users`, `Departments`, `Audit log`, `Dashboard`, `Reports`, **Logout**, **Code**, **Name**, **Add department**, then one **Edit** button per department in table order. Every focused element has a visible focus indicator (an outline on links, a glow ring on fields and buttons).
- Step 2: `Department created.` is announced and the focus is on **Add department**. A new row `KB-TEST` appears.
- Step 3: the row shows editable fields with **Save changes** and **Cancel**. After **Cancel** focus is on **Edit KB-TEST** and nothing changed. After saving, `Department updated.` is announced and the focus is on the **Edit** button of that row.
- Step 4: after each change `Nattapong updated.` is announced and the focus stays on the select; the displayed department follows. Status is shown in words (`Active` or `Inactive`), not by colour only.
- Step 5: at 375 pixels the page itself has no horizontal scrollbar. The wide table scrolls inside its own box. The navigation wraps and every link is reachable. Fields, **Add department**, the selects and the **Deactivate**/**Activate** buttons can be used.
- Step 6: no horizontal page scrolling on those pages. Record any exceptions as defects (these pages were not scanned by the product team).
- Step 7: the checks in section 5 pass.

**Evidence:** A screen recording or screenshots of the focus order, the keyboard-created department, the announcement text, and the two pages at 375 pixels (page and table scrolling).

## 8. Result record

The partner UAT team must complete this table. Do not mark a case PASS without evidence. Use BLOCKED when the gate in section 3 failed or a step could not be done for a reason outside the case.

Tested revision (from `/api/version` on the day of testing): **TO FILL**. Browser and operating system: **TO FILL**.

| UAT ID | Title | Actual result | PASS/FAIL/BLOCKED | Tester | Date/time | Evidence file or screenshot | Defect link |
|---|---|---|---|---|---|---|---|
| UAT-01 | Sprint 1 regression | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** |
| UAT-02 | Multi-step approval and approval by amount | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** |
| UAT-03 | Comments, return for editing, reject, reopen | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** |
| UAT-04 | Cancel a request | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** |
| UAT-05 | Attachments | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** |
| UAT-06 | Delegation | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** |
| UAT-07 | Notifications | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** |
| UAT-08 | Search, filters and dashboard counts | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** |
| UAT-09 | Departments and user administration | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** |
| UAT-10 | Reports and CSV export | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** |
| UAT-11 | Audit log | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** |
| UAT-12 | Accessibility and phone width | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** |

Cleanup done and verified (section 5): **TO FILL**. Leftover test departments reported to the product team: **TO FILL**.

## 9. Defect and retest record

For each FAIL, record the expected result, actual result, exact steps, severity, screenshot and issue link. After a fix, record the fixed commit and repeat the same steps. Do not silently change a FAIL to PASS.

Severity definitions (the scale of the earlier Lab 6 UAT, with a Critical level and a Cosmetic level added):

| Severity | Meaning | Can it be accepted? |
|---|---|---|
| Critical | The application cannot be used for its main purpose, data is lost or exposed, or someone can see or do something their role must not allow, with no workaround. | No. Fix and retest. |
| Major | A required behaviour of a case fails or gives a wrong value, or a rule is not enforced, but the application is still usable. | No. Fix and retest. |
| Minor | The behaviour is slightly different from expected (wording, a missing announcement, a small layout problem) and the user's goal is still reached. | Only if explicitly documented and accepted by both teams. |
| Cosmetic | Visual or text polish with no effect on use. | Yes, if listed. |

| Defect ID | UAT case | Severity | Expected | Actual | Reproduction/evidence | Fix commit | Retest result |
|---|---|---|---|---|---|---|---|
| **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** | **TO FILL** |

## 10. Handoff message

Send the partner team the repository URL, the real deployed URL, the release commit and Cloud Run revision (once they exist), this file, and the test-account passwords through a private channel. Never send passwords in a public Issue or commit them to the repository.

Suggested message (English):

> Please perform the independent UAT of the final PurchaseFlow release using `docs/uat/final-uat-handoff.md`. First do the readiness gate in section 3: open `/api/ready` and `/api/version`. If `/api/ready` is not 200 or the version is not the release commit named in section 2, stop, mark every case BLOCKED and tell us. Otherwise test UAT-01 to UAT-12 in order on that release only, record PASS/FAIL/BLOCKED with screenshots and date/time, and report every failure with reproduction steps. Test-account passwords will be sent privately. Please do not add credentials to GitHub or the PDF.

ข้อความส่งมอบ (ภาษาไทย):

> กรุณาดำเนินการทดสอบการยอมรับโดยผู้ใช้ (UAT) สำหรับ PurchaseFlow รุ่นที่ระบุในเอกสาร `docs/uat/final-uat-handoff.md` โดยเริ่มจากตรวจสอบความพร้อมของระบบตามหัวข้อ 3 หาก `/api/ready` ไม่ตอบกลับด้วย HTTP 200 หรือค่า commit จาก `/api/version` ไม่ตรงกับ release commit ที่ระบุไว้ ให้หยุดการทดสอบ บันทึกทุกกรณีเป็น BLOCKED พร้อมระบุผลที่พบและวันเวลา แล้วแจ้งทีมของเรา หากผ่านการตรวจสอบ ให้ทดสอบ UAT-01 ถึง UAT-12 ตามลำดับกับ release รุ่นดังกล่าวเท่านั้น บันทึกผล PASS/FAIL/BLOCKED พร้อมภาพหน้าจอและวันเวลา และแจ้งข้อบกพร่องพร้อมขั้นตอนทำซ้ำ รหัสผ่านบัญชีทดสอบจะส่งให้ทางช่องทางส่วนตัว กรุณาอย่าใส่ข้อมูลรับรองลงใน GitHub หรือไฟล์ PDF

## 11. Acceptance decision

The decision must name the tested revision (F-20 acceptance criterion AC-416). A decision without the commit from `/api/version` and the Cloud Run revision is not valid.

| Decision | Value |
|---|---|
| Tested revision: commit shown by `/api/version` | **TO FILL** |
| Tested revision: Cloud Run revision | **TO FILL** |
| Test date/time | **TO FILL** |
| Independent UAT completed | **TO FILL** |
| All required cases passed | **TO FILL** |
| Open defects accepted by both teams | **TO FILL** |
| Final UAT decision | **TO FILL: Accepted / Accepted with documented minor limitations / Not accepted** |
| Product-team acknowledgement | **TO FILL** |
| UAT-team acknowledgement | **TO FILL** |

Critical or major defects cannot be accepted; they must be fixed and retested. Only explicitly documented minor limitations may be accepted by both teams. If the readiness gate failed, the decision is Not accepted for that revision, with every case BLOCKED. Execution results and tester-specific fields remain blank until the partner team performs the test; filling them without evidence would be inaccurate.
