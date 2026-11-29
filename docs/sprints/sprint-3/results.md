# Sprint 3 F-13 results

## F-13 Multi-step approval

Implementation commit: `75624f0`; final browser test commit: `c537b70`; merged-document commit: `d7fbdf6`.

| Acceptance criteria | Implementation | Test | Actual result |
|---|---|---|---|
| AC-201–AC-221 | Multi-step approval API, UI and transactional guards | TEST-232–TEST-252 | API targeted suite: 18 passed; full Playwright suite: 56 passed at `c537b70`. Coverage gaps and remaining evidence are recorded below. |

The API tests cover configuration, visibility, validation, submit snapshotting, ordered decisions, rejection, return/resubmit, cancellation, history atomicity, concurrent decisions, legacy behavior and F-05 account protection. The migration is additive (`ApprovalStep`, step statuses and `STEP_APPROVED`) and was applied to the local test database before the run.

### Known coverage gaps — not verified

- Notification recipients and actor values for submit and intermediate approval.
- Return and reject attempted by an approver who is not the current step approver.
- F-05 role/deactivation changes allowed after cancel, reject and return.
- Remaining status/visibility cases in AC-202, notification-failure rollback in AC-215, and current/non-current role coverage in AC-217.
- The current concurrent-decision test does not fail when the decision row lock is removed; delayed-race coverage is still required.

## Evidence status

- Server targeted run: `docs/sprints/sprint-3/test-output/f13-vitest.txt`.
- Browser F-13 test source: `e2e/requests/multi-step-approval.spec.ts`.
- Raw Playwright output: `docs/sprints/sprint-3/test-output/browser-f13-playwright.txt` (56 passed). Full-server output, migration evidence and staging red runs remain pending and must be captured before merge.
