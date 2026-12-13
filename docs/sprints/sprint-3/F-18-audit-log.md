# Feature contract F-18: Audit log

Contract version 1.1, 10 December 2026. Contract only, for review before implementation. Tracks the F-18 Audit log issue. It defines the append-only record of important actions; it does not change request visibility or replace the existing request history.

Linked requirements: FR-28, BR-12, BR-47, NFR-01, NFR-02, NFR-04, NFR-05, NFR-07, NFR-09 and NFR-10. Depends on F-01 authentication, F-04 request visibility, F-05 administrator actions, F-06 cancellation, F-11 return, F-12 notifications, F-13 approval steps, F-16 delegation and the Lab 7 reopen transition. If a later feature adds an auditable action or changes who may see the audit log, this contract must be revised.

## Change log

| Version | Date | Change |
|---|---|---|
| 1.0 | 10 December 2026 | Initial F-18 contract proposed for review. |
| 1.1 | 10 December 2026 | Removed anonymous login events; defined F-05 and department transaction locks, delegation ordering, actor retention and mandatory versus optional actions; moved test-suite completion to the Definition of Done. |

## 1. Business rule and event model

**BR-47:** Every mandatory supported security- or lifecycle-relevant action creates exactly one append-only audit event in the same transaction as the action. The event records the authenticated actor, action, target type and target id, creation time and a safe, structured context. No password, password hash, session id, token, connection string or unrestricted request body is recorded. Audit events are never updated or deleted by the application. Anonymous login attempts are not audit events.

The initial action set is:

| Action | When it is written | Target | Requirement |
|---|---|---|---|
| `REQUEST_CREATED` | A request is created | request | Optional |
| `REQUEST_SUBMITTED` | A request is submitted | request | Mandatory |
| `REQUEST_APPROVED` | A request reaches approved | request | Mandatory |
| `REQUEST_REJECTED` | A request is rejected | request | Mandatory |
| `REQUEST_RETURNED` | A request is returned for editing | request | Mandatory |
| `REQUEST_REOPENED` | A rejected request is reopened | request | Mandatory |
| `REQUEST_CANCELLED` | A request is cancelled | request | Mandatory |
| `STEP_APPROVED` | One approval step is approved | request | Mandatory when F-13 is present |
| `DELEGATION_CREATED` | A delegation is created | delegation | Mandatory after F-16 merges |
| `DELEGATION_CANCELLED` | A delegation is cancelled | delegation | Mandatory after F-16 merges |
| `USER_CHANGED` | An administrator changes another user's role, active state or department | user | Mandatory |
| `DEPARTMENT_CREATED` | An administrator creates a department | department | Mandatory |
| `DEPARTMENT_CHANGED` | An administrator changes a department | department | Mandatory |

Optional actions are not claimed as complete if they are omitted from an implementation; the results must name them. Failed validation, anonymous requests and refused authorization checks create no event. The event actor is the signed-in user; a delegate's decision keeps the existing F-16 on-behalf-of fields as well as the audit actor. F-16 delegation events are implemented only after F-16 is merged into `staging`.

### Transactions and locks

Audit insertion is part of the business transaction. F-05's user update changes its target-row lock from `FOR UPDATE` to `FOR NO KEY UPDATE`; this still serializes user changes while allowing the audit insert's foreign-key key-share lock and prevents two administrators changing each other's accounts from deadlocking. TEST-419 includes a concurrent two-administrator case and must fail with the old lock.

`POST /api/admin/departments` and `POST /api/delegations/:id/cancel` must move their existing write and validation into a transaction that also inserts the audit event. Their existing success and error status codes do not change. Department creation and delegation cancellation are therefore atomic with their corresponding audit rows.

## 2. Access and API

Only an administrator may read audit events. Other roles receive 403 and anonymous callers receive 401. Reading the log does not create an audit event. The administrator sees events in newest-first order and may filter by action, actor id, target type, target id and a Bangkok calendar-day range. Filters only narrow the result.

| Method and path | Success |
|---|---|
| `GET /api/admin/audit-log` | 200 `{ "events": [...], "page": { "limit", "nextCursor" } }` |

Query parameters are optional: `action`, `actorId`, `targetType`, `targetId`, `from`, `to`, `limit` (1–100, default 50) and an opaque `cursor`. Repeated or malformed parameters give 422 with `fields`; an unknown action or target type is invalid. `from` and `to` use `YYYY-MM-DD` Bangkok calendar days. A cursor is stable for the returned ordering and cannot widen visibility.

