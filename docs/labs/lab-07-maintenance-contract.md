# Lab 7 maintenance contract: reopen rejected requests

Contract version 1.0, 29 November 2026. This document is the pre-implementation contract for the Lab 7 maintenance change.

## Change request

The accepted Sprint 1 rule is that `REJECTED` is final: the owner cannot edit or submit the request again (`F-02 AC-17`, `F-03 AC-29`). The changed requirement is to let the owner correct a rejected request and resubmit it, while preserving the existing history and all ownership and authorization rules.

This is a bounded change to an existing workflow, not a new independent subsystem.

## Versions and scope

- Accepted Sprint 1 baseline: tag `sprint-1-release` (`1fa292ce9169a98f57d6cfbab710b3a8cbbfc282`).
- Actual pre-change implementation: the `staging` commit from which the Lab 7 branch was created; record the exact hash in the results and release table.
- Affected contracts: F-02 Create/Edit/Submit, F-03 Approve/Reject, F-04 Lists/Detail/History, F-11 Return for Editing and F-13 Approval Chain.
- No unrelated Sprint 2/3 feature is changed. No new notification is created by reopening.

## New behavior

The owner of a `REJECTED` request may call `POST /api/requests/:id/reopen`.

On success, one transaction:

1. locks the request row;
2. confirms that the caller is the owner and the request is still `REJECTED`;
3. changes the status to `DRAFT`;
4. clears the active `rejectionReason`, `submittedAt` and `decidedAt` values;
5. resets any approval steps to `PLANNED`; and
6. appends a `REOPENED` history entry from `REJECTED` to `DRAFT`.

The earlier `REJECTED` decision and reason remain in the append-only history. The owner may then edit the draft and submit it again. Resubmission runs the existing validation and the current approval-chain/amount rules again.

## Authorization and check order

For `POST /api/requests/:id/reopen`: origin check, session check, request visibility/ownership check, status check, then the locked transaction and conditional update. A non-owner, hidden request or unknown id is `404 NOT_FOUND`. A visible request in `DRAFT`, `SUBMITTED`, `APPROVED` or `CANCELLED` is `409 NOT_REOPENABLE`. Reopening an already rejected request concurrently succeeds once; the loser receives `404` or `409` and writes nothing.

Only the owner may reopen. An administrator, another requester and an approver who is not the owner cannot reopen the request.

## Unchanged behavior

- `SUBMITTED`, `APPROVED` and `CANCELLED` requests remain non-editable.
- Non-owners still receive the existing not-found response and no private data.
- Existing approve, reject, return-for-editing, visibility, notification and report rules remain unchanged except for the explicit rejected-to-draft transition.
- History rows are never edited or deleted.
- Attachments and comments retain their existing owner/status permissions.
- The existing validation, approval-chain and approval-by-amount rules run again on resubmission.

## Acceptance criteria and tests

| AC | Test | Expected outcome |
|---|---|---|
| L7-01 | L7-TEST-01 | Owner reopens a rejected request and receives 200 with `DRAFT`. |
| L7-02 | L7-TEST-02 | Non-owner, administrator and anonymous callers cannot reopen; no data changes. |
| L7-03 | L7-TEST-03 | Unknown, hidden and non-rejected requests return the stated 404/409 responses. |
| L7-04 | L7-TEST-04 | Reopen clears active decision fields and resets approval steps to `PLANNED`. |
| L7-05 | L7-TEST-05 | Previous rejection history remains and one `REOPENED` row is appended. |
| L7-06 | L7-TEST-06 | Owner edits the reopened draft and resubmits it successfully. |
| L7-07 | L7-TEST-07 | Resubmission rechecks required fields, approval steps and amount thresholds. |
| L7-08 | L7-TEST-08 | Concurrent reopen calls produce at most one transition and one history row. |
| L7-09 | L7-TEST-09 | UI shows the action only to the owner, with loading, error, success announcement and focus behavior. |
| L7-10 | L7-TEST-10 | Existing F-02, F-03, F-04, F-11 and F-13 regression suites remain green. |
| L7-11 | L7-TEST-11 | At 375, 768 and 1280 px there is no horizontal page overflow and no serious/critical axe violation. |

## Impact and evidence plan

| Area | Impact | Evidence |
|---|---|---|
| API/status | Add one guarded `REJECTED -> DRAFT` transition and transaction lock | red/green API output and code diff |
| History/data | Add `REOPENED`; preserve old rows; reset active timestamps and steps | database assertions and migration output if required |
| UI | Owner-only reopen action, focus and announcements | Playwright output and screenshots |
| Access/visibility | Reuse existing owner visibility rule | authorization tests |
| Regression | Existing final-decision and return behavior must remain | named server/browser suites |

Before implementation, the teammate must review and approve this contract. After approval, record the review date and commit, write the tests first, run the red tests against the pre-change implementation, then implement and preserve unchanged terminal output under `docs/labs/lab-07/`.
