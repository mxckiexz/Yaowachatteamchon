# Lab 7 red runs

The new tests ran against the unchanged application code of the pre-change commit
`b52bd4eaaecc814de3e2bc0e8de89dd42756a6e9` (`staging`). Only `server/tests/lab7/reopen.test.ts` and
`e2e/requests/reopen.spec.ts` were added. Run on 30 November 2026 on the author's computer with a new
temporary PostgreSQL database that was migrated and seeded. The output files are unchanged.

| File | Command | Result |
|---|---|---|
| `server.txt` | `cd server && npx vitest run tests/lab7 --reporter=verbose` | 17 failed, 0 passed |
| `browser.txt` | `npx playwright test e2e/requests/reopen.spec.ts` | 4 failed, 0 passed |

The failures come from the missing behaviour: `POST /api/requests/:id/reopen` does not exist (the API answers
404), and the request page has no "Reopen request" section. The browser setup steps (create, submit and
reject) passed. There is no compile error and no broken fixture.

`transitions-test46.txt`: TEST-46 revised for the changed requirement, run on the same unchanged code
(`cd server && npx vitest run tests/f03/transitions.test.ts --reporter=verbose`): 1 failed, because
REJECTED to DRAFT is not an allowed transition yet.
