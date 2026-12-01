# Lab 7 results: reopen rejected requests

Status on 1 December 2026: **released to `main` and deployed** (`f51a15b`, Cloud Run revision
`sad61263d-00008-kqw`). The reopen path and a preserved access rule were checked on the deployed service; nothing
done with the administrator account was checked there. Release readiness is stated in `readiness.md`.

Two worksheet conditions are not met:

- No record of instructor or TA approval before implementation was found in the repository. The contract was
  reviewed and approved by the partner account in Pull Request #91, which is not the same approval.
- The worksheet due time, 29 November 2026 23:59 Thailand time, had passed before the implementation.

## Versions

| Item | Version | Time (+07:00) |
|---|---|---|
| Accepted Sprint 1 baseline, tag `sprint-1-release` | `1fa292ce9169a98f57d6cfbab710b3a8cbbfc282` | see tag |
| Contract approved in Pull Request #91 (review on `ff4fc67`) and merged | `c5d47be` | 29 November 22:45 and 22:46 |
| Actual pre-change implementation (`staging`) | `b52bd4eaaecc814de3e2bc0e8de89dd42756a6e9` | 29 November 23:36 |
| Tests added, red on `b52bd4e` | `2ade7cd` | 30 November 00:13 |
| TEST-46 revised, red on the unchanged code | `43220e9` | 30 November |
| Implementation, green | `5a8969d` | 30 November |
| Release candidate into `main`, Pull Request #94, approved and merged | `f51a15be42a90b651900e848bac151246ff614c5` | 1 December 13:14 |
| Deployed revision, deploy run 46588923126 | `sad61263d-00008-kqw` | 1 December, run finished 13:20 |

The deployed application when the work started was `main` `3ddcd75`. It is not the same code as the
pre-change commit: `staging` has Sprint 2 and Sprint 3 work, and it does not have the Lab 6 UAT fix
`ce99e7b` that is on `main`. A release of this change must also keep that fix.

## Change

`REJECTED` was final (F-02 AC-17, F-03 AC-29). The owner may now reopen a rejected request as a draft,
correct it and submit it again. Full rules: `docs/labs/lab-07-maintenance-contract.md`.

| Area | Code changed |
|---|---|
| Transition table | `server/src/transitions.ts` |
| Endpoint, checks, locked transaction | `server/src/requestRoutes.ts` |
| `REOPENED` history action | `server/prisma/schema.prisma`, migration `20261130100000_add_reopened_history` |
| Owner action, announcement, focus, history label | `client/src/RequestDetail.tsx`, `client/src/api.ts` |

Visibility, submit validation, approval chain, amount rule, attachments, dashboard and report code were not
changed. The tests below check how they behave for a reopened request.

## Acceptance criteria

| AC | Test | Result at `5a8969d` |
|---|---|---|
| L7-01 | L7-TEST-01 | pass |
| L7-02 | L7-TEST-02 (includes an owner who became an administrator) | pass |
| L7-03 | L7-TEST-03 | pass |
| L7-04 | L7-TEST-04 | pass |
| L7-05 | L7-TEST-05 (includes rollback when the history row cannot be written) | pass |
| L7-06 | L7-TEST-06 | pass |
| L7-07 | L7-TEST-07 (required fields, 10,000.00 / 10,000.01 boundary, inactive saved approver) | pass |
| L7-08 | L7-TEST-08 (both calls held on the row lock, and five unforced rounds) | pass |
| L7-09 | L7-TEST-09, three browser tests | pass |
| L7-10 | L7-TEST-10 and the full regression below | pass |
| L7-11 | L7-TEST-11 at 375, 768 and 1280 px with axe | pass |

## Red and green

Red output and how it was produced: `red/README.md`. On the unchanged code: 17 of 17 server tests, 4 of 4
browser tests and the revised TEST-46 failed because the behaviour did not exist.

Green and regression output is in `green/`. Every command output starts with the tested commit, the time and
the command. Database runs used a new temporary PostgreSQL database, migrated and seeded, on the author's
computer.

| Run | Command | Result | File |
|---|---|---|---|
| Lab 7 and F-03 server | `npx vitest run tests/lab7 tests/f03` | 28 passed, 0 failed | `green/lab7-server.txt` |
| Lab 7 browser | `npx playwright test e2e/requests/reopen.spec.ts` | 4 passed, 0 failed | `green/lab7-browser.txt` |
| Full server regression | `npx vitest run` | 280 passed, 0 failed (31 files) | `green/full-server.txt` |
| Client | `npx vitest run` | 17 passed, 0 failed | `green/full-client.txt` |
| Full browser regression | `npx playwright test` | 73 passed, 0 failed | `green/full-browser.txt` |
| Type check and build | server and client | exit code 0 | `green/*-typecheck.txt`, `green/*-build.txt` |

The full suites were chosen because the change touches the request status, history and visibility that the
Sprint 1 features (F-02, F-03, F-04) and the later features use. CI does not run Playwright, so the browser
result is a local run only.

One old expected result changed: TEST-46 now lists `REJECTED` to `DRAFT` as an allowed transition (F-03
contract 2.3). No test was removed or skipped. F-03 contract 2.3 was written after the Pull Request #91
approval. It was approved by name in the review of Pull Request #93 on 1 December 2026.

## The tests detect a missing guard

One guard at a time was removed from a copy of the implementation and the Lab 7 server tests were run
(`green/mutations.txt`). The file was restored afterwards.

