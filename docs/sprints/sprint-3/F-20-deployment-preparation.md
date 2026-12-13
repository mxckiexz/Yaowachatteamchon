# Feature contract F-20: Deployment preparation and release verification

Version 1.0. This contract completes the deployment and final-release evidence for PurchaseFlow. The Docker image, CI workflow, Cloud Run scripts and smoke-test implementation originate from Lab 5; this work verifies them for the agreed Sprint 3 release and records the result. It does not add application features or change business rules.

Linked requirements: NFR-11 and R-04. Depends on the reviewed implementation in `staging`, the release pull request into `main`, the configured course deployment environment and the partner team's UAT availability.

## Scope and safety

- The release is built from the reviewed commit that is merged into `main`.
- CI must pass before deployment. The production image is tagged with the full commit SHA.
- The migration job applies additive migrations and runs the production-safe seed. Secrets remain in the deployment environment and are never committed or printed.
- The deployed service is checked through `/api/health`, `/api/ready`, `/api/version` and the protected authentication boundary.
- The deployed commit, Cloud Run revision, smoke output and partner UAT result are recorded. The final PDF and video use the same release commit.
- Rollback is fix-forward unless the release decision explicitly records a reviewed rollback image; database migrations are never rolled back.

## Acceptance criteria and tests

| ID | Acceptance criterion | Test/evidence |
|---|---|---|
| AC-410 | CI passes on the release commit, including server/client tests, type checks, builds, deployment-script checks and the production Docker build. | TEST-410 / CI run and stored raw output |
| AC-411 | A clean production image builds from the release commit and starts the API on its configured port without application secrets in the image. | TEST-411 / Docker build and local container health check |
| AC-412 | All migrations apply successfully to the deployment database, and the production-safe seed creates only missing demo accounts without overwriting existing data. | TEST-412 / migration job log and before/after seed check |
| AC-413 | The deployed service returns success from `/api/health` and `/api/ready`; readiness proves the database is reachable. | TEST-413 / smoke-test output |
| AC-414 | `/api/version` reports the full commit SHA intended for release, and the recorded Cloud Run revision serves that image. | TEST-414 / API response, revision and deployment summary |
| AC-415 | Anonymous access to protected routes is rejected, while the approved smoke account can sign in and read its own identity when optional smoke credentials are configured. | TEST-415 / smoke-test output; no password is stored in the repository |
| AC-416 | The deployed service passes the agreed post-deploy smoke flow and the partner team's UAT cases; the result is recorded as accepted, limited or not ready with the tested revision. | TEST-416 / UAT screenshots, checklist and decision |
| AC-417 | The release record names the commit, revision, migration result, smoke result, UAT result, known limitations and fix-forward/rollback decision. | TEST-417 / release record and final evidence directory |
| AC-418 | The final PDF and video identify the same tested release commit and do not expose passwords, hashes, tokens or connection strings. | TEST-418 / final artifact review |

## Definition of Done

- This contract is reviewed before final release evidence is reported as complete.
- AC-410 to AC-415 have unchanged raw output stored under `docs/sprints/sprint-3/test-output/` or the deployment evidence directory.
- AC-416 and AC-417 include the public URL, deployed revision and `/api/version` response, with any unavailable account or UAT limitation stated honestly.
- AC-418 is checked against the submitted PDF/video and the repository for secrets.
- If deployment or UAT is unavailable, the corresponding criterion remains `pending` or `not ready`; it is not marked passed from a local Docker run.
- The current local evidence covers only the AC-411 image build, not starting the container or calling its health endpoints. Thanwarat owns the partner-UAT request for 10–11 December 2026; the result must be recorded before the final PDF/video submission on 13 December 2026.
