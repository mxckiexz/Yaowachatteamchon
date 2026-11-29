# Feature contract F-15: Departments

Contract version 1.1, 29 November 2026. Contract only, for review before implementation. Implements FR-25.

Linked requirements: FR-25, BR-12, BR-13, BR-16, BR-45, BR-46, NFR-01, NFR-02, NFR-04, NFR-05, NFR-07, NFR-09 and NFR-10. Depends on F-01 (session), F-05 (user administration) and F-04 (request visibility). F-17 reports and F-13/F-16 approval chains are deliberately unchanged. If a later feature filters requests or chooses approvers by department, this contract must be revised.

## Change log

| Version | Date | Change |
|---|---|---|
| 1.0 | 29 November 2026 | Initial F-15 contract proposed for review. Defines department administration and one department for every user. |
| 1.1 | 29 November 2026 | Clarifies assignment locking, validation, inline user-row controls, fixture upsert behavior and safe department data. |

## 1. Feature design

Departments organise users; they do **not** change request ownership, BR-12 visibility, approval assignment, notification recipients, dashboard counts or reports in this feature. A user's department is current account data, not a value copied to a request or its history.

**BR-45:** Every user belongs to exactly one active department. A department has a unique code of 2 to 12 upper-case letters, digits or hyphens, and a name of 1 to 100 visible characters after trimming. Department codes are compared case-insensitively and are stored upper-case. A user cannot be assigned to an inactive department.

**BR-46:** Only an administrator creates or changes departments and assigns a user's department. A department with one or more users cannot be made inactive. Departments are never deleted. The administrator cannot change their own user record through F-05, including its department; another administrator must do it. Existing users are assigned to one active `GENERAL` department by the additive migration.

- An administrator may rename a department or change its code while it is in use; user membership is kept by the immutable department id.
- An active department may have no users. Its code stays reserved even if it is inactive.
- Changing a user's department changes no request, approval step, history, notification or session. It takes effect for later reads of that user.
- F-05 role and activation rules, especially `SELF_CHANGE` and `APPROVER_IN_USE`, remain in force. The check for an unknown or inactive department happens only after those existing checks that can refuse the user update; basic `departmentId` validation occurs earlier as shown in the order table.

Out of scope: user self-service department changes, deleting a department, department-specific visibility, department budgets, copying a department into a request, filtering reports by department, and using a department to select approvers or delegates.

## 2. UI specification

The navigation shows **Departments** only to administrators and links to `/admin/departments`. A requester or approver who opens that URL is redirected to their existing home page; an anonymous visitor is redirected to login.

### Departments page

- The page has an **Add department** form: **Code**, **Name** and an **Add department** button.
- It lists departments in code order with code, name, `Active` or `Inactive` text and the number of assigned users. Every active or inactive state is shown with text, not colour alone.
- An administrator can open **Edit** for a department, change code and name, then use **Save changes** or **Cancel**. The form retains typed values after a validation or server error.
- An empty state reads `No departments yet.` A loading state reads `Loading departments...`. A load error is an alert with **Retry**. Action errors are alerts, and action buttons are disabled only while their own request is running.
- One permanently mounted polite `role="status"` announces `Department created.` and `Department updated.` after success. Focus returns to **Add department** after creation, to **Edit {code}** after cancelling an edit, and to the updated row after saving.

### User administration page

- The administrator's user table shows a **Department** column.
- Each user row has a labelled **Department** select containing active departments only. A successful user update reloads that row and shows the department name; there is no separate user editor form.
- A department cannot be cleared from a user. The administrator's own existing **self-change** protection still applies.

All controls work with keyboard alone. At 375, 768 and 1280 px there is no horizontal page scrolling; a wide table may scroll inside its own container. Axe-core must report no serious or critical violation on the navigation, form and list.

## 3. API specification

All routes need a valid session. State-changing routes use the existing origin check. Department responses contain no email address, password hash, session or request data.

| Method and path | Caller | Request | Success |
|---|---|---|---|
| `GET /api/departments` | any signed-in user | none | 200 `{ "departments": [{ id, code, name }] }`, active departments only, code order |
| `GET /api/admin/departments` | ADMIN | none | 200 `{ "departments": [{ id, code, name, isActive, userCount }] }`, all departments, code order |
| `POST /api/admin/departments` | ADMIN | `{ "code": "PROC", "name": "Procurement" }` | 201 `{ "department": { id, code, name, isActive, userCount } }` |
| `PATCH /api/admin/departments/:id` | ADMIN | `{ "code"?: "PROC", "name"?: "Procurement", "isActive"?: true }` | 200 `{ "department": ... }` |
| `PATCH /api/admin/users/:id` | ADMIN | existing F-05 body plus optional `departmentId` | 200 existing safe user body, now with `department: { id, code, name }` |

