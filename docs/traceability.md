# PurchaseFlow Traceability Matrix

Version 2.32. Requirement, feature or responsibility, sprint, acceptance criteria and test references. Sprint 1 actual results are in `docs/sprints/sprint-1/results.md`; Sprint 2 results are in `docs/sprints/sprint-2/results.md`; Sprint 3 results are in `docs/sprints/sprint-3/results.md`. F-07 server and browser tests are executed at commit `fc0189f`; F-08, F-09, F-10, F-11 and F-12 are implemented and merged into `staging`. F-13 API and browser tests are executed at `c537b70`; remaining red/full-server/migration evidence is tracked there. F-17 and F-14 are implemented and merged into `staging`. F-15 implementation and targeted tests are recorded at commit `10dd36d`; remaining coverage and migration evidence gaps are recorded in Sprint 3 results. Lab 7 baseline revisions are retained; Lab 7 is implemented at commit `5a8969d`, reviewed and merged into `staging` through Pull Request #93, with results in `docs/labs/lab-07/results.md`. Version 2.29 merges `staging` into the release candidate and keeps the release-integration tests TEST-INT-01 to TEST-INT-04. F-16 is implemented and merged into `staging` through Pull Request #105 (merge commit `26faa4c`); its Definition of Done is incomplete, see Sprint 3 results. F-18 is implemented and merged into `staging` through Pull Requests #104 (`72f94bd`) and #106 (delegation events, `c97c703`); its Definition of Done is incomplete, see Sprint 3 results. F-19 is merged through Pull Requests #99 (`11c330b`) and #100 (`ee7d173`); AC-409 (TEST-409) is verified on the release candidate (full browser suite 91 of 91, moderate/minor axe findings and untested states in `docs/sprints/sprint-3/F-19-ac409-limitations.md`) and is confirmed for the release by the release record. F-20 local verification is recorded at `ee7d173`; public deployment and UAT remain pending.

