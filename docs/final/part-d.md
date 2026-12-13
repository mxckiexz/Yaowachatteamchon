# Part D. Final QA and Product Definition of Done

This part has the final test results, two test excerpts, UAT and re-test records, TDD evidence, the defect and debt register, the Definition of Done review, deployment evidence and the setup summary. Raw output files are under `docs/sprints/` and `docs/labs/` in the repository. Items that are not done are marked PENDING, NOT DONE or OPEN.

## D.1 Final build, test and CI results

The release commit is `5b16187` on `main` (tag `final-release`, see the front page). The results below name the commit on which each run was made. The final whole-suite run is on `staging` at `06216db`; the release candidate `staging` `5b1984e` has the same application and test code, and so has the release commit. The browser suite also passed 91 of 91 at `fa8cf56` (the TEST-430a fix, test file only) on macOS and on Linux; it was not run on the `main` commit.

| Check | Command | Commit | Result | Raw output |
|---|---|---|---|---|
| Server tests and type check | `npm --prefix server test && npm --prefix server run typecheck` | `06216db` (`staging`, final run) | 37 files, 327 passed, 0 failed, 0 skipped, 151.70 s; type check passed | `docs/sprints/sprint-3/test-output/f20/release-readiness/server.txt` |
| Client tests and build | `npm --prefix client test && npm --prefix client run build` | `06216db` | 5 files, 20 passed, 0 failed, 0 skipped; build passed | `.../f20/release-readiness/client.txt` |
| Browser tests (Playwright) | `npx playwright test --trace off` (global setup seeds) | `06216db` | 91 passed in 3.1 min (includes TEST-409) | `.../f20/release-readiness/playwright.txt` |
| Dependency audit | `npm audit --omit=dev` in `client/` and `server/` | before: `staging` `64db815`; after: the upgrade of PR #115 | before: client 2 vulnerabilities (1 high, 1 moderate) in `react-router` 6.x (four advisories listed in the output file); after upgrade to `react-router-dom` 7.18.7: client 0, server 0 | `.../f20/release-readiness-react-router-7.txt` |
| Earlier full run | same commands | `e4d7c7e` (`staging`) | server 37 files, 327 passed, 148.57 s; client 20 passed; browser 90 passed in 2.6 min | `.../staging-final/server.txt`, `client.txt`, `playwright.txt` |
| Browser tests, with TEST-409 and the TEST-249 fix | `npx playwright test` | `8c88b31` (`feature/F-19-ac409`) | 91 passed in 3.1 min | `docs/sprints/sprint-3/test-output/browser-full-f19-ac409.txt` |
| CI, workflow `CI & Docker Build`, job `test-and-docker` | pull request check | `0f1ac89` (head of PR #111) | success, run 49068969512: server 37 files, 327 passed; client 5 files, 20 passed; deploy-script checks passed (Python smoke tests: 8 tests, OK); production Docker image builds | GitHub Actions run 49068969512 |
| CI, same job | manual run on `staging` | `635d0f7` | success, run 49075015617: deployment-script checks, server 327 passed, client 20 passed and build, production image build. Playwright, starting the image and an image secret scan are not part of this workflow. | `docs/sprints/sprint-3/test-output/f20/TEST-410-ci-staging-635d0f7.txt` and the full job log in the same folder |
| CI, same job | check on `staging` and release PR #114 | `5b1984e` (release candidate) | success, run 49094655744 (read from GitHub on 13 December 2026) | GitHub Actions run 49094655744 (no output file stored) |
| CI, job `test-and-docker` of the deploy workflow | push of the release commit to `main` (PR #114) | `5b16187` (release commit) | success, run 49107183022 (12:03:29 to 12:09:06 UTC, 13 December 2026); the migration job, the deployment and the smoke test of that run also passed | `docs/sprints/sprint-3/test-output/f20/release-5b16187/deploy-run-steps.txt` |

Conditions of the local runs: new empty PostgreSQL 16 database, migrations applied with `prisma migrate deploy`, then seeded; Node v22.23.5 on Linux. No test is skipped or disabled in these runs.

How the runs relate to the branch of this PDF (`docs/final-delivery`, built on `staging` `5b1984e`):

- `git diff e4d7c7e 06216db -- server client e2e prisma Dockerfile .github deploy` changes 6 files: `client/package.json` and `client/package-lock.json` (React Router 7.18.7), and under `e2e/` the new test `e2e/quality/f19-ac409.spec.ts`, 6 lines in `e2e/requests/multi-step-approval.spec.ts` (TEST-249 fix), 6 lines in `e2e/requests/approver-journey.spec.ts` (TEST-72 fix) and 5 lines in `e2e/requests/attachments.spec.ts` (TEST-170 fix). No file of `server/` and no file of `client/src` changed.
- `git diff 06216db 5b1984e -- server client e2e prisma Dockerfile .github deploy` is empty, and so is the same diff against this branch. So the final run of 91 browser tests ran on the same application and test code as the release candidate and this branch.
- A full run of all suites on the release commit on `main` was not made (open). The release commit has the same application code as `5b1984e`; CI passed on it in the deploy run. CI does not run Playwright (see FD-08).

Earlier sprint runs (history only, not final proof): Sprint 1 at `1fa292c`: server 71, client 14, browser 13, 0 failed, 0 skipped (`docs/sprints/sprint-1/results.md`). Release candidate at `67fdfca`: server 291, client 20, browser 74 (`docs/sprints/release/test-output/with-lab7/`).

## D.2 Selected test excerpts

Both excerpts are copied from the test files at this commit. The run lines are from `docs/final/img/test-excerpts-run.txt`, made on 13 December 2026 at `0922b00` on the local database with `npx vitest run ... -t 'TEST-354|TEST-425' --reporter=verbose`. "22 skipped" in that run means the other tests of the two files were not selected by the `-t` filter; they ran in the full run of D.1.

### Excerpt 1: domain rule (F-14, approval by amount, BR-42)

File `server/tests/f14/approval-by-amount.test.ts`. The helpers `draftOf`, `chain`, `stored` and `refusal` are defined in the same file. `refusal(2, count)` is the exact body `{ error, code: "APPROVAL_STEPS_REQUIRED", requiredSteps: 2, configuredSteps: count }`.

```ts
it("TEST-354 / AC-323: 10,000.01 with fewer than 2 steps is refused with the exact body and nothing changes", async () => {
  for (const count of [0, 1]) {
    const draft = await draftOf(TWO_STEPS_MIN);
    await chain(draft.id, count);
    const before = await stored(draft.id);
    const res = await submit(owner, draft.id);
    expect(res.status).toBe(422);
    expect(res.body).toEqual(refusal(2, count));
    expect(await stored(draft.id)).toEqual(before);
    expect(before.request.status).toBe("DRAFT");
    expect(before.notifications).toEqual([]);
  }
});
```

Run output:

```text
 ✓ tests/f14/approval-by-amount.test.ts > F-14 approval by amount > TEST-354 / AC-323: 10,000.01 with fewer than 2 steps is refused with the exact body and nothing changes
```

Result in the final run at `06216db`: `✓ tests/f14/approval-by-amount.test.ts (14 tests) 7809ms`.

### Excerpt 2: access restriction (F-18, audit log is administrator only)

File `server/tests/f18/audit-dod.test.ts`. `owner` is a requester, `approverA` an approver and `adminA` an administrator, each a logged-in test agent.

```ts
it("TEST-425 / AC-425: only an administrator reads the log, and a refusal carries no event data", async () => {
  const anonymous = await request(app).get("/api/admin/audit-log");
  expect(anonymous.status).toBe(401);
  for (const agent of [owner, approverA]) {
    const refused = await agent.get("/api/admin/audit-log");
    expect(refused.status).toBe(403);
    expect(refused.body.events).toBeUndefined();
    expect(JSON.stringify(refused.body)).not.toMatch(/REQUEST_|USER_CHANGED|targetType/);
  }
  expect((await adminA.get("/api/admin/audit-log")).status).toBe(200);
});
```

Run output:

```text
 ✓ tests/f18/audit-dod.test.ts > F-18 audit log: Definition of Done (API) > TEST-425 / AC-425: only an administrator reads the log, and a refusal carries no event data
 Test Files  2 passed (2)
      Tests  2 passed | 22 skipped (24)
```

Result in the final run at `06216db`: `✓ tests/f18/audit-dod.test.ts (10 tests) 4114ms`.

## D.3 UAT and re-test records

Independent acceptance means a person outside the team who is not the developer of the feature.

| Record | Tester | Version | Cases | Expected and actual | Result |
|---|---|---|---|---|---|
| Lab 6 partner UAT of Sprint 1 (F-01 to F-05) on the deployed service, 27 and 28 November 2026 | Partner team. The three defect Issues were opened by the GitHub account `Khanatip112`. The testers' names are not recorded in the repository. | Deployed commit `06d290a`, revision `sad61263d-00005-rqz` | Cases UAT-01 to UAT-05 of `docs/labs/lab-06/uat-handoff.md` (the handoff package). The per-case result table of the partner is not in the repository (PENDING: students to add it if the partner team gave it). | Three defects found: Issue #67 (DEF-01, Minor: a 100-character item name widens the request detail at 375 px), #68 (DEF-02, Major: zero-width characters pass the required-text and 5-character rule), #69 (DEF-03, Major: a user promoted to ADMIN can still edit and submit a draft). Opened 28 November 01:18 to 01:21 (+07:00). | 3 defects, all fixed |
| Lab 6 re-test by the partner team, 28 November 2026 18:52 to 19:07 ICT | Partner team (screenshots from the shared UAT folder) | Deployed commit `2922c47` (merge of PR #70), revision `sad61263d-00006-9c4` | Retest of DEF-01, DEF-02, DEF-03 | EV-RET01 mobile wrap: PASS. EV-RET02 zero-width reason: `POST /api/requests/8/reject` returns 422 and the request stays Submitted: PASS. EV-RET03 promoted account: `PATCH /api/requests/9` returns 404: PASS. Source: `docs/labs/lab-06/regression/README.md` and `retest/*.png`. | PASS, PASS, PASS |
| Lab 7 checks on the deployed service, 1 December 2026 | Aphisaimai (the team; not independent) | Deployed commit `f51a15b`, revision `sad61263d-00008-kqw` | PROD-01 to PROD-13 (reopen a rejected request, access rules) | All 13 passed. Administrator paths were not checked (password lost). `docs/labs/lab-07/deploy/README.md`. | PASS (team check, not UAT) |
| Final UAT handoff prepared (Sprint 1 regression, Sprint 2 and Sprint 3 features) | Not a test: a package for the partner team | Candidate `staging` (see the handoff, section 2) | 12 cases, UAT-01 to UAT-12, about 90 minutes for one tester (an estimate), in `docs/uat/final-uat-handoff.md` (merged in PR #113) | The handoff states that the release commit, tag, deployed commit and revision are left blank until a release exists, lists the known limits, and gives the tester a readiness gate. | PREPARED, no result |
| Product-team dry run of the handoff on a local build, 13 December 2026 | Product team (not independent, not a UAT) | Application code `64db815` on a new local database | All 12 cases walked by a script; values and labels of the handoff corrected to match the application (`docs/uat/final-uat-dry-run.md`) | No mismatch with a contract in any walked step. Observations recorded and not hidden: after Edit on a department row the keyboard focus lands on Save changes, not on the first field; the Delegations page shows a Retry button after an action error; time zones differ between screens by design. Not verified: anything on the deployed service, a native file dialog, a screen reader, the CSV in a spreadsheet program. | Local walkthrough only |
| Partner UAT of the deployed release, 13 December 2026, 19:33 to 20:25 (+07:00) | Partner team SerWongSerWay (PastelPulse): Khanatip Nokkhunthot and Chetsada Kiatkamonwong. Real browser (Chromium), signed in with the 5 demo accounts. | Deployed release `5b161870a996739c250c68193eb0954290d2f6a3` (the testers checked `/api/ready` and `/api/version` before the first case) | UAT-01, UAT-02, UAT-03 and UAT-06 of the Thai handoff `docs/uat/partner-handoff/PurchaseFlow_UAT_Handoff.pdf`. Not run: UAT-04, UAT-05 and UAT-07 to UAT-12 (attachments, administrator users and departments, notifications, search and dashboard, reports and CSV, audit log, full keyboard path), other browsers, mobile sizes, load. | 32 of 32 steps PASS, 0 defects. Three observations that are not defects: the messages `Delegation created.` and `Delegation cancelled.` disappear on refresh; a draft shows `Estimated total`, not `Total` (by design); the older test requests PR-2026-0001 to PR-2026-0011 remain. The administrator used All requests and approval chains; users, departments and the audit log were not used. Some PASS steps have no screenshot, so for them the partner report is the only evidence (product team review in `docs/uat/partner-result/README.md`). Evidence: `docs/uat/partner-result/`. | PASS, verdict Accept, limited scope (4 of 12 cases) |

**Figure D-1.** Partner UAT, UAT-01: the request `PR-2026-0012` is Approved with its history.

![Figure D-1. Partner UAT-01, approved request with history](img/fig-partner-uat-01-approved.png)

**Figure D-2.** Partner UAT, UAT-02: a request of 12,000.00 baht.

![Figure D-2. Partner UAT-02, total 12,000.00](img/fig-partner-uat-02-total-12000.png)

**Figure D-3.** Partner UAT, UAT-03: the rejection reason in the request.

![Figure D-3. Partner UAT-03, rejection reason](img/fig-partner-uat-03-rejection-reason.png)

**Figure D-4.** Partner UAT, UAT-06: the delegate Malee approved for Somchai.

![Figure D-4. Partner UAT-06, approved by Malee for Somchai](img/fig-partner-uat-06-delegate-approved.png)

The four screenshots are copies of `UAT-01-2.png`, `UAT-02-1.png`, `UAT-03-3.png` and `UAT-06-2.png` in `docs/uat/partner-result/screenshots/`.

The team also tested another team's product (SerWongSerWay, v1.0.0-final) on 12 December 2026. That is a separate record and is not a UAT of this product.

Re-test of the three fixed defects on the final code: the regression tests `TEST-L6-01` to `TEST-L6-07`, `CT-L6-01`, `CT-L6-02` and `TEST-L6-E2E-01` are part of the suites of D.1. Red and green outputs: `docs/labs/lab-06/regression/` (red server: 6 failed and 1 passed of 7, green: 7 passed).

## D.4 TDD red and green evidence

| Sprint | Work | Red run | Fix | Green run |
|---|---|---|---|---|
| 1 | F-03 approve and reject (rule work) | Tests only, commit `1e78fc3`: 10 failed, 1 passed (11). `docs/sprints/sprint-1/tdd/F-03-red.txt` | Implementation `488c16f` | 45 passed (whole server suite). `.../F-03-green.txt` |
| 2 | F-06 cancel a request (rule work) | `staging` `5756480` without the route: 10 failed, 1 passed (11). `docs/sprints/sprint-2/tdd/F-06-red.txt` | Implementation `8d46bad` | 11 passed. `.../F-06-green.txt` |
| Lab 6 | DEF-02 zero-width characters (defect work) | Unfixed code at `06d290a`: 6 failed, 1 passed (7), for example `itemName U+200b: expected 201 to be 422`. `docs/labs/lab-06/regression/red-server.txt` | PR #70, fix commit `ce99e7b` | 7 passed. `.../green-server.txt` |
| Release integration | INT-01, INT-02 (defects found when merging) | Without the fix: server 4 of 4 failed, client 1 of 3 failed. `docs/sprints/release/tdd/INT-red-server.txt`, `INT-red-client.txt` | Commit `03217db` | TEST-INT-01 to TEST-INT-04 and CT-INT-01 passed (`docs/sprints/release/release-sprint-2-sprint-3.md`) |
| Lab 7 | Reopen a rejected request (change work) | Pre-change commit `b52bd4e`: server 17 of 17 failed. `docs/labs/lab-07/red/server.txt` | PR #93 | 28 passed. `docs/labs/lab-07/green/lab7-server.txt` |
| 3 | F-16 delegation lock (rule work) | Delegator lock removed: TEST-370 failed in 5 of 5 runs, `same delegator, round 0: expected [ 201, 201 ] to deeply equal [ 201, 409 ]`. `docs/sprints/sprint-3/test-output/tdd/F-16-TEST-370-lock-removed-red.txt` | Lock restored | TEST-370 passed in 5 of 5 runs. `.../F-16-TEST-370-lock-restored-green.txt` |
| 3 | F-18 From-date filter (defect work) | TEST-428 against the unchanged code at `c97c703` failed. `.../tdd/F-18-from-date-red-staging.txt` | PR #108 (`be2ad08`) | TEST-428 passed in the full server run (316 passed at `be736f7`, `.../f16-f18-dod-full-server.txt`) |
| 3 | F-16 browser tests TEST-384 to TEST-388 | 5 failed before the UI fixes. `.../tdd/F-16-browser-red.txt` | PR #108 (`3ecd7ff`, `146fe3f`) | 11 F-16 and F-18 browser tests passed at `a4a8a14`. `.../browser-f16-f18-final-head.txt` |
| 3 | F-18 audit table scroll region (AC-431, defect work) | `scrollable-region-focusable` found (serious). `.../tdd/F-18-TEST-431-scroll-region-red.txt` | `8db0b85` | Included in the same 11 passed |
| 3 | TEST-249 timing race (test defect) | 7 failed, 23 passed in 30 repeats at `c53a93f`. `.../tdd/f13-TEST-249-flaky-red.txt` | `a0bab17` (PR #111, merged 13 December) | 30 of 30 passed. `.../f13-TEST-249-repeat30.txt` |
| 3 | TEST-72 after the React Router 7 upgrade (test defect) | First full browser run after the upgrade: 90 passed, 1 failed (TEST-72: strict locator found 11 status badges because the list was still shown during the router transition); the record says 10 of 10 on repeat. `.../f20/release-readiness/playwright-first-run-TEST-72-red.txt` | PR #115 (the test waits for the detail page and history before reading the badge) | 30 of 30 passed (`.../f20/release-readiness-react-router-7.txt`); final run 91 of 91 at `06216db` |
| 3 | TEST-170 keyboard upload (test defect, intermittent) | 4 of 20 failed on React Router 7 and 2 of 20 on `staging` `64db815` (React Router 6), so not caused by the upgrade | PR #115 (the test checks focus and uses Space, not Enter, on the file input) | 40 of 40 passed. `.../f20/release-readiness/TEST-170-space-repeat40.txt` |

Limits stated in the repository (`docs/sprints/sprint-3/results.md`, `tdd-evidence.md` files):

- The F-13 concurrent-decision test does not fail when the row lock is removed.
- Red output is missing for most F-16 API tests and for the TEST-379 lock-removal check.
- F-19 and F-20 checks were written after the implementation and have no red run.
- React screens and browser tests were mostly written together with or after the code.

## D.5 Defect and debt register

Severity is as recorded where the repository records it. Items marked "(proposed)" have no severity in the repository; the drafter suggested it and the students should confirm it. IDs FD-nn are new in this PDF.

| ID | Defect or debt | Severity | Affected behaviour | Status | Fix or re-test version | Blocker |
|---|---|---|---|---|---|---|
| FD-01 | Production database unavailable and the deployment of `main` failed. Deploy run 48310473124 (commit `08d4ab4`, 9 Dec) failed at "Verify image, migrate and deploy" in the migration job execution `sad61263d-migrate-6jm58`. On 13 Dec `/api/health` answered 200 and `/api/ready` answered 503 not_ready. At 08:17 UTC the same day `/api/ready` answered 200 ready and connected (`test-output/f20/production-recovered-before-release.txt`); `/api/version` was still `b909a19` then; the release was deployed at 12:09 UTC (D.7). Cause: the Cloud SQL instance `sad61263d-pg` was stopped (state `STOPPED`, activation policy `NEVER`; Cloud Run logged `Cloud SQL connection failed`), found on 13 December at about 07:35 UTC and running again from 07:41 UTC; that the failed deployment of 9 December had the same cause is an inference (release record, section 2). | Blocker while the database was down; High now (proposed), because the instance can be stopped again outside the team's control | The deployed application, and every item of F-20 | OPEN for the database (it can be stopped again); the release `5b16187` was deployed on 13 December 2026 (cause found) | Release deployed, migration job `sad61263d-migrate-2d4s6` succeeded (D.7). | No for the database |
| FD-02 | Production administrator password was reported lost. The application has no reset (FD-10). On 13 December 2026 the owner opened `/admin/users` on production and the partner team signed in as the administrator. | High | The administrator users, departments and audit log pages were not checked on the deployed release (the partner used All requests and approval chains) | OPEN | None | No |
| FD-03 | Audit log From filter answered 422 for every valid date. Found by TEST-428. | Medium (proposed) | F-18, `GET /api/admin/audit-log`, administrator page | Fixed | PR #108, `be2ad08`. Re-tested by TEST-428 and TEST-429b; full run at `e4d7c7e` | No |
| FD-04 | F-16 Delegations page crashed and the UI did not match the contract. | High (proposed) | F-16 | Fixed | PR #108, `3ecd7ff`, `146fe3f`. Browser TEST-384 to TEST-388 passed | No |
| FD-05 | F-18 audit page: no loading announcement, Retry lost focus, Retry contrast, audit table scroll region not focusable. | Medium (proposed) | F-18, AC-429 to AC-431, accessibility | Fixed | PR #108, `1ae089d`, `8db0b85`. TEST-429 to TEST-431 passed | No |
| FD-06 | TEST-144 and TEST-249 failed by timing, on a clean database too. | Low (proposed) | Test reliability only | TEST-144 fixed in PR #108. TEST-249 fixed in PR #111 (merged 13 December) | TEST-249: 30 of 30 passes at `a0bab17`. After PR #108 alone it failed 7 of 30 | No |
| FD-07 | `main` was not merged back into `staging`, so `staging` lacked the Lab 6 and integration fixes. | High | Process, integration | Fixed | PR #107, merge `e4d7c7e` | No |
| FD-08 | CI does not run the Playwright tests. A broken screen can be merged and deployed with a green CI. | High | Verification of all screens | OPEN | None | No |
| FD-09 | `staging` has no branch rule (GitHub reports `protected: false` for `staging`, `true` for `main`). | High | Process | OPEN | None | No |
| FD-10 | The application cannot change or reset a password. | High | A lost password locks an account (FD-02) | OPEN | None | No |
| FD-11 | Rollback after new history values exist is unsafe: the older code cannot read the `REOPENED` history value. | Medium | Rollback of a release | Decision: fix forward | None | No |
| FD-12 | The login step of the deployment smoke test is not configured (no smoke account). | Medium | A broken sign-in would not fail a deployment | OPEN | None | No |
| FD-13 | The F-15 tests with a fixed department code fail on a reused database. | Low (proposed) | Test reliability | OPEN, disclosed in `sprint-3/results.md` | Pass on a new database | No |
| FD-14 | `npm audit --omit=dev` reported 1 high and 1 moderate vulnerability in `react-router` 6.x used by the client (`react-router-dom` ^6.28.0). Only the 7.x line is patched. Found when the release was prepared. | High (as rated by npm audit; one high, one moderate) | Client dependency, all pages | Fixed | PR #115: `react-router-dom` 7.18.7. `npm audit --omit=dev`: client 0, server 0. Full run at `06216db` passed (D.1) | No |
| FD-15 | After the router upgrade TEST-72 failed in the first full run: the test read the status badge while the list was still on screen during the router transition. The page itself navigated correctly. | Low (proposed; test defect) | Test reliability only | Fixed | PR #115. 30 of 30 passed | No |
| FD-16 | TEST-170 (keyboard upload) was intermittent: 4 of 20 failed on React Router 7 and 2 of 20 on React Router 6. Enter on the file input did not always open the file chooser in headless Chromium. | Low (proposed; test defect) | Test reliability only | Fixed | PR #115 (Space key, focus check). 40 of 40 passed | No |
| L6-DEF-01 to L6-DEF-03 | Partner UAT defects (Issues #67 to #69), see D.3. | Minor, Major, Major | Sprint 1 | Fixed and re-tested by the partner | PR #70, `2922c47` | No |
| INT-01, INT-02 | Defects found when merging Sprint 2 (administrator could cancel and attach after promotion; invisible characters in comments and return reason). | Not recorded | F-06, F-09, F-10, F-11 | Fixed | `03217db` | No |

Known limitations from `docs/qa-defect-log.md` (Sprint 1), restated with their current status:

| ID | Limitation | Impact | Current status and next action |
|---|---|---|---|
| LIM-01 | No limit on login attempts | Passwords can be guessed by repeated tries | OPEN. Not done in Sprint 3. Next: rate limiting or lockout. |
| LIM-02 | No Content-Security-Policy or HSTS headers | Weaker defence in depth | OPEN. Not verified in the deployed service in this PDF. |
| LIM-03 | No real load test; TEST-90 sends 70 simultaneous calls from one process | Capacity unknown. NFR-12 is supported only by local list-speed checks (TEST-118: median 39.01 ms, p95 47.03 ms on one laptop, Sprint 2) | OPEN. No measurement on the final build. |
| LIM-04 | No professional penetration test | Unknown holes may exist | OPEN. Not planned. |
| LIM-05 | No UAT (Sprint 1 text) | Real-user fit | Partly closed: Lab 6 partner UAT of Sprint 1 and the partner UAT of the deployed release `5b16187` on 13 December 2026 (D.3): accepted for 4 of 12 handoff cases, 32 of 32 steps PASS, 0 defects. UAT-04, UAT-05 and UAT-07 to UAT-12, other browsers, mobile sizes and load were not run. |
| LIM-06 | Accessibility checked by axe-core, keyboard and three widths only; no screen reader | Some barriers may remain | OPEN. F-19 records moderate and minor findings (`landmark-one-main`, `region`, `empty-table-header`) in `docs/sprints/sprint-3/F-19-ac409-limitations.md`. |
| LIM-07 | "Looks good and is easy to understand" is not tested automatically | Subjective quality unknown | OPEN. |
| LIM-08 | A deactivated user's open page keeps showing until it calls the API | Short delay in the browser, none on the server | OPEN. |

Other limits stated in the results files: F-17 exports CSV only, at most 5,000 rows, formula protection for the listed characters only (full-width `＝` is not handled); F-14 demo data has two approvers so a request above 100,000.00 baht needs a third approver account; F-13 and F-15 coverage gaps listed in Part A, table A.1.

## D.6 Debt that is not unfinished required work

Technical debt here means a compromise that makes future work harder. Unfinished required features are not listed as debt; they are in Part A (F-20) and Part C.

| Item | Impact | Sensible next action |
|---|---|---|
| FD-08 CI without Playwright | Screen regressions reach `main` | Add a Playwright job to `ci-docker.yml` |
| FD-09 `staging` without a rule | A change can be merged without review or CI | Add the rule that `main` has |
| FD-10 no password reset | One lost password locks an account | Decide on a reset function or an administrator reset |
| FD-11 history values break rollback | Rollback after use breaks some requests | Plan new enum values so the previous version can read them |
| FD-12 smoke login not configured | A broken sign-in does not fail a deploy | Configure a requester smoke account as a secret |
| `docs/` text that is stale in places (for example the README status line says nothing is deployed to GCP) | Readers can be misled | Update before the final release |

## D.7 Deployment evidence

What exists:

| Item | Evidence |
|---|---|
| Pipeline | `.github/workflows/ci-docker.yml` (checks) and `.github/workflows/deploy.yml` (on a push to `main`: CI, build and push image, `deploy/release.sh` verify image, migrate, update the Cloud Run service, smoke test with the expected commit). Manual rollback through `workflow_dispatch` with an `image_tag`. |
| Deploy runs | Nine runs, listed in Part B, table B.2. Runs 3 to 8 succeeded; runs 1, 2 and 9 failed. |
| Lab 5 | `docs/labs/lab-05/deployment.md`; fresh-clone Docker run on 21 November 2026 (`docs/labs/lab-05/evidence/c03-fresh-clone.txt`): `/api/health` and `/api/ready` answered, `/api/version` answered `unknown`. |
| Lab 7 deployment | Run 46588923126, commit `f51a15b`, revision `sad61263d-00008-kqw`. Smoke test (without sign-in) on 1 December 14:09 +07: `PASS /api/health`, `PASS /api/ready`, `PASS /`, `PASS /api/auth/me is protected (401 without a session)`, `PASS /api/version matches the released commit`, `SKIP login: optional smoke credentials not configured` (`docs/labs/lab-07/deploy/live-checks-without-sign-in.txt`). PROD-01 to PROD-13 passed (`docs/labs/lab-07/deploy/README.md`). |
| Upgrade check | `docs/sprints/release/test-output/with-lab7/production-upgrade-check.txt`: local simulation of a release on a database made by the deployed code, with row counts and checksums compared. |
| Migration preservation for F-16 and F-18 | `docs/sprints/sprint-3/test-output/migration-preservation-f16-f18.txt` (8 tables unchanged). |

Status on 13 December 2026, in time order:

- Production URL: https://sad61263d-4d7hbszvwq-as.a.run.app. Before the release the running revision was built from `b909a19` and deployed on 1 December.
- The deployment of `main` at `08d4ab4` (run 48310473124, 9 December) failed in the migration job `sad61263d-migrate-6jm58`; the log says only "The execution failed". `main` has no migration that `b909a19` lacks, so the job had nothing new to apply. Earlier on 13 December `/api/ready` answered 503 not_ready. The cause of the outage was the Cloud SQL instance `sad61263d-pg` was stopped (state `STOPPED`, activation policy `NEVER`; Cloud Run logged `Cloud SQL connection failed`), found on 13 December at about 07:35 UTC and running again from 07:41 UTC; that the failed deployment of 9 December had the same cause is an inference (release record, section 2); it was reported to the teaching assistant.
- At 08:17 UTC on 13 December the database was reachable again: `/api/health` 200, `/api/ready` 200 `{"status":"ready","db":"connected"}`, `/api/version` `b909a19`, and `deploy/smoke_test.py` without credentials passed (sign-in skipped). Output: `docs/sprints/sprint-3/test-output/f20/production-recovered-before-release.txt`. This was before the release. The instance operations list shows updates at 07:41 and 08:41 UTC; who made them is not recorded.
- Release pull request #114 (`staging` into `main`, opened 13 December 08:18 UTC): the reviewer requested changes at 08:30 and 09:51 UTC; Thanwarat1303 approved at 11:59 UTC and merged at 12:03:23 UTC. The release commit on `main` is `5b161870a996739c250c68193eb0954290d2f6a3` (`5b16187`; tree identical to `staging` `40df471`, application code the same as `5b1984e`), tag `final-release`.
- Deployment: workflow `Deploy demo` run 49107183022 passed (12:03:29 to 12:09:06 UTC). Migration job execution `sad61263d-migrate-2d4s6` succeeded (12:08:34). Revision `sad61263d-00010-cgz` serves 100 percent of traffic (12:08:53). The smoke test passed (health, ready, page, 401 without a session, version); login was skipped because no smoke account is configured (12:09:01). `/api/version` returned the release commit at 12:09 UTC. Raw output: `docs/sprints/sprint-3/test-output/f20/release-5b16187/`.
- The release acceptance rule of the release record (section 7: both students accept the open Definition of Done items in writing before the release) was not met. Aphisaimai accepted in writing before the merge; Thanwarat approved and merged without a written acceptance. Her post-release acknowledgement is TO FILL.
- Partner UAT on the deployed release: accepted for 4 of 12 handoff cases (D.3).
- Still open: the post-release acknowledgement of Thanwarat; signed-in automated checks by the product team on production; administrator users, departments and audit log on production; the full browser suite on the `main` commit; the video link.

Local rehearsal of the release (not the deployed migration job and not the deployed smoke test). Script `scripts/f20-release-rehearsal.sh`, run at `80070e0` and again at `5b1984e` (`test-output/f20/release-candidate-5b1984e/release-rehearsal.txt`), whose server and client source is the same as `635d0f7` (before the React Router upgrade). The script refuses a source tree with uncommitted or untracked files, a non-local host, a database without "rehearsal" in its name and a database that is not empty; five unsafe inputs were all refused before anything was written (`test-output/f20/f20-rehearsal-safety-checks.txt`). On a local database in the state of `main` (9 migrations, existing rows, an administrator whose name and password were changed, a deactivated demo requester) the migration job command with `NODE_ENV=production` applied the 3 new migrations, changed or removed no existing row, kept the changed administrator, the deactivated account and the renamed department, and created exactly the 3 missing demo accounts and the missing department. A second run changed nothing. The built server then answered ready with the database connected, returned the commit given to the build on `/api/version`, answered 401 without a session, and signed in and out with a demo account and a password made for that run (not stored). Output: `test-output/f20/TEST-412-415-local-rehearsal.txt`.

F-20 acceptance criteria status:

| AC | Status | Evidence |
|---|---|---|
| AC-410 | Met. CI passed on `staging` `635d0f7` (run 49075015617), on the candidate `5b1984e` (run 49094655744) and on the release commit `5b16187` (job `test-and-docker` of run 49107183022). | `test-output/f20/TEST-410-ci-staging-635d0f7.txt`, `f20/release-5b16187/deploy-run-steps.txt` |
| AC-411 | Passed on a local container only (at `5b1984e`: health and ready 200, version returned, no secret in the image environment names, no `.env` in the image); the image also builds in CI | `test-output/f20/release-candidate-5b1984e/container-start.txt`, `f20-docker-build.txt` |
| AC-412 | Migration job passed on the deployment database. That existing rows are unchanged was checked in the local rehearsal only, not signed-in on the deployed database (open) | `test-output/f20/TEST-412-415-local-rehearsal.txt`, `f20/release-5b16187/deploy-log-lines.txt` |
| AC-413, AC-414 | Met on the deployed service: `/api/health` 200, `/api/ready` 200 connected, `/api/version` equals the release commit, smoke test with `EXPECTED_COMMIT` passed | `test-output/f20/release-5b16187/live-checks-without-sign-in.txt` |
| AC-415 | Partly: 401 without a session on `/api/auth/me` and six other protected routes; smoke sign-in skipped (no smoke account); no signed-in automated check by the product team. The partner team signed in with all 5 demo accounts in a browser (D.3) | same file, `docs/uat/partner-result/` |
| AC-416 | Partner UAT accepted, limited scope: UAT-01, UAT-02, UAT-03 and UAT-06, 32 of 32 steps PASS, 0 defects; the other 8 handoff cases were not run (D.3) | `docs/uat/partner-result/`, `docs/uat/final-uat-handoff.md` |
| AC-417 | Partly: the release record has the release commit, tag, revision, deploy run, migration job, smoke output and partner UAT. The post-release acknowledgement of Thanwarat is open | `docs/sprints/sprint-3/F-20-release-record.md` |
| AC-418 | Partly: the PDF front page names the release commit `5b16187` and the tag `final-release`; the video link is still to be added (Part E) | `docs/final/` |

## D.8 Reproducible setup summary

Requirements: Node.js 24 (README), a running PostgreSQL 16 and an empty database. The runs in this PDF used Node v22.23.5 and PostgreSQL 16 on Linux. Docker is needed only for the image and compose steps.

Environment variable names (examples are in `server/.env.example`; no real value is stored in Git or in this PDF):

| Name | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string, for example `postgresql://USER:PASSWORD@localhost:5432/purchaseflow?schema=public` |
| `PORT` | API port, default 3000 |
| `CLIENT_ORIGIN` | The one origin allowed for POST, PATCH and DELETE, local `http://localhost:5173` |
| `SEED_DEFAULT_PASSWORD` | Password of the five seeded demo accounts. Locally the example value from `server/.env.example` is used. In production the seed refuses the example and anything under 12 characters. |
| `DEMO_USER_PASSWORD`, `ADMIN_PASSWORD` | Optional, used by the course portal's migration job instead of the previous name |
| `NODE_ENV`, `STATIC_DIR` | Optional: production mode, and the folder of the built client |

Local setup, build and run (the steps through `prisma:seed` and both dev servers were run on a new database for the figures of Part A; `npm install` was not repeated):

```bash
createdb purchaseflow
cp server/.env.example server/.env        # edit DATABASE_URL
npm --prefix server install
npm --prefix server run prisma:deploy     # migrations
npm --prefix server run prisma:seed       # synthetic demo accounts
npm --prefix client install
npm install                               # Playwright
(cd server && npm run dev)                # http://localhost:3000
(cd client && npm run dev)                # http://localhost:5173
```

Tests and build:

```bash
npm --prefix server test && npm --prefix server run typecheck
npm --prefix client test && npm --prefix client run build
npx playwright test          # starts or reuses ports 3000 and 5173, seeds the demo accounts
npm run test:all             # server, client and browser
```

Docker (same image as Cloud Run): `cp .env.example .env`, set `SEED_DEFAULT_PASSWORD` (12 or more characters, not the example), then `docker compose up --build` and open http://localhost:3000. The compose file runs PostgreSQL, a one-time `prisma migrate deploy` and seed job, and the app.

Deployment procedure: a pull request into `main` runs the checks; a merge into `main` runs `deploy.yml` (GitHub environment `demo`, variables `GCP_PROJECT_ID`, `GCP_REGION`, `WIF_PROVIDER`, `WIF_SERVICE_ACCOUNT`; secrets stay in Secret Manager). The first deployment was run by hand with `DRY_RUN=1 bash deploy/deploy.sh --demo` and then `DRY_RUN=0`. Rollback: run the workflow by hand with the full 40-character commit SHA of an existing image (see FD-11 for its limit). Test accounts for graders are given through the private course handoff, not in this PDF.

## D.9 Durable data after restart or redeployment

| Check | Result | Evidence |
|---|---|---|
| Local: API process stopped and started again, six requests, their histories and 16 audit events remain; the requests and the approval comment are shown after login | PASS | Part A, section A.3 and Figures A-26, A-27 (`0922b00`) |
| Production redeployment of 1 December 2026: requests made before it (PR-2026-0008 and the requests of Ploy) were still shown after it | PASS (Lab 7, team check) | `docs/labs/lab-07/deploy/README.md`, PROD-02 and PROD-13 |
| Local simulation of an upgrade from the deployed code to the release, rows compared by count and checksum | PASS | `docs/sprints/release/test-output/with-lab7/production-upgrade-check.txt` |
| Local rehearsal of the release migration on a database with existing rows, run twice (existing rows unchanged, nothing changes on the second run) | PASS (local only) | `docs/sprints/sprint-3/test-output/f20/TEST-412-415-local-rehearsal.txt` (`80070e0`) |
| Production after the final release and a restart or redeploy | PENDING. The release `5b16187` is deployed; the partner UAT of 13 December 2026 listed the earlier test requests PR-2026-0001 to PR-2026-0011 together with its new requests, but no restart or redeploy of the release was checked. | `docs/uat/partner-result/` |

## D.10 Definition of Done review

Product Definition of Done (from `docs/sprints/sprint-1/definition-of-done.md`, applied to the whole product), reviewed against the evidence in this PDF:

| # | Criterion | Status | Evidence or open item |
|---|---|---|---|
| 1 | Contract behaviour is implemented | Done for F-01 to F-19; F-20 Partly done | Part A, A.1 |
| 2 | Each acceptance criterion has a planned test and each test was executed | Partly done | Part C matrix. Gaps: F-13, F-15, F-16 (TEST-379 mutation check) and F-20 (see A.1) |
| 3 | Tests are meaningful and pass on the release commit; none skipped | Partly done | Pass on `06216db` (the same code as the candidate `5b1984e`), `e4d7c7e` and `8c88b31`; CI passed on the release commit `5b16187`; the full browser suite was not run on the `main` commit (it passed 91 of 91 at `fa8cf56` on macOS and Linux); CI lacks Playwright (FD-08) |
| 4 | Rule work shows a failing test before the implementation | Partly done | D.4. F-16, F-19 and F-20 lack red runs for most tests |
| 5 | Contract and test design committed before implementation | Done for Sprint 1 to 3 contracts; one disclosed exception | F-14 work began about 7 minutes before its condition was met (`sprint-3/results.md`, F-14); F-15 tests were written after the implementation |
| 6 | Authentication, role and ownership checks are enforced on the server | Done | A.4 and the server tests (for example TEST-425) |
| 7 | Feature branch, review by the other student, integration in `staging`, release to `main` | Done for F-01 to F-15 and F-17; Done for F-16, F-18, F-19 and F-20 (release to `main`: release PR #114 approved and merged by Thanwarat1303 on 13 December 2026, release commit `5b16187`). The release acceptance rule was not met: Thanwarat merged without a written acceptance | B.2, B.3, B.4 |
| 8 | Setup and documents are current | Partly done | D.8 was run in part; the README status line is stale; document updates are listed in Part C. Dependency audit: 0 vulnerabilities in the client and the server after PR #115 (D.1, FD-14) |
| 9 | Incomplete work, failed tests and skipped tests are disclosed | Done | D.5, D.6, A.1 |
| 10 | No secret is committed | Met (pattern check) | The PDF and this part contain no password or token. A `git grep` on the release commit `5b16187` (13 December 2026) for connection strings with passwords, private keys and cloud or GitHub tokens, and a file-name check for `.env`, key and credential files, found only local test and example values (`localhost` CI database, `docker-compose.yml` defaults, `server/.env.example` placeholders). A pattern check does not prove that no secret exists |
| 11 | Independent acceptance of the final release | Partly done | D.3: partner UAT accepted for 4 of 12 handoff cases (UAT-01, UAT-02, UAT-03, UAT-06; 32 of 32 steps PASS, 0 defects); the other 8 cases were not run |
| 12 | Deployed final release verified, durable data after redeploy | Partly done | D.7, D.9: the release is deployed and the deploy run and smoke test passed; signed-in checks by the product team, administrator pages and a restart or redeploy check on production are open |

DoD review per feature. Y means yes, N means no, P means partly. Columns: behaviour implemented; automated tests pass in the final run; peer review and integration in `staging`; released to `main`; independent acceptance; verified on the deployed final release. A feature is Done only when all columns are Y. No feature is Done: the last two columns are P or N for every feature (the partner UAT covered only some flows).

| Feature | Behaviour | Tests | Review and staging | Released to main | Independent acceptance | Deployed and verified | DoD | Open item |
|---|---|---|---|---|---|---|---|---|
| F-01 to F-04 | Y | Y | Y (#22 to #25) | Y (#29, #94) | P (Lab 6 UAT and re-test, Sprint 1) | N | Not done | Deployed final release (FD-01); final partner UAT |
| F-05 | Y | Y | Y (#26) | Y | P (Lab 6) | N | Not done | Administrator users page not checked on the deployed release (FD-02) |
| F-06 to F-12 | Y | Y | Y (#48 to #73) | Y (#94) | N | N | Not done | No partner UAT of Sprint 2; deployed verification |
| F-13 | Y | Y | Y (#78) | Y (#94) | N | N | Not done | Test gaps in A.1 |
| F-14 | Y | Y | Y (#86) | Y (#94) | N | N | Not done | Deployed verification |
| F-15 | Y | Y | Y (#92) | Y (#94) | N | N | Not done | Test gaps in A.1; FD-13 |
| F-16 | Y | Y | Y (#105, #108) | Y (#114) | P (UAT-06) | P | Not done | Red runs; TEST-379 mutation check |
| F-17 | Y | Y | Y (#80) | Y (#94) | N | N | Not done | Deployed verification |
| F-18 | Y | Y | Y (#104, #106, #108) | Y (#114) | N | N | Not done | Audit log not checked on the deployed release |
| F-19 | Y | Y (91 of 91 at `8c88b31` and at `06216db`) | Y (#99, #100, #111) | Y (#114) | N | N | Not done | AC-409 on the release commit on `main`; findings in `F-19-ac409-limitations.md` |
| F-20 | P | P (CI passes on `staging` and on the release commit; local rehearsal passed) | Y (#101, #112) | Y (#114) | P (4 of 12 cases) | P | Not done | AC-411 local container only; AC-412 and AC-415 signed-in checks; AC-417 acknowledgement; AC-418 video |

## D.11 Unresolved blockers

1. The release acceptance rule was not met. Release PR #114 was merged on 13 December 2026 by Thanwarat1303 without her written acceptance of the open Definition of Done items; Aphisaimai accepted before the merge. Thanwarat's post-release acknowledgement is TO FILL (`F-20-release-record.md`, section 7.3).
2. FD-01: the production outage was caused by a stopped Cloud SQL instance; that the failed deployment of `main` (migration job) had the same cause is an inference. The instance can be stopped again outside the team's control. The release `5b16187` was deployed after the database was running again.
3. Signed-in automated checks by the product team on production were not run; the smoke test skips sign-in (FD-12). The partner team signed in with all 5 demo accounts in a browser.
4. The full browser suite was not run on the `main` commit (91 of 91 at `fa8cf56` on macOS and Linux). The demonstration video link is not added yet (AC-418).
5. Partner UAT covers 4 of the 12 handoff cases. UAT-04, UAT-05 and UAT-07 to UAT-12, other browsers, mobile sizes and load were not run.
6. FD-02: the production administrator password was reported lost, and the application has no reset. The administrator could sign in on 13 December, but the users, departments and audit log pages were not checked on the deployed release.
