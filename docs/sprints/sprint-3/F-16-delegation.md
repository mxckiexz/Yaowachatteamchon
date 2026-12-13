# Feature contract F-16: Delegation

Contract version 1.3, 29 November 2026. Implementation is in progress on the F-16 feature branch; final evidence is pending. Implements FR-26.

Linked requirements: FR-26, BR-07, BR-12, BR-17, BR-19, BR-26, BR-27, BR-29, BR-43, BR-44, NFR-01, NFR-02, NFR-04, NFR-05, NFR-06, NFR-07, NFR-09 and NFR-10. Depends on F-13 (approval steps), and uses F-03 (decisions), F-04 (visibility and history), F-05 (accounts), F-11 (return), F-12 (notifications) and F-17 (reports, only in the checks of AC-350). The implementations of F-13 and F-17 must be in `staging` before F-16 is implemented. The Lab 7 maintenance contract (reopen a rejected request) resets the steps of a request; the rule of this contract for `decidedByDelegate` applies to that reset too, in whichever of F-16 and Lab 7 is implemented second. If F-13 changes how a step is assigned or decided, or if F-15 (departments) limits who may approve, this contract must be revised.

## Change log

| Version | Date | Change |
|---|---|---|
| 1.0 | 29 November 2026 | Initial F-16 contract proposed for review. Revises F-11 BR-26, F-12 BR-27 and F-13 BR-29 for delegates. |
| 1.1 | 29 November 2026 | After the merge of the Lab 7 contract: a reopen of a rejected request also clears `decidedByDelegate` (section 3, AC-345, AC-346, TEST-377). The revisions of F-11 and F-13 are renumbered to 1.4. |
| 1.2 | 29 November 2026 | Review of Pull Request 84: AC-343 and TEST-374 say which decisions one delegate may make; the results that equal those of the assigned approver are named; the locks of create, cancel and decision are stated (TEST-370, TEST-379); the answer for a bad delegation id on the cancel route is stated (AC-341, TEST-372). |
| 1.3 | 29 November 2026 | Second review of Pull Request 84: the date format in responses and the check of the delegate account during create are stated. The System SDS and the F-12 dependency text are brought up to date. |

## 1. Feature design

With F-13, only the approver assigned to the current step can decide it. When that approver is away, the request waits. F-16 lets an approver name another approver who may decide for them during a period.

**BR-43:** An approver may delegate to one other active approver for a period of Bangkok calendar days, both days included, of at most 30 days. Two periods of the same delegator that are not cancelled do not overlap. Only the delegator can cancel a delegation. While a delegation is effective, the delegate may approve, reject or return a `SUBMITTED` request whose current step is assigned to the delegator, and the delegator keeps the same right. A delegation is not passed on, and it does not change what anyone may see.

**BR-44:** A delegate must not decide a step when the delegate is the requester, is assigned to any step of that request's chain, or has already decided a step of that request since it was last submitted. A decision made by a delegate records the delegate as the actor and the delegator as the approver they acted for.

A delegation is **effective** when it is not cancelled, today in Thailand (the fixed offset `+07:00`, as in F-17) is between its start and end day, and both accounts are active approvers. This is checked at the moment of each action, so no job has to start or end a delegation.

BR-44 keeps BR-19: every step of a request is approved by a different person.

- The step stays assigned to the delegator. The chain does not change after submit (BR-29).
- A delegation applies only to configured steps. A request with an empty chain can already be decided by any approver other than the requester (F-03).
- An approver may receive delegations from several approvers, and may delegate while holding a delegation. Rights are never passed on: if A delegates to B and B delegates to C, C gets nothing from A.
- A delegation cannot be edited. The delegator cancels it and creates a new one. Delegations are never deleted.

This revises three earlier rules and the criteria that repeat them:

- **F-13 BR-29, AC-207 and AC-217**, and **F-11 BR-26 and AC-164:** where they say that only the current step's approver sees the controls or acts, a delegate under BR-43 and BR-44 may too.
- **F-12 BR-27, AC-180 and AC-182:** that delegate is notified too (section 3).
- The **F-13 step response** gets one extra field for a step that a delegate decided.

Out of scope: delegation by an administrator for an approver, delegating only some requests or amounts, delegation by department (F-15), a filter in the review queue for delegated steps, telling the delegate when a delegation is created, and an audit record of creating or cancelling a delegation (F-18 may add it).

## 2. UI specification

A new page `/delegations`, with a **Delegations** link in the navigation, for approvers only. Other roles that open the address are sent to their start page, as for the other approver pages.