`POST /api/auth/login` and `GET /api/auth/me` both return the same safe `department: { id, code, name }` object inside `user`. The existing administrator user list and its successful `PATCH` response also return this object. Only these user-facing endpoints gain it; request, history, approval-step, notification, dashboard and report responses do not.

### Validation and error rules

For create and department update, `code` and `name` must be strings. Code is trimmed, upper-cased and must match `^(?=.*[A-Z0-9])[A-Z0-9-]{2,12}$`, so it contains at least one letter or digit and cannot consist only of hyphens. Name is trimmed, must be 1 to 100 characters after removing surrounding whitespace, must contain at least one non-whitespace, non-zero-width character, and must not contain U+0000, C0/C1 control characters or Unicode format characters (`Cf`). Invalid fields give 422 `VALIDATION_ERROR` with the relevant `fields.code` or `fields.name` and no change.

For a department update, missing fields are unchanged. An empty body is 422 with `fields.department`. An unknown numeric id is 404 `NOT_FOUND`; non-numeric ids are 404 as in existing routes. A duplicate code gives 409 `DEPARTMENT_CODE_EXISTS` and no change. If `isActive` is supplied, it must be a boolean; otherwise the response is 422 `VALIDATION_ERROR` with `fields.isActive` and no change. For both create and update, origin, session and ADMIN checks come first; body type/format validation is next. For update, the transaction then locks and finds the department (404), checks a duplicate requested code (`DEPARTMENT_CODE_EXISTS`, 409), then refuses a requested `isActive: false` when users remain (`DEPARTMENT_IN_USE`, 409), before writing the row. Thus invalid fields always win over either 409; when a valid request both duplicates a code and deactivates an in-use department, duplicate-code 409 wins.

For `departmentId` in the existing user update:

| Order | Condition | Response |
|---|---|---|
| 1 | Foreign origin | 403 (existing) |
| 2 | No valid session | 401 (existing) |
| 3 | Caller is not ADMIN | 403 (existing) |
| 4 | Id is non-numeric | 404 `NOT_FOUND` (existing) |
| 5 | `role`/`isActive`, if supplied, has an invalid value; no recognised update field was supplied; or supplied `departmentId` is not a positive integer | 422 `VALIDATION_ERROR` (existing field messages, or `fields.departmentId`) |
| 6 | Unknown target user | 404 `NOT_FOUND` (existing) |
| 7 | Caller is target | 409 `SELF_CHANGE` (existing) |
| 8 | Existing F-05 role/active-state protections | existing response, including `APPROVER_IN_USE` |
| 9 | `departmentId` is absent | existing F-05 behaviour, with no department change |
| 10 | `departmentId` is unknown or inactive | 422 `VALIDATION_ERROR` with `fields.departmentId` |
| 11 | Valid active department | user record changes atomically with any other accepted F-05 fields |

An active department with assigned users cannot be deactivated: 409 `DEPARTMENT_IN_USE`, with no change. An inactive department is not returned by the ordinary `GET /api/departments` route and cannot be selected for a user. Administrators may still read it through the admin list. A department-only user update never evaluates or returns `APPROVER_IN_USE`; that existing refusal applies only when the accepted request deactivates the user or changes their role. When a user update assigns `departmentId`, the transaction locks that same department row (`FOR UPDATE` or `FOR SHARE`) before checking that it is active and writing the user. The department update uses the same lock, so assignment and deactivation cannot commit an inactive assignment.

## 4. Data and migration

- Add `Department(id, code, name, isActive, createdAt, updatedAt)`, with a unique case-insensitive code, and `User.departmentId` as a required foreign key to `Department`.
- The migration is additive for existing business data. It creates one active `GENERAL` department and assigns every existing user to it before making `departmentId` required. It neither changes nor creates requests, steps, histories, comments, attachments or notifications.
- Department deletion is not exposed by the application. The foreign key restricts deletion.
- Seed data creates active `GENERAL`, `PROC` and `IT` departments and assigns every seed user to one. The seed remains idempotent. The test helper `createUser` accepts an optional `departmentId`; when omitted for a new user it looks up the active `GENERAL` department and assigns it. An upsert for an existing user preserves that user's current department, so repeated fixture setup cannot move an intentionally assigned user back to `GENERAL`.

The migration must be exercised against a database that already has users, requests, approval steps and notifications. The verification records row counts/checksums for every existing table before and after.

## 5. Acceptance criteria

