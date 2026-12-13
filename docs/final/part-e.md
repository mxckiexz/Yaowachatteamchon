# Part E. Demonstration video

The video is not recorded yet. Every field below marked TO FILL must be completed after recording. The video is submitted separately as a YouTube link with viewing allowed for everyone who has the link.

## E.1 Video record

| Item | Value |
|---|---|
| Video title | TO FILL after recording |
| Access link (YouTube, "anyone with the link can view") | TO FILL after recording |
| Length | TO FILL after recording (must be at most 4 minutes; section 3.5 of the specification says a maximum of 4 minutes, section 2 says at most 10 minutes, so the plan uses 4) |
| Release or commit assessed in the video | TO FILL after recording. The final release tag or commit is not decided (see the front page). |
| Deployed application shown | TO FILL after recording. The production service at https://sad61263d-4d7hbszvwq-as.a.run.app was running the old revision `b909a19` at the time of writing, without the Sprint 3 features; its database was reachable again at 08:17 UTC on 13 December 2026 after an outage (Part D, FD-01). If no Sprint 3 release is deployed at recording time, say so in the video and show the local build, and write that here. |
| Version identification shown in the video | TO FILL after recording (for example the commit returned by `/api/version`, or the output of `git rev-parse --short HEAD`) |
| Presenters | Aphisaimai Kulpaibutr and Thanwarat Chanthana, both on screen, TO FILL to confirm after recording |
| Recording date | TO FILL after recording |

## E.2 Timestamp index

TO FILL after recording. Replace the planned times of E.3 with the real ones.

| Time | Content | Presenter |
|---|---|---|
| TO FILL | Introduction: team, theme, final version | TO FILL |
| TO FILL | Major journey with persisted result | TO FILL |
| TO FILL | Business rule rejection | TO FILL |
| TO FILL | Failure or forbidden case, backend evidence | TO FILL |
| TO FILL | Closing: completion and known limitations | TO FILL |

## E.3 Proposed 4-minute outline

This is a plan, not a record. The suggested segments of the specification are introduction, product demonstration (major journeys, persisted result, rule rejection) and closing. Slides may introduce context but program execution must be shown. Both students speak and operate the application on screen. Do not show real passwords; use the synthetic demo accounts and keep the password off the screen.

| Planned time | Segment | Content | Presenter |
|---|---|---|---|
| 0:00 to 0:30 | Introduction | Team Yaowachatteamchon, theme 5, PurchaseFlow (equipment purchase approval). Name the release or commit under test and show where the version is read (`/api/version` or the commit shown by the build). | Both: Aphisaimai names the team and theme, Thanwarat names the version |
| 0:30 to 1:10 | Requester journey | Log in as Ploy. Create a request, save a draft with the reason missing, press Submit and show the refusal that names the missing fields (rule rejection 1, F-02 AC-19). Complete it and submit. | Aphisaimai operates, Thanwarat narrates the rule |
| 1:10 to 1:50 | Approver journey | Log in as Somchai. Open the review queue. Press Reject with no reason and show the refusal. Reject with a reason, then approve another request. Show the history. | Thanwarat operates, Aphisaimai narrates |
| 1:50 to 2:30 | Business rule across features | A request of 12,000.00 baht is refused with fewer than 2 approval steps (F-14, BR-42). As the administrator save a two-step chain. The request is approved in two steps (F-13). Then show a delegate approving for Somchai (F-16) and the audit log entry (F-18). | Aphisaimai operates the amount rule and chain, Thanwarat the delegation and audit log |
| 2:30 to 3:10 | Persistence and access restriction | Reload the page and log in again to show saved data. Stop and start the API, or redeploy if possible, and show the data again. In a terminal show the API answering 401 without a session, 403 for a requester on `/api/admin/users` and 404 for another user's request. Do not show the password. | Thanwarat shows persistence, Aphisaimai shows the API checks |
| 3:10 to 3:30 | Admin and reports | Administrator Users page (deactivate and activate), Departments, Reports totals. | Aphisaimai |
| 3:30 to 4:00 | Closing | Completion: 19 of 20 features implemented and tested, F-20 (release and deployment verification) not complete. Known limitations: production outage (stopped Cloud SQL instance) and no Sprint 3 deployment (FD-01), Sprint 3 not released to `main` (release PR #114 open), no independent UAT of the final release, no password reset. Say what is open and what the next step is. | Both: Thanwarat states the completion, Aphisaimai states the limitations |

Recording notes for the students:

- Record the real running product, not slides. Keep slides to the introduction only.
- Do not run the two presenters through a video-conference call. Both should appear to work together.
- Check the time of the finished video: at most 4 minutes.
- After upload, set the video to allow viewing by anyone with the link, and test the link in a private window.
- Then fill E.1 and E.2 and remove the words TO FILL.
