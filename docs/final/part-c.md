# Part C. Final requirements and verification traceability

**Figures and statements not verified by the author of this part.** Read these before relying on the tables.

- The recovery of production on 13 December 2026 at 08:17 UTC (`/api/health` 200, `/api/ready` 200 connected, `/api/version` the old revision `b909a19`, before the release) is stored in `docs/sprints/sprint-3/test-output/f20/production-recovered-before-release.txt`. The earlier state that day (`/api/ready` 503 not_ready) and the failed deployment of `08d4ab4` (migration job `sad61263d-migrate-6jm58`) were reported by the team and are recorded as text in `docs/sprints/sprint-3/F-20-release-record.md`, section 2; there is no raw output of the 503 itself. Cause: the Cloud SQL instance `sad61263d-pg` was stopped (state `STOPPED`, activation policy `NEVER`; Cloud Run logged `Cloud SQL connection failed`), found on 13 December at about 07:35 UTC and running again from 07:41 UTC; that the failed deployment of 9 December had the same cause is an inference (release record, section 2).
- The release commit is `5b16187` on `main` (tag `final-release`, deployed 13 December 2026). The whole-suite run of this part was not made on it: the commit column names `06216db`, the commit on which the final whole-suite run was made. `staging` `5b1984e`, the release candidate, has the same application and test code as `06216db` (checked with `git diff 06216db 5b1984e -- server client e2e prisma Dockerfile .github deploy`, empty), and the release commit has the same application code as `5b1984e`. The browser suite passed 91 of 91 at `fa8cf56` (TEST-430a fix, test file only) on macOS and on Linux; it was not run on the `main` commit.
- The server output of the final run lists one line per test file with its test count, not one line per test. A server test is shown as passing in the final run when its file passed with no failure in that list. Browser tests are listed one by one in the final Playwright output.
- Sprint 1 results (`docs/sprints/sprint-1/results.md`) were recorded at `1fa292c`; Sprint 2 and Sprint 3 results at the commits named in each row. Only the final run is at one single commit.
- Pull request review records (who reviewed what) are not checked here; they belong to Part B.
- Some repository documents still carry older wording (for example `docs/sprints/sprint-3/results.md` says F-14 is "not reviewed or merged yet", and the SDS says F-16 is planned). Where this part and an older sentence differ, this part follows the merged code and the stored test output.

## C.1 Scope and how to read this part

The product is PurchaseFlow, theme 5. The final verified code is `staging`: the full suite was run at commit `06216db`, and the release candidate `5b1984e` has the same application and test code. The release commit `5b16187` on `main` has the same application code and is deployed (see the front page). Results are recorded as follows.

| Result | Meaning in this PDF |
|---|---|
| PASS | Every mapped test passed when its feature was built, the same test files passed again in the final run at `06216db`, and no mapped acceptance criterion has a documented open item. The raw output file exists in the repository. |
| FAIL | A check was run against the criterion and it did not hold. |
| SKIPPED | The check exists but was not run. |
| INCOMPLETE | Every test that was run passed, but the evidence for at least one mapped acceptance criterion or Definition of Done item is missing or open, as the repository documents say. The reasons are listed in section C.8. |

Final run at `06216db` on a new empty PostgreSQL 16 database, migrations applied and seeded, after the React Router 7 upgrade (raw files in `docs/sprints/sprint-3/test-output/f20/release-readiness/`):

| Suite | Result |
|---|---|
| Server (`npm --prefix server test` and type check) | 37 files, 327 passed, 0 failed, 0 skipped; type check passed |
| Client (`npm --prefix client test` and build) | 5 files, 20 passed, 0 failed; build passed |
| Browser (`npx playwright test`) | 91 passed, 0 failed (includes TEST-409) |

The earlier full run at `e4d7c7e` (`docs/sprints/sprint-3/test-output/staging-final/`) had 90 browser tests passed; the 91st is TEST-409, which first passed at `8c88b31` (`docs/sprints/sprint-3/test-output/browser-full-f19-ac409.txt`). Continuous integration does not run the browser suite, so the browser results come from local runs. CI on `staging` runs the server and client tests, the deployment-script checks and the production image build (D.1).

## C.2 Final software requirements specification (summary)

Full text: Appendix C1 (`docs/srs.md`, version 3.3).

**Problem.** An organisation buys equipment through messages and paper forms. Nobody can tell which step a request is in, who is responsible, whether data was changed, or why a request was refused. PurchaseFlow records a purchase request, sends it for review, and lets an approver approve or reject it with a recorded reason. Roles control who may do what, and every status change is written to a history. All data is synthetic.

**Actors.** REQUESTER (creates, edits, submits, cancels own requests), APPROVER (reviews, approves, rejects, returns; may also raise own requests), ADMIN (manages users, departments, approval steps, reads all requests and the audit log; cannot create or decide requests).

**Status lifecycle.** DRAFT, SUBMITTED, APPROVED, REJECTED, CANCELLED. SUBMITTED can go to APPROVED, REJECTED, CANCELLED or back to DRAFT (return for editing). The owner can reopen a REJECTED request as DRAFT (Lab 7).

**Exclusions.** E-mail or LINE notification, payment, digital signature, several request types, self-registration, password recovery, warehouse and stock management.

### Functional requirements

| ID | Requirement | Sprint |
|---|---|---|
| FR-01 | A requester can create a purchase request. It is stored as a DRAFT with a request number. | 1 |
| FR-02 | The owner can edit a request while it is a DRAFT. | 1 |
| FR-03 | The owner can submit a request when its data is complete. | 1 |
| FR-04 | A user can see their own requests. | 1 |
| FR-05 | The owner can cancel a request before it is approved. | 2 |
| FR-06 | An approver can see submitted requests. | 1 |
| FR-07 | An approver can approve a submitted request. | 1 |
| FR-08 | An approver can reject a submitted request. | 1 |
| FR-09 | The system stores the reason when a request is rejected. | 1 |
| FR-10 | The system shows the latest status of a request. | 1 |
| FR-11 | The system records an approval history. | 1 |
| FR-12 | A requester cannot see other users' requests. | 1 |
| FR-13 | A requester cannot approve a request. | 1 |
| FR-14 | An approver cannot change the original data of a requester. | 1 |
| FR-15 | An administrator manages users: list, activate or deactivate, set the role. | 1 |
| FR-16 | A user can log in with e-mail and password, log out, and read their own identity (name, e-mail, role). | 1 |
| FR-17 | Users can search and filter requests (by status, text, category). | 2 |
| FR-18 | A dashboard shows counts of requests by status for the user's role. | 2 |
| FR-19 | A request can carry attachments. | 2 |
| FR-20 | Users can write comments on a request. | 2 |
| FR-21 | An approver can send a request back to the requester for editing. | 2 |
| FR-22 | Users receive in-app notifications about their requests. | 2 |
| FR-23 | A request can need several approval steps. | 3 |
| FR-24 | The approval route depends on the total amount. | 3 |
| FR-25 | Users belong to departments. | 3 |
| FR-26 | An approver can delegate approval to another approver. | 3 |
| FR-27 | Users can see reports and export them. | 3 |
| FR-28 | The system keeps an audit log of important actions. | 3 |
| FR-29 | The owner can reopen a rejected purchase request as a draft, correct it and resubmit it while preserving the rejection history. | 7 |

