# Lab 7 Part D: release readiness

Scope of this statement: the maintained Sprint 1 functionality, including the Lab 7 change (reopen a rejected
request), in the deployed release. It is not a statement that the three-sprint product is complete. State on
1 December 2026.

## Verdict: NOT READY

The changed behaviour and the preserved access rules that were checked work on the deployed service, and the
automated suites pass on the deployed application code. The verdict is NOT READY because the administrator
account cannot be used by the member who ran the checks: its password is not available. The administrator
functions of Sprint 1 (F-05: list, activate, deactivate and change the role of users) and the read-only rule for
the administrator (BR-18) were therefore neither operated nor checked on the deployed service.

Action to reach READY: recover the password through the course portal or the instructor, then check F-05, that
the administrator cannot reopen or edit a request, and record the results. Owner: the team.

## Checklist

| Item | State | Evidence or reason |
|---|---|---|
| Deployed version | `main` `f51a15be42a90b651900e848bac151246ff614c5`, Cloud Run revision `sad61263d-00008-kqw` | deploy run 46588923126; `/api/version` |
| Defects of the maintained scope | Sprint 1 UAT: DEF-01 Minor, DEF-02 Major, DEF-03 Major, all fixed, deployed and retested. Release integration: INT-01 and INT-02 fixed and released (no severity was recorded). No open defect is recorded for this scope | Issues #67 to #69; `../lab-06/regression/README.md`; `../../sprints/release/release-sprint-2-sprint-3.md` |
| Automated tests | Server 291, client 20, browser 74 passed; 0 failed, 0 skipped. CI does not run the browser tests | Part C, M3 |
| Selected user tests on the deployed service | PROD-01 to PROD-13 passed (manual, synthetic data, made by the team) | `deploy/README.md` |
| User tests not done | Administrator paths (blocked, password not available); no user acceptance test of the Lab 7 change by a partner team | this document |
| Configuration and secrets | The database address and the two seed passwords come from Secret Manager; no secret was found in the committed evidence by the scans run before each commit. The administrator password is not available to the member who ran the checks | `../lab-05/deployment.md` |
| Documentation and run instructions | Setup and test commands are in `README.md`; the Lab 7 contract, results and evidence are in `docs/labs/` | repository |
| Deployment and smoke test | Migration job completed; smoke test passed; its login step was skipped because no smoke account is configured | deploy run 46588923126 |
| Rollback | Not safe after the first reopen: the old code cannot read the `REOPENED` history value. Decision: fix forward | release record |
| Instructor or TA approval before implementation | Not found. A condition of the worksheet, not a property of the software | `results.md` |

## Technical debt

Debt is work put off that creates a later cost or risk. Known wrong behaviour belongs in the defect list; none is
recorded for this scope. The known limitations of Sprint 1 (LIM-01 to LIM-08) are in `../../qa-defect-log.md`.

| Item | Impact | Priority | Disposition |
|---|---|---|---|
| CI does not run the Playwright tests | A change that breaks a screen can be merged and deployed with a green CI run | High | Add a Playwright job to CI |
| `staging` has no rule that requires a review or a CI run | Pull Request #92 was merged without an approval | High | Add the same rule that `main` has |
| `main` has not been merged back into `staging`, so `staging` lacks the Lab 6 and integration fixes | The next feature is built and tested without them, and they can be lost in a later merge | High | Merge `main` into `staging` before more feature work |
| The application has no way to change or reset a password | A lost password locks an account, as seen with the administrator | High | Recover the account now; decide whether to add a reset function |
| The old code fails on history values that it does not know | A rollback after use breaks the detail and history of some requests | Medium | Fix forward; plan new enum values so that the previous version can read them |
| The login step of the deployment smoke test is not configured | A broken sign-in would not fail the deployment | Medium | Configure a requester smoke account as a secret |