| Removed | Failing tests |
|---|---|
| `status: "REJECTED"` condition of the update | 2, both L7-TEST-08 (two 200 responses) |
| Administrator refusal | 1, L7-TEST-02 |
| Reset of the approval steps | 3, L7-TEST-04, 06 and 07 |

## Migration on existing data

`green/migration.txt`: the migrations of `b52bd4e` were applied, then synthetic rows were added including a
rejected request with three history rows and one approval step. After the Lab 7 migration the row counts and
checksums of eight tables were the same, the only difference was the new `REOPENED` enum value, there was no
difference between the database and `schema.prisma`, and the old rejected request could be reopened with its
history in order. The migration only adds an enum value.

## Screenshots

Taken by a temporary browser script at `5a8969d` on a local test database with synthetic accounts.

| ID | Shows | File |
|---|---|---|
| L7-S1 | An approver sees the rejected request without a reopen action | `green/screenshots/S1-approver-sees-no-reopen.png` |
| L7-S2 | The owner sees the rejection and the reopen action | `green/screenshots/S2-owner-rejected.png` |
| L7-S3 | Reopened draft; the rejection and **Reopened** are in the history | `green/screenshots/S3-owner-reopened-draft.png` |
| L7-S4 | The reopened draft at 375 px | `green/screenshots/S4-reopened-375px.png` |
| L7-S5 | The approver cannot see the reopened draft | `green/screenshots/S5-approver-draft-not-found.png` |
| L7-S6 | The corrected request is submitted again | `green/screenshots/S6-resubmitted.png` |

## Partner review

Pull Request #93, review by `Thanwarat1303` on 30 November 2026 at 11:27 (+07:00), on commit `97c15fd`. Result:
**changes requested**. The reviewer found the implementation consistent with the contract and had no blocking
code finding, and asked for four points to be recorded before the merge or the closing of Issue #89. A reply was
posted in the Pull Request on 30 November at 17:27. On 1 December at 12:18 the reviewer **approved** commit
`d06f0fa`, naming F-03 contract 2.3 with the TEST-46 transitions `REJECTED` to `DRAFT` (Lab 7) and `SUBMITTED` to
`DRAFT` (F-11), and merged the Pull Request at 12:19. The approval keeps these release conditions: keep the Lab 6
fix `ce99e7b`; add the delegate reset and its test if F-16 is merged later; keep the missing instructor or TA
approval documented; do not close Issue #89 or claim completion before the deployment and Parts C and D.

| Point of the review | State on 1 December 2026 |
|---|---|
| 1. No instructor or TA approval before implementation was found. The partner review of Pull Request #91 is not that approval. | Recorded. No such approval has been found. |
| 2. F-03 contract 2.3 was revised after Pull Request #91 and must be reviewed explicitly and recorded. | **Closed.** Approved by name on 1 December 2026. The behaviour `REJECTED` to `DRAFT` was already in F-03 2.2 (Pull Request #91); 2.3 changes the expected result of TEST-46. |
| 3. `staging` does not have the Lab 6 fix `ce99e7b`; the release branch must keep that fix from `main`. | Checked in release candidate `67fdfca`: `ce99e7b` is an ancestor, and its server, client and browser tests passed there. Not yet merged into `main`. |
| 4. If F-16 is merged later, a reopen must also clear `decidedByDelegateId`. | Recorded. F-16 is not merged. The Pull Request that is merged second adds the step and a test for it. |

## Release and deployment

Pull Request #94 merged release candidate `07300e4` into `main`; the code of `main` `f51a15b` is the same tree. The
release also contains Sprint 2, F-13, F-14, F-15 and F-17, which are not part of this maintenance change. The
candidate record, the upgrade simulation, the rollback warning and the accepted limitations are in
`../../sprints/release/release-sprint-2-sprint-3.md`.

In deploy run 46588923126 the test job passed (server 291, client 20), the migration job
`sad61263d-migrate-pj7pn` completed, revision `sad61263d-00008-kqw` received 100 percent of the traffic and the
smoke test passed. Its login step was skipped, because no smoke account is configured. CI does not run
Playwright.

## Checks on the deployed service

`deploy/README.md` has the table of PROD-01 to PROD-13 with screenshots. All passed. On the deployed service the
owner reopened a rejected request, the approver could not see it while it was a draft, the owner corrected and
submitted it again, the approver approved it, the history kept the rejection, and another requester could not
open it. Requests made before the deployment were still there. Aphisaimai signed in and switched accounts; an AI
assistant clicked through the pages and took the screenshots at that request.

Not checked on the deployed service: anything with the administrator account, because the password of
`admin@purchaseflow.test` is not available to the team member who ran the checks. The refusal of a reopen by an
administrator is covered by the local test L7-TEST-02.

## Remaining work

| Item | Owner |
|---|---|
| Instructor or TA approval, or a written statement that it is missing | team |
| Recover access to the administrator account and check the administrator paths on the deployed service | team |
| Close Issue #89 after Parts C and D are accepted | team |
| Merge `main` back into `staging` | team |
| When F-16 is merged, a reopen must also clear `decidedByDelegateId`, with a test (F-16 contract) | the author of the F-16 implementation |

## Known limitations

- The reopen action has no confirmation step; the contract does not ask for one.
- The checks on the deployed service were done once, by hand through a browser, with synthetic data.
- After the first reopen on the deployed service, the old code cannot read that history, so a problem is fixed forward and not rolled back.