| Part | Specification |
|---|---|
| New delegation | A form with **Delegate** (a list of the other active approvers by name), **Start date**, **End date** and a **Delegate** button. Field errors appear beside their fields and the typed values stay |
| Delegated by you | A table with delegate, start, end and status in text (`Scheduled`, `Active`, `Ended`, `Cancelled`), newest first. A scheduled or active row has **Cancel**, which asks for confirmation (**Confirm cancel**, **Keep delegation**) |
| Delegated to you | The same table with the delegator instead of the delegate, and no action |
| Loading and errors | `Loading...` while the page loads; a load error shows an alert with **Retry**; an error of an action shows in a `role="alert"` element and nothing typed is lost; while a request is being sent its button is disabled |
| Empty tables | `You have not delegated to anyone.` and `Nobody has delegated to you.` |
| Announcements | One mounted polite `role="status"` region announces `Delegation created.` and `Delegation cancelled.` |

On the request detail page:

- When the viewer may decide the current step as a delegate, the text `You are acting for {delegator name}.` is shown before the decision and return controls.
- A step decided by a delegate shows `Decided by {delegate name} for {assigned approver name}.`
- A history entry of a delegate shows `{actor name} for {delegator name}`.
- A user who may not act sees no decision or return control, as before.

All controls have visible labels and work with the keyboard in reading order. After **Keep delegation** the focus returns to the **Cancel** button. After a cancel the focus moves to the **Delegated by you** heading. Status and meaning are not told by colour only. At 375, 768 and 1280 px there is no horizontal page scrolling (a table may scroll inside itself).

## 3. API specification

Every route needs a session. The delegation routes are for approvers: a requester or an administrator gets 403. State-changing routes use the existing origin check.

| Method and path | Request | Success |
|---|---|---|
| `GET /api/delegations/candidates` | none | 200 `{ "approvers": [ { "id": 7, "name": "Malee" } ] }`: the other active approvers, by name |
| `GET /api/delegations` | none | 200 `{ "given": [...], "received": [...] }`: the caller's own delegations only, newest first |
| `POST /api/delegations` | `{ "delegateId": 7, "startDate": "2026-12-01", "endDate": "2026-12-05" }` | 201 `{ "delegation": ... }` |
| `POST /api/delegations/:id/cancel` | none | 200 `{ "delegation": ... }` |

A delegation is exactly `{ id, delegator: { id, name }, delegate: { id, name }, startDate, endDate, status, createdAt, cancelledAt }`. In responses `startDate` and `endDate` are strings in the form `YYYY-MM-DD`, without a time or a time zone. `status` is `SCHEDULED`, `ACTIVE`, `ENDED` or `CANCELLED`, calculated from the dates and `cancelledAt`. No email address is returned by these routes.

Order of checks for **create**:

| Order | Condition | Response |
|---|---|---|
| 1 | Foreign `Origin` | 403 (existing) |
| 2 | No valid session | 401 (existing) |
| 3 | Not an approver | 403 (existing) |
| 4 | `delegateId` is not another active approver; a date is missing, not `YYYY-MM-DD` or not a real day; the start is before today; the end is before the start; the period is longer than 30 days | 422 `VALIDATION_ERROR` with `fields.delegateId`, `fields.startDate` or `fields.endDate` |
| 5 | The period overlaps another of the caller's delegations that is not cancelled | 409 `DELEGATION_OVERLAP` |

The caller is always the delegator; a `delegatorId` sent by the client is ignored. Two creations of the same delegator that run at the same time cannot both store overlapping periods. Two approvers who delegate to each other at the same time both succeed.

**Cancel** checks origin, session and role as above, then answers 404 `NOT_FOUND` when the id is not a number, the delegation does not exist or the caller is not its delegator, and 409 `DELEGATION_NOT_ACTIVE` when it is already cancelled or has ended.

**Approve, reject and return** keep their routes, bodies and order of checks (F-13 and F-11). Only the check of the current step changes. When the current step is assigned to someone else:

| Condition | Response |
|---|---|
| The caller has no effective delegation from the assigned approver | 403 `NOT_CURRENT_APPROVER` (existing) |
| The caller has one, but BR-44 forbids this request | 403 `DELEGATE_NOT_ALLOWED` |
| The caller has one and BR-44 allows it | The action continues as for the assigned approver |

- A requester who is also a delegate gets the existing answer of the route for their own request (403 `SELF_APPROVAL` for approve and reject, 404 for return).
- The transaction of the decision checks again, after the request row is locked, that the caller may still act. It locks the delegation it relies on, so a cancel comes either before the check, and the decision is refused with 403 `NOT_CURRENT_APPROVER` or 409, or after the decision.
- The decision applies only to the step that was current when the request was first checked. If another decision moved the chain in between, the answer is 409 `ILLEGAL_TRANSITION` or 403 `NOT_CURRENT_APPROVER`, and nothing changes. So a call can never decide a later step than the one it was made for during that race.
- A refused call changes nothing.

