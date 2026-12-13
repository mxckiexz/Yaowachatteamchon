# F-19 AC-409 limitations

Source: `e2e/quality/f19-ac409.spec.ts` (TEST-409). A normal run writes its findings only to the git-ignored `test-results/` folder; the committed `docs/sprints/sprint-3/evidence/f19/axe-moderate-minor.json` is replaced only when the run sets `F19_UPDATE_EVIDENCE=1`. axe-core is run through `@axe-core/playwright` with its default rule set, as the existing F-19 specs do, in Chromium, as the administrator. Scans: Users@375, Departments@375, Departments (validation error)@375, and the same three at 768 and 1280 px. The same test asserts that there is no serious or critical violation in any of these scans. It does not fail on moderate or minor findings.

## 1. Moderate and minor axe findings

24 finding rows (rules: `landmark-one-main`, `region` on every scanned page; `empty-table-header` on Departments only). The result is the same at 375, 768 and 1280 px. These are not fixed in F-19; they are recorded. The `region` node count depends on how many table rows exist. This table and the committed JSON come from a run on a new empty database with no other test before it (`test-output/browser-f19-ac409-evidence-clean-db.txt`): 31 nodes on Users and 16 on Departments. An earlier version of this table came from a database with extra department rows and showed 24 on Departments, with the same rules and impacts.

| Page | Width (px) | Rule | Impact | Nodes | Note |
|---|---|---|---|---|---|
| Users | 375 | `landmark-one-main` | moderate | 1 | Page has no main landmark (target: html). First target: `html`. |
| Users | 375 | `region` | moderate | 31 | Content (starting at the h1) is outside any landmark. First target: `h1`. |
| Departments | 375 | `empty-table-header` | minor | 1 | Departments table column 5 has an empty header cell. First target: `th:nth-child(5)`. |
| Departments | 375 | `landmark-one-main` | moderate | 1 | Page has no main landmark (target: html). First target: `html`. |
| Departments | 375 | `region` | moderate | 16 | Content (starting at the h1) is outside any landmark. First target: `h1`. |
| Departments (validation error) | 375 | `empty-table-header` | minor | 1 | Departments table column 5 has an empty header cell. First target: `th:nth-child(5)`. |
| Departments (validation error) | 375 | `landmark-one-main` | moderate | 1 | Page has no main landmark (target: html). First target: `html`. |
| Departments (validation error) | 375 | `region` | moderate | 16 | Content (starting at the h1) is outside any landmark. First target: `h1`. |
| Users | 768 | `landmark-one-main` | moderate | 1 | Page has no main landmark (target: html). First target: `html`. |
| Users | 768 | `region` | moderate | 31 | Content (starting at the h1) is outside any landmark. First target: `h1`. |
| Departments | 768 | `empty-table-header` | minor | 1 | Departments table column 5 has an empty header cell. First target: `th:nth-child(5)`. |
| Departments | 768 | `landmark-one-main` | moderate | 1 | Page has no main landmark (target: html). First target: `html`. |
| Departments | 768 | `region` | moderate | 16 | Content (starting at the h1) is outside any landmark. First target: `h1`. |
| Departments (validation error) | 768 | `empty-table-header` | minor | 1 | Departments table column 5 has an empty header cell. First target: `th:nth-child(5)`. |
| Departments (validation error) | 768 | `landmark-one-main` | moderate | 1 | Page has no main landmark (target: html). First target: `html`. |
| Departments (validation error) | 768 | `region` | moderate | 16 | Content (starting at the h1) is outside any landmark. First target: `h1`. |
| Users | 1280 | `landmark-one-main` | moderate | 1 | Page has no main landmark (target: html). First target: `html`. |
| Users | 1280 | `region` | moderate | 31 | Content (starting at the h1) is outside any landmark. First target: `h1`. |
| Departments | 1280 | `empty-table-header` | minor | 1 | Departments table column 5 has an empty header cell. First target: `th:nth-child(5)`. |
| Departments | 1280 | `landmark-one-main` | moderate | 1 | Page has no main landmark (target: html). First target: `html`. |
| Departments | 1280 | `region` | moderate | 16 | Content (starting at the h1) is outside any landmark. First target: `h1`. |
| Departments (validation error) | 1280 | `empty-table-header` | minor | 1 | Departments table column 5 has an empty header cell. First target: `th:nth-child(5)`. |
| Departments (validation error) | 1280 | `landmark-one-main` | moderate | 1 | Page has no main landmark (target: html). First target: `html`. |
| Departments (validation error) | 1280 | `region` | moderate | 16 | Content (starting at the h1) is outside any landmark. First target: `h1`. |

