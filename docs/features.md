# PurchaseFlow Feature Inventory

Version 2.6. Every baseline FR, BR and NFR is covered by a feature (F-xx) or a system responsibility (R-xx). F-15 is implemented and pending pull-request review; its evidence and remaining coverage gaps are recorded in Sprint 3 results. Version 2.6 records the planned F-18 audit-log contract and F-20's final deployment and release verification scope.

## 1. Features

| ID | Feature | Description | Requirements | Depends on | Sprint |
|---|---|---|---|---|---|
| F-01 | Authentication and session | Seeded accounts log in and out, current user, sessions expire, deactivated users are refused, protected routes reject anonymous callers. | FR-16, BR-13, NFR-01, NFR-03, NFR-13 | R-01 | 1 |
| F-02 | Create, edit and submit a purchase request | Create a DRAFT with a request number and a server-calculated total, edit it while it is a draft, submit it when the data is complete. Lab 7: the owner can reopen a rejected request as a draft. | FR-01, FR-02, FR-03, FR-14, BR-01 to BR-06, BR-10, BR-14, BR-15, BR-18, NFR-08 | F-01 | 1 |
| F-03 | Approve or reject | An approver approves or rejects a SUBMITTED request; a rejection needs a reason; decisions are final, recorded, and never on one's own request. Lab 7: a recorded rejection stays in the history when the owner reopens the request. | FR-07, FR-08, FR-09, FR-11, FR-13, BR-07, BR-08, BR-09, BR-11, BR-17, NFR-06 | F-02 | 1 |
| F-04 | Lists, detail and history | My requests, the review queue, request detail with ordered history, visibility rules for each role. | FR-04, FR-06, FR-10, FR-11, FR-12, BR-12, NFR-02, NFR-07 | F-02 | 1 |
| F-05 | Administrator: user management | List users, activate or deactivate, set the role, read all requests; an administrator cannot change their own account. | FR-15, BR-13, BR-16 | F-01 | 1 |
| F-06 | Cancel a request | The owner cancels a DRAFT or SUBMITTED request before it is approved; the request and history remain readable after cancellation. | FR-05, BR-21, BR-11, BR-12, BR-17, NFR-01, NFR-02, NFR-06, NFR-07, NFR-10 | F-02, F-03 | 2 |
| F-07 | Search and filter | Filter lists by status, text and category while preserving each role's visibility scope. | FR-17, BR-12, NFR-01, NFR-02, NFR-04, NFR-05, NFR-07, NFR-09, NFR-10, NFR-12 | F-04 (soft dependency F-06 for CANCELLED test data) | 2 |
| F-08 | Dashboard | Counts of requests by status for the user's role, with an approver's own-request and waiting-for-review groups. | FR-18, BR-12, NFR-01, NFR-02, NFR-05, NFR-07, NFR-10 | F-04, F-07 | 2 |
| F-09 | Attachments | The owner adds and removes PDF, PNG or JPEG files on a draft; everyone who may see the request can list and download them. | FR-19, BR-12, BR-22, BR-23, NFR-01, NFR-02, NFR-04, NFR-05, NFR-07, NFR-09, NFR-10 | F-02, F-04 | 2 |
| F-10 | Comments | Requesters and approvers who may see a request write comments on it; comments cannot be changed; the administrator reads them. | FR-20, BR-12, BR-24, BR-25, NFR-01, NFR-02, NFR-04, NFR-05, NFR-07, NFR-09, NFR-10 | F-04 | 2 |
| F-11 | Return for editing | The approver sends a SUBMITTED request back to the requester, which makes it a DRAFT; the requester edits and resubmits it. | FR-21, BR-26, NFR-01, NFR-02, NFR-04, NFR-05, NFR-07, NFR-09, NFR-10 | F-03, F-04, F-06, F-09 | 2 |
| F-12 | In-app notifications | Approvers are told about submitted requests; requesters are told about approval, rejection and return. A user sees and marks only their own notifications. | FR-22, BR-12, BR-17, BR-27, BR-28, NFR-01, NFR-02, NFR-04, NFR-05, NFR-07, NFR-09, NFR-10 | F-03, F-04, F-11 | 2 |
| F-13 | Multi-step approval | An administrator configures an ordered approval chain; a request advances through distinct approvers one step at a time. | FR-23, BR-19, BR-29, NFR-01, NFR-02, NFR-04, NFR-05, NFR-07, NFR-09, NFR-10 | F-03, F-04, F-06, F-11, F-12 | 3 |
| F-14 | Approval by amount | The total decides how many approval steps a request needs before it can be submitted: none up to 10,000.00 baht, 2 up to 100,000.00 baht, 3 above. | FR-24, BR-05, BR-12, BR-17, BR-20, BR-29, BR-42, NFR-01, NFR-02, NFR-04, NFR-05, NFR-06, NFR-07, NFR-10 | F-02, F-04, F-06, F-11, F-12, F-13, F-17 | 3 |
| F-15 | Departments | Every user belongs to one active department. Administrators manage departments and assign another user's department; department membership does not change request visibility or approval in this feature. | FR-25, BR-12, BR-13, BR-16, BR-45, BR-46, NFR-01, NFR-02, NFR-04, NFR-05, NFR-07, NFR-09, NFR-10 | F-01, F-04, F-05 | 3 |
| F-16 | Delegation | An approver lets another approver decide their approval steps for a period of at most 30 days; the delegate never decides two steps of one request. | FR-26, BR-07, BR-12, BR-17, BR-19, BR-26, BR-27, BR-29, BR-43, BR-44, NFR-01, NFR-02, NFR-04, NFR-05, NFR-06, NFR-07, NFR-09, NFR-10 | F-03, F-04, F-05, F-11, F-12, F-13, F-17 | 3 (implementation in progress) |
| F-17 | Reports and export | Every role sees counts and amounts by status and category of the requests it may see, filtered by date, status and category, and exports them as CSV. | FR-27, BR-05, BR-12, BR-15, BR-40, BR-41, NFR-01, NFR-02, NFR-04, NFR-05, NFR-07, NFR-09, NFR-10 | F-02, F-04, F-06, F-11 | 3 |
| F-18 | Audit log | An administrator-only, append-only record of important security, request, approval, delegation and administrator actions, with safe context and query filters. Core implementation is present; delegation events and final evidence wait for F-16 and review. | FR-28, BR-47, NFR-01, NFR-02, NFR-04, NFR-05, NFR-07, NFR-09, NFR-10 | F-01, F-04, F-05, F-06, F-11, F-12, F-13, F-16, Lab 7 | 3 |
| F-19 | Accessibility and responsive hardening | Fix remaining accessibility and layout problems found by tests and UAT. | NFR-05, NFR-10 | all UI | 3 |
| F-20 | Deployment preparation | Verify the Lab 5 Dockerfile, CI pipeline and cloud configuration for the final release; record migration, smoke-test, deployed-version, UAT and release evidence. | NFR-11 | all | Lab 5 and 3 |