**Records.** For a decision or return made by a delegate, the history entry stores the delegate as `actor` and also the delegator; for an approval or rejection the step also stores the delegate.

- A history entry in responses has the extra field `onBehalfOf: { id, name }` **only** when a delegate made it.
- A step in responses has the extra field `decidedByDelegate: { id, name }` **only** when a delegate decided it. This extends the F-13 step response.
- `GET /api/requests/:id` has the extra field `actingFor: { id, name }` **only** when the caller may decide the current step now as a delegate.
- A return, and a Lab 7 reopen of a rejected request, reset the steps, including `decidedByDelegate`; the history keeps both names.

All other response fields, and the list, review queue, dashboard and report responses, are unchanged.

**Notifications (BR-27).** When a step of a configured chain becomes current, at submit or after an approval, the assigned approver is notified as before. If that approver has an effective delegation at that moment to a delegate whom BR-44 allows for this request, the delegate gets the same notification. The actor is the requester, as in F-13. The requester is notified as before, with the delegate as actor when the delegate decided. Creating or cancelling a delegation creates no notification.

**Transactions and locks.** All at the default isolation level (READ COMMITTED).

- **Create** runs in one transaction. It first locks the delegator's `User` row with `FOR NO KEY UPDATE`, then reads the delegator's delegations that are not cancelled, checks the overlap and inserts. Two creations of one delegator therefore run one after the other, and the second one sees the first row. `FOR UPDATE` must not be used here: the insert checks the foreign key to the delegate's row, which takes a key-share lock, so two approvers who delegate to each other at the same time could deadlock. `FOR NO KEY UPDATE` allows that lock. The same transaction checks that the delegate is another active approver. It does not lock the delegate's row, because that lock could make two approvers who delegate to each other wait for each other. A change of the delegate's role or active state that commits after this check is not refused here: the delegation is then not effective, because effectiveness is checked again at every action.
- **Cancel** is one conditional update of the delegation row: it sets `cancelledAt` only when the row belongs to the caller, `cancelledAt` is null and the end day is not before today. When no row changes, the route answers 404 or 409 as above.
- **Approve, reject and return** by a delegate keep the request row lock of F-13 (`FOR UPDATE`). After it, the transaction locks the delegation row it relies on with `FOR SHARE` and both `User` rows with `FOR SHARE`, then checks again that the delegation is effective and that BR-44 allows the caller. The step is changed by a conditional update on the id of the step that was current at the first check, with status `CURRENT`; when no row changes, the whole call changes nothing. A cancel needs the delegation row, so it waits for a decision that holds it, and a decision that locks the row after a cancel sees `cancelledAt`.
- The order is always the request row, then the delegation row, then the `User` rows. Create and cancel lock no request row.

## 4. Data and migration

- New table `Delegation(id, delegatorId, delegateId, startDate, endDate, createdAt, cancelledAt)`. `startDate` and `endDate` are dates without a time. Both users are foreign keys with restricted delete, and the two are different users.
- New nullable column `ApprovalStep.decidedByDelegateId` and new nullable column `RequestHistory.onBehalfOfId`.

The migration only adds. It has no backfill: existing steps and history entries were made by the assigned approver or actor, and stay empty in the new columns. It must be run and checked on a database with existing requests, steps and history.

**F-05** is unchanged. The role and active state of a delegate can be changed at any time; the delegation then stops being effective, and is effective again if the account is an active approver again within the period. An assigned approver with a current or waiting step of a submitted request stays protected as in F-13.

**Demo data.** There are two approver accounts. A delegate must not be part of the chain (BR-44), so delegation can be shown with a chain that contains only one of them. To show it on a request that needs two or more steps (F-14), an administrator must give a third account the approver role.

## 5. Acceptance criteria