### Business rules

Long rules are shortened to their first sentence here; the full text is in Appendix C1.

| ID | Rule | Sprint |
|---|---|---|
| BR-01 | Item name must not be empty (after trimming, at most 100 characters). | 1 |
| BR-02 | Description must not be empty (at most 1000 characters). | 1 |
| BR-03 | Quantity must be a whole number from 1 to 1000. | 1 |
| BR-04 | Estimated unit price must be more than 0, at most 1,000,000 baht, with at most two decimals. | 1 |
| BR-05 | Total amount is calculated by the server as quantity times unit price. A total sent by the client is ignored. | 1 |
| BR-06 | A request can be saved as a draft with the reason and the category still empty. To submit it, all data must be complete: item name, description, quantity, unit price, reason and category. | 1 |
| BR-07 | A requester must not approve or reject their own request. | 1 |
| BR-08 | Only a SUBMITTED request can be approved or rejected. | 1 |
| BR-09 | A rejection must have a rejection reason of at least 5 characters. | 1 |
| BR-10 | Only a DRAFT can be edited. A request that is SUBMITTED, APPROVED or CANCELLED cannot be edited; a REJECTED request must first be reopened by its owner under Lab 7, which changes it to DRAFT. | 1, 7 |
| BR-11 | Every status change creates a new history entry (actor, from status, to status, comment, time). History is never edited or deleted. | 1 |
| BR-12 | A user sees only the data they may access. (full text in Appendix C1) | 1 |
| BR-13 | A deactivated user cannot log in, and an existing session of that user stops working immediately. | 1 |
| BR-14 | Request numbers are unique. | 1 |
| BR-15 | The category must be one of: EQUIPMENT, SOFTWARE, FURNITURE, STATIONERY, OTHER. | 1 |
| BR-16 | An administrator cannot change their own account (activation or role), so that the system is never left without an administrator by accident. | 1 |
| BR-17 | Two simultaneous decisions on the same request produce exactly one decision. | 1 |
| BR-18 | Only the owner can edit or submit a request. The administrator and approvers cannot. | 1 |
| BR-19 | A request that needs several steps must be approved by different approvers at each step, none of whom is the requester. | 3 |
| BR-20 | The approval route depends on the total amount; the thresholds are decided in the Sprint 3 contract. | 3 |
| BR-21 | Only the request owner can cancel a DRAFT or SUBMITTED request; APPROVED, REJECTED and CANCELLED requests cannot be cancelled. | 2 |
| BR-22 | An attachment is a PDF, PNG or JPEG file of 1 to 5,242,880 bytes (5 MB) whose extension and content agree. A request has at most 5 attachments. | 2 |
| BR-23 | Only the request owner can add or remove an attachment, and only while the request is a DRAFT. Reading attachments follows BR-12. | 2 |
| BR-24 | A requester or an approver who may see a request (BR-12) can add a comment to it in any status. The administrator reads comments only. A comment is 1 to 1000 characters after trimming. | 2 |
| BR-25 | A comment cannot be edited or deleted. Adding a comment does not change the request status or its history. | 2 |
| BR-26 | For an unconfigured request, only an approver who is not the requester may return a SUBMITTED request to DRAFT; (full text in Appendix C1) | 2 |
| BR-27 | For an unconfigured request, submit notifies every active approver except the requester. (full text in Appendix C1) | 2 |
| BR-28 | A user reads and marks only their own notifications, and only those of requests they may see (BR-12). | 2 |
| BR-29 | An administrator configures 1 to 5 distinct active approvers, none the requester, on a draft; (full text in Appendix C1) | 3, 7 |
| BR-40 | A report and its export contain exactly the requests the caller may see (BR-12) that match the filters. No parameter widens this set. | 3 |
| BR-41 | Text typed by a user that is written into an export file must not be run as a formula when the file is opened in a spreadsheet program. | 3 |
| BR-42 | The total of a request at submit decides its route: up to 10,000.00 baht no approval step is needed; (full text in Appendix C1) | 3 |
| BR-43 | An approver may delegate to one other active approver for at most 30 Bangkok calendar days; (full text in Appendix C1) | 3 |
| BR-44 | A delegate must not decide a step when they are the requester, are assigned to any step of that chain, or have already decided a step of the request since it was last submitted. (full text in Appendix C1) | 3 |
| BR-45 | Every user belongs to exactly one active department. Department codes are unique, upper-case identifiers and names are non-empty. A user cannot be assigned to an inactive department. | 3 |
| BR-46 | Only an administrator manages departments and assigns a user's department. A department with users cannot be made inactive, departments are never deleted, and an administrator cannot change their own department through F-05. | 3 |
| BR-47 | Supported security and lifecycle actions create exactly one append-only audit event in the same transaction as the action. (full text in Appendix C1) | 3 |

### Non-functional requirements

| ID | Requirement and measurable target | Sprint |
|---|---|---|
| NFR-01 | Every protected API checks the session and the role on the server. A call without a session gets 401 and a body with no data. A call with the wrong role gets 403. | 1 |
| NFR-02 | The API never returns a request the user may not see. A request a user may not see gives 404 and a body with no request data. | 1 |
| NFR-03 | Passwords are stored only as bcrypt hashes with cost 10 or higher, never in plain text, logs or responses. | 1 |
| NFR-04 | Errors return a clear JSON message, with a message per invalid field, and never a stack trace or database detail. | 1 |
| NFR-05 | The UI works on desktop, tablet and mobile: no horizontal page scrolling at 1280, 768 and 375 pixels width. | 1 |
| NFR-06 | Every status change has an automated test, including the transitions that must be refused. | 1 |
| NFR-07 | Data is stored in a real database and is returned after a page reload and after the API restarts. | 1 |
| NFR-08 | Changing one user's data never overwrites another user's data. Editing a draft changes only that draft. | 1 |
| NFR-09 | Text typed by users is data: SQL characters never change a query, HTML or script is shown as text and never run, fields owned by the server cannot be set by the client, and the API does not announce i (full text in Appendix C1) | 1 |
| NFR-10 | The main screens have no serious or critical automated accessibility violations (WCAG 2.1 A and AA rules of axe-core) and the login works by keyboard alone. | 1 |
| NFR-11 | A new developer can run the product from a fresh clone by following the README in at most 8 commands. All configuration comes from environment variables, and `GET /api/health` answers. | 1 |
| NFR-12 | The request list of one user with 200 requests responds in under 500 ms on a local machine (median of 20 calls). | 2 |
| NFR-13 | A session expires after 8 hours and is destroyed at logout. Forged, empty or malformed session values are rejected with 401, never with a server error. | 1 |

### Approved scope changes (SRS change log)

