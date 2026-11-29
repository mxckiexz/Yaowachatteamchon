# Release candidate: Sprint 2 and implemented Sprint 3 work

29 November 2026. Branch `release/sprint-2-sprint-3`: `staging` at `61361dd` with `main` at `3ddcd75` (the Lab 6 UAT fixes) merged into it.

## What is in this candidate

Sprint 2 (F-06 to F-12), the Sprint 3 features F-13 and F-17, the approved contracts of F-14, and the Lab 6 fixes of DEF-01 to DEF-03. F-14 and F-16 code and later documents are not part of it.

## Merge

Two files conflicted, `server/src/requestRoutes.ts` and `client/src/RequestDetail.tsx`. Both sides were kept: the DEF-02 and DEF-03 rules from `main` with the Sprint 2 and Sprint 3 code from `staging`.

## Defects found during integration

The Lab 6 fixes were made on `main` before the Sprint 2 write paths were there. Calls against the merged code showed two gaps. The existing suites did not detect them.

| ID | Found in | Requirement | Behaviour before the fix | Decision | Status | Fix commit | Retest |
|---|---|---|---|---|---|---|---|
| INT-01 | Integration check of the merge | BR-12, BR-23, DEF-03 (#69) | A user promoted to administrator could still cancel their earlier requests (200) and add (201) and remove (204) attachments of their own draft; the page offered Cancel | Fix before release: 404, as for edit and submit; reading stays | Fixed in this branch, waiting for review | `03217db` | TEST-INT-01, TEST-INT-02 and CT-INT-01 passed |
| INT-02 | Integration check of the merge | BR-24, BR-26, DEF-02 (#68) | A comment (201) and a return reason (200) made only of invisible characters were accepted | Fix before release: same text rule as DEF-02 | Fixed in this branch, waiting for review | `03217db` | TEST-INT-03 and TEST-INT-04 passed |

Red runs with the new tests and without the fix: server 4 of 4 failed (`tdd/INT-red-server.txt`), client 1 of 3 failed, which is the new test (`tdd/INT-red-client.txt`). Each part of the fix was then removed once, and each time its test failed.

A side effect of INT-01: a submitted request whose requester became an administrator can no longer be cancelled by that person. It can still be decided by an approver.

## Results at commit `03217db`

Local PostgreSQL, a new database. No test was skipped.

| Check | Command | Passed | Failed | Raw output |
|---|---|---|---|---|
| Server tests | `cd server && npm test` | 245 | 0 | `test-output/server.txt` |
| Client tests | `cd client && npm test` | 20 | 0 | `test-output/client.txt` |
| Browser tests | `npx playwright test` | 62 | 0 | `test-output/browser.txt` |
| Server type check and build | `npx tsc --noEmit`, `npm run build` | passed | | `test-output/server-typecheck.txt`, `server-build.txt` |
| Client type check and build | `npx tsc --noEmit`, `npm run build` | passed | | `test-output/client-typecheck.txt`, `client-build.txt` |
| Migrations and seed on an empty database | `npx prisma migrate deploy`, `npm run prisma:seed` | passed | | `test-output/migrate-empty.txt`, `seed.txt` |
| Upgrade of a database with existing rows | The schema of `main` with 2 users, 3 requests and 3 history rows, then the 5 new migrations | passed | | `test-output/upgrade.txt`: the compared request values and the row counts are unchanged |

CI does not run Playwright; the browser result is from the local run. A deployment of this candidate has not happened yet.

## Known gaps that go into this release

- F-13: the coverage gaps and missing evidence listed in `../sprint-3/results.md`. The upgrade check above is a migration run on existing rows; the F-13 section is left for its author to update.