| AC | Observable outcome |
|---|---|
| AC-337 | An approver creates a delegation to another active approver; it is stored with the stated fields and shows `Scheduled` or `Active` according to its dates. A `delegatorId` sent by the client is ignored. |
| AC-338 | Each invalid delegate or date gives 422 with the stated field and nothing is stored. A period of 30 days is accepted and 31 days is refused. |
| AC-339 | An overlapping period gives 409. A period that starts the day after another ends, and a period that overlaps only a cancelled one, are accepted. Simultaneous creations of one delegator never store an overlap, and two approvers delegating to each other at the same time both succeed. |
| AC-340 | Without a session the routes give 401, requesters and administrators get 403, and a foreign origin is refused. A user sees only the delegations they gave or received. Only the delegator can cancel; anyone else, also the delegate, gets 404. No response has an email address. |
| AC-341 | A scheduled or active delegation can be cancelled and is kept; cancelling a cancelled or ended one gives 409; a non-numeric or unknown id gives 404. |
| AC-342 | A delegation is effective from 00:00 of its start day to 23:59:59 of its end day in Thailand, whatever the time zone of the server. |
| AC-343 | When BR-44 allows, an effective delegate can approve the delegator's current step, whether it is an intermediate or the final step of its chain, and can reject or return it. One delegate never decides two steps of the same request since its last submit, so the two cases are shown on different requests. The request status, the step statuses and which step becomes current are the same as when the assigned approver acts. The delegator can still do the same. |
| AC-344 | There is no right before the start, after the end or after a cancel, when either account is inactive or no longer an approver, on a step of another approver, or through a second delegation: 403 `NOT_CURRENT_APPROVER`, nothing changes. |
| AC-345 | A delegate who is assigned to any step of the chain, or has already decided a step since the last submit, gets 403 `DELEGATE_NOT_ALLOWED`; the requester cannot act as a delegate. No request ever has two steps decided by the same person. After a return, or a Lab 7 reopen, and a new submit the rule is applied again from the start. |
| AC-346 | A delegate's decision or return stores the delegate as actor with the delegator, the response fields appear only then, the assigned approver of the step is unchanged, and a return or a Lab 7 reopen clears the step field and keeps the history. |
| AC-347 | When a step becomes current, the assigned approver and an effective, allowed delegate are each notified once; a delegate who is not effective or not allowed is not notified; a refused action notifies nobody; the requester is notified with the delegate as actor; unconfigured requests are unchanged. |
| AC-348 | When the assigned approver and the delegate act at the same time, one action wins. A decision that runs with a cancel of the delegation either finishes before the cancel or changes nothing. A call never decides a later step because the chain moved while it was running. |
| AC-349 | If writing the history or a notification fails, the request, its steps and notifications are unchanged. |
| AC-350 | A delegation changes nothing in what anyone can see: lists, review queue, dashboard counts, reports and detail visibility are the same. `actingFor` appears only on the detail of a request the caller may decide now as a delegate. |
| AC-351 | A request with an empty chain behaves exactly as before, with or without delegations. |
| AC-352 | An administrator can change the role or active state of a delegate, which makes the delegation ineffective; the F-13 protection of an assigned approver is unchanged. |
| AC-353 | In the UI an approver creates, sees and cancels delegations; the navigation link and the page are for approvers only. |
| AC-354 | The loading, empty, load error with Retry, field error, action error and disabled button states are as specified. |
| AC-355 | In the UI an allowed delegate sees `You are acting for` and the controls; a delegate who is not allowed sees none; steps and history show who acted for whom. |
| AC-356 | The delegation page and the delegate's decision work with the keyboard only, with names, focus and announcements as specified. |
| AC-357 | At 375, 768 and 1280 px there is no horizontal page scrolling and axe-core reports no serious or critical violation. |

## 6. Software test specification

**Test setup.** The API tests create their own requesters, administrator and approvers, with as many approvers as a test needs, and remove them afterwards, also when a test fails, together with their delegations, requests, steps, history and notifications. They do not change the demo accounts. A delegation that has already ended cannot be created through the API, so a test that needs one stores it directly in the database. The test of the day limits (TEST-373) gives the rule fixed dates and times, so it does not depend on when it runs. Other tests count their dates from today in Thailand. The browser tests use the demo accounts and a chain that contains one of the two demo approvers, and cancel the delegations they create.

