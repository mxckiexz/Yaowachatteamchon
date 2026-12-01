# Release candidate: Sprint 2 and implemented Sprint 3 work

29 November 2026. Branch `release/sprint-2-sprint-3`: `staging` at `61361dd` with `main` at `3ddcd75` (the Lab 6 UAT fixes) merged into it.

## What is in this candidate

Sprint 2 (F-06 to F-12), the Sprint 3 features F-13 and F-17, the approved contracts of F-14, and the Lab 6 fixes of DEF-01 to DEF-03. F-14 was added later (see **F-14 added** below). F-16 code is not part of it.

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

## F-14 added

29 November 2026. `staging` at `f599e68` (F-14, #86) was merged into this branch as `cd3da13`. One file conflicted, the opening note of `docs/traceability.md`. The code files merged without a conflict. The merge adds no migration, so the upgrade check above covers the same migrations; it was not run again.

Results at commit `cd3da13`, local PostgreSQL, a new database. These replace the counts at `03217db` for this candidate.

| Check | Passed | Failed | Raw output |
|---|---|---|---|
| Server tests (with the Lab 6 and TEST-INT-01 to 04 files) | 259 | 0 | `test-output/with-f14/server.txt` |
| Client tests (with CT-L6 and CT-INT-01) | 20 | 0 | `test-output/with-f14/client.txt` |
| Browser tests (with TEST-L6-E2E-01 and TEST-364 to 366) | 65 | 0 | `test-output/with-f14/browser.txt` |
| Type check and build, server and client | passed | | `test-output/with-f14/` |
| Migrations and seed on an empty database | passed | | `test-output/with-f14/migrate-empty.txt`, `seed.txt` |

CI does not run Playwright. A deployment of this candidate has not happened yet.

## F-15, Lab 7 and the F-16 contract added

1 December 2026. `staging` at `8efe1e0` was merged into this branch as `67fdfca`. This adds F-15 (departments, #92), the Lab 7 change (reopen a rejected request, #93) and the F-16 contract. **F-16 code is not part of this candidate.** Pull Request #85 was closed without a merge, so this candidate needs a new Pull Request into `main`.

Three files conflicted:

| File | Resolution |
|---|---|
| `client/src/RequestDetail.tsx` | Kept the DEF-03 rule that the administrator only reads, and added the Lab 7 reopen action |
| `docs/sprints/sprint-2/F-11-return-editing.md` | Both sides had an entry 1.3. The Lab 7 entry stays 1.3, the F-16 entry stays 1.4, and the INT-02 release entry is now 1.5 |
| `docs/traceability.md` | The `staging` rows, with the TEST-INT references added again |

### Results at commit `67fdfca`

Local PostgreSQL, a new database for each database run. No test was skipped. These replace the counts at `cd3da13`.

| Check | Passed | Failed | Raw output |
|---|---|---|---|
| Server tests | 291 | 0 | `test-output/with-lab7/server.txt` |
| Client tests | 20 | 0 | `test-output/with-lab7/client.txt` |
| Browser tests | 74 | 0 | `test-output/with-lab7/browser.txt` |
| Type check and build, server and client | passed | | `test-output/with-lab7/` |

CI does not run Playwright.

### Upgrade of the production data model

`test-output/with-lab7/production-upgrade-check.txt`. The deployed code (`main` `3ddcd75`) made a database and created users, sessions, four requests in four states and their history through its API, with one account deactivated. Then the seven new migrations ran, followed by the production seed twice with other passwords.

- The old columns of `User`, `Session`, `PurchaseRequest` and `RequestHistory` were unchanged. Existing passwords still worked and the deactivated account stayed deactivated.
- No difference between the migrated database and `schema.prisma`.
- The migration puts **every existing user, also the approvers and the administrator, in the GENERAL department**. The seed creates PROC and IT and does not move existing users.
- With the release code, the old requests opened, an old draft could be submitted, an old submitted request approved, and a request rejected before the upgrade reopened, resubmitted and approved.
- The deployed code still worked on the new schema, which covers the time between the migration job and the service update.

### Rollback warning

A rollback runs the old image without undoing migrations. In the simulation, after the new code had written a `REOPENED` history row, the old code answered **500 for the detail and the history of that request**. Its list and requests without new history values still worked. The old code also does not know the history values `RETURNED` and `STEP_APPROVED`; those two were not run in the simulation. After users have used the new actions, fix forward instead of rolling back. A rollback is safe for all requests only while no new history value has been written.

### Known gaps that go into this release

- F-13: the gaps listed in `../sprint-3/results.md` and above.
- F-15: Pull Request #92 was merged into `staging` without an approval. `../sprint-3/results.md` records that a valid browser red run and a migration run from the earlier `staging` schema are not available, and lists coverage gaps. The upgrade check above covers the path from `main`, which is the path of production; it does not close those gaps.
- Lab 7: no record of instructor or TA approval before implementation (`../../labs/lab-07/results.md`).
- No user acceptance test of Sprint 2 or Sprint 3 yet.

### Checks after the deployment

1. `/api/version` returns the merge commit on `main`; `/api/health` and `/api/ready` answer 200.
2. An existing account logs in and an existing request opens with its history.
3. Lab 7: for a synthetic request, reject, reopen, edit, resubmit and approve; the approver cannot open it while it is a draft.
4. Preserved Sprint 1 paths: another requester cannot open the request; the administrator cannot edit it.
5. Record the Cloud Run revision, the workflow run and the results.

A deployment of this candidate has not happened yet.

## Release decision

Pull Request #94 was reviewed by `Thanwarat1303` on 1 December 2026 at 12:59 (+07:00) on `95d82a4`: **changes requested** before the merge into `main`, because the merge deploys to production and runs seven migrations. The review asks the team to accept the release risks and to record the decision here.

**Decision of Aphisaimai Kulpaibutr, 1 December 2026, about 13:07 (+07:00): points 1, 3 and 4 below are accepted.** The acceptance of Thanwarat Chanthana counts only when Thanwarat approves Pull Request #94. Until then this is not a team decision, and the candidate is not to be merged.

| Review point | Decision or state | What stays open |
|---|---|---|
| 1. F-15 was merged into `staging` without the required approval and has evidence gaps | **Accepted into this release as an incomplete item.** F-15 is not reported as completed by this decision. | Pull Request #92 has no approval. No valid browser red run, no migration run from the earlier `staging` schema, and the coverage gaps in `../sprint-3/results.md`. For the F-15 author. |
| 2. No evidence of instructor or TA approval before the Lab 7 implementation | Kept as a worksheet limitation. | No such approval has been found. |
| 3. No user acceptance test of Sprint 2 or Sprint 3 | **Deployment with this limitation is accepted.** No Sprint 2 or Sprint 3 feature is reported as accepted by users. | The user acceptance test, its defects and retests on the deployed version. |
| 4. The old code cannot read `REOPENED`, `RETURNED` or `STEP_APPROVED` history rows | **Fix forward only.** After this release is deployed, a problem is corrected by a new reviewed commit and deployment, not by the rollback input of the deploy workflow. | The simulation showed the failure for `REOPENED`; the other two values were not run. |
| 5. Check the exact commit before the merge | `ce99e7b` is an ancestor of the release branch. The commits after the tested `67fdfca` change only files under `docs/`, so the test and upgrade results are of the same application code. The smoke test of the final commit is posted in Pull Request #94, because a file in the repository cannot describe the commit that contains it. | The merge commit on `main` gets a new identifier. After the deployment, `/api/version` and the workflow smoke test must show that commit. |

If the migration job fails during the deployment, the deploy script stops before the service is updated, and the old service keeps running. The simulation showed that the old code works on the fully migrated schema; a partly applied migration was not simulated and would have to be corrected before another deployment.

