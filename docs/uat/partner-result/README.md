# Partner UAT result of the final release (13 December 2026)

The files in this folder were written by the partner team SerWongSerWay (PastelPulse). The product team copied them unchanged from the shared Drive folder of the partner team on 13 December 2026. They are the result of the Thai handoff in `docs/uat/partner-handoff/PurchaseFlow_UAT_Handoff.pdf`.

| File | Content |
|---|---|
| `PurchaseFlow_UAT_Result_SerWongSerWay.md` | Result report (Thai), as written by the partner team |
| `PurchaseFlow_UAT_Result_SerWongSerWay.pdf` | The same report as PDF |
| `screenshots/UAT-01-1.png` to `screenshots/UAT-06-2.png` | The 9 screenshots the report lists in its section 8.1 |

## Summary of the partner result

| Item | Value (from the partner report) |
|---|---|
| Testers | Khanatip Nokkhunthot (`Khanatip112`), Chetsada Kiatkamonwong (`JKNIGHTSX`) |
| Service | https://sad61263d-4d7hbszvwq-as.a.run.app |
| Tested commit | `5b161870a996739c250c68193eb0954290d2f6a3` (the release commit, tag `final-release`) |
| Readiness gate | `/api/ready` `{"status":"ready","db":"connected"}`, `/api/version` equal to the release commit: PASS |
| Date and time | 13 December 2026, 19:33 to 20:25 (+07:00) |
| Method | Real browser (Chromium, Playwright 1.66.0, 1440 x 1100), signed in with the 5 demo accounts |
| Cases | UAT-01, UAT-02, UAT-03, UAT-06 of the Thai handoff |
| Result | 4 of 4 cases PASS, 32 of 32 steps PASS, 0 defects |
| Verdict | **Accept** |

Requests created on production by the test: `PR-2026-0012` (UAT-01, Approved), `PR-2026-0013` (UAT-02, Approved), `PR-2026-0014` (UAT-03, Submitted after return, rejection, reopen and resubmit), `PR-2026-0015` (UAT-06, Approved by Malee for Somchai).

Observations of the partner team that are not defects:

1. The messages `Delegation created.` and `Delegation cancelled.` disappear on refresh; the table keeps the right status.
2. A draft shows `Estimated total`, not `Total`. This is by design: the server calculates the final total.
3. Older test requests (`PR-2026-0001` to `PR-2026-0011`) are still in the production database.

## Review by the product team

The product team compared the screenshots with the report. Recorded so that the evidence is not overstated:

- The screenshots support these steps directly: UAT-01 steps 4 to 6 (Approved, history `Created`, `Submitted`, `Approved by Somchai`, seen by Somchai and by the administrator), UAT-02 steps 1 and 3 (total ฿12,000.00, the 2-step message with 0 saved steps), UAT-02 final state (`PR-2026-0013` Approved in Ploy's list), UAT-03 steps 1, 4, 5 and 7 (return reason in history, quantity 3 and ฿3,600.00, rejection reason `Over budget this month`), UAT-06 steps 6 and 7 (active delegation to Malee 13 to 19 December, `Approved by Malee for Somchai`).
- Some steps the report marks PASS are not shown in a screenshot: UAT-01 step 3 (`Request not found.` for Nattapong), UAT-02 steps 4 to 8 (the 2-step chain, step 2 `Current`, the comment `Final approval`), UAT-03 steps 2, 3 and 6 (the comment, and the blocked short reasons; `UAT-03-2.png` shows the empty rejection form, not the error), UAT-03 steps 8 to 10 and UAT-06 steps 1 to 5 and 8. For these the report says the testers took screenshots for their own check that are not part of the handoff. For these steps the written report is the only evidence.
- `UAT-01-1.png` is the approver's view after the approval, not the requester's view named in the report.
- Not covered by this UAT: UAT-04, UAT-05 and UAT-07 to UAT-12 of `docs/uat/final-uat-handoff.md` (attachments, administrator users and departments, notifications, search and dashboard, reports and CSV, audit log, the full keyboard path), other browsers, mobile sizes, load. The partner report lists the same limits.