| Test | AC | Level | Precondition and input | Expected result |
|---|---|---|---|---|
| TEST-368 | AC-337 | API integration | Create delegations starting today and later, with a `delegatorId` of another user in the body | 201 with exact fields; `ACTIVE` and `SCHEDULED`; the caller is the delegator |
| TEST-369 | AC-338 | API integration | Self, requester, administrator, inactive and unknown delegate; missing, badly formed and impossible dates; start yesterday; end before start; 30 and 31 days | 422 with the stated field, no row; 30 days accepted |
| TEST-370 | AC-339 | API integration | Overlapping, touching and adjacent periods; overlap with a cancelled one; many rounds of two simultaneous creations, and of two approvers delegating to each other | 409 or 201 as stated; never two overlapping rows; no server error and no deadlock. The test must fail when the lock of the delegator row is removed |
| TEST-371 | AC-340 | API/security integration | Anonymous, requester, administrator, foreign origin; lists of three approvers; cancel by the delegate and by a third approver | 401, 403, 403; own rows only; 404; no email address in any response |
| TEST-372 | AC-341 | API integration | Cancel scheduled and active ones, then again; cancel an ended one; cancel a non-numeric and an unknown id | 200 with the row kept; 409; 404 `NOT_FOUND` |
| TEST-373 | AC-342 | Unit and API integration | Times just before and after the first and last moment in Thailand, with the server zone set to UTC and to other zones | Effective exactly within the days |
| TEST-374 | AC-343 | API integration | Separate two-step requests: on one the delegate approves the intermediate step, on another the final step; on further requests the delegate rejects and returns; the delegator also acts | Same request status, step statuses and next current step as when the assigned approver acts. History and notifications have the same actions, types and recipients, except for what this contract states for a delegate: the actor, `onBehalfOf`, `decidedByDelegate` and the extra notification to an allowed delegate |
| TEST-375 | AC-344 | API/security integration | Scheduled, ended, cancelled, inactive and role-changed accounts, another approver's step, and A to B to C | 403 `NOT_CURRENT_APPROVER`; nothing changes |
| TEST-376 | AC-345 | API/security integration | Delegate assigned to a later and to an earlier step; delegate of two approvers who decided step 1; requester as delegate; return and submit again | `DELEGATE_NOT_ALLOWED` or the requester answer; one person never decides two steps; allowed again after the new submit |
| TEST-377 | AC-346 | API integration | Approve, reject and return by a delegate and by the assigned approver; read detail and history before and after a return, and, when Lab 7 is implemented, before and after a reopen of a request that a delegate rejected | Extra fields only for the delegate's actions, with exact keys |
| TEST-378 | AC-347 | API integration | Submit and intermediate approval with effective, scheduled and disallowed delegates; a refused action; an unconfigured request | Exactly the stated notification rows and actors |
| TEST-379 | AC-348 | API integration | Over many rounds, start two actions 0 to 40 ms apart: assigned approver and delegate; decision and cancel; the assigned approver of step 1 and a delegate of the approvers of steps 1 and 2 | The stated outcomes in every round. The test must fail when the checks inside the transaction, the lock of the delegation row or the step condition are removed |
| TEST-380 | AC-349 | API integration | Force the history and then the notification insert to fail during a delegate's decision | 500 and full rollback |
| TEST-381 | AC-350 | API/security integration | Compare lists, queue, dashboard, report and detail with and without a delegation, for each role | Identical, except `actingFor` where stated |
| TEST-382 | AC-351 | API integration | Unconfigured requests with delegations present | F-03, F-11 and F-12 behaviour |
| TEST-383 | AC-352 | API integration | Change role and active state of a delegate and back; try the same for an assigned approver | Allowed and effective accordingly; `APPROVER_IN_USE` as before |
| TEST-384 | AC-353 | Browser end to end | An approver creates, sees and cancels; the delegate sees it under **Delegated to you**; a requester and an administrator open the address | As stated |
| TEST-385 | AC-354 | Browser end to end | Delay and fail the routes with route interception; empty tables; invalid dates; overlap; double click | Each state as stated |
| TEST-386 | AC-355 | Browser end to end | The delegate opens and approves a request; an excluded delegate opens another | Text, controls, step and history lines as stated |
| TEST-387 | AC-356 | Browser accessibility | Create, cancel, keep and a delegate's approval with the keyboard only | Names, focus and announcements as stated |
| TEST-388 | AC-357 | Browser responsive and accessibility | 375, 768 and 1280 px with rows, errors and the acting-for text; run axe | As stated |

## 7. Definition of Done

- This contract is reviewed and approved before implementation. A later change gets a new version and a change-log entry.
- Tests are written first. The red output (against the code without the feature) and the green output are stored unchanged under `docs/sprints/sprint-3/tdd/`; a test that guards a new rule fails without the feature.
- Every AC has its test, and the server suite, client tests, type check and build pass.
- Raw server and Playwright terminal output is stored under `docs/sprints/sprint-3/test-output/`. Browser tests are run locally because CI does not run Playwright.
- The race tests (TEST-370 and TEST-379) are shown to fail when the protection they test is removed.
- The migration is additive and is run and checked on a database with existing requests, steps and history.
- The SRS, feature inventory, traceability matrix and System SDS agree with the implementation, and the Sprint 3 results table records every AC, test, actual result and commit.
- The implementation Pull Request closes the F-16 Issue, is reviewed and approved by Thanwarat before merge, and is merged into `staging`.