| Version | Date | Change |
|---|---|---|
| 2.0 | 2026-11-15 | The team's PurchaseFlow proposal replaced the earlier BuyFlow design as baseline. Added FR-16, BR-15 to BR-18, NFR-09 to NFR-13. |
| 2.1 to 2.8 | 2026-11-25 to 2026-11-28 | Added BR-21 (cancel), BR-22 and BR-23 (attachments), BR-24 and BR-25 (comments), BR-26 (return), BR-27 and BR-28 (notifications), BR-29 (multi-step approval, revised in 2.7), BR-40 and BR-41 (reports and export). |
| 2.9, 2.10 | 2026-11-29 | Added BR-42 (amount thresholds of BR-20) and BR-45, BR-46 (departments). |
| 3.0 | 2026-11-29 | Lab 7 maintenance change: FR-29, the owner can reopen a rejected request as a draft. |
| 3.1 to 3.3 | 2026-11-29 to 2026-12-10 | Recorded F-15 implementation; added BR-43 and BR-44 (delegation); added BR-47 (append-only audit log). |

No baseline requirement was deleted. The SRS text for BR-47 still says "planned"; the audit log is implemented and merged (section C.3).

## C.3 Feature inventory

Full text: Appendix C2 (`docs/features.md`, version 2.6). Status is the feature-level result from section C.5; F-01 to F-20 map to requirements as in the matrix of section C.6.

| ID | Feature | Sprint | Final status |
|---|---|---|---|
| F-01 | Authentication and session | 1 | PASS |
| F-02 | Create, edit and submit a purchase request (Lab 7: reopen) | 1 | PASS |
| F-03 | Approve or reject | 1 | PASS |
| F-04 | Lists, detail and history | 1 | PASS |
| F-05 | Administrator: user management | 1 | PASS |
| F-06 | Cancel a request | 2 | PASS |
| F-07 | Search and filter | 2 | PASS |
| F-08 | Dashboard | 2 | PASS |
| F-09 | Attachments | 2 | PASS |
| F-10 | Comments | 2 | PASS |
| F-11 | Return for editing | 2 | PASS |
| F-12 | In-app notifications | 2 | PASS |
| F-13 | Multi-step approval | 3 | INCOMPLETE |
| F-14 | Approval by amount | 3 | PASS |
| F-15 | Departments | 3 | INCOMPLETE |
| F-16 | Delegation | 3 | INCOMPLETE |
| F-17 | Reports and export | 3 | PASS |
| F-18 | Audit log | 3 | PASS |
| F-19 | Accessibility and responsive hardening | 3 | INCOMPLETE |
| F-20 | Deployment preparation | Lab 5 and 3 | INCOMPLETE (released and deployed; open items in C.7) |

System responsibilities: R-01 platform foundation, R-02 safe handling, R-03 performance measurement, R-04 deployment readiness, R-05 quality checks, R-06 accessible UI conventions.

## C.4 System-Level SDS (summary)