## 2. System responsibilities

| ID | Responsibility | Description | Requirements | Sprint |
|---|---|---|---|---|
| R-01 | Platform foundation | Database schema and migrations, reproducible seed, environment configuration, health route, README. | NFR-11 | 1 |
| R-02 | Safe handling | JSON errors without stack traces or database details, request origin check, no technology header, protective headers. | NFR-04, NFR-09 | 1 |
| R-03 | Performance measurement | A script that measures list response time with 200 requests. | NFR-12 | 2 |
| R-04 | Deployment readiness | The design keeps configuration in environment variables and data in the database; Docker, CI and cloud come in Lab 5. | NFR-11 | Lab 5 |
| R-05 | Quality checks | Security, performance smoke, concurrency smoke and regression checks. | NFR-09, NFR-12 (early), NFR-13 | 1 |
| R-06 | Accessible UI conventions | Labels, contrast, keyboard use and layout at 1280, 768 and 375 pixels. | NFR-05, NFR-10 | 1 |

## 3. Coverage gaps and approved changes

No baseline requirement is without a feature or responsibility.

| Item | Status |
|---|---|
| Sprint 2 and Sprint 3 features | Planned. Contracts are written before each sprint, not now. |
| R-04 and F-20 | Lab 5 implementation exists; final Sprint 3 release verification is recorded in the F-20 contract and remains pending for public deployment/UAT. |
| Approved changes | SRS 2.0 replaced the earlier BuyFlow design with the team's PurchaseFlow proposal (see the SRS change log). |