Each event contains exactly `id`, `action`, `actor`, `targetType`, `targetId`, `context` and `createdAt`. `actor` is `{ id, name, role }` for a signed-in actor. `context` is a fixed allow-listed object containing only safe identifiers and before/after values needed to explain the action; it never contains credentials, typed comments/free text or raw request bodies. Department names are the one permitted master-data text value because they explain a department create/change event.

Checks are ordered: valid session, administrator role, query validation, then the database read. Unexpected failures use the existing safe 500 JSON body. The route is read-only and does not change request visibility, notifications or request history.

## 3. UI

Administrators get an **Audit log** link under the administrator navigation and the `/admin/audit-log` page. Other roles do not get the link and the API still refuses direct access.

The page has a heading **Audit log**, filters for action, actor, target type, From and To, **Apply filters**, **Clear filters**, a table with action, actor, target, context and time, and **Next page** when `nextCursor` is present. It has loading, empty, error and **Retry** states. Times are displayed in Bangkok time. Context is rendered as text, never as HTML.

The page works with the keyboard in reading order, keeps focus on the button used for filtering or retrying, announces loading, empty and successful results in one polite status region, and reports errors in an alert. At 375, 768 and 1280 pixels it has no horizontal page scrolling; the table may scroll inside its own box.

## 4. Data and migration

Add an `AuditEvent` table through one additive migration. Required fields are `id`, `action`, `actorId` (nullable), `targetType`, `targetId` (nullable), `contextJson`, `createdAt`; add indexes for `createdAt`, `action`, `actorId` and `(targetType, targetId)`. The `actorId` foreign key uses `onDelete: Restrict`; deactivating a user changes no audit row, and users are never deleted by the application. Existing rows are preserved and no backfill is created. The migration and all event writes must work with existing data.

## 5. Acceptance criteria and tests

| AC | Observable outcome | Test |
|---|---|---|
| AC-419 | Each mandatory supported action writes exactly one event in the same transaction; the concurrent F-05 user-change case is deadlock-safe with `FOR NO KEY UPDATE`. | TEST-419 |
| AC-420 | Failed validation, anonymous calls and refused authorization create no event. | TEST-420 |
| AC-421 | Events contain the exact action, actor, target, Bangkok-displayable timestamp and allow-listed context. | TEST-421 |
| AC-422 | No event contains a password, hash, session id, token, connection string or unrestricted request body. | TEST-422 |
| AC-423 | Audit events are append-only; the application has no update or delete route. | TEST-423 |
| AC-424 | Event creation is atomic with the business action: a failed transaction leaves neither the action nor its event. | TEST-424 |
| AC-425 | Only administrators can read the log; anonymous and non-administrator calls receive the specified errors with no event data. | TEST-425 |
| AC-426 | The API returns the exact event fields, newest-first ordering and stable cursor pagination. | TEST-426 |
| AC-427 | Valid filters narrow results; invalid or repeated filters return 422 with field errors and cannot widen the result. | TEST-427 |
| AC-428 | Date filters use whole Bangkok calendar days and boundary timestamps correctly. | TEST-428 |
| AC-429 | The administrator page provides the specified filters, table, loading, empty, error and retry states. | TEST-429 |
| AC-430 | The page is keyboard usable, restores focus after actions, announces status and exposes errors as alerts. | TEST-430 |
| AC-431 | At 375, 768 and 1280 pixels the page has no horizontal overflow and no serious or critical axe-core violation. | TEST-431 |
| AC-432 | The additive migration preserves existing data and applies cleanly; indexes and event writes work after migration. | TEST-432 |

## 6. Definition of Done

- This contract is reviewed and approved before application code or migration work begins.
- AC-419 to AC-432 have matching tests and evidence; optional actions are explicitly reported if not implemented.
- The server, client and browser suites pass, with raw red/green output and a traceability update.
- The migration is tested on a database containing existing data; row counts and relevant checksums are recorded.
- No secret or credential appears in code, event context, logs, screenshots or evidence.
- SRS, feature inventory, System SDS and traceability are updated without removing earlier references.
- Both teammates review the implementation PR before F-18 is reported complete.
