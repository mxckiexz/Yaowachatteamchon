# Lab 7: checks on the deployed service, 1 December 2026

Service: https://sad61263d-4d7hbszvwq-as.a.run.app
Deployed commit: f51a15be42a90b651900e848bac151246ff614c5 (merge of Pull Request #94), Cloud Run revision sad61263d-00008-kqw.
Deploy run: 46588923126 (migration job sad61263d-migrate-pj7pn completed, workflow smoke test passed, login step skipped).

Manual checks in Google Chrome. Aphisaimai signed in and switched accounts. The pages were clicked through and the
screenshots taken by an AI assistant (Claude in Chrome) at Aphisaimai's request. Synthetic data only.
Times are Thailand time as shown by the application.

| ID | Account | Action | Expected | Result |
|---|---|---|---|---|
| PROD-01 | Nattapong | Create PR-2026-0010 (500 THB) and submit, 16:21 | Submitted, two history rows | pass |
| PROD-02 | Somchai | Open PR-2026-0008, made before this deployment (read only) | Opens with its history | pass |
| PROD-03 | Somchai | Reject PR-2026-0010 with a reason, 16:24 | Rejected; no reopen action for the approver | pass |
| PROD-04 | Nattapong | Open the rejected request | The owner sees Reopen request | pass |
| PROD-05, 06 | Nattapong | Reopen, 16:28 | Draft with edit form; Rejected and Reopened in the history | pass |
| PROD-07, 08 | Somchai | Open the draft by address; open the review queue | Request not found; not in the queue. The notifications page was empty (page text, no screenshot) | pass |
| PROD-09 | Nattapong | Correct the description and submit again, 19:25 | Submitted | pass |
| PROD-10 | Somchai | Open the review queue | The request is back; the unread count shows 2 | pass |
| PROD-11 | Somchai | Approve, 19:27 | Approved; six history rows including the earlier rejection | pass |
| PROD-12 | Ploy | Open PR-2026-0010 by address | Request not found | pass |
| PROD-13 | Ploy | Open My requests (read only) | Requests made before the deployment are listed with their statuses | pass |

Also seen while still signed in as Nattapong: opening the review queue address led back to My requests (no screenshot kept
for it).

Not checked on the deployed service:
- Anything with the administrator account, including that an administrator cannot reopen or edit: the password of
  admin@purchaseflow.test is not available. The local test L7-TEST-02 covers the refusal of the reopen.
- Approval chains, delegation (not deployed), attachments, reports and departments.

`live-checks-without-sign-in.txt`, `deploy-run-steps.txt` and `deploy-log-lines.txt` are command output.