## 2. Untested states

Compared with the AC text in `F-19-accessibility-responsive-hardening.md` and what `f19-hardening.spec.ts`, `f19-complete.spec.ts` and `f19-ac409.spec.ts` execute. A state listed here is one no test in those three files exercises.

AC-404 (Users: waits for data, no horizontal scroll at 375/768/1280, no serious/critical axe):
- Covered: those three widths, after the first table row is visible. Not covered: the Users loading state, an empty user list, a load failure, very long names or emails, widths other than the three, axe after a role or department change, or the error alert shown.

AC-405 (Departments: no horizontal scroll, no serious/critical axe in loading, populated and validation-error states):
- Covered: populated state at the three widths (axe and scroll). Validation-error state: axe (serious/critical only) at the three widths in `f19-ac409.spec.ts`; no horizontal-scroll check in that state.
- Not covered: Departments loading state (axe or scroll), empty list, load failure, very long department names or codes, an edit row open while scanned, the server-side error response state.

AC-406 (keyboard-only create, edit, cancel a department; change a user's role or department):
- Covered: keyboard Enter on Edit, Save changes and Cancel for the department `F19TEST` (created through the API, not the form); `focus()` followed by `selectOption` for the user role and department of one user (Nattapong).
- Not covered: creating a department with the keyboard through the form (the only form submission by keyboard uses invalid data), Tab-order traversal of the page, keyboard selection inside the native selects (the tests set the value with `selectOption`; opening the select and choosing with arrow keys is not claimed), other users, deactivate or other row actions, "without relying on colour" (no colour-contrast or colour-only check beyond axe's default rules).

AC-407 (focus returns after each successful or cancelled action; success announced politely; errors as alerts with field messages):
- Covered: focus returns to Edit after save and after cancel, and to the role select after each role change and after the first department change; `role=status` text for department update and user update; `role=alert` for the invalid department code (message "Code must be...", `aria-invalid` on Code) and for a mocked 500 on a user update.
- Not covered: focus after a successful department create; focus after the second department change (the test restores the value without a focus assertion); focus after a failed action; a field message and `aria-invalid` for the Name field; a server-side validation error (such as a duplicate code); the polite `aria-live` attribute itself (the tests read the status text, not the attribute); announcement by a real screen reader, since none was run; announcements for any other page.

AC-408 (screenshots of Users and Departments at representative widths and states):
- Covered: the test captures `users-375`, `users-375-actions`, `users-success`, `departments-1280`, `departments-error` only when `F19_CAPTURE_SCREENSHOTS=1`; without it the test only drives the same states and does not assert that the files exist.
- Not covered: screenshots at 768 px, Departments at 375 px, Users at 1280 px, a Users error state, a loading or empty state. Screenshots are images only and are not compared to a baseline.

AC-409 and general:
- Only Chromium (Desktop Chrome project) was run; no Firefox or WebKit, no real mobile device or touch input, no browser zoom or text-size changes, no forced-colors or reduced-motion setting.
- Only the Users and Departments pages are in F-19 scope; other pages were not scanned by these specs.
- axe-core detects only part of the possible issues; no manual WCAG review and no screen reader (NVDA, JAWS, VoiceOver) check was done.
- Tests run as the seeded administrator only; other roles were not scanned on these pages.
