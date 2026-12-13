# F-20 release record (draft, not released)

Status: **not ready**. The final Sprint 3 release is not on `main`; F-13, F-14, F-15 and F-17 were released earlier in PR #94 (1 December 2026). This record is filled in as each step happens; a field that has not happened says so. It is the TEST-417 artifact for AC-417.

## 1. Release identity

| Field | Value |
|---|---|
| Release candidate | `staging` at `5b1984e250fde28334e05607bba894a2822f12c0` (after PR #115 and PR #113). Later commits on `staging` that only record evidence change documents under `docs/`; `git diff 5b1984e origin/staging -- server client` must be empty. One test-only commit, `fa8cf56` (TEST-430a), changes `e2e/admin/audit-log.spec.ts`; `git diff fa8cf56 origin/staging -- e2e` must be empty |
| Release pull request (`staging` into `main`) | PR #114, opened 13 December 2026, not merged. Merging it deploys immediately (`deploy.yml` runs on every push to `main`). |
| Release commit on `main` | Not yet. |
| Release tag | Not yet. |
| Public URL | https://sad61263d-4d7hbszvwq-as.a.run.app |
| Cloud Run revision serving the release | Not yet. The running revision was built from `b909a19` (1 December 2026). |
| `/api/version` on the deployed service | Not yet recorded for a Sprint 3 release. |

## 2. Production state before the release

- The last deployment of `main` (`08d4ab4`, 9 December 2026, workflow run 48310473124) failed in the migration job execution `sad61263d-migrate-6jm58`; the log says only "The execution failed".
- On 13 December 2026 the owner saw `/api/health` return 200 and `/api/ready` return 503 `{"status":"not_ready"}` on the revision built from `b909a19`.
- `main` has no migration that `b909a19` lacks (`git diff b909a19..08d4ab4 -- server/prisma` is empty), so the failed job had no new migration to apply. Together with the old revision also failing readiness, this pointed to the database or its connection settings in the course environment, not to the code. It was reported to the teaching assistant.
- **Cause found on 13 December 2026.** At about 07:35 UTC a read-only check showed the Cloud SQL instance `sad61263d-pg` in state `STOPPED` with activation policy `NEVER`, and the Cloud Run log showed `Cloud SQL connection failed`. A start command with the owner's account was refused (HTTP 403). The instance operations list shows updates at 07:41 UTC and 08:41 UTC, and the instance is now `RUNNABLE` with policy `ALWAYS`; who made the change is not recorded here. That the failed deployment of 9 December had the same cause is an inference.
- On 13 December 2026 at 08:17 UTC the database was reachable again: `/api/health` 200, `/api/ready` 200 `{"status":"ready","db":"connected"}`, `/api/version` `b909a19f2b1a8870a9635399a5121b89c639d2dc` (still the old revision), and `deploy/smoke_test.py` without credentials passed (`test-output/f20/production-recovered-before-release.txt`).
- Checked again at 10:10 UTC on 13 December 2026: `/api/ready` 200 `{"status":"ready","db":"connected"}`, `/api/version` `b909a19f2b1a8870a9635399a5121b89c639d2dc`. This must be checked once more immediately before the merge.

## 3. Pre-release checks on the release candidate

| Criterion | Result | Evidence |
|---|---|---|
| AC-410 / TEST-410 | CI (`CI & Docker Build`, job `test-and-docker`) passed on `staging` `5b1984e` as the check of PR #114 (run 49094655744): see section 5. The criterion asks for CI on the release commit; it is met only if the merged `main` commit has the same tree. | `test-output/f20/TEST-410-ci-staging-5b1984e.txt` |
| AC-411 / TEST-411 | **Passed on a local container** at `5b1984e`: the production image built from a clean export, the container started on its configured port, `/api/health` and `/api/ready` answered 200, `/api/version` returned the commit, no secret is among the image environment variable names and the image holds no `.env` file. An earlier build stopped on a network error in `npm ci` and passed when repeated. | `test-output/f20/release-candidate-5b1984e/container-start.txt` |
| AC-412 / TEST-412 | Local rehearsal only, **pending** on the deployment database. The script refuses a source tree with uncommitted or untracked files before any database access, refuses a non-local, non-disposable or non-empty target, rebuilds server and client from the committed source and reads the old schema and migrations from one pinned `main` commit (run at `80070e0` before the React Router upgrade, and run again at the candidate `5b1984e`). On a database in the state of `main` (9 migrations, existing rows, an administrator whose name and password were changed, a deactivated demo requester), the migration job command with `NODE_ENV=production` applied the 3 new migrations, changed or removed no existing row, kept the changed administrator, the deactivated account and the renamed department, and created exactly the 3 missing demo accounts (asserted) and the missing department. A second run changed nothing. | `test-output/f20/release-candidate-5b1984e/release-rehearsal.txt` (candidate), `test-output/f20/TEST-412-415-local-rehearsal.txt`, `test-output/f20/f20-rehearsal-safety-checks.txt`, `scripts/f20-release-rehearsal.sh` |
| AC-413 / TEST-413 | Local rehearsal only, **pending** on the deployed service: the built server returned `/api/health` ok and `/api/ready` `{"status":"ready","db":"connected"}`. | same file |
| AC-414 / TEST-414 | Local rehearsal only, **pending**: `/api/version` returned the full SHA given in `APP_COMMIT`, and `deploy/smoke_test.py` with `EXPECTED_COMMIT` passed. No Cloud Run revision exists for it. | same file |
| AC-415 / TEST-415 | Local rehearsal only, **pending**: `/api/auth/me` without a session returned 401; sign-in, `/api/auth/me` and logout passed with a demo account and a password generated for that run (not stored). | same file |
| AC-416 / TEST-416 | **Not ready**: no deployed release to test; partner UAT on the release has not happened. | none |
| AC-417 / TEST-417 | **Not ready**: this record is incomplete until sections 1 and 4 are filled. | this file |
| AC-418 / TEST-418 | **Pending**: the final PDF and video must name the same release commit; the PDF draft currently states that no release exists. | `docs/final/` |

### Full local run on the candidate `5b1984e` (macOS, new empty database, 13 December 2026)

| Suite | Result | Evidence |
|---|---|---|
| Server | 326 of 327 passed. TEST-20 hit the 30 s timeout while the machine was asleep; its file passed when run again (16 of 16) | `test-output/f20/release-candidate-5b1984e/server.txt`, `test-output/f20/release-candidate-5b1984e/test20-rerun.txt` |
| Client | 20 passed, type check and build passed; `npm audit --omit=dev` found 0 vulnerabilities in client and server | `test-output/f20/release-candidate-5b1984e/client.txt` |
| Browser | 90 of 91 passed. TEST-430a presses ArrowDown on a closed `<select>`, which does not change the value in Chromium on macOS. The test depended on the platform; no defect of the application was found. Fixed afterwards in `fa8cf56`, see the next table | `test-output/f20/release-candidate-5b1984e/playwright.txt` |

### Browser tests after the TEST-430a fix (`fa8cf56`, 13 December 2026)

TEST-430a now chooses the Action filter by typing a letter instead of pressing ArrowDown. It checks that the value changes from empty to `USER_CHANGED` and that focus stays on the control. Only `e2e/admin/audit-log.spec.ts` changed; server and client are those of `5b1984e`.

| Run | macOS | Linux (container) |
|---|---|---|
| TEST-430a, repeated 10 times | 10 of 10 passed | 10 of 10 passed |
| Full browser suite | 91 of 91 passed | 91 of 91 passed |

Raw output: `test-output/f20/test-430a-fa8cf56/`. The failing run before the fix is `test-output/f20/release-candidate-5b1984e/playwright.txt`.

The server, client and e2e code of `5b1984e` passed 327 server, 20 client and 91 browser tests on Linux at `06216db` (`test-output/f20/release-readiness/`). The rehearsal for AC-412 to AC-415 was also run at `5b1984e` and passed: `test-output/f20/release-candidate-5b1984e/release-rehearsal.txt`.

## 4. Release steps

Each step below needs an explicit decision by the owner; a push or merge to `main` deploys.

1. Immediately before the merge, check that `/api/ready` on the current revision returns 200 (the database instance can be stopped outside the team's control) and record the time.
2. Open the release pull request `staging` into `main`; wait for `CI & Docker Build` to pass on it; record the run.
3. Merge it. `deploy.yml` then runs CI again, builds the image tagged with the full commit SHA, runs the migration job (stops before the service update if it fails), updates the service, and runs `deploy/smoke_test.py` with `EXPECTED_COMMIT`.
4. Record here: release commit, workflow run, migration job execution and result, Cloud Run revision, smoke output, and the `/api/version` response. Store raw outputs under `test-output/f20/`.
5. Tag the release commit.
6. Partner UAT on the deployed release (Thanwarat); record accepted, limited or not ready with the tested revision.
7. Owner signs in on production to check the logged-in parts (the owner enters production passwords; they are never written here).
8. Put the release commit in the PDF front page and the video, and run the secret check on both (AC-418).

If the migration job fails again: the service is not updated (`deploy/release.sh` stops first), so the old revision keeps serving. Fix forward; database migrations are not rolled back. A rollback to an existing image uses the `deploy.yml` manual run with `image_tag`, which skips the migration and seed.

## 5. CI on the release candidate

See `test-output/f20/TEST-410-ci-staging-5b1984e.txt` (run, commit, job result and step results as returned by the GitHub API). The earlier run on `635d0f7` is in `test-output/f20/TEST-410-ci-staging-635d0f7.txt`.

## 6. Known limitations at this point

- The production database was stopped until 13 December (section 2). It can be stopped again, and the owner's account is not allowed to start it. Check before the merge and before partner UAT.
- The deployed revision `b909a19` has F-13, F-14, F-15 and F-17 (released in PR #94). F-16 and F-18, and the F-19 and F-20 work, are not on the deployed service.
- The production administrator can sign in: on 13 December 2026 at about 18:05 (+07:00) the owner opened `/admin/users` on the deployed revision `b909a19`. Earlier records say the password was not available. The administrator functions have not been checked on the deployed service yet, and the application has no password reset.
- Definition of Done per Sprint 3 feature on `staging`, as recorded in `results.md`:
  - F-13, F-15, F-16 and F-19: open items remain (listed in `results.md`).
  - F-14 and F-17: some rows of the verification matrix (Part C of the final report) are marked INCOMPLETE; see there.
  - F-18: met; its last items (API and browser tests, red evidence, migration preservation) came with PR #108, reviewed and approved by Thanwarat and merged into `staging` on 12 December 2026.
  - F-20: not met (this record).

## 7. Release decision: known open items

The release goes ahead only if both team members accept the items below in writing (a comment on the release pull request is enough). None of them is a known wrong behaviour in the product; they are missing or partial evidence, and recorded limitations.

### 7.1 Open Definition of Done items

| Feature | Open item | Where it is recorded |
|---|---|---|
| F-13 Multi-step approval | Test coverage gaps, not verified: notification recipients and actors on submit and intermediate approval; return and reject by a non-current approver; F-05 changes after cancel, reject and return; parts of AC-202, AC-215 and AC-217. The concurrent-decision test does not fail when the row lock is removed. | `results.md`, F-13 |
| F-15 Departments | TEST-389, TEST-396, TEST-397 and parts of TEST-399 to TEST-403 need more cases; the existing-data migration evidence is a snapshot on an already migrated database; the fixed-code department test fails on a reused database (Low). | `results.md`, F-15 |
| F-16 Delegation | Red output exists only for some F-16 tests; the TEST-379 mutation check was not done. | `results.md`, F-16 and F-18 Definition of Done |
| F-19 Accessibility and responsive hardening | AC-409 asks for the full suite on the release commit; at `fa8cf56` (application code of `5b1984e`) it passed 91 of 91 on macOS and on Linux; it has not been run on the release commit on `main`. Moderate and minor axe findings are recorded, not fixed (`landmark-one-main`, `region`, `empty-table-header`). | `F-19-ac409-limitations.md` |
| F-20 Deployment and release verification | AC-411 is checked on a local container only; AC-412 to AC-418 need the deployed release, partner UAT and this record to be completed. | this file |
| Production administrator functions | Sign-in works on `b909a19` (section 6), but approval chains, users, departments and the audit log have not been checked on the deployed service. They are checked after the release. The application has no password reset. | this file, section 6 |

### 7.2 Dependency security before the release

`npm audit --omit=dev` on `staging` `64db815` reported 1 high and 1 moderate vulnerability in the client, both in `react-router` 6.x (used through `react-router-dom` ^6.28.0). The only patched line is 7.x. The client was upgraded to `react-router-dom` 7.18.7 in the release-readiness pull request; after the upgrade `npm audit --omit=dev` reports 0 vulnerabilities in the client and in the server. The results of the test runs after the upgrade are in `test-output/f20/release-readiness-react-router-7.txt`.

### 7.3 Acceptance

| Team member | Accepts releasing with the items in 7.1 | Date and link |
|---|---|---|
| Aphisaimai Kulpaibutr | Yes, items 1 to 5 of the comment. Items 6 (TEST-430a on macOS) and 7 (administrator password) are resolved and no longer apply | 13 December 2026, [comment on PR #114](https://github.com/mxckiexz/Yaowachatteamchon/pull/114#issuecomment-7670604720) |
| Thanwarat Chanthana | **TO FILL** | **TO FILL** |