| Requirement | Feature or responsibility | Sprint | AC | Tests / results |
|---|---|---|---|---|
| FR-01 | F-02 | 1 | AC-13 to AC-15, AC-22, AC-23 | TEST-16 to 22, 31, 32, 71 |
| FR-02 | F-02 | 1 | AC-16, AC-17, AC-23 | TEST-23 to 25, 71 |
| FR-03 | F-02 | 1 | AC-18 to AC-20, AC-23 | TEST-26 to 29, 71 |
| FR-04 | F-04 | 1 | AC-33, AC-38 | TEST-51, 74 |
| FR-05 | F-06 | 2 | AC-58 to AC-73 | TEST-93 to TEST-105 |
| FR-06 | F-04 | 1 | AC-34, AC-35 | TEST-52, 53, 55 |
| FR-07 | F-03 | 1 | AC-24, AC-28, AC-32 | TEST-36, 41, 72 |
| FR-08 | F-03 | 1 | AC-25, AC-32 | TEST-37, 38, 72 |
| FR-09 | F-03 | 1 | AC-25 | TEST-37, 54 |
| FR-10 | F-04 | 1 | AC-33, AC-35 | TEST-51, 54 |
| FR-11 | F-03, F-04 | 1 | AC-24, AC-25, AC-36 | TEST-36, 37, 54, 57 |
| FR-12 | F-04 | 1 | AC-35 | TEST-56 |
| FR-13 | F-03 | 1 | AC-26, AC-32 | TEST-39, 73 |
| FR-14 | F-02 | 1 | AC-17 | TEST-25 |
| FR-15 | F-05 | 1, 3 | AC-39 to AC-44, AC-221 | TEST-61 to 67, 75, 252 |
| FR-16 | F-01 | 1 | AC-01 to AC-05, AC-12 | TEST-01 to 07, 70 |
| FR-17 | F-07 | 2 | AC-74 to AC-99 | TEST-106 to TEST-131 |
| FR-18 | F-08 | 2 | AC-100 to AC-116 | TEST-132 to TEST-147 |
| FR-19 | F-09 | 2 | AC-117 to AC-140 | TEST-148 to TEST-171 |
| FR-20 | F-10 | 2 | AC-141 to AC-159 | TEST-172 to 190 |
| FR-21 | F-11 | 2 | AC-160 to AC-179 | TEST-191 to TEST-208 |
| FR-22 | F-12 | 2 | AC-180 to AC-200 | TEST-211 to TEST-231 |
| FR-23 | F-13 | 3 | AC-201 to AC-221 | TEST-232 to TEST-252 (API and browser executed; remaining coverage gaps recorded in Sprint 3 results) |
| FR-24 | F-14 | 3 | AC-321 to AC-336 | TEST-352 to TEST-367 |
| FR-25 | F-15 | 3 | AC-389 to AC-403 | TEST-389 to TEST-403 (targeted suite executed; coverage gaps recorded in Sprint 3 results) |
| FR-26 | F-16 | 3 | AC-337 to AC-357 | TEST-368 to TEST-388 (implemented, merged in #105; API and browser test status and open evidence in Sprint 3 results) |
| FR-27 | F-17 | 3 | AC-300 to AC-320 | TEST-331 to TEST-351 |
| FR-28 | F-18 | 3 | AC-419 to AC-432 | TEST-419 to TEST-432 (implemented, merged in #104 and #106; test status and open evidence in Sprint 3 results) |
| FR-29 | Lab 7 maintenance | 7 | L7-01 to L7-11 | L7-TEST-01 to L7-TEST-11 (executed at `5a8969d`: `server/tests/lab7/reopen.test.ts`, `e2e/requests/reopen.spec.ts`) |
| BR-01 | F-02 | 1 | AC-14 | TEST-18, 34 |
| BR-02 | F-02 | 1 | AC-14 | TEST-18, 34 |
| BR-03 | F-02 | 1 | AC-14 | TEST-19, 34 |
| BR-04 | F-02 | 1 | AC-14 | TEST-20, 33, 34 |
| BR-05 | F-02, F-17, F-14 | 1, 3 | AC-13, AC-303, AC-321, AC-326 | TEST-16, 17, 23, 334, 352, 357 |
| BR-06 | F-02 | 1 | AC-19 | TEST-27 |
| BR-07 | F-03, F-16 | 1, 3 | AC-27, AC-345 | TEST-40, 376 |
| BR-08 | F-03 | 1 | AC-29 | TEST-42, 43, 44 |
| BR-09 | F-03 | 1 | AC-25 | TEST-38 |
| BR-10 | F-02, Lab 7 | 1, 7 | AC-17, L7-01, L7-06 | TEST-24, L7-TEST-01, 06 |
| BR-11 | F-02, F-03, F-04, F-06, F-11, Lab 7 | 1, 2, 7 | AC-18, AC-24, AC-25, AC-36, AC-60, AC-162, L7-04, L7-05 | TEST-26, 36, 37, 54, 57, 95, 191, L7-TEST-04, 05 |
| BR-12 | F-04, F-06, F-08, F-09, F-10, F-11, F-12, F-13, F-17, F-14, F-15, Lab 7, F-16 | 1, 2, 3, 7 | AC-35, AC-37, AC-70, AC-73, AC-102, AC-112, AC-115, AC-116, AC-129, AC-131, AC-147, AC-149, AC-150, AC-167, AC-172, AC-189, AC-202, AC-204, AC-216, AC-300, AC-301, AC-302, AC-307, AC-320, AC-328, AC-332, AC-397, L7-03, L7-10, AC-340, AC-350 | TEST-55, 56, 58, 103, 104, 134, 144, 146, 147, 160, 162, 178, 180, 181, 196, 201, 220, 233, 235, 247, 331, 332, 333, 338, 351, 359, 363, 397, L7-TEST-03, 10, 371, 381; TEST-INT-01, TEST-INT-02 (release integration, `docs/sprints/release/`) |
| BR-13 | F-01, F-05, F-15 | 1, 3 | AC-07, AC-40, AC-394, AC-395 | TEST-10, 11, 63, 394, 395 |
| BR-14 | F-02 | 1 | AC-15 | TEST-22 |
| BR-15 | F-02, F-17 | 1, 3 | AC-14, AC-304, AC-306 | TEST-21, 34, 335, 337 |
| BR-16 | F-05, F-15 | 1, 3 | AC-42, AC-396 | TEST-66, 396 |
| BR-17 | F-03, F-06, F-11, F-12, F-13, F-14, F-16 | 1, 2, 3 | AC-30, AC-66, AC-169, AC-185, AC-214, AC-329, AC-348 | TEST-45, 99, 198, 216, 245, 360, 379 |
| BR-18 | F-02 | 1 | AC-17, AC-20 | TEST-25, 29 |
| BR-19 | F-13, F-16 | 3 | AC-201 to AC-221, AC-345, AC-348 | TEST-232 to TEST-252 (partial execution; gaps recorded in Sprint 3 results); TEST-376, 379 (see Sprint 3 results, F-16) |
| BR-20 | F-14 | 3 | AC-321 to AC-324, AC-326 | TEST-352 to 355, 357 |
| BR-21 | F-06 | 2 | AC-58 to AC-73 | TEST-93 to TEST-105 |
| BR-22 | F-09 | 2 | AC-117 to AC-123 | TEST-148 to TEST-154 |
| BR-23 | F-09 | 2 | AC-124 to AC-127, AC-132, AC-137 | TEST-155 to 158, 163, 168; TEST-INT-02 (release integration, `docs/sprints/release/`) |
| BR-24 | F-10 | 2 | AC-141 to AC-146 | TEST-172 to TEST-177; TEST-INT-03 (release integration, `docs/sprints/release/`) |
| BR-25 | F-10 | 2 | AC-152, AC-153 | TEST-183, 184 |
| BR-26 | F-11, F-16 | 2, 3 | AC-160 to AC-179, AC-343, AC-346 | TEST-191 to TEST-208, 374, 377; TEST-INT-04 (release integration, `docs/sprints/release/`) |
| BR-27 | F-12, F-16 | 2, 3 | AC-180 to AC-187, AC-347 | TEST-211 to TEST-218, 378 |
| BR-28 | F-12 | 2 | AC-188 to AC-192 | TEST-219 to TEST-223 |
| BR-29 | F-13, F-14, Lab 7, F-16 | 3, 7 | AC-201 to AC-221, AC-322, AC-325, L7-04, L7-06, L7-07, AC-343, AC-344, AC-346, AC-351, AC-352 | TEST-232 to TEST-252 (partial execution; gaps recorded in Sprint 3 results); TEST-353, 356; L7-TEST-04, 06, 07; TEST-374, 375, 377, 382, 383 (see Sprint 3 results, F-16) |
| BR-40 | F-17 | 3 | AC-300 to AC-305, AC-307, AC-308, AC-312, AC-320 | TEST-331 to 336, 338, 339, 343, 351 |
| BR-41 | F-17 | 3 | AC-310 | TEST-341 |
| BR-42 | F-14 | 3 | AC-321 to AC-331 | TEST-352 to 362 |
| BR-43 | F-16 | 3 | AC-337 to AC-344, AC-347, AC-350 to AC-352 | TEST-368 to 375, 378, 381 to 383 (see Sprint 3 results, F-16) |
| BR-44 | F-16 | 3 | AC-345 to AC-348 | TEST-376 to 379 (see Sprint 3 results, F-16) |
| BR-45 | F-15 | 3 | AC-389 to AC-398 | TEST-389 to TEST-398 (targeted execution; migration and race coverage gaps recorded) |
| BR-46 | F-15 | 3 | AC-389 to AC-398 | TEST-389 to TEST-398 (targeted execution; migration and race coverage gaps recorded) |
| BR-47 | F-18 | 3 | AC-419 to AC-432 | TEST-419 to TEST-432 (implemented, merged in #104 and #106; test status and open evidence in Sprint 3 results) |
| NFR-01 | F-01, F-06, F-07, F-08, F-09, F-10, F-11, F-12, F-13, F-17, F-14, F-15, F-16 | 1, 2, 3 | AC-08, AC-26, AC-34, AC-37, AC-39, AC-68, AC-84, AC-105, AC-114, AC-126, AC-127, AC-146 to AC-148, AC-168, AC-193, AC-202, AC-307, AC-328, AC-394, AC-340 | TEST-12, 39, 53, 58, 62, 101, 116, 137, 145, 157, 158, 177 to 179, 197, 224, 233, 338, 359, 394, 371 |
| NFR-02 | F-04, F-06, F-07, F-08, F-09, F-10, F-11, F-12, F-13, F-17, F-14, F-15, F-16 | 1, 2, 3 | AC-35, AC-70, AC-73, AC-80, AC-84, AC-102, AC-103, AC-106, AC-112, AC-126, AC-129, AC-131, AC-147, AC-149, AC-150, AC-167, AC-172, AC-188, AC-189, AC-191, AC-216, AC-300, AC-301, AC-307, AC-311, AC-328, AC-332, AC-397, AC-340, AC-344, AC-350 | TEST-55, 56, 103, 104, 112, 116, 134, 135, 138, 144, 157, 160, 162, 167, 178, 180, 181, 196, 201, 219, 220, 222, 247, 331, 332, 338, 342, 359, 363, 397, 371, 375, 381 |
| NFR-03 | F-01 | 1 | AC-06 | TEST-08, 09 |
| NFR-04 | R-02, F-07, F-09, F-10, F-11, F-12, F-13, F-17, F-14, F-15, F-16 | 1, 2, 3 | AC-10, AC-14, AC-48, AC-83, AC-119 to AC-122, AC-144, AC-166, AC-168, AC-191, AC-203, AC-215, AC-306, AC-312, AC-314, AC-323, AC-328, AC-391, AC-395, AC-338, AC-340, AC-349 | TEST-14, 18 to 21, 83, 115, 150 to 153, 175, 195, 197, 222, 234, 246, 337, 343, 345, 354, 359, 391, 395, 369, 371, 380 |
| NFR-05 | R-06, F-07, F-08, F-09, F-10, F-11, F-12, F-13, F-17, F-14, F-15, F-16 | 1, 2, 3 | AC-53, AC-87, AC-88, AC-97, AC-109, AC-140, AC-159, AC-174, AC-199, AC-219, AC-319, AC-335, AC-403, AC-357 | TEST-88, 119, 120, 129, 141, 171, 190, 203, 230, 250, 350, 366, 403, 388 |
| NFR-06 | F-02, F-03, F-06, F-11, F-14, F-16 | 1, 2, 3 | AC-18, AC-24, AC-25, AC-29, AC-31, AC-64, AC-66, AC-70, AC-169, AC-177, AC-323, AC-324, AC-338, AC-339, AC-345 | TEST-26, 36, 37, 42 to 44, 46, 97, 99, 103, 198, 206, 354, 355, 369, 370, 376 |
| NFR-07 | F-04, F-06, F-07, F-08, F-09, F-10, F-11, F-12, F-13, F-17, F-14, F-15, F-16 | 1, 2, 3 | AC-33, AC-38, AC-61, AC-70, AC-73, AC-80, AC-85, AC-100, AC-101, AC-102, AC-103, AC-104, AC-112, AC-115, AC-116, AC-134, AC-154, AC-162, AC-172, AC-195, AC-205, AC-211, AC-216, AC-315, AC-327, AC-331, AC-390, AC-399, AC-342, AC-346, AC-349 | TEST-51, 74, 95, 103, 104, 112, 117, 132, 133, 134, 135, 136, 144, 146, 147, 165, 185, 192, 201, 226, 236, 242, 247, 346, 358, 362, 390, 399, 373, 377, 380 |
| NFR-08 | F-02 | 1 | AC-21 | TEST-30 |
| NFR-09 | R-02, R-05, F-07, F-09, F-10, F-11, F-12, F-13, F-17, F-15, F-16 | 1, 2, 3 | AC-45 to AC-51, AC-92, AC-130, AC-133, AC-151, AC-176, AC-194, AC-196, AC-203, AC-216, AC-306, AC-310, AC-311, AC-394, AC-398, AC-340, AC-344, AC-345 | TEST-80 to 86, 124, 161, 164, 182, 205, 225, 227, 234, 247, 337, 341, 342, 394, 398, 371, 375, 376 |
| NFR-10 | R-06, F-06, F-07, F-08, F-09, F-10, F-11, F-12, F-13, F-17, F-14, F-15, F-16 | 1, 2, 3 | AC-52, AC-53, AC-71 to AC-73, AC-87, AC-88, AC-91, AC-98, AC-108, AC-110, AC-139, AC-140, AC-158, AC-159, AC-171, AC-175, AC-198, AC-199, AC-218, AC-219, AC-318, AC-319, AC-335, AC-402, AC-403, AC-356, AC-357 | TEST-87, 88, 104, 105, 119, 120, 123, 130, 140, 142, 170, 171, 189, 190, 200, 204, 229, 230, 249, 250, 349, 350, 366, 402, 403, 387, 388 |
| NFR-11 | R-01, R-04, F-20 | 1, 3 | AC-11, AC-410 to AC-418 | TEST-15, manual check M-01, TEST-410 to TEST-418 |
| NFR-12 | R-03, F-07, R-05 | 2 (early check in 1) | AC-54, AC-55 (early), AC-86 | TEST-89, 90 (early), TEST-118 |
| NFR-13 | F-01, R-05 | 1 | AC-04, AC-05, AC-47 | TEST-06, 07, 82 |

### F-18 linked quality requirements

F-18 also contributes to the existing quality requirements without replacing earlier references: NFR-01 (administrator session/role enforcement), NFR-02 (no unauthorized data), NFR-04 (safe JSON errors), NFR-05 and NFR-10 (responsive and accessible audit-log UI), NFR-07 (database persistence), and NFR-09 (safe handling of user text and secrets). These are verified by AC-422, AC-425, AC-427, AC-429 to AC-432 and TEST-422, TEST-425, TEST-427, TEST-429 to TEST-432.

## Uncovered requirements

F-11 final verification at commit `8ca0b20`: server TEST-191 to TEST-199 and browser TEST-200 to TEST-205 passed. Red/green and full-suite output are recorded in `docs/sprints/sprint-2/tdd/` and `docs/sprints/sprint-2/test-output/`. F-13 implementation is in progress: API TEST-232 to TEST-247 and TEST-251 to TEST-252 pass, and browser TEST-248 to TEST-250 pass at the current branch. F-15 implementation and targeted tests are recorded in `docs/sprints/sprint-3/results.md`; full server output is recorded, while a valid browser red run and a true from-staging migration application remain unavailable, and the known coverage gaps are listed there.

F-07 server tests TEST-106 to TEST-118 and TEST-124 to TEST-128 (18 passed) and browser tests TEST-119 to TEST-123 and TEST-129 to TEST-131 (8 passed) have executed at commit `fc0189f`. F-08 tests TEST-132 to TEST-147 are implemented and recorded in `docs/sprints/sprint-2/results.md`; the server and client suites are green and the Playwright run is recorded there. F-09 AC-117 to AC-140 are implemented, TEST-148 to TEST-171 passed, and the branch was merged into `staging` (merge commit `7d50cdc`). F-10 AC-141 to AC-159 are implemented, TEST-172 to TEST-190 passed, and the branch was merged into `staging` (merge commit `f7dd9d7`). F-11 AC-160 to AC-179 (TEST-191 to TEST-208) are implemented, verified at commit `8ca0b20` and merged into `staging` (merge commit `301a65c`). F-12 AC-180 to AC-200 are implemented, TEST-211 to TEST-231 passed at commit `41ec23e`, and merged into `staging` (merge commit `d2f3067`). F-13 is implemented and merged into `staging` through Pull Request #78 (merge commit `45f8f05`); its coverage gaps are recorded in Sprint 3 results. F-17 AC-300 to AC-320 are implemented, TEST-331 to TEST-351 passed at commit `fde6754`, and the branch was merged into `staging` (merge commit `61361dd`); the manual spreadsheet check of its Definition of Done passed on 29 November 2026. F-14 AC-321 to AC-336 are implemented and TEST-352 to TEST-367 passed at commit `c8da87e`, then merged into `staging` (merge commit `f599e68`). Results are in `docs/sprints/sprint-3/results.md`. F-15 implementation and targeted tests are recorded in Sprint 3 results; remaining gaps are explicitly listed there. F-16 (AC-337 to AC-357, TEST-368 to TEST-388) is implemented and merged into `staging` (#105). F-18 (AC-419 to AC-432) is implemented and merged (#104, #106). F-19 (AC-404 to AC-409) is merged (#99, #100); TEST-409 is added on `feature/F-19-ac409`. F-20 local checks are merged (#101); release checks remain pending. The Definition of Done of F-16, F-18, F-19 and F-20 is not complete; the open items are listed in `docs/sprints/sprint-3/results.md`.
