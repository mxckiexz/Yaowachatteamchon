# PurchaseFlow: CPE 334 Final Project Delivery

Complete integrated and verified product release. Semester 1/2026, due 13 December 2026.

| Item | Value |
|---|---|
| Team | Yaowachatteamchon |
| Theme | Theme 5: Workflow and Approval System. PurchaseFlow, an equipment purchase approval system |
| Student 1 | Aphisaimai Kulpaibutr, ID 67070501077, GitHub mxckiexz |
| Student 2 | Thanwarat Chanthana, ID 67070501025, GitHub Thanwarat1303 |
| Repository | https://github.com/mxckiexz/Yaowachatteamchon |
| Submitted tag or commit | TO FILL at release. Current state (13 December 2026): no release tag or release commit exists. The release candidate is `staging` at `5b1984e`; release pull request #114 (`staging` into `main`) is open and not merged. |
| Deployed application URL | https://sad61263d-4d7hbszvwq-as.a.run.app |
| Deployed version | TO FILL at release. Current state (13 December 2026): no Sprint 3 revision is deployed. The running revision was built from `b909a19` (1 December). The production database is reachable again (`/api/ready` answered 200 at 08:17 UTC), after it had been unavailable earlier that day. |

## Release status in one paragraph

The Sprint 3 work is on the `staging` branch (release candidate `5b1984e`; `staging` is now at `7010ca2`, which adds only documents) and has not been released to `main`. Release pull request #114 is open: CI passes, but the reviewer has requested changes and has not approved it, and the acceptance of the open items in the release record is not yet written. Merging it deploys to production. The last deployment of `main` (commit `08d4ab4`, 9 December 2026) failed in the migration job, and on 13 December the production database was unavailable (`/api/ready` answered 503). At 08:17 UTC the same day it was reachable again (`/api/ready` 200, `/api/version` still the old revision `b909a19`). The cause: the Cloud SQL instance `sad61263d-pg` was stopped (state `STOPPED`, activation policy `NEVER`; Cloud Run logged `Cloud SQL connection failed`), found on 13 December at about 07:35 UTC and running again from 07:41 UTC; that the failed deployment of 9 December had the same cause is an inference (release record, section 2). The product has therefore not been shown to work on a deployed Sprint 3 version, and no independent UAT has been executed: the handoff for the partner team is prepared and waits for the deployed release. Part D records the details and Part C marks the affected items INCOMPLETE.

## Contents

<!-- CONTENTS -->

## Reading guide

Part C contains the requirement to verification matrix. Complete documents (SRS, feature inventory, System-Level SDS, traceability matrix and all feature contracts) are appendices C1 to C5 in this same PDF; page numbers are in the table above. Test results quoted in this PDF come from the raw output files stored in the repository under `docs/sprints/`; their paths are given next to each result.
