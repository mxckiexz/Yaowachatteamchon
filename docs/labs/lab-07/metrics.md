# Lab 7 Part C: engineering metrics

Repository `mxckiexz/Yaowachatteamchon` only. Observation window: 28 November 2026 00:00 to 1 December 2026 19:30,
Thailand time. The snapshot of the data was taken on 1 December 2026 after the end of the window, from the GitHub
Issues, Pull Requests and Actions data and from the run logs.

## Summary

| ID | Metric and definition | Value | Source |
|---|---|---|---|
| M1 | Completed Issues: Issues closed in the window with their work delivered. An Issue closed as a duplicate without work is not counted | 4 | table M1 |
| M2 | Merged Pull Requests: all Pull Requests merged in the window, by target branch; also how many had no approval from the other student | 19 (16 into `staging`, 3 into `main`); 1 without approval | table M2 |
| M3 | Automated tests of the deployed application code: passed, failed and skipped | server 291 / 0 / 0, client 20 / 0 / 0, browser 74 / 0 / 0 | table M3 |
| M4 | UAT defect status at the end of the window. Resolved means: fix merged and deployed, Issue closed and the retest by the partner team recorded | 3 opened, 3 resolved, 0 open (Sprint 1 UAT only) | table M4 |
| M5 | CI run outcomes: finished runs of the workflow `CI & Docker Build` created in the window, on all branches; `Deploy demo` listed apart | CI 69: 62 success, 1 failed, 6 cancelled. Deploy 3: 3 success | table M5 |

## M1 Completed Issues

| Issue | Title | Closed (+07:00) | Counted |
|---|---|---|---|
| #64 | [Sprint 2] F-11: Return for editing | 28 Nov 17:14 | yes |
| #67 | [UAT Defect / DEF-01] Request detail heading overflows horizontally at 375 px mobile viewp | 28 Nov 17:38 | yes |
| #68 | [UAT Defect / DEF-02] Zero-width characters (\u200B) bypass required text and 5-character  | 28 Nov 17:38 | yes |
| #69 | [UAT Defect / DEF-03] User promoted to ADMIN can still edit and submit pre-existing DRAFT  | 28 Nov 17:39 | yes |
| #90 | [Lab 7] Allow rejected purchase requests to be corrected and resubmitted | 29 Nov 17:20 | no: same change as #89, closed by its author 7 minutes after it was opened, no linked Pull Request |

