# Feature contract F-19: Accessibility and responsive hardening

Version 1.0. This contract defines the final hardening checks for the main administrative screens. It does not change request visibility, authorization, persistence or business rules.

Linked requirements: NFR-05 and NFR-10. Depends on the existing UI features and their server contracts. The work is complementary to the accessibility and responsive checks already attached to individual feature contracts.

## Scope

- The administrator **Users** and **Departments** pages remain usable at 375, 768 and 1280 CSS pixels.
- Tables and forms do not create horizontal page scrolling.
- Keyboard users can reach and operate the tested controls; after create, edit, cancel, assignment and role changes, focus remains on a meaningful control.
- Serious and critical axe-core violations are fixed. Moderate or minor findings are recorded as known limitations rather than silently omitted.
- The final evidence includes representative screenshots and unchanged test output.

## Acceptance criteria and tests

| ID | Acceptance criterion | Test |
|---|---|---|
| AC-404 | The administrator Users page waits for its data, has no horizontal page scrolling at 375, 768 or 1280 px, and has no serious or critical axe-core violation. | TEST-404 / `F19-TEST-01` |
| AC-405 | The administrator Departments page has no horizontal page scrolling at the same widths and has no serious or critical axe-core violation in loading, populated and validation-error states. | TEST-405 |
| AC-406 | Keyboard-only users can create, edit and cancel a department and change a user's role or department without relying on colour or a pointer. | TEST-406 |
| AC-407 | After each successful or cancelled action, focus returns to the initiating or resulting control; success is announced politely and errors are exposed as alerts with field messages. | TEST-407 |
| AC-408 | The evidence set contains screenshots of the Users and Departments pages at representative widths and of the important success/error states. | TEST-408 |
| AC-409 | The targeted tests and the final full browser suite pass on the release commit; any remaining moderate/minor axe findings and untested states are listed in the final report. | TEST-409 |

## Definition of Done

- The contract is committed before any additional F-19 implementation or test work.
- Each test is executed and recorded in Sprint 3 results with its tested commit and raw output.
- Full client and Playwright suites pass on the final release commit.
- The final report names any remaining limitations instead of claiming F-19 complete early.

