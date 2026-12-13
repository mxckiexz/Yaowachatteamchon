# PurchaseFlow: CPE 334 Final Project Delivery

Complete integrated and verified product release. Semester 1/2026, due 13 December 2026.

| Item | Value |
|---|---|
| Team | Yaowachatteamchon |
| Theme | Theme 5: Workflow and Approval System. PurchaseFlow, an equipment purchase approval system |
| Student 1 | Aphisaimai Kulpaibutr, ID 67070501077, GitHub mxckiexz |
| Student 2 | Thanwarat Chanthana, ID 67070501025, GitHub Thanwarat1303 |
| Repository | https://github.com/mxckiexz/Yaowachatteamchon |
| Submitted tag or commit | Release commit `5b161870a996739c250c68193eb0954290d2f6a3` (short `5b16187`) on `main`, annotated tag `final-release`. Release pull request #114 (`staging` into `main`) was approved and merged by Thanwarat1303 on 13 December 2026 at 12:03 UTC. The tree of the release commit is identical to `staging` `40df471`, and its application code is the same as the release candidate `5b1984e`. |
| Deployed application URL | https://sad61263d-4d7hbszvwq-as.a.run.app |
| Deployed version | Cloud Run revision `sad61263d-00010-cgz` serves 100 percent of traffic. `/api/version` returned the release commit `5b161870a996739c250c68193eb0954290d2f6a3` at 12:09 UTC on 13 December 2026. The deployment (workflow run 49107183022) and the migration job passed. |

## Release status

Release pull request #114 (`staging` into `main`) was approved by Thanwarat1303 at 11:59 UTC and merged by Thanwarat1303 at 12:03:23 UTC on 13 December 2026. The release commit on `main` is `5b161870a996739c250c68193eb0954290d2f6a3` (short `5b16187`); its tree is identical to `staging` `40df471` and its application code is the same as the release candidate `5b1984e`. The commit has the annotated tag `final-release`. The deploy workflow (run 49107183022, 12:03:29 to 12:09:06 UTC) passed; the migration job execution `sad61263d-migrate-2d4s6` succeeded; revision `sad61263d-00010-cgz` serves 100 percent of traffic; the smoke test passed (the sign-in step was skipped because no smoke account is configured); `/api/version` returned the release commit at 12:09 UTC. CI (job `test-and-docker`) passed on the release commit in that run. Later pull requests #116, #117, #118 (the TEST-430a cross-platform fix, `fa8cf56`) and #119 (the release record for `5b16187`) are merged into `staging`.

Before the release, production had been down: the last deployment of `main` (commit `08d4ab4`, 9 December 2026) failed in the migration job, and on 13 December `/api/ready` answered 503 on the old revision built from `b909a19`. The cause found was that the Cloud SQL instance `sad61263d-pg` was stopped (state `STOPPED`, activation policy `NEVER`; Cloud Run logged `Cloud SQL connection failed`), seen on 13 December at about 07:35 UTC and running again from 07:41 UTC; that the failed deployment of 9 December had the same cause is an inference (release record, section 2).

Partner UAT on the deployed release: the team SerWongSerWay (PastelPulse), testers Khanatip Nokkhunthot and Chetsada Kiatkamonwong, ran UAT-01, UAT-02, UAT-03 and UAT-06 of the Thai handoff on 13 December 2026, 19:33 to 20:25 (+07:00), after checking `/api/ready` and `/api/version` `5b16187`. Result: 32 of 32 steps PASS, 0 defects, verdict Accept, limited scope. UAT-04, UAT-05 and UAT-07 to UAT-12, other browsers, mobile sizes and load were not run (Part D, D.3).

What is still open: the release acceptance rule (both team members accept the open items in writing before the release) was not met. Aphisaimai accepted before the merge; Thanwarat approved and merged without a written acceptance, and her post-release acknowledgement is TO FILL. The product team has not run signed-in automated checks on production (the partner team did sign in with all 5 demo accounts in a browser). The administrator users, departments and audit log pages were not checked on production (the partner used All requests and approval chains). The full browser suite was not run on the `main` commit; it passed 91 of 91 at `fa8cf56` on macOS and on Linux. The video link is still to be added (Part E). Part D records the details and Part C marks the affected items.

## Contents

<!-- CONTENTS -->

## Reading guide

Part C contains the requirement to verification matrix. Complete documents (SRS, feature inventory, System-Level SDS, traceability matrix and all feature contracts) are appendices C1 to C5 in this same PDF; page numbers are in the table above. Test results quoted in this PDF come from the raw output files stored in the repository under `docs/sprints/`; their paths are given next to each result.
