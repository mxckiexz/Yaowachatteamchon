# Sprint 3 TDD evidence

## F-13 Multi-step approval

The API test file is `server/tests/f13/multi-step-approval.test.ts` and contains one named test for each API/integration criterion TEST-232–TEST-247 and TEST-251–TEST-252. The targeted green run completed with 18 passed.

The browser cases TEST-248–TEST-250 are in `e2e/requests/multi-step-approval.spec.ts`. They cover the approval-step labels and controls, keyboard focus and status announcements, responsive widths and axe checks. The full Playwright run is stored unchanged in `docs/sprints/sprint-3/test-output/browser-f13-playwright.txt` (56 passed at `c537b70`).

Before merge, run the same test files against `origin/staging` (with both `server/src` and `client/src` checked out from staging), preserve the failing terminal output as the red run, then restore the implementation and preserve the passing output as the green run.

## F-17 Reports and export

TEST-331 to TEST-351 were written from the contract before the feature code, run without the feature (all failed), and then the feature was written.

In the first run with the feature, 15 of 16 server tests passed and TEST-351 got a 500. The cause was in the tests: TEST-345 used a spy on a Prisma model, and restoring that spy left the method undefined for the next test. A separate short probe confirmed this. TEST-345 now swaps the method and puts the original back itself, and it checks that reading works again afterwards. The five browser tests passed in their first run.

Breaking the code on purpose then showed that TEST-337 did not notice when the rule for repeated parameters was removed, because a repeated value was still refused as a wrong value. A case with a repeated parameter and other wrong values was added: only the repeated one may be reported. A literal byte order mark character that had been written into `reportCsv.ts` was also replaced by the visible escape `\uFEFF`.

Because server tests changed after the first red run, both red runs were repeated with the final test files in a separate worktree of `staging` (`ab1efd8`) with only those two files added: `tdd/F-17-red-server.txt` (16 of 16 failed) and `tdd/F-17-red-browser.txt` (5 of 5 failed). These files replace the earlier red output. F-17 has no migration, so the red run used the same local database.

## F-15 Departments

The server tests `server/tests/f15/departments.test.ts` and browser tests `e2e/requests/departments.spec.ts` were written after the implementation commit, as a targeted regression suite from the approved contract. The targeted green runs passed 15 server tests and 5 browser tests. The red server run was made after implementation by checking out `origin/staging` for `server/src`; 14 feature tests failed and the unchanged migration baseline check passed. The browser red attempt was made with the staging source, but global setup failed before any test ran because the staging Prisma client predates the required department relation; it is retained as an invalid setup log, not evidence of browser test failures. A valid browser red run is not claimed.

Unchanged terminal output is stored in `test-output/server-f15-vitest.txt`, `test-output/browser-f15-playwright.txt`, `test-output/server-f15-full-vitest.txt`, `test-output/client-f15-full-vitest.txt` and `test-output/browser-f15-full-playwright.txt`. `tdd/F-15-lock-red.txt` is the temporary lock-removal run: TEST-398 failed because it observed an inactive assigned department. The migration snapshot is stored in `test-output/migration-f15-existing-data.txt`; it is not a valid migration-application check.

## F-19 Accessibility and responsive hardening

The targeted browser checks `TEST-404` to `TEST-408` (AC-404 to AC-408) are stored in `e2e/quality/f19-hardening.spec.ts` and `e2e/quality/f19-complete.spec.ts`. They check the Users and Departments pages at 375, 768 and 1280 pixels for horizontal overflow and serious or critical axe-core violations, after waiting for the rows to load, verify keyboard focus restoration and announcements, and capture representative success and error screenshots. The green output is `test-output/browser-f19-complete.txt` (5 passed at `6205255`); the screenshot-enabled run is recorded in `test-output/browser-f19-screenshots.txt` (4 passed). Screenshots are stored under `evidence/f19/`. The tests were written after the page implementation, so no red run is claimed. The fixed `F19TEST` department row is reused and its name restored, but remains in the database after the run. Only final full-suite/deployed-service evidence (AC-409) remains open.

## F-20 Deployment preparation and release verification

F-20 uses the existing Lab 5 Docker, CI, Cloud Run and smoke-test implementation. The contract and evidence plan are in `F-20-deployment-preparation.md`. On the staging commit `ee7d173`, the deployment and release shell scripts passed syntax checks and all offline stub scenarios; the production Docker image build passed; and the Python smoke-test unit suite passed 8 tests against fake servers. These local checks do not verify starting the image, a deployed service, its revision or partner UAT. Raw output is stored in `test-output/f20-deploy-tests.txt`, `test-output/f20-docker-build.txt` and `test-output/f20-smoke-tests.txt`; release-CI and deployed-service evidence remain pending.

The public deployment, migration job on the deployment database, Cloud Run revision and partner UAT are not claimed until the release into `main` is completed. The final PDF and video must use the same verified release commit.

## F-18 Audit log

F-18 core implementation is recorded at `8979841`, with review fixes at `5260c1d`: the AuditEvent migration, audit writer, administrator API/UI, mandatory request/admin event writes, typed-comment redaction, no-op protections and Clear filters fix. The targeted F-18 server suite now has seven passing tests, including the typed-comment and no-op regression checks. The client suite (17) and both builds/type checks pass. This is not a complete DoD run: delegation events wait for F-16, and full AC-419 to AC-432 evidence, red output and migration-preservation evidence remain pending.

## F-14 Approval by amount

TEST-352 to TEST-367 were written from the contract before the feature code and run against the code without it (the files of `staging` after #80, run on `ac2cbb1`). Server: 11 of 14 test cases failed (`tdd/F-14-red-server.txt`). TEST-353, TEST-356 and TEST-361 passed already, because they check behaviour that must not change. Browser: 3 of 3 failed (`tdd/F-14-red-browser.txt`). TEST-360 has two cases: timed rounds, as in the contract, and a case that holds the row lock while it changes the amount or the chain. Then the feature was written; all 14 server cases and the 3 browser cases passed in their first run, and the test files did not change after the red run. Green output of the whole suites is in `test-output/`.
