# Part B. Engineering process and team evidence

This part has the three-sprint history, a release and history table, two reviewed Issue to pull request chains from different sprints, the contributions of both students and the AI-use declaration. Pull request, review, Issue and workflow numbers and dates come from the GitHub API of `mxckiexz/Yaowachatteamchon`, read on 13 December 2026 (counts of pull requests, reviews and Issues at about 10:30 UTC, after PR #116 was opened; they were not updated after the release). Times from GitHub are UTC. Items not done are marked PENDING or open.

## B.1 Three-sprint history

Scope and checkpoints are from `docs/sprints/plan.md`. Dates are the dates of the pull requests and merges.

| Sprint | Plan checkpoint | Scope (features) | Work recorded | Release |
|---|---|---|---|---|
| 1 | Deliverable 1 | F-01 to F-05, Q-01 quality checks | 15 November: spec PR #21 (SRS, features, traceability, SDS, contracts) then F-01 to F-05, UI and Q-01 in PR #22 to #28, all into `sprint-1/staging` | Release PR #29 into `main`, merged 15 November 13:18, tag `sprint-1-release` on `1fa292c` |
| Lab 5 (between sprints) | Lab 5 | Docker, CI, deploy scripts | 21 to 22 November: PR #40 to #42, #44 into `staging`; PR #43 and #45 `staging` to `main` | First deployments to Cloud Run on 22 November (B.3) |
| 2 | Deliverable 2, 29 November | F-06 to F-12 | 24 to 28 November: PR #48 to #73 (cancel, search, dashboard, attachments, comments, return for editing, notifications) | Released to `main` with Sprint 3 features in PR #94 on 1 December |
| Lab 6 and Lab 7 | Labs 6 and 7 | Partner UAT of Sprint 1, fixes, reopen of a rejected request | Partner UAT issues #67 to #69 opened 28 November; fix PR #70; Lab 7 PR #91, #93 | PR #70 and #79 on 28 November; PR #94 and #95 on 1 December |
| 3 | Progress at 29 November, complete by 13 December | F-13 to F-20 | 28 November to 13 December: F-13, F-14, F-15, F-17 (PR #75 to #92), F-19 and F-20 (PR #99 to #101), F-18 (PR #103, #104, #106), F-16 (PR #84, #105), DoD fixes (PR #107 to #109); 13 December: F-19 AC-409 (PR #111), F-20 release record and local rehearsal (PR #112), final UAT handoff and dry run (PR #113), React Router 7 upgrade and test fixes (PR #115) | F-13, F-14, F-15 and F-17 were released in PR #94 on 1 December. F-16, F-18, F-19 and F-20 and the rest of Sprint 3 were released to `main` in PR #114 (`staging` into `main`), approved and merged by `Thanwarat1303` on 13 December at 12:03 UTC; release commit `5b16187`, tag `final-release`, deployed the same day. PR #116 to #119 (release record, TEST-430a fix `fa8cf56`) were merged into `staging` afterwards. |

Not merged: PR #85 (first release attempt, closed without merge), PR #110 (closed without merge; its test fixes went into PR #111). Merged on 13 December: PR #111 (`feature/F-19-ac409`, TEST-409 and the TEST-249 fix, 05:34 UTC), #112 (F-20 release record and rehearsal, 06:50), #115 (React Router 7 and test fixes, 09:33) and #113 (UAT handoff, 09:48). Release PR #114 (`staging` into `main`, created 08:18) was merged at 12:03 UTC. PR #116 (release record for the candidate `5b1984e`), #117, #118 (TEST-430a cross-platform fix, `fa8cf56`) and #119 (release record for `5b16187`) are merged into `staging`.

## B.2 Release and history table

Merges into `main` and the runs of the workflow `Deploy demo` (`.github/workflows/deploy.yml`, triggered by a push to `main`). Run ids are GitHub Actions run ids. 

| Date (UTC) | PR into main | Merge commit | Content | Deploy run | Run result |
|---|---|---|---|---|---|
| 15 Nov | #29 | `1fa292c` (tag `sprint-1-release`) | Sprint 1 release | none (no deploy workflow yet) | not applicable |
| 22 Nov | #43 | `c24d177` | Lab 5 Docker, CI, deploy pipeline | 45016949298 (run 1) | failure at step "Authenticate to Google Cloud without a key" |
| 22 Nov | #45 | `06d290a` | Portal deploy script | 45035557856 (run 2) | failure at step "Validate deployment settings" |
| 22 Nov | none (manual runs of `06d290a`) | `06d290a` | Same commit run by hand | 45041790588 (run 3), 45043210610 (run 4) | success, success |
| 28 Nov | #70 | `2922c47` | Fixes of the three Lab 6 partner UAT defects | 46136167387 (run 5) | success |
| 28 Nov | #79 | `3ddcd75` | Lab 6 team report and partner retest (docs) | 46164564769 (run 6) | success |
| 1 Dec | #94 | `f51a15b` | Sprint 2, F-13, F-14, F-15, F-17 and the Lab 7 reopen change | 46588923126 (run 7) | success (revision `sad61263d-00008-kqw`, migration job completed, login step of the smoke test skipped) |
| 1 Dec | #95 | `b909a19` | Lab 7 evidence (docs) | 46655072383 (run 8) | success. This revision served production until the release on 13 December. |
| 9 Dec | #96 | `08d4ab4` | Dependabot bump of `actions/setup-node` | 48310473124 (run 9) | failure at step "Verify image, migrate and deploy" (the migration job `sad61263d-migrate-6jm58`; cause not yet known, reported to the teaching assistant) |
| 13 Dec | #114 | `5b16187` (tag `final-release`) | Release of Sprint 3 (`staging` into `main`) | 49107183022 (run 10) | success (revision `sad61263d-00010-cgz`, migration job `sad61263d-migrate-2d4s6` completed, login step of the smoke test skipped) |

Integration branch history (`staging`): feature and fix branches are merged by pull request after review. On 12 December `main` was merged back into `staging` in PR #107 (merge commit `e4d7c7e`). The whole suite was run on `staging` at `e4d7c7e` and again at `06216db` (Part D); `staging` `5b1984e` has the same application and test code as `06216db`. The release tag `final-release` (annotated) is on the release commit `5b16187`. Release PR #114 had two CHANGES_REQUESTED reviews by `Thanwarat1303` (08:30 and 09:51 UTC on 13 December) and was approved by her at 11:59 UTC and merged at 12:03:23 UTC. The deploy run of the release, 49107183022, passed (12:03:29 to 12:09:06 UTC; revision `sad61263d-00010-cgz`).

CI result of the pull requests used in B.3 and B.4 (workflow `CI & Docker Build`, job `test-and-docker`): #104 head `a4a0a6c` run 48728850775, success; #105 head `5ca607e` run 48950010165, success; #106 head `823feb1` run 48983282177, success; #107 head `1604a2f` run 49010056635, success; #108 head `8c9f145` run 49010281371, success; #111 head `0f1ac89` run 49068969512, success; `staging` `635d0f7` run 49075015617, success (manual run); `staging` `5b1984e` run 49094655744, success. CI does not run the Playwright browser tests.

## B.3 Issue to pull request chain 1 (Sprint 1): Q-01 quality checks

| Step | Record |
|---|---|
| Requirement and contract | `docs/sprints/sprint-1/Q-quality-checks.md` and the test strategy, committed first in the spec PR #21 (merged 15 Nov 09:05, merge commit `eed7c0d`). Requirements NFR-04, NFR-05, NFR-09, NFR-10, NFR-12 (early check), NFR-13. AC-45 to AC-57, TEST-80 to TEST-92. |
| Issue | #20 "Q-01 Security, accessibility, layout, performance and regression checks", opened by `mxckiexz` on 15 Nov 07:57, label `sprint-1`, closed 15 Nov 13:18. |
| Branch | `feature/quality-checks` |
| Pull request | #28, author `mxckiexz`, base `sprint-1/staging`, 25 commits, 129 files changed, created 15 Nov 07:58. Body says "Closes #20", lists what was added and what was not done. |
| Reviewer | `Thanwarat1303` |
| Review 1 | `CHANGES_REQUESTED`, 15 Nov 10:41. Two gaps: (1) `scripts/run-sprint1-results.mjs` found only files matching `[FQ]-\\d+`, so the contract `Q-quality-checks.md` and TEST-80 to TEST-92 were missing from `results.md`; (2) TEST-81 claimed to cover the approve route but `server/tests/q/security.test.ts` imported `approve` and did not use it. |
| Fixes | The script now finds all `F-*.md` and `Q-*.md` contracts and fails when an executed test id is not in a contract. TEST-81 now sends forged server-owned fields on approve and asserts status, requester, total, request number, rejection reason, decision time and history. |
| Review 2 | `APPROVED`, 15 Nov 10:57. The reviewer states: results table has all 79 planned tests, all PASS; server 71, client 14, browser 13 passed, 0 failed, 0 skipped; mutation check shows the approve test fails when forged requester data is accepted. |
| Staging integration | Merged into `sprint-1/staging` on 15 Nov 10:57, merge commit `9ac453e`. |
| Release | Release PR #29 `release/sprint-1` into `main` (created 12:31, merged 13:18, merge commit `1fa292c`, tag `sprint-1-release`). Reviews by `Thanwarat1303` on #29: `CHANGES_REQUESTED` 12:38, `CHANGES_REQUESTED` 13:08, `APPROVED` 13:17. |
| Test evidence | `docs/sprints/sprint-1/results.md` (tested commit `1fa292c`: server 71, client 14, browser 13, 0 failed, 0 skipped). |

## B.4 Issue to pull request chain 2 (Sprint 3): F-18 audit log

| Step | Record |
|---|---|
| Issue | #102 "[Sprint 3] F-18 Audit log", opened by `Thanwarat1303` on 10 Dec 07:49, label `sprint-3`. It is still open (checked 13 December): the F-18 Definition of Done items were finished in PR #108 and the Sprint 3 release to `main` happened later, on 13 December (PR #114). |
| Contract PR | #103 `feature/F-18-audit-log`, author `Thanwarat1303`. Reviews by `mxckiexz`: `CHANGES_REQUESTED` 10 Dec 08:39, `APPROVED` 10 Dec 08:48. Merged into `staging` 10 Dec 08:59. The contract is `docs/sprints/sprint-3/F-18-audit-log.md`, version 1.1 (version 1.1 removed anonymous login events, defined the F-05 and department transaction locks and moved test-suite completion to the Definition of Done). |
| Implementation PR | #104, author `Thanwarat1303`, base `staging`, 4 commits (`8979841`, `27d2c2e`, `5260c1d`, `a4a0a6c`), created 10 Dec 09:40. The PR text lists the remaining work and says F-18 must not be reported complete. |
| Reviewer | `mxckiexz` |
| Review 1 | `CHANGES_REQUESTED`, 10 Dec 09:53, on `27d2c2e`. The reviewer ran the full server suite on a clean database (285 passed) and found: (1) a typed approval comment `PRIVATE typed comment 0812345678` was stored in the audit event; (2) Clear filters did not reload the table; (3) a role change to the same value wrote an event; and gaps: two of the five filters missing, TEST-419 covers only submit, no deadlock test, TEST-421 and TEST-422 do not test the stated criteria. |
| Fix | `5260c1d` "address F-18 audit review findings". |
| Review 2 | `CHANGES_REQUESTED`, 11 Dec 04:26, on `5260c1d`. The three code fixes work (typed text not stored, Clear filters reloads, no event for a no-op). Still blocking: evidence that the new tests can fail. |
| Fix | `a4a0a6c` "cover F-18 audit regressions". |
| Review 3 | `APPROVED`, 11 Dec 07:03, on `a4a0a6c`. The reviewer states: full server suite 287 passed, 0 failed; with the typed comment put back into `requestRoutes.ts` TEST-422 fails and the other six pass; with the no-op guard removed the no-op test fails (`expected 1 to be +0`). One naming fix requested before results are written (a test labelled TEST-424 was not the TEST-424 of the contract). |
| CI | Workflow `CI & Docker Build` run 48728850775 on head `a4a0a6c`: success. |
| Staging integration | Merged into `staging` on 11 Dec 07:19, merge commit `72f94bd`. |
| Follow-up PRs | #106 (delegation audit events; reviews by `mxckiexz`: `CHANGES_REQUESTED` 12 Dec 10:24, `APPROVED` 13:43; merged 12 Dec 15:12) and #108 (F-16 and F-18 Definition of Done: API and browser tests, From-filter fix, UI fixes; reviews by `Thanwarat1303`: `CHANGES_REQUESTED` 18:07, `CHANGES_REQUESTED` 18:25, `APPROVED` 18:39; merged 12 Dec 18:40, merge commit `5e9bf76`). |
| Defect found by the tests | TEST-428 showed that the From filter of `GET /api/admin/audit-log` answered 422 for every valid date. Red output on the unchanged code: `docs/sprints/sprint-3/test-output/tdd/F-18-from-date-red-staging.txt`. Fixed in PR #108. |
| Release to `main` | Released with Sprint 3 in PR #114 on 13 December 2026 (release commit `5b16187`, deployed). |
| Test evidence | `docs/sprints/sprint-3/results.md` sections F-18 and "F-16 and F-18 Definition of Done"; full run at `e4d7c7e` in `docs/sprints/sprint-3/test-output/staging-final/` (the final run is at `06216db`, Part D). |

## B.5 Contract and baseline changes kept

Changes to contracts are recorded in the change log of each contract. Examples that were reviewed in pull requests:

- F-16 (delegation) contract versions 1.0 to 1.3 on 29 November, after two reviews of PR #84; versions 1.4 of F-11 and F-13 were renumbered for it.
- F-11 contract entry 1.3 (Lab 7: a rejected request is reopened by its owner, which is separate from return for editing), entry 1.4 (delegates) and entry 1.5 (release integration INT-02, five visible characters for the return reason).
- F-18 contract 1.1 (see B.4).
- SRS change log (`docs/srs.md`): one version step for each baseline addition, for example BR-21 for F-06, BR-42 for F-14 and BR-45 and BR-46 for F-15.

TDD evidence for rule, defect and change work is in Part D, section D.4.

## B.6 Contributions of both students

**Method.** Counts were taken on 13 December 2026. Pull requests are all pull requests of the repository (open, closed and merged) read from `pulls?state=all`, counted by author login; reviews are read from the reviews of every pull request, excluding a person's reviews of their own pull requests; Issues are read from `issues?state=all` without pull requests. Commits are from `git log HEAD --no-merges` on the branch `docs/final-delivery` at `7266234` (author name, committer date in UTC). The earlier draft counted at `0922b00`. The GitHub account `mxckiexz` is Aphisaimai Kulpaibutr and `Thanwarat1303` is Thanwarat Chanthana. Counts of commits do not measure effort. The author names in git are `Aphisamai`, `Thanwarat` and `Thanwarat1303`, and `Claude` (see B.7).

| Measure | Aphisaimai (`mxckiexz`) | Thanwarat (`Thanwarat1303`) |
|---|---|---|
| Pull requests opened (all states) | 50 (39 merged, 2 open at that time: #114 and #116, both merged since; 9 closed without merge) | 21 (21 merged) |
| Pull requests reviewed (distinct, excluding own) | 21 | 40 |
| Review events | 52 changes requested, 18 approved, 9 comments | 30 changes requested, 39 approved, 1 comment |
| Issues opened | 29 | 12 |
| Non-merge commits on the branch | 114 | 113 |
| Non-merge commits with author `Claude` | 19 (made by Claude Code sessions operated by Aphisaimai) | 0 |

The three Lab 6 Issues (#67 to #69) were opened by the partner team account `Khanatip112`, so they are not counted for either student. Pull request #96 was opened by Dependabot (one Dependabot commit is on the branch and is not counted in the table). The count of Aphisaimai rose from 99 in the earlier count to 114, mainly through the F-19, F-20 and release-readiness work of 13 December (PR #111 to #115) and the commits of this report.

Non-merge commits by committer date and author (same method):

| Period | Aphisaimai | Thanwarat | Claude |
|---|---|---|---|
| 1 to 15 Nov (Sprint 1) | 30 | 1 | 0 |
| 16 to 23 Nov (Lab 5) | 15 | 0 | 0 |
| 24 to 28 Nov (Sprint 2) | 19 | 60 | 0 |
| 29 Nov to 13 Dec (Sprint 3) | 50 | 52 | 19 |

Work by pull request author (PR numbers):

| Area | Aphisaimai | Thanwarat |
|---|---|---|
| Sprint 1 | Spec PR #21, F-01 to F-05 (#22 to #26), UI (#27), Q-01 (#28), release #29 and #30. Reviewed by Thanwarat. | Reviewed #21 to #30. |
| Lab 5 | Docker, CI, deploy pipeline (#40 to #45) | Reviewed #40 to #45 |
| Sprint 2 | F-09 (#58, #62), F-10 (#60, #63), F-12 (#72, #73) | F-06 (#48, #49), F-07 (#50, #51), F-08 (#56, #61), F-11 (#65, #66), Lab 6 handoff (#52) |
| Lab 6 and Lab 7 | Fix of three UAT defects (#70), partner retest record (#79), reopen change (#93), release #94 and #95, Lab 7 evidence | Lab 7 contract (#91) |
| Sprint 3 | F-14 (#82, #86), F-16 contract (#84), F-17 (#77, #80), merge of `main` into `staging` (#107), F-16 and F-18 Definition of Done (#108, #109), TEST-249 fix and F-19 AC-409 (#110, #111), F-20 release record and rehearsal (#112), final UAT handoff and dry run (#113), release PR (#114, merged), React Router 7 upgrade and test fixes (#115), release record for the candidate (#116), #117, TEST-430a fix (#118), release record for `5b16187` (#119) | F-13 (#75, #78), F-15 (#87, #92), F-19 (#99, #100), F-20 (#101), F-18 (#103, #104, #106), F-16 (#105). Review of release PR #114 (two CHANGES_REQUESTED reviews on 13 December, then approval at 11:59 UTC and merge by the same account) |
| Reviews of the other student's work | 21 pull requests, including the F-16 review on #105 and the F-18 review on #104 | 40 pull requests, including Sprint 1 #21 to #28, release #29 and #94, #107, #108 and, on 13 December, #111 to #115 |

Both students contributed to planning and testing. The Lab 6 partner UAT of Sprint 1 and the retest were coordinated through the shared UAT folder (`docs/labs/lab-06/`). The Sprint 1 contribution text is in `docs/sprints/sprint-1/contributions-and-ai-use.md`.

## B.7 AI-use declaration

- Tool: Claude Code (Anthropic) was used throughout the project. Claude in Chrome (a browser extension) was used to click through the deployed service and take the screenshots of Lab 7 (`docs/labs/lab-07/deploy/README.md`).
- Uses recorded in the repository: turning the proposal into the SRS, SDS and feature contracts (Sprint 1), writing tests and implementation of features, the React screens, browser tests and quality checks, running the suites and building result tables and PDFs.
- Commits whose author name is `Claude` (`noreply@anthropic.com`) were made by Claude Code sessions operated by Aphisaimai. On the branch there are 19, all dated 12 December 2026 (the F-16 and F-18 Definition of Done work, PR #108 and #109). Across all refs present in the clone used for this PDF on 13 December there are 20 (the earlier draft said 22; the set of refs in the clone differs). One commit (`ce99e7b`) also carries a `Co-Authored-By` trailer for Claude.
- This PDF: the text of Parts A, B, D and E and the screenshots in Part A were drafted and generated with Claude Code. The students are expected to check and confirm this line (PENDING confirmation by the students).
- Responsibility: the students set the requirements and decisions, read and checked the generated code, documents and tests, ran the suites, and requested and verified fixes in reviews. Results in this PDF come from commands and raw files in the repository, not from a statement by the assistant.

**Reflection (written by the students).** TO FILL by the students. Suggested content: what the assistant did well and badly in this project, one case where its output was wrong and how the team found it, and what the students did differently because of it. This paragraph must be written by the students, not by the assistant.