Open at the snapshot: 9 (#53, #59, #71, #74, #76, #81, #83, #88, #89). The work of #59, #71, #76 and #81 was merged into `staging` with an
approval, but the Issues stay open, because GitHub closes an Issue by itself only when the change reaches `main`
with a closing keyword. The metric therefore counts fewer Issues than the work that was delivered.

## M2 Merged Pull Requests

| PR | Target | Merged (+07:00) | Author | Approval from the other student |
|---|---|---|---|---|
| #63 | staging | 28 Nov 00:14 | mxckiexz | Thanwarat1303 |
| #65 | staging | 28 Nov 00:51 | Thanwarat1303 | mxckiexz |
| #66 | staging | 28 Nov 15:29 | Thanwarat1303 | mxckiexz |
| #72 | staging | 28 Nov 16:09 | mxckiexz | Thanwarat1303 |
| #70 | main | 28 Nov 17:38 | mxckiexz | Thanwarat1303 |
| #73 | staging | 28 Nov 18:01 | mxckiexz | Thanwarat1303 |
| #75 | staging | 28 Nov 20:54 | Thanwarat1303 | mxckiexz |
| #79 | main | 28 Nov 23:19 | mxckiexz | Thanwarat1303 |
| #77 | staging | 29 Nov 01:15 | mxckiexz | Thanwarat1303 |
| #78 | staging | 29 Nov 12:56 | Thanwarat1303 | mxckiexz |
| #82 | staging | 29 Nov 13:44 | mxckiexz | Thanwarat1303 |
| #80 | staging | 29 Nov 14:16 | mxckiexz | Thanwarat1303 |
| #86 | staging | 29 Nov 15:04 | mxckiexz | Thanwarat1303 |
| #87 | staging | 29 Nov 17:24 | Thanwarat1303 | mxckiexz |
| #91 | staging | 29 Nov 22:46 | Thanwarat1303 | mxckiexz |
| #92 | staging | 29 Nov 23:13 | Thanwarat1303 | **none** |
| #84 | staging | 29 Nov 23:36 | mxckiexz | Thanwarat1303 |
| #93 | staging | 01 Dec 12:19 | mxckiexz | Thanwarat1303 |
| #94 | main | 01 Dec 13:14 | mxckiexz | Thanwarat1303 |

## M3 Automated tests of the deployed application code

| Suite | Command | Version and run | Passed | Failed | Skipped |
|---|---|---|---|---|---|
| Server | `npm test` (Vitest) | CI job of deploy run 46588923126 on `main` `f51a15b`, 1 December 13:17 | 291 (33 files) | 0 | 0 |
| Client | `npm test` (Vitest) | same run | 20 (5 files) | 0 | 0 |
| Browser | `npx playwright test` | local run at `67fdfca`, 1 December; CI does not run Playwright | 74 | 0 | 0 |

`67fdfca` and `main` `f51a15b` differ only in files under `docs/`, so the three suites ran on the same application
code. Run summary lines of the CI job: `Test Files 33 passed (33)`, `Tests 291 passed (291)`, `Test Files 5 passed
(5)`, `Tests 20 passed (20)`. Raw local output: `../../sprints/release/test-output/with-lab7/`.

## M4 UAT defect status

| Issue | Defect | Opened by the partner team (+07:00) | Closed | Retest |
|---|---|---|---|---|
| #67 | Request detail heading overflows horizontally at 375 px mobile viewport | 28 Nov 01:18 | 28 Nov 17:38 | passed, `../lab-06/regression/README.md` |
| #68 | Zero-width characters (\u200B) bypass required text and 5-character rejection reason rules | 28 Nov 01:20 | 28 Nov 17:38 | passed, `../lab-06/regression/README.md` |
| #69 | User promoted to ADMIN can still edit and submit pre-existing DRAFT requests | 28 Nov 01:21 | 28 Nov 17:39 | passed, `../lab-06/regression/README.md` |

Fix: Pull Request #70, deployed as `2922c47`. No user acceptance test of Sprint 2, Sprint 3 or the Lab 7 change by
a partner team has been done. The checks of Lab 7 on the deployed service were made by the team and are not a UAT.

## M5 CI run outcomes

| Run | Branch | Commit | Created (+07:00) | Outcome |
|---|---|---|---|---|
| 46119672665 | feature/F-11-return-implementation | `62ca5fc` | 28 Nov 14:06 | cancelled |
| 46128471890 | docs/F-12-notifications-contract | `13f9287` | 28 Nov 16:01 | cancelled |
| 46139862145 | docs/F-13-multi-step-approval | `005969e` | 28 Nov 18:26 | cancelled |
| 46179396436 | feature/F-13-multi-step-approval | `a28c75b` | 29 Nov 02:06 | cancelled |
| 46255098176 | feature/F-15-departments | `d949ae8` | 29 Nov 18:00 | failure |
| 46259997833 | feature/F-15-departments | `7235590` | 29 Nov 19:00 | cancelled |
| 46282283308 | feature/F-15-departments | `a0edfca` | 29 Nov 23:08 | cancelled |
| 46136167387 (Deploy demo) | main | `2922c47` | 28 Nov 17:39 | success |
| 46164564769 (Deploy demo) | main | `3ddcd75` | 28 Nov 23:19 | success |
| 46588923126 (Deploy demo) | main | `f51a15b` | 01 Dec 13:14 | success |

The 62 successful CI runs: 46119822712, 46121871191, 46122371702, 46122667861, 46123628085, 46123771823, 46124106010, 46124507858, 46125283487, 46125401135, 46128660742, 46137433212, 46138958096, 46139890282, 46141675059, 46143283445, 46148775772, 46152887753, 46153989009, 46156690951, 46157004881, 46160758441, 46163383904, 46163435007, 46163637654, 46166048889, 46171220134, 46172594229, 46177899419, 46179445908, 46180510266, 46227839262, 46229636100, 46231669870, 46231727467, 46232002485, 46234578803, 46236037458, 46236049339, 46240028106, 46240295260, 46241686431, 46242208753, 46248184536, 46249453315, 46251364751, 46252503912, 46260085792, 46262290460, 46264014834, 46269690078, 46278970947, 46279471570, 46279808488, 46282568983, 46283139713, 46283718069, 46284658376, 46290486349, 46581460844, 46583359366, 46588430822.

Left out: 1 run of the dependency update workflow of GitHub, which does not test the product. A cancelled
run is not counted as a failure or a success.

## Interpretation and action

Delivery looks healthy: 291 server, 20 client and 74 browser tests pass, and 62 of 69 CI runs succeeded. Two gaps matter. The browser tests, which check the reopen screen, ran on one computer only, because CI does not run Playwright. One of 19 merged Pull Requests (#92, into staging, which has no review rule) had no approval from the other student, and its feature is still incomplete. Action: before the next merge into staging, require one approval and the CI check there, and add a Playwright job to CI. Owner: both students.