Full text: Appendix C3 (`docs/system-sds.md`, version 3.14). The design below is the one implemented on `staging`; the SDS still marks Delegation and the audit-log read route as "planned", although both are implemented and merged (pull requests #105, #106, #104).

**Architecture.** Modular monolith: a React 18, Vite, TypeScript, Bootstrap 5 client; a Node.js, Express 4, TypeScript API; PostgreSQL through Prisma 5. All business rules are enforced in the API; the database adds unique keys, foreign keys and CHECK constraints. Tests: Vitest and Supertest (server), Vitest and Testing Library (client), Playwright with axe-core (browser).

**Data.** Entities: User (role, isActive, department), Department, Session, PurchaseRequest (money stored as integer satang, number `PR-YYYY-NNNN` from a database sequence), RequestHistory (append only), Attachment (stored in PostgreSQL, at most 5 per request, 5,242,880 bytes each), Comment (append only), Notification, ApprovalStep, Delegation, AuditEvent (append only). Migrations are additive and are applied with `prisma migrate deploy`; the seed is idempotent.

**API.** JSON under `/api`. Status codes 200, 201, 204, 400, 401, 403, 404, 409, 413, 422. Error body `{ error, code?, fields? }` without stack traces or database details. State-changing calls need an `Origin` header equal to the configured client origin. Protective headers are sent and no technology header.

**Access.** The server checks session, role and ownership on every protected route; a request a user may not see is reported as 404. The role matrix is in Appendix C3, section 5.

**Authentication.** bcrypt (cost 12) password hashes; the same 401 for wrong password, unknown e-mail and deactivated user; opaque UUID session in an HttpOnly, SameSite=Lax cookie (Secure in production), stored in the database, 8 hours, destroyed at logout and invalid when the user is deactivated.

**Configuration.** Environment variables `DATABASE_URL`, `PORT`, `CLIENT_ORIGIN`, `SEED_DEFAULT_PASSWORD`, `NODE_ENV` (examples in `server/.env.example`; no real secret is committed).

**Deployment design.** One Docker image builds the client and runs the API, which serves the built client. Managed PostgreSQL (Cloud SQL); image in Artifact Registry; runtime Cloud Run; GitHub Actions builds and tests on pull requests and deploys `main` by image digest with a smoke test; a migration job applies migrations and the production-safe seed. This design is documented and the scripts exist (`deploy/`); the release `5b16187` is deployed and its deployed checks are partly done (sections C.7 and C.8, F-20).

## C.5 Feature contracts

Every feature has a contract with acceptance criteria (AC) and a test specification (STS). The complete contracts are in Appendix C5. The last column is the feature-level result.

| Feature | Name | Contract file | Version | AC range | Test IDs | Sprint | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Authentication and session | `docs/sprints/sprint-1/F-01-authentication.md` | 2.1 | AC-01 to AC-12 | TEST-01 to 15, 70 | 1 | PASS |
| F-02 | Create, edit and submit | `docs/sprints/sprint-1/F-02-create-edit-submit.md` | 2.2 | AC-13 to AC-23 | TEST-16 to 34, 71 | 1 | PASS |
| F-03 | Approve or reject | `docs/sprints/sprint-1/F-03-approve-reject.md` | 2.3 | AC-24 to AC-32 | TEST-36 to 46, 72, 73 | 1 | PASS |
| F-04 | Lists, detail and history | `docs/sprints/sprint-1/F-04-lists-detail-history.md` | 2.1 | AC-33 to AC-38 | TEST-51 to 58, 74 | 1 | PASS |
| F-05 | Administrator: user management | `docs/sprints/sprint-1/F-05-admin-users.md` | 2.2 | AC-39 to AC-44 | TEST-61 to 67, 75 | 1 | PASS |
| Q-01 | Quality checks (R-02, R-05, R-06) | `docs/sprints/sprint-1/Q-quality-checks.md` | 2.0 | AC-45 to AC-57 | TEST-80 to 92 | 1 | PASS |
| F-06 | Cancel a request | `docs/sprints/sprint-2/F-06-cancel-request.md` | 1.2 | AC-58 to AC-73 | TEST-93 to 105 | 2 | PASS |
| F-07 | Search and filter | `docs/sprints/sprint-2/F-07-search-filter.md` | 1.2 | AC-74 to AC-99 | TEST-106 to 131 | 2 | PASS |
| F-08 | Dashboard | `docs/sprints/sprint-2/F-08-dashboard.md` | 1.2 | AC-100 to AC-116 | TEST-132 to 147 | 2 | PASS |
| F-09 | Attachments | `docs/sprints/sprint-2/F-09-attachments.md` | 1.1 | AC-117 to AC-140 | TEST-148 to 171 | 2 | PASS |
| F-10 | Comments | `docs/sprints/sprint-2/F-10-comments.md` | 1.2 | AC-141 to AC-159 | TEST-172 to 190 | 2 | PASS |
| F-11 | Return for editing | `docs/sprints/sprint-2/F-11-return-editing.md` | 1.5 | AC-160 to AC-179 | TEST-191 to 208 | 2 | PASS |
| F-12 | In-app notifications | `docs/sprints/sprint-2/F-12-notifications.md` | 1.3 | AC-180 to AC-200 | TEST-211 to 231 | 2 | PASS |
| F-13 | Multi-step approval | `docs/sprints/sprint-3/F-13-multi-step-approval.md` | 1.4 | AC-201 to AC-221 | TEST-232 to 252 | 3 | INCOMPLETE |
| F-14 | Approval by amount | `docs/sprints/sprint-3/F-14-approval-by-amount.md` | 1.1 | AC-321 to AC-336 | TEST-352 to 367 | 3 | PASS |
| F-15 | Departments | `docs/sprints/sprint-3/F-15-departments.md` | 1.1 | AC-389 to AC-403 | TEST-389 to 403 | 3 | INCOMPLETE |
| F-16 | Delegation | `docs/sprints/sprint-3/F-16-delegation.md` | 1.3 | AC-337 to AC-357 | TEST-368 to 388 | 3 | INCOMPLETE |
| F-17 | Reports and export | `docs/sprints/sprint-3/F-17-reports-and-export.md` | 1.1 | AC-300 to AC-320 | TEST-331 to 351 | 3 | PASS |
| F-18 | Audit log | `docs/sprints/sprint-3/F-18-audit-log.md` | 1.1 | AC-419 to AC-432 | TEST-419 to 432 | 3 | PASS |
| F-19 | Accessibility and responsive hardening | `docs/sprints/sprint-3/F-19-accessibility-responsive-hardening.md` and `docs/sprints/sprint-3/F-19-ac409-limitations.md` | 1.0 | AC-404 to AC-409 | TEST-404 to 409 | 3 | INCOMPLETE |
| F-20 | Deployment preparation | `docs/sprints/sprint-3/F-20-deployment-preparation.md` and `docs/sprints/sprint-3/F-20-release-record.md` | 1.0 | AC-410 to AC-418 | TEST-410 to 418 | 3 | INCOMPLETE |

Test files that ran and passed in the final run at `06216db` (`docs/sprints/sprint-3/test-output/f20/release-readiness/`), per feature:

| Feature | Server test files | Browser specs |
|---|---|---|
| F-01 | `server/tests/f01/auth`, `password`, `protected-routes` | `e2e/f01/login` |
| F-02, F-03, F-04 | `server/tests/f02/*`, `f03/*`, `f04/*` | `e2e/requests/requester-journey`, `approver-journey` |
| F-05 | `server/tests/f05/admin-users` | `e2e/admin/users` |
| Q-01 | `server/tests/q/security`, `performance`, `regression` | `e2e/quality/accessibility`, `responsive-keyboard`, `xss`; client `tests/q/format` |
| F-06 | `server/tests/f06/cancel-request` | `e2e/requests/cancel-request` |
| F-07 | `server/tests/f07/search-filter` | `e2e/requests/search-filter` |
| F-08 | `server/tests/f08-dashboard` | `e2e/requests/dashboard` |
| F-09 | `server/tests/f09/attachments`, `attachment-rules` | `e2e/requests/attachments` |
| F-10 | `server/tests/f10/comments`, `comment-rules` | `e2e/requests/comments` |
| F-11 | `server/tests/f11/return-editing` | `e2e/requests/return-editing` |
| F-12 | `server/tests/f12/notifications` | `e2e/requests/notifications` |
| F-13 | `server/tests/f13/multi-step-approval` | `e2e/requests/multi-step-approval` |
| F-14 | `server/tests/f14/approval-by-amount` | `e2e/requests/approval-by-amount` |
| F-15 | `server/tests/f15/departments` | `e2e/requests/departments` |
| F-16 | `server/tests/f16/delegation` | `e2e/requests/delegation` |
| F-17 | `server/tests/f17/reports` | `e2e/requests/reports` |
| F-18 | `server/tests/f18/audit`, `audit-dod`, `delegationAudit` | `e2e/admin/audit-log` |
| F-19 | none | `e2e/quality/f19-hardening`, `f19-complete`, `f19-ac409` (TEST-409) |
| F-20 | `server/tests/deploy/*` (ready, version, staticSite, seedSafety, seedPassword) | none; the deployment-script checks run in CI, and `scripts/f20-release-rehearsal.sh` ran locally at `80070e0` and `5b1984e` (D.7); the deployment was checked by the deploy workflow and the smoke test (C.7) |
| Lab 7, Lab 6, release | `server/tests/lab7/reopen`, `lab6/uat-defects`, `release/integration-defects` | `e2e/requests/reopen` |

## C.6 Requirement to verification matrix

One row per baseline requirement (FR, BR, NFR) plus the F-19 and Lab 7 items. Test IDs come from `docs/traceability.md` (Appendix C4) and the contracts. Evidence keys are listed in section C.9. In the Commit column, the first value is the final run and the others are the commits at which the feature's own results were recorded. Per feature in the commit column means each mapped feature's own commit in section C.9.

| Requirement | Feature | Verification (test IDs) | Result | Evidence (file) | Commit |
|---|---|---|---|---|---|
| FR-01 | F-02 | TEST-16 to 22, 31, 32, 71 | PASS | E1, E0 | 06216db (final run); 1fa292c |
| FR-02 | F-02 | TEST-23 to 25, 71 | PASS | E1, E0 | 06216db (final run); 1fa292c |
| FR-03 | F-02 | TEST-26 to 29, 71 | PASS | E1, E0 | 06216db (final run); 1fa292c |
| FR-04 | F-04 | TEST-51, 74 | PASS | E1, E0 | 06216db (final run); 1fa292c |
| FR-05 | F-06 | TEST-93 to 105 | PASS | E6, E0 | 06216db (final run); 8d46bad |
| FR-06 | F-04 | TEST-52, 53, 55 | PASS | E1, E0 | 06216db (final run); 1fa292c |
| FR-07 | F-03 | TEST-36, 41, 72 | PASS | E1, E0 | 06216db (final run); 1fa292c |
| FR-08 | F-03 | TEST-37, 38, 72 | PASS | E1, E0 | 06216db (final run); 1fa292c |
| FR-09 | F-03 | TEST-37, 54 | PASS | E1, E0 | 06216db (final run); 1fa292c |
| FR-10 | F-04 | TEST-51, 54 | PASS | E1, E0 | 06216db (final run); 1fa292c |
| FR-11 | F-03, F-04 | TEST-36, 37, 54, 57 | PASS | E1, E0 | 06216db (final run); 1fa292c |
| FR-12 | F-04 | TEST-56 | PASS | E1, E0 | 06216db (final run); 1fa292c |
| FR-13 | F-03 | TEST-39, 73 | PASS | E1, E0 | 06216db (final run); 1fa292c |
| FR-14 | F-02 | TEST-25 | PASS | E1, E0 | 06216db (final run); 1fa292c |
| FR-15 | F-05 | TEST-61 to 67, 75, 252 | PASS | E1, E0 | 06216db (final run); 1fa292c |
| FR-16 | F-01 | TEST-01 to 07, 70 | PASS | E1, E0 | 06216db (final run); 1fa292c |
| FR-17 | F-07 | TEST-106 to 131 | PASS | E7, E0 | 06216db (final run); fc0189f |
| FR-18 | F-08 | TEST-132 to 147 | PASS | E8, E0 | 06216db (final run); 03ba1fc |
| FR-19 | F-09 | TEST-148 to 171 | PASS | E9, E0 | 06216db (final run); bf1c4ee |
| FR-20 | F-10 | TEST-172 to 190 | PASS | E10, E0 | 06216db (final run); 71936a5 |
| FR-21 | F-11 | TEST-191 to 208 | PASS | E11, E0 | 06216db (final run); 8ca0b20 |
| FR-22 | F-12 | TEST-211 to 231 | PASS | E12, E0 | 06216db (final run); 41ec23e |
| FR-23 | F-13 | TEST-232 to 252 | INCOMPLETE | E13, E0 | 06216db (final run); c537b70 |
| FR-24 | F-14 | TEST-352 to 367 | PASS | E14, E0 | 06216db (final run); c8da87e |
| FR-25 | F-15 | TEST-389 to 403 | INCOMPLETE | E15, E0 | 06216db (final run); 10dd36d |
| FR-26 | F-16 | TEST-368 to 388 | INCOMPLETE | E16, E0 | 06216db (final run); be736f7 |
| FR-27 | F-17 | TEST-331 to 351, spreadsheet check | PASS | E17, E0 | 06216db (final run); fde6754 |
| FR-28 | F-18 | TEST-419 to 432 | PASS | E18, E0 | 06216db (final run); be736f7 |
| FR-29 | Lab 7 (F-02, F-03) | L7-TEST-01 to 11 | PASS | E21, E0 | 06216db (final run); 5a8969d |
| BR-01 | F-02 | TEST-18, 34 | PASS | E1, E0 | 06216db (final run); 1fa292c |
| BR-02 | F-02 | TEST-18, 34 | PASS | E1, E0 | 06216db (final run); 1fa292c |
| BR-03 | F-02 | TEST-19, 34 | PASS | E1, E0 | 06216db (final run); 1fa292c |
| BR-04 | F-02 | TEST-20, 33, 34 | PASS | E1, E0 | 06216db (final run); 1fa292c |
| BR-05 | F-02, F-14, F-17 | TEST-16, 17, 23, 334, 352, 357 | PASS | E1, E14, E17, E0 | 06216db (final run); 1fa292c, c8da87e, fde6754 |
| BR-06 | F-02 | TEST-27 | PASS | E1, E0 | 06216db (final run); 1fa292c |
| BR-07 | F-03, F-16 | TEST-40, 376 | PASS | E1, E16, E0 | 06216db (final run); 1fa292c, be736f7 |
| BR-08 | F-03 | TEST-42, 43, 44 | PASS | E1, E0 | 06216db (final run); 1fa292c |
| BR-09 | F-03 | TEST-38 | PASS | E1, E0 | 06216db (final run); 1fa292c |
| BR-10 | F-02, Lab 7 | TEST-24, L7-TEST-01, 06 | PASS | E1, E21, E0 | 06216db (final run); 1fa292c, 5a8969d |
| BR-11 | F-02, F-03, F-04, F-06, F-11, Lab 7 | TEST-26, 36, 37, 54, 57, 95, 191, L7-TEST-04, 05 | PASS | E1, E6, E11, E21, E0 | 06216db (final run); 1fa292c, 8d46bad, 8e9f028, 5a8969d |
| BR-12 | F-04, F-06 to F-13, F-14, F-15, F-16, F-17, Lab 7 | TEST-55, 56, 58, 103, 104, 134, 144, 160, 180, 196, 201, 220, 233, 331 to 333, 338, 359, 363, 371, 381, 397 | INCOMPLETE | E1, E6 to E17, E0 | 06216db (final run); per feature |
| BR-13 | F-01, F-05, F-15 | TEST-10, 11, 63, 394, 395 | PASS | E1, E15, E0 | 06216db (final run); 1fa292c, 10dd36d |
| BR-14 | F-02 | TEST-22 | PASS | E1, E0 | 06216db (final run); 1fa292c |
| BR-15 | F-02, F-17 | TEST-21, 34, 335, 337 | PASS | E1, E17, E0 | 06216db (final run); 1fa292c, fde6754 |
| BR-16 | F-05, F-15 | TEST-66, 396 | INCOMPLETE | E1, E15, E0 | 06216db (final run); 1fa292c, 10dd36d |
| BR-17 | F-03, F-06, F-11, F-12, F-13, F-14, F-16 | TEST-45, 99, 198, 216, 245, 360, 379 | INCOMPLETE | E1, E6, E11 to E14, E16, E0 | 06216db (final run); per feature |
| BR-18 | F-02 | TEST-25, 29 | PASS | E1, E0 | 06216db (final run); 1fa292c |
| BR-19 | F-13, F-16 | TEST-232 to 252, 376, 379 | INCOMPLETE | E13, E16, E0 | 06216db (final run); c537b70, be736f7 |
| BR-20 | F-14 | TEST-352 to 355, 357 | PASS | E14, E0 | 06216db (final run); c8da87e |
| BR-21 | F-06 | TEST-93 to 105 | PASS | E6, E0 | 06216db (final run); 8d46bad |
| BR-22 | F-09 | TEST-148 to 154 | PASS | E9, E0 | 06216db (final run); bf1c4ee |
| BR-23 | F-09 | TEST-155 to 158, 163, 168, INT-02 | PASS | E9, E0 | 06216db (final run); bf1c4ee, 03217db |
| BR-24 | F-10 | TEST-172 to 177, INT-03 | PASS | E10, E0 | 06216db (final run); 71936a5, 03217db |
| BR-25 | F-10 | TEST-183, 184 | PASS | E10, E0 | 06216db (final run); 71936a5 |
| BR-26 | F-11, F-16 | TEST-191 to 208, 374, 377, INT-04 | INCOMPLETE | E11, E13, E16, E0 | 06216db (final run); 8e9f028, be736f7 |
| BR-27 | F-12, F-16 | TEST-211 to 218, 378 | INCOMPLETE | E12, E13, E16, E0 | 06216db (final run); 41ec23e, be736f7 |
| BR-28 | F-12 | TEST-219 to 223 | PASS | E12, E0 | 06216db (final run); 41ec23e |
| BR-29 | F-13, F-14, Lab 7, F-16 | TEST-232 to 252, 353, 356, L7-TEST-04, 06, 07, 374, 375, 377, 382, 383 | INCOMPLETE | E13, E14, E16, E21, E0 | 06216db (final run); c537b70, be736f7 |
| BR-40 | F-17 | TEST-331 to 336, 338, 339, 343, 351 | PASS | E17, E0 | 06216db (final run); fde6754 |
| BR-41 | F-17 | TEST-341, manual Excel check | PASS | E17, E0 | 06216db (final run); fde6754 |
| BR-42 | F-14 | TEST-352 to 362 | PASS | E14, E0 | 06216db (final run); c8da87e |
| BR-43 | F-16 | TEST-368 to 375, 378, 381 to 383 | INCOMPLETE | E16, E0 | 06216db (final run); be736f7 |
| BR-44 | F-16 | TEST-376 to 379 | INCOMPLETE | E16, E0 | 06216db (final run); be736f7 |
| BR-45 | F-15 | TEST-389 to 398 | INCOMPLETE | E15, E0 | 06216db (final run); 10dd36d |
| BR-46 | F-15 | TEST-389 to 398 | INCOMPLETE | E15, E0 | 06216db (final run); 10dd36d |
| BR-47 | F-18 | TEST-419 to 432 | PASS | E18, E0 | 06216db (final run); be736f7 |
| NFR-01 | F-01, F-06 to F-13, F-14, F-15, F-16, F-17 | TEST-12, 39, 53, 58, 62, 101, 116, 137, 145, 157, 158, 177 to 179, 197, 224, 233, 338, 359, 371, 394 | INCOMPLETE | E1, E6 to E17, E0 | 06216db (final run); per feature |
| NFR-02 | F-04, F-06 to F-13, F-14, F-15, F-16, F-17 | TEST-55, 56, 103, 104, 112, 116, 134, 135, 138, 144, 157, 160, 162, 167, 178, 180, 181, 196, 201, 219, 220, 222, 247, 331, 332, 338, 342, 359, 363, 371, 375, 381, 397 | INCOMPLETE | E1, E6 to E17, E0 | 06216db (final run); per feature |
| NFR-03 | F-01 | TEST-08, 09 | PASS | E1, E0 | 06216db (final run); 1fa292c |
| NFR-04 | R-02, F-07 to F-13, F-14, F-15, F-16, F-17 | TEST-14, 18 to 21, 83, 115, 150 to 153, 175, 195, 197, 222, 234, 246, 337, 343, 345, 354, 359, 369, 371, 380, 391, 395 | INCOMPLETE | E1, E7 to E17, E0 | 06216db (final run); per feature |
| NFR-05 | R-06, F-07 to F-13, F-14, F-15, F-16, F-17, F-19 | TEST-88, 119, 120, 129, 141, 171, 190, 203, 230, 250, 350, 366, 388, 403 | INCOMPLETE | E1, E7 to E17, E19, E0 | 06216db (final run); per feature |
| NFR-06 | F-02, F-03, F-06, F-11, F-14, F-16 | TEST-26, 36, 37, 42 to 44, 46, 97, 99, 103, 198, 206, 354, 355, 369, 370, 376 | PASS | E1, E6, E11, E14, E16, E0 | 06216db (final run); per feature |
| NFR-07 | F-04, F-06 to F-13, F-14, F-15, F-16, F-17 | TEST-51, 74, 95, 103, 104, 112, 117, 132 to 136, 144, 146, 147, 165, 185, 192, 201, 226, 236, 242, 247, 346, 358, 362, 373, 377, 380, 390, 399 | INCOMPLETE | E1, E6 to E17, E0 | 06216db (final run); per feature |
| NFR-08 | F-02 | TEST-30 | PASS | E1, E0 | 06216db (final run); 1fa292c |
| NFR-09 | R-02, R-05, F-07 to F-13, F-15, F-16, F-17 | TEST-80 to 86, 124, 161, 164, 182, 205, 225, 227, 234, 247, 337, 341, 342, 371, 375, 376, 394, 398 | PASS | E1, E7 to E17, E0 | 06216db (final run); per feature |
| NFR-10 | R-06, F-06 to F-13, F-14, F-15, F-16, F-17, F-19 | TEST-87, 88, 104, 105, 119, 120, 123, 130, 140, 142, 170, 171, 189, 190, 200, 204, 229, 230, 249, 250, 349, 350, 366, 387, 388, 402, 403 | INCOMPLETE | E1, E6 to E17, E19, E0 | 06216db (final run); per feature |
| NFR-11 (clean run from the README, health route) | R-01, R-04 | TEST-15 (health), manual check M-01 | INCOMPLETE | E1, E0 | 06216db (final run) (TEST-15 only); cb75eeb (M-01) |
| NFR-11 (deployment, F-20) | R-04, F-20 | TEST-410 to 418 | INCOMPLETE | E20, E22 | 635d0f7 and `5b1984e` (CI), 80070e0 (local rehearsal), `5b16187` (deployed release; the deploy run passed, partner UAT accepted 4 of 12 cases) |
| NFR-12 | R-03, F-07, R-05 | TEST-89, 90 (early), 118 | PASS | E1, E7, E0 | 06216db (final run) (TEST-89, 90 asserts); fc0189f (TEST-118 value 39.01 ms median) |
| NFR-13 | F-01, R-05 | TEST-06, 07, 82 | PASS | E1, E0 | 06216db (final run); 1fa292c |
| F-19 hardening (NFR-05, NFR-10) | F-19 | TEST-404 to 409 | INCOMPLETE | E19, E0 | 06216db (final run) (TEST-404 to 409, 91 of 91); 8c88b31 (TEST-409 first run) |

Summary of the matrix: 81 rows, of which 58 are PASS, 23 are INCOMPLETE and 0 are FAIL (FR-01 to FR-29: 26 PASS and 3 INCOMPLETE; BR-01 to BR-47: 26 PASS and 11 INCOMPLETE; the 14 NFR rows including two NFR-11 rows: 6 PASS and 8 INCOMPLETE; the F-19 hardening row: INCOMPLETE). In the earlier draft the NFR-11 deployment row was the one FAIL; it is INCOMPLETE because the release is deployed but the deployed checks are partial (section C.7). No row of the matrix is marked PASS for deployment.

## C.7 F-20 acceptance criteria

The release `5b16187` is deployed. Of the nine criteria, AC-410, AC-413 and AC-414 are met; AC-416 is met with a limited scope (4 of the 12 handoff cases); AC-411, AC-412, AC-415, AC-417 and AC-418 are partly met, as stated in each row. Basis: `docs/sprints/sprint-3/F-20-release-record.md`, section 3. The earlier FAIL and SKIPPED marks of AC-412, AC-413 and AC-415 were changed; see the note after the table.

| AC | Result | Basis |
|---|---|---|
| AC-410 CI passes on the release commit | PASS | CI (`CI & Docker Build`, job `test-and-docker`) passed on `staging` `635d0f7` (run 49075015617: deployment-script checks, server 327 passed, client 20 passed and build, production image build; `test-output/f20/TEST-410-ci-staging-635d0f7.txt`) and on the release candidate `5b1984e` (run 49094655744, read from GitHub on 13 December 2026; no output file stored). On the release commit: the job `test-and-docker` passed in the deploy workflow run 49107183022 (13 December 2026), and the tree of the release commit is identical to `staging` `40df471` (`test-output/f20/release-5b16187/deploy-run-steps.txt`). |
| AC-411 Production image builds and starts | PARTLY | The image build passed in CI and in the deploy run. At `5b1984e` the production image was built from a clean export and started in a local container: `/api/health` and `/api/ready` answered 200, `/api/version` returned the commit, no secret is among the image environment variable names and the image holds no `.env` file (`test-output/f20/release-candidate-5b1984e/container-start.txt`). It was checked on a local container only. An earlier local build was blocked by a network error (`test-output/f20/TEST-411-local-docker-build-blocked.txt`). |
| AC-412 Migrations apply to the deployment database | PARTLY | The migration job execution `sad61263d-migrate-2d4s6` completed successfully on the deployment database (13 December 2026, 12:08:34 UTC). That existing rows are unchanged was checked in the local rehearsal only, not signed-in on the deployed database. Local rehearsal at `80070e0` (before the React Router change): the migration job command applied the 3 new migrations to a database in the state of `main` with existing rows, changed or removed no row, and a second run changed nothing (`test-output/f20/TEST-412-415-local-rehearsal.txt`, `f20-rehearsal-safety-checks.txt`). The migration job of the earlier deployment of `main` (`08d4ab4`) had failed; the likely cause was the stopped Cloud SQL instance (an inference, FD-01). |
| AC-413 Deployed `/api/health` and `/api/ready` succeed | PASS | On the deployed release `/api/health` answered 200 and `/api/ready` answered 200 `{"status":"ready","db":"connected"}` (`test-output/f20/release-5b16187/live-checks-without-sign-in.txt`). Before the release, production had answered 200 at 08:17 UTC on the old revision (`test-output/f20/production-recovered-before-release.txt`). |
| AC-414 `/api/version` equals the release commit | PASS | `/api/version` on the deployed service returned `5b161870a996739c250c68193eb0954290d2f6a3` (12:09 UTC, 13 December 2026), and `deploy/smoke_test.py` with `EXPECTED_COMMIT` passed. |
| AC-415 Anonymous refusal and optional smoke sign-in | PARTLY | Locally: 401 without a session, and sign-in, `/api/auth/me` and logout passed with a demo account and a password made for that run. On the deployed release `/api/auth/me` and six other protected routes returned 401 without a session. The sign-in step of the smoke test was skipped because no smoke credentials are configured (FD-12), and the product team ran no signed-in automated checks on production. The partner team signed in, worked and logged out with all 5 demo accounts in a browser (UAT, D.3). |
| AC-416 Post-deploy smoke flow and partner UAT | PASS, limited scope | Partner UAT accepted, limited scope: on 13 December 2026, 19:33 to 20:25 (+07:00), the team SerWongSerWay ran UAT-01, UAT-02, UAT-03 and UAT-06 of the Thai handoff on the deployed release (`/api/version` `5b16187`): 32 of 32 steps PASS, 0 defects, verdict Accept. UAT-04, UAT-05 and UAT-07 to UAT-12 were not run, nor other browsers, mobile sizes or load. The product team walked the 12-case handoff on a local build earlier (`docs/uat/final-uat-dry-run.md`, not independent). Evidence: `docs/uat/partner-result/`. |
| AC-417 Release record | PARTLY | The release record (`docs/sprints/sprint-3/F-20-release-record.md`) has the release commit, tag, revision, deploy run, migration job, smoke output and the partner UAT result. The release acceptance rule (both members accept in writing before the release) was not met: Aphisaimai accepted before the merge; Thanwarat merged without a written acceptance, and her post-release acknowledgement is TO FILL (section 7.3). |
| AC-418 PDF and video name the same tested commit | PARTLY | The front page of this PDF names the release commit `5b16187` and the tag `final-release`. The video is not recorded or linked yet (Part E); it must name the same commit. |

Note on the changed marks. In the earlier draft AC-412 and AC-413 were FAIL (migration job of `08d4ab4` failed; `/api/ready` answered 503) and AC-415 was SKIPPED. The database was reachable again, and the release was deployed afterwards: AC-413 is now PASS, AC-412 and AC-415 are PARTLY (see the rows). The failed deployment of 9 December and the outage stay recorded as open defect FD-01 (D.5).

## C.8 Reasons for every INCOMPLETE and FAIL

These are taken from `docs/sprints/sprint-3/results.md`, `docs/sprints/sprint-3/F-19-ac409-limitations.md`, the F-20 contract, `docs/sprints/sprint-3/F-20-release-record.md` and the production state given on the front page.

| Item | Result | Reason |
|---|---|---|
| F-13 (FR-23, BR-19, BR-29) | INCOMPLETE | Known coverage gaps: notification recipients and actor for submit and intermediate approval; return and reject by an approver who is not the current step approver; F-05 role or deactivation changes after cancel, reject and return; remaining status and visibility cases of AC-202; notification-failure rollback of AC-215; current and non-current role coverage of AC-217. The concurrent decision test does not fail when the row lock is removed, so AC-214 is weakly verified. Red runs against staging and full migration evidence were not completed. |
| BR-12, NFR-01 | INCOMPLETE | AC-202 (F-13) status and visibility cases not fully verified; BR-12 also AC-397 (F-15) notification comparison missing. |
| BR-17 | INCOMPLETE | F-13 concurrent-decision test (AC-214) does not detect removal of the lock. The race tests of F-03, F-06, F-11, F-12, F-14 and F-16 pass. |
| BR-26, BR-27 | INCOMPLETE | The chain part (return by the current step approver, notifications for submit and intermediate approval) is among the F-13 gaps above. |
| F-15 (FR-25, BR-45, BR-46) | INCOMPLETE | The migration evidence is a snapshot on an already migrated database, so it does not prove applying the F-15 migration to existing data (TEST-389). TEST-396 lacks a WAITING step and a protected change that includes the department; TEST-397 lacks the notification comparison; TEST-399 to TEST-403 lack requester access, loading, empty and retry states, keyboard edit, cancel and assignment, request-count double click, and responsive and axe coverage of the Users page. A clean staging-schema migration run is pending. |
| BR-16, NFR-02, NFR-04, NFR-05, NFR-07, NFR-10 | INCOMPLETE | Each lists at least one acceptance criterion from F-13 or F-15 that is in the gaps above: BR-16 (AC-396), NFR-02 (AC-397), NFR-04 (AC-215), NFR-05 and NFR-10 (AC-403 and AC-402), NFR-07 (AC-399). All executed tests of these requirements passed. |
| F-16 (FR-26, BR-43, BR-44) | INCOMPLETE | All API tests TEST-368 to TEST-383 and browser tests TEST-384 to TEST-388 pass, but the Definition of Done is open: red output for most F-16 tests without their fix was not recorded (only the cancel race, TEST-370, two review defects and the browser tests were shown to fail), the removal check for TEST-379 is not recorded, and the final review is open. |
| BR-29 | INCOMPLETE | F-13 gaps and the F-16 items above. |
| F-19 (and NFR-05, NFR-10 via F-19) | INCOMPLETE | AC-409 asks for the full browser suite on the release commit. It passed 91 of 91 at `8c88b31` and again at `06216db` on `staging` (PR #111 is merged), and at `fa8cf56` on macOS and on Linux (application code of the release). It was not run on the release commit on `main`. Moderate and minor axe findings are recorded, not fixed (`landmark-one-main`, `region`, `empty-table-header`). Only Chromium, only the administrator, and only the Users and Departments pages were scanned (`docs/sprints/sprint-3/F-19-ac409-limitations.md`). |
| NFR-11 (README clean run) | INCOMPLETE | The clean-clone check M-01 passed at `cb75eeb` (Sprint 1, 7 commands) and has not been repeated on the final commit. The health test (TEST-15) passed at `06216db`. |
| NFR-11 (deployment), F-20 AC-412 and AC-413 | INCOMPLETE | The release is deployed and the deploy run, migration job and smoke test passed, but the checks on the deployed release are partial (section C.7: AC-411, AC-412, AC-415). The deployment of `main` at `08d4ab4` had failed in the migration job and `/api/ready` answered 503 earlier on 13 December; the cause was a stopped Cloud SQL instance, and the same cause for the failed job is an inference (FD-01). The row stays INCOMPLETE for the open parts. |
| F-20 AC-411, AC-412, AC-415 to AC-418 | INCOMPLETE | See section C.7. AC-415: the sign-in step of the deployed smoke test is skipped because no smoke credentials are configured (FD-12). AC-416 is accepted for 4 of 12 handoff cases. AC-417: the post-release acknowledgement of Thanwarat is open. AC-418: the video is not linked yet. |

Not counted as gaps: F-14 (results text is out of date, all 16 criteria passed at `c8da87e` and the file passed again in the final run at `06216db`), F-18 (TEST-419 to TEST-432 and browser tests TEST-429 to TEST-431 pass; the Definition of Done items were recorded in pull request #108, merged into `staging`).

## C.9 Evidence index

All paths are relative to the repository root. Every file named in E0 to E22 exists in the repository (checked with `ls`), except that the 503 answer given earlier on 13 December has no raw file (see E22).

| Key | Files |
|---|---|
| E0 | `docs/sprints/sprint-3/test-output/f20/release-readiness/server.txt`, `client.txt`, `playwright.txt` (final run, `06216db`); earlier full run in `docs/sprints/sprint-3/test-output/staging-final/` (`e4d7c7e`) |
| E1 | `docs/sprints/sprint-1/results.md`, `docs/sprints/sprint-1/test-output/server-vitest.txt`, `playwright.txt`, `client-vitest.txt` (commit `1fa292c`; also `docs/sprints/sprint-1/tdd/`) |
| E6 | `docs/sprints/sprint-2/results.md`, `docs/sprints/sprint-2/test-output/server-f06-vitest.txt`, `browser-f06-playwright.txt` |
| E7 | `docs/sprints/sprint-2/results.md`, `docs/sprints/sprint-2/test-output/server-f07-vitest.txt`, `browser-f07-playwright.txt` |
| E8 | `docs/sprints/sprint-2/results.md`, `docs/sprints/sprint-2/test-output/server-f08-vitest.txt`, `browser-f08-playwright.txt` |
| E9 | `docs/sprints/sprint-2/results.md`, `docs/sprints/sprint-2/test-output/server-f09-full-vitest.txt`, `browser-f09-full-playwright.txt` |
| E10 | `docs/sprints/sprint-2/results.md`, `docs/sprints/sprint-2/test-output/server-f10-full-vitest.txt`, `browser-f10-full-playwright.txt` |
| E11 | `docs/sprints/sprint-2/results.md`, `docs/sprints/sprint-2/test-output/server-f11-full-vitest.txt`, `browser-f11-full-playwright.txt` |
| E12 | `docs/sprints/sprint-2/results.md`, `docs/sprints/sprint-2/test-output/server-f12-full-vitest.txt`, `browser-f12-full-playwright.txt` |
| E13 | `docs/sprints/sprint-3/results.md`, `docs/sprints/sprint-3/test-output/f13-vitest.txt`, `browser-f13-playwright.txt` |
| E14 | `docs/sprints/sprint-3/results.md`, `docs/sprints/sprint-3/test-output/server-f14-full-vitest.txt`, `browser-f14-full-playwright.txt` |
| E15 | `docs/sprints/sprint-3/results.md`, `docs/sprints/sprint-3/test-output/server-f15-vitest.txt`, `browser-f15-playwright.txt`, `migration-f15-existing-data.txt` |
| E16 | `docs/sprints/sprint-3/test-output/f16-f18-dod-full-server.txt` (316 passed at `be736f7`), `browser-f16-f18-final-head.txt`, `tdd/F-16-TEST-370-lock-removed-red.txt` |
| E17 | `docs/sprints/sprint-3/test-output/server-f17-full-vitest.txt`, `browser-f17-full-playwright.txt`, `F-17-spreadsheet-check.png` |
| E18 | `docs/sprints/sprint-3/test-output/f16-f18-dod-full-server.txt`, `browser-f16-f18-final-head.txt`, `migration-preservation-f16-f18.txt`, `tdd/F-18-deadlock-red-for-update.txt`, `tdd/F-18-from-date-red-staging.txt` |
| E19 | `docs/sprints/sprint-3/test-output/browser-f19-complete.txt`, `browser-full-f19-ac409.txt`, `f20/release-readiness/playwright.txt` (TEST-409 in the final run), `docs/sprints/sprint-3/evidence/f19/axe-moderate-minor.json`, `docs/sprints/sprint-3/F-19-ac409-limitations.md` |
| E20 | `docs/sprints/sprint-3/test-output/f20-deploy-tests.txt`, `f20-smoke-tests.txt`, `f20-docker-build.txt`, `f20/TEST-410-ci-staging-635d0f7.txt`, `f20/TEST-411-local-docker-build-blocked.txt`, `f20/TEST-412-415-local-rehearsal.txt`, `f20/f20-rehearsal-safety-checks.txt`, `f20/release-readiness-react-router-7.txt`, `docs/sprints/sprint-3/F-20-release-record.md` |
| E21 | `docs/labs/lab-07/results.md` (Lab 7 reopen; tests in `server/tests/lab7/reopen.test.ts` and `e2e/requests/reopen.spec.ts`, both run in E0) |
| E22 | `docs/sprints/sprint-3/test-output/f20/production-recovered-before-release.txt` (13 December 2026, 08:17 UTC; the earlier 503 is reported by the team, no raw file) |