| AC | Observable outcome |
|---|---|
| AC-389 | The migration creates exactly one active `GENERAL` department and assigns every existing user to it without changing existing business rows; a fresh seed gives every user one active department. |
| AC-390 | An administrator creates a department with normalised code and name. The department appears in the admin list and the active list in code order. |
| AC-391 | Invalid code/name values, duplicate codes, unknown ids and malformed bodies give the stated 422, 409 or 404 response and leave rows unchanged. |
| AC-392 | An administrator edits a department's code or name; membership remains attached to the same department id. |
| AC-393 | A department with users cannot become inactive; an empty department can. Inactive departments are excluded from the ordinary active list and cannot be assigned. |
| AC-394 | Only an administrator manages departments. Anonymous callers get 401, requester/approver callers get 403, and department responses expose no email, password, session or request data. |
| AC-395 | An administrator assigns another user to an active department; the safe user list and current-user response show the resulting department. Invalid, unknown and inactive ids give 422 with no partial F-05 update. |
| AC-396 | The administrator cannot change their own department; existing self-change and approver-in-use rules retain priority. |
| AC-397 | Changing a department or a user's department changes no request ownership, visibility, approval step, history, notification, dashboard count or report result. |
| AC-398 | Department routes and user assignment are race-safe: two creates with the same code store one row; assignment and deactivation cannot leave a user assigned to an inactive department. |
| AC-399 | The administrator sees the Departments link, page, create and edit controls; other roles are redirected and see no link. |
| AC-400 | The page shows loading, empty, load-error/Retry, field-error and action-error states; typed values remain after error and duplicate action is prevented while busy. |
| AC-401 | Each user row on the administration page shows a labelled department select, displays the saved department, and excludes inactive departments. |
| AC-402 | Department create, edit, cancel and user assignment work with keyboard only; focus and the stated success announcements are correct. |
| AC-403 | At 375, 768 and 1280 px, departments and user assignment have no horizontal page scroll and axe-core finds no serious or critical violation. |

## 6. Software test specification

| Test | AC | Level | Precondition and input | Expected result |
|---|---|---|---|---|
| TEST-389 | AC-389 | Migration integration | Existing database containing users and all earlier feature rows; fresh seed | One `GENERAL`; all users assigned; counts/checksums of existing tables unchanged |
| TEST-390 | AC-390 | API integration | ADMIN creates ` proc ` / ` Procurement ` then reads both lists | 201, stored `PROC`, code-order lists |
| TEST-391 | AC-391 | API/security integration | Bad type/length/characters/U+0000, duplicate case variant, unknown id, empty body | Exact status/fields; no changed row |
| TEST-392 | AC-392 | API integration | Assign a user, rename and recode their department | Same id and membership; new code/name returned |
| TEST-393 | AC-393 | API integration | Inactivate a used department, move its user, then inactivate; try assigning it | 409 then 200; inactive excluded/rejected |
| TEST-394 | AC-394 | API/security integration | Anonymous, requester, approver and administrator calls; inspect bodies | 401/403/200 and only safe keys |
| TEST-395 | AC-395 | API integration | Valid assignment, invalid/unknown/inactive ids, combined F-05 body; inspect login, me and the user list | Exact safe department object in all three responses; 422 with no partial update |
| TEST-396 | AC-396 | API integration | ADMIN changes own department; change a protected current/waiting approver plus a department | `SELF_CHANGE`/`APPROVER_IN_USE` before unknown/inactive department validation; basic `departmentId` type validation follows the order table |
| TEST-397 | AC-397 | API integration | Snapshot request/list/detail/history/notification/dashboard/report before and after department/user changes | All feature responses and rows unchanged except safe user department data |
| TEST-398 | AC-398 | API integration | Many concurrent same-code creates; assignment versus inactivation at 0–40 ms delays | One code row; no user belongs to inactive department; no 500 |
| TEST-399 | AC-399 | Browser end to end | All three roles navigate/open `/admin/departments` | Administrator only, other outcomes as stated |
| TEST-400 | AC-400 | Browser end to end | Delay/fail list and mutation routes; invalid and duplicate form; double click | Every state, retained values and disabled action as stated |
| TEST-401 | AC-401 | Browser end to end | Assign an active department from the inline user-row select, inactivate another, reopen the user list | Label/value correct; inactive department unavailable |
| TEST-402 | AC-402 | Browser accessibility | Keyboard create/edit/cancel/assign | Focus and single status announcement as stated |
| TEST-403 | AC-403 | Browser responsive and accessibility | 375, 768, 1280 px with tables/forms/errors; axe | No page overflow or serious/critical violation |

## 7. Definition of Done

- This contract is reviewed and approved before implementation. A later change gets a version and change-log row.
- Tests are written first. Red and green terminal output is kept unchanged under `docs/sprints/sprint-3/tdd/`.
- Every AC has an executed test. Store raw full server, client and Playwright output under `docs/sprints/sprint-3/test-output/`.
- Show TEST-398 failing when the relevant transaction/lock is removed.
- Run the additive migration against existing data and record before/after row counts and checksums.
- Update SRS, feature inventory, System SDS, traceability and Sprint 3 results with the actual tested commit.
- The implementation PR closes the F-15 issue, is reviewed and approved by Aphisaimai before merge, and is merged into `staging`.
