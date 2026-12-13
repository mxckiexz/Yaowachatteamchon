# Sprint 3 results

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

### Evidence status

- Server targeted run: `docs/sprints/sprint-3/test-output/f13-vitest.txt`.
- Browser F-13 test source: `e2e/requests/multi-step-approval.spec.ts`.
- Raw Playwright output: `docs/sprints/sprint-3/test-output/browser-f13-playwright.txt` (56 passed). Full-server output, migration evidence and staging red runs remain pending and must be captured before merge.

## F-15 Departments

Implementation commit: `6c902c3`; UI focus fix commit: `ee0a9bc`; test/evidence commit: `10dd36d`.

| Acceptance criteria | Test | Actual result |
|---|---|---|
| AC-389 to AC-398 | TEST-389 to TEST-398 | Server targeted suite: 15 tests passed, including assignment, validation, safe responses, locking and race checks. The existing-data migration application is not yet evidenced. |
| AC-399 to AC-403 | TEST-399 to TEST-403 | Browser targeted suite: 5 passed; admin access, validation, keyboard focus/status, user-row department select, responsive widths and axe checks. |

Raw targeted server output: `test-output/server-f15-vitest.txt`; raw browser output: `test-output/browser-f15-playwright.txt`. Full server output: `test-output/server-f15-full-vitest.txt` (263 passed). Full Playwright output: `test-output/browser-f15-full-playwright.txt` (67 passed, with TEST-144 and TEST-249 failing; the run blamed the reused database, but both are timing races in the tests that also fail on a clean database, fixed in PR #108 (TEST-144) and on `feature/F-19-ac409` (TEST-249, 30 of 30 repeats: `test-output/f13-TEST-249-repeat30.txt`)). Client output: `test-output/client-f15-full-vitest.txt` (17 passed and build passed). Red server output against `origin/staging` is `tdd/F-15-red-server.txt` (14 failed, 1 unchanged test passed). The browser red attempt is not a valid test run: staging global setup failed before tests because its Prisma client predates the required department relation; no browser result is claimed. Migration evidence is `test-output/migration-f15-existing-data.txt`.

The F-15 tests were written after the implementation, then run as a targeted regression suite. The targeted red server run against staging failed for all feature-specific cases, while the unchanged migration baseline check passed. TEST-398 now has a lock-removal check: with the assignment-side department lock temporarily removed, `tdd/F-15-lock-red.txt` records the expected failure because a user is left in an inactive department. The migration evidence is a snapshot on an already-migrated database (`prisma migrate deploy` reported no pending migrations), so it does not prove applying the F-15 migration; a clean staging-schema migration run remains pending. Remaining coverage gaps are recorded here: TEST-396 needs a WAITING step and a protected change that includes `departmentId`; TEST-397 still lacks notification comparison; TEST-389 needs a real migration; and TEST-399 to TEST-403 need requester access, loading/empty/retry, keyboard edit/cancel/assignment, request-count double-click and Users-page responsive/axe coverage.

## F-19 Accessibility and responsive hardening

The targeted hardening checks are `TEST-404` to `TEST-408` in `e2e/quality/f19-hardening.spec.ts` and `e2e/quality/f19-complete.spec.ts`, mapped to AC-404 to AC-408 in the F-19 contract. They exercise the administrator Users and Departments pages at 375, 768 and 1280 pixels, wait for the data rows, check that the document does not overflow horizontally, reject serious or critical axe-core findings, verify keyboard focus restoration and announcements, and capture representative screenshots. Screenshots are stored in `evidence/f19/users-375.png`, `evidence/f19/users-375-actions.png`, `evidence/f19/users-success.png`, `evidence/f19/departments-1280.png` and `evidence/f19/departments-error.png`. The final targeted run passed 5 tests at commit `6205255`; unchanged output is stored in `test-output/browser-f19-complete.txt`. A separate screenshot-enabled run passed 4 tests and refreshed the evidence files. The test reuses the fixed `F19TEST` department and restores its name, but leaves that seeded row in the database after the run. These tests cover AC-404 to AC-408: department create/edit/cancel uses keyboard interaction and restores focus; the user role and department selects use a focused value change and verify focus restoration after the change, rather than claiming keyboard selection; validation and action-error alerts, and success/error screenshots are also covered. They were added after the page implementation and are not test-first red/green evidence. AC-409 / TEST-409 (12 to 13 December 2026, branch `feature/F-19-ac409` on `staging` `e4d7c7e`): `e2e/quality/f19-ac409.spec.ts` scans Users, Departments and the Departments validation-error state at 375, 768 and 1280 px, finds no serious or critical axe violation, and records the moderate and minor findings in `evidence/f19/axe-moderate-minor.json` (a normal run writes them only to `test-results/`; the committed file is regenerated with `F19_UPDATE_EVIDENCE=1` on a new empty database, `test-output/browser-f19-ac409-evidence-clean-db.txt`, and `test-output/browser-f19-ac409-normal-run-no-write.txt` shows a normal run leaves it unchanged) (`landmark-one-main` and `region`, moderate, on both pages; `empty-table-header`, minor, on Departments). The findings and the states the tests do not exercise are listed in `F-19-ac409-limitations.md`. The three F-19 specs pass 6 of 6 (`test-output/browser-f19-ac409.txt`); the full browser suite passes 91 of 91 on a new empty database at `8c88b31` (`test-output/browser-full-f19-ac409.txt`). AC-409 asks for this on the release commit. It is met for the release only if the commit merged into `main` has the same code and tests as this run; the release record must confirm that, and the deployed service is checked separately under F-20. Until then F-19 is reported as complete on the release candidate, not on a release.

## F-20 Deployment preparation and release verification

The F-20 contract is `F-20-deployment-preparation.md`. The deployment implementation is inherited from Lab 5; this work verifies the scripts and records release evidence without claiming a production deployment before it happens.

| Check | Result | Evidence | Commit |
|---|---|---|---|
| AC-410 / TEST-410 | CI `CI & Docker Build` passed on the release candidate `staging` `635d0f7` (manual run 49075015617, 13 December 2026): deployment-script checks, server 327 passed, client 20 passed and build, production Dockerfile build. Earlier local script checks at `ee7d173` are kept. The criterion asks for CI on the release commit, which does not exist yet; it is met only if the merged `main` commit has the same tree. **Pending release.** | `test-output/f20/TEST-410-ci-staging-635d0f7.txt` (with the full job log), `test-output/f20-deploy-tests.txt`, `test-output/f20-smoke-tests.txt` | `635d0f7` |
| AC-411 / TEST-411 | The image builds in CI at `635d0f7`. A local build here could not run (the Alpine package host is not reachable from this environment). Starting the container on its port and calling its health endpoints were not checked. **Partly covered.** | `test-output/f20/TEST-411-local-docker-build-blocked.txt`, `test-output/f20-docker-build.txt` | `635d0f7` |
| AC-412 to AC-415 / TEST-412 to TEST-415 | **Local rehearsal only; pending on the deployment.** `scripts/f20-release-rehearsal.sh` first refuses a source tree with uncommitted or untracked files in `server/` or `client/`, then refuses any target that is not a local, empty database named as disposable (`test-output/f20/f20-rehearsal-safety-checks.txt`), rebuilds the server and client from the committed source, reads the old schema and migrations from one pinned `main` commit, then puts a new local database in the state of `main` (9 migrations, existing rows, a changed administrator, a deactivated demo account), runs the migration job command with `NODE_ENV=production` twice, then starts the built server with `APP_COMMIT` and runs `deploy/smoke_test.py`. Result: 3 migrations applied, no existing row changed or removed, exactly the 3 missing demo accounts created (asserted), second run changed nothing; health, readiness with database, `/api/version` equal to the full SHA, 401 without a session, sign-in and logout passed. | `test-output/f20/TEST-412-415-local-rehearsal.txt` | `80070e0` (server and client source identical to `635d0f7`) |
| AC-416 to AC-418 | **Superseded by the release record.** The release `5b16187` was merged and deployed on 13 December 2026 (revision `sad61263d-00010-cgz`). The partner team accepted UAT-01, UAT-02, UAT-03 and UAT-06 on the deployed release (32 of 32 steps, 0 defects); the other handoff cases were not run. The release record and the PDF and video items are tracked in the release record | `F-20-release-record.md`, `docs/uat/partner-result/` | `5b16187` |

The local checks do not prove that the deployed service is healthy or that the running revision matches the release. Those checks must be completed after the reviewed release pull request is merged into `main`. Partner UAT owner: Thanwarat will ask the partner team to retest during 10–11 December 2026, before the final PDF/video submission on 13 December 2026. The partner UAT of the deployed release took place on 13 December 2026 in the evening (+07:00), not during 10 to 11 December; see `F-20-release-record.md`, section 4.1. No secret, password, token or connection string is stored in the evidence.

## F-18 Audit log

F-18 core implementation is in commit `8979841`, with review fixes in `5260c1d`; delegation integration is in `4131629` and the delegated-return audit fix is in `d1bef5f`. The additive `AuditEvent` migration, administrator API/UI, mandatory request and administrator event writes, no-op protections, typed-comment redaction, Clear filters fix and F-16 delegation events are included. F-18 targeted server tests: 10 passed; client tests: 17 passed; server typecheck and client build passed. A full server run at `d1bef5f` produced 287 passed and 7 failed, all F-15 department tests whose fixed codes already existed in the reused database; see `test-output/f18-full-server-current-head.txt`. The reviewer independently reports 294 passed on a clean database. At that point (`d1bef5f`) the F-18 Definition of Done was open for full AC-419 to AC-432 coverage, browser/axe tests for AC-429 to AC-431, the deadlock test that fails with `FOR UPDATE`, migration-preservation evidence and a passing full-suite run on a clean database. Those items are now recorded in the next section (PR #108); the F-18 Definition of Done is closed only after that Pull Request is reviewed and merged. Status on 13 December 2026: PR #108 was reviewed and approved by Thanwarat and merged into `staging` on 12 December 2026 (18:40 UTC), so the F-18 Definition of Done items listed above are met on `staging`. F-18 is not on the deployed service until the Sprint 3 release.

### F-16 and F-18 Definition of Done: API tests, red evidence and migration check (12 December 2026)

Server tests added on top of `staging` `c97c703`: `server/tests/f16/delegation.test.ts` (TEST-368 to TEST-383, 16 tests; it replaces the 4 initial tests, whose cases it covers) and `server/tests/f18/audit-dod.test.ts` (TEST-419 to TEST-428, 10 tests; it holds the contract IDs, with TEST-419 split into 419a, one event per action, and 419b, the concurrent administrators case). The earlier tests in `server/tests/f18/audit.test.ts` carry suffixed subtest IDs so that no ID is used twice: TEST-419c, 420a, 421a/422a, 422b, 423a, 425a/426a/427a/428a. The mislabelled "TEST-424" no-op test in `audit.test.ts` is renamed TEST-421b. Full server suite on a clean database at `be736f7`: 35 files, 316 passed, 0 failed, and server typecheck passed (`test-output/f16-f18-dod-full-server.txt`); the targeted run is in `test-output/f16-f18-dod-targeted.txt`.

- **Defect found by TEST-428 and fixed.** The `from` filter of `GET /api/admin/audit-log` rejected every valid date with 422, because the check compared the UTC date of the Bangkok start of day with the input. The administrator page was affected. The fix is in `server/src/auditRoutes.ts`. Red output on the unchanged code: `test-output/tdd/F-18-from-date-red-staging.txt`.
- **Deadlock test fails with the old lock.** With `FOR UPDATE` instead of `FOR NO KEY UPDATE` in the administrator user change, the two-administrator test gets `deadlock detected` (40P01): `test-output/tdd/F-18-deadlock-red-for-update.txt`.
- **Migration preservation (TEST-432, and the F-16 columns).** `scripts/check-migration-preservation.sh` builds a database at the state before F-18, stores rows in every table that exists before the F-18/F-16 migrations (Department, User, PurchaseRequest, RequestHistory, ApprovalStep with APPROVED, CURRENT, PLANNED and REJECTED steps, Attachment, Comment, Notification), applies the audit and delegation migrations, and compares count and checksum over all pre-existing columns of each table (8 tables unchanged; the two columns added by F-16 are excluded from the checksum and are NULL on the old rows). It then checks the new tables, columns, indexes and the RESTRICT rule and writes an event and a delegation: `test-output/migration-preservation-f16-f18.txt` (run on Linux, replacing the earlier four-table macOS output).
- **TEST-370 fails without the delegator lock.** With the `FOR NO KEY UPDATE` lock of the delegator row removed from the create route, TEST-370 failed in 5 of 5 runs (`same delegator, round 0/1: expected [ 201, 201 ] to deeply equal [ 201, 409 ]`): `test-output/tdd/F-16-TEST-370-lock-removed-red.txt`. With the code restored it passed in 5 of 5 runs: `test-output/tdd/F-16-TEST-370-lock-restored-green.txt`. The same removal check for TEST-379 (the decision locks) is not recorded.
- **Browser tests (added in PR #108, after the implementation, not test-first):** F-16 TEST-384 to TEST-388 in `e2e/requests/delegation.spec.ts` (red before the UI fixes: `test-output/tdd/F-16-browser-red.txt`, 5 failed; green: `test-output/browser-f16-green.txt`) and F-18 TEST-429a to TEST-431 in `e2e/admin/audit-log.spec.ts` (before the fixes: `test-output/browser-f18-audit-log.txt`, 4 passed and 2 failed; green: `test-output/browser-f18-green.txt`). A rerun at 375 px found `scrollable-region-focusable` (serious, AC-431) on the audit table; the failing run is `test-output/tdd/F-18-TEST-431-scroll-region-red.txt` and the fix is `8db0b85`. Final run on the committed head with a clean working tree: 5 F-16 and 6 F-18 browser tests passed, `test-output/browser-f16-f18-final-head.txt` (it names the commit).
- **Not done:** the red output of each F-16 test without its fix (only the cancel race, TEST-370, the two defects of the review and the browser tests were shown to fail); the TEST-379 mutation check. Other red outputs are listed in `tdd-evidence.md` only where they exist.

### F-16 Delegation (implemented; Definition of Done INCOMPLETE)

The delegation schema, migrations, API routes, approval/return transaction checks, notifications, audit events and Approver UI are implemented and merged into `staging` through Pull Request #105. The first targeted run on the feature branch (3 tests, `test-output/f16-delegation.txt`) is superseded by the Definition of Done tests in the section above: API tests TEST-368 to TEST-383 pass in the full server run, TEST-370 and the migration check have evidence, and browser tests TEST-384 to TEST-388 pass after the UI fixes of PR #108. The F-16 Definition of Done remains INCOMPLETE: red output for the other F-16 tests, the TEST-379 mutation check and final review are still open.

## F-17 Reports and export

Implementation commit: `fde6754`. Contract: `F-17-reports-and-export.md` v1.1. Run date: 29 November 2026, on a local PostgreSQL database.

| AC | Implementation | Test | Actual result | Commit |
|---|---|---|---|---|
| AC-300 | `GET /api/reports/summary` with the BR-12 rule | TEST-331 | Passed: only the requester's rows, exact response fields | `fde6754` |
| AC-301 | Same rule for an approver | TEST-332 | Passed: own draft counted, another user's draft not | `fde6754` |
| AC-302 | Same rule for the administrator | TEST-333 | Passed: equal to a direct count and sum of all rows | `fde6754` |
| AC-303 | One group query; sums in satang | TEST-334 | Passed: all five statuses add up exactly, with rejected and cancelled in the total | `fde6754` |
| AC-304 | Status and category filters | TEST-335 | Passed | `fde6754` |
| AC-305 | Day limits with the fixed `+07:00` offset | TEST-336 | Passed at both ends of a day with the server zone set to UTC, Los Angeles and Tokyo | `fde6754` |
| AC-306 | `parseReportQuery` | TEST-337 | Passed on both routes, including a repeated parameter reported alone | `fde6754` |
| AC-307 | Session check; extra parameters ignored | TEST-338 | Passed | `fde6754` |
| AC-308 | `GET /api/reports/export.csv` | TEST-339 | Passed: headers, exact file name with the Bangkok date, line ends, order, same set as the summary | `fde6754` |
| AC-309 | CSV writer | TEST-340 | Passed: read back with a separate CSV reader in the test | `fde6754` |
| AC-310 | Formula protection | TEST-341 | Passed for `=`, `+`, `-`, `@`, tab, CR, LF and a requester name | `fde6754` |
| AC-311 | Fixed list of columns | TEST-342 | Passed: no marker text and no e-mail address | `fde6754` |
| AC-312 | Limit of 5,000 | TEST-343 | Passed: 5,000 rows exported, 5,001 refused, hidden rows not counted | `fde6754` |
| AC-313 | Read only | TEST-344 | Passed | `fde6754` |
| AC-314 | Headers set after the file is complete | TEST-345 | Passed: safe 500, no `Content-Disposition`, no part of a file | `fde6754` |
| AC-315 | Reports page and navigation link | TEST-346 | Passed in the browser for the three roles | `fde6754` |
| AC-316 | Page states | TEST-347 | Passed | `fde6754` |
| AC-317 | Export of the applied filters | TEST-348 | Passed: the downloaded file was read | `fde6754` |
| AC-318 | Labels, focus, announcements | TEST-349 | Passed with the keyboard only | `fde6754` |
| AC-319 | Responsive layout | TEST-350 | Passed at 375, 768 and 1280 px; axe found no serious or critical violation | `fde6754` |
| AC-320 | Report follows the status and BR-12 | TEST-351 | Passed after submit, return, approve, reject and cancel | `fde6754` |

Full local suites at commit `fde6754`: server 216 passed, client 17 passed, full Playwright 58 passed; type check and build of server and client passed. Raw output is in `test-output/server-f17-full-vitest.txt`, `test-output/client-f17.txt` and `test-output/browser-f17-full-playwright.txt`. CI does not run Playwright. The final F-17 server file also passed 10 times in a row and the final F-17 browser file 5 times in a row.

Checks of the tests: the code was broken on purpose 26 times, one rule at a time, and each break made at least one F-17 test fail. Server (18): no BR-12 rule, UTC days, the end day left out, repeated parameters accepted, any year, `from` after `to` accepted, no formula protection, LF not protected, requester name not protected, no quoting, no byte order mark, money without two decimals, file name with the UTC date, rows cut at 5,000 without an error, no `Cache-Control`, oldest first, a download header set before reading, and no row for requests without a category. User interface (8): export of the unapplied form, no focus back on the export button, no export announcement, the form not following the address, export enabled with no result, an earlier result kept after a filter error, no field message, and no link for the administrator. The source was restored after each run.

**Manual spreadsheet check (Definition of Done): passed.** Checked by Aphisaimai on 29 November 2026 in Microsoft Excel 16.112.1 for Mac, on a sample file made by `GET /api/reports/export.csv` with sample data. The export code has not changed since `fde6754`. Screenshot: `test-output/F-17-spreadsheet-check.png`.

- Thai text is readable in item names and requester names.
- The item names that begin with `=`, `+`, `-` and `@` are shown as text with the added apostrophe; none was calculated.
- In the row whose item name has a comma and a double quote, the later columns are not shifted.
- Unit prices and totals are read as numbers. Excel leaves out trailing zeros in its own display.
- Limits of this check: the columns are narrow in the screenshot, so long item names and request numbers are cut off, including the end of the name with the comma, and the date columns show `#`. How Excel shows the dates was not checked. Tab, CR and LF names were not in this sample; TEST-341 covers them.

Known limitations:

- CSV only; no `.xlsx` or PDF, and no charts.
- At most 5,000 requests in one export; the user narrows the filters. The summary has no limit.
- Formula protection covers the characters the contract lists. Full-width forms such as `＝` are not handled.
- Exports are not recorded (a later audit log, F-18, may add this).
- There is no schema change, so no migration check. No production deployment has been performed.
- The report page has no separate client unit tests; its behaviour is covered by the browser tests.

## Combined run: F-13 and F-17

Merge commit `ea29398` (`staging` at `45f8f05` merged into `feature/F-17-reports`), 29 November 2026, on a new local PostgreSQL database with all migrations applied. This is the first run with F-13 and F-17 together.

Full local suites: server 234 passed, client 17 passed, full Playwright 61 passed; type check and build of server and client passed. Raw output is in `test-output/merge-f13-f17-server.txt`, `test-output/merge-f13-f17-client.txt` and `test-output/merge-f13-f17-playwright.txt`.

The server output is a full-suite run that includes the F-13 tests. The F-13 section above is left for its author to update. This run does not close the F-13 coverage gaps, and it is not a migration run on existing data.

## F-14 Approval by amount

Implementation commit: `c8da87e`, on branch `feature/F-14-approval-by-amount`; not reviewed or merged yet. Contract: `F-14-approval-by-amount.md` v1.1. Run date: 29 November 2026, on a new local PostgreSQL database.

**Order of work.** The contract requires F-13 and F-17 in `staging` before F-14 is implemented. Work started at 14:09 on 29 November 2026 on a branch made from the F-17 branch (`ac2cbb1`). F-17 (#80) was merged at 14:16. The files of `staging` after that merge (`61361dd`) are identical to `ac2cbb1`, and the branch was then moved onto `staging`. So the work began about 7 minutes before the condition was met.

| AC | Implementation | Test | Actual result | Commit |
|---|---|---|---|---|
| AC-321 | `requiredApprovalSteps` in satang | TEST-352 | Passed: 10,000.00 needs 0, 10,000.01 and 100,000.00 need 2, 100,000.01 needs 3, also from several units | `c8da87e` |
| AC-322 | No minimum up to 10,000.00 | TEST-353 | Passed: empty chain, 1 and 5 steps (passed before the feature too: unchanged behaviour) | `c8da87e` |
| AC-323 | Check in the submit transaction | TEST-354 | Passed: exact body; request, history, steps and notifications unchanged | `c8da87e` |
| AC-324 | Three-step band | TEST-355 | Passed: 0 to 2 refused, 3 to 5 accepted | `c8da87e` |
| AC-325 | F-13 activation after the check | TEST-356 | Passed (passed before the feature too: unchanged behaviour) | `c8da87e` |
| AC-326 | Stored total read at submit | TEST-357 | Passed: a total sent by the client changed nothing | `c8da87e` |
| AC-327 | Same check after a return | TEST-358 | Passed | `c8da87e` |
| AC-328 | Order of checks | TEST-359 | Passed: 404, 409, `INCOMPLETE`, amount rule, then `APPROVER_IN_USE` | `c8da87e` |
| AC-329 | Check after the row lock | TEST-360 | Passed: 34 timed rounds and 2 cases that hold the lock | `c8da87e` |
| AC-330 | Chain update unchanged | TEST-361 | Passed (passed before the feature too: unchanged behaviour) | `c8da87e` |
| AC-331 | No check on already submitted requests | TEST-362 | Passed: approve, reject, return; the rule applied to the new submit | `c8da87e` |
| AC-332 | Field on draft detail only | TEST-363 | Passed | `c8da87e` |
| AC-333 | Notice on the detail page | TEST-364 | Passed in the browser | `c8da87e` |
| AC-334 | Server message in the submit alert | TEST-365 | Passed in the browser; unsaved text was kept | `c8da87e` |
| AC-335 | Keyboard, text, layout | TEST-366 | Passed: keyboard submit, no new live region, 375, 768 and 1280 px, axe found no serious or critical violation | `c8da87e` |
| AC-336 | Nothing stored on refusal | TEST-367 | Passed | `c8da87e` |

Full local suites at commit `c8da87e`: server 248 passed, client 17 passed, full Playwright 64 passed; type check and build of server and client passed. Raw output is in `test-output/server-f14-full-vitest.txt`, `test-output/client-f14.txt` and `test-output/browser-f14-full-playwright.txt`. CI does not run Playwright. The F-14 server file also passed 10 times in a row and the F-14 browser file 5 times in a row.

**Two older browser tests changed.** In the first full run with the feature, TEST-71 (AC-23) and TEST-88 (AC-53) failed, because each submitted a request above 10,000.00 baht without a chain, which BR-42 now refuses (`test-output/browser-f14-before-old-test-update.txt`; that run was made before the commit). Only their prices or quantity were lowered, so that they stay at 10,000.00 or less. What they check is unchanged, and TEST-88 now also checks that its submit answers 200.

Checks of the tests: the code was broken on purpose 22 times, one rule at a time, and each break made at least one F-14 test fail. Server (13): check moved before the transaction, submit without the row lock, total read before the lock, 10,000.00 needing 2, 100,000.00 needing 3, top band needing 2, one step too few accepted, the exact number refused, approver check first, field on every status, field in every response, wrong `configuredSteps`, status 409. User interface (9): unsaved choices counted, no sentence for the owner, that sentence when the chain is long enough, notice when no step is needed, notice hidden from the administrator, notice after the submit button, notice as a live region, submit button disabled, refusal not an alert. Moving the check before the transaction and removing the lock were each repeated 5 times and caught every time, by the timed rounds and by the lock cases of TEST-360. The source was restored after each run.

Known limitations:

- The demo data has two approver accounts, so a request above 100,000.00 baht can be submitted only after a third account gets the approver role.
- The administrator is not told that a draft needs steps.
- The notice is not shown on the **New request** form before the draft is saved.
- There is no schema change, so no migration check. No production deployment has been performed.
- The notice has no separate client unit tests; it is covered by the browser tests.
