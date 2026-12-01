# Lab 7 Part D: retrospective, contributions and AI use

## Retrospective

**These three answers are Aphisaimai's accepted wording only.** An AI assistant proposed the wording and
Aphisaimai accepted it. Thanwarat's acceptance is not recorded.

**What helped?** The partner review of the contract before any code found points that had to change, for example that approvers lose sight of a request after a reopen and that a migration was needed. Making the tests fail first showed that the old code did not have the behaviour.

**What hurt?** The work piled up and went past the due time, and `staging` did not have the fixes that were on `main`, so the code had to be merged and checked again for the release.

**What will change for the final release?** Before the next merge into `staging`, we will merge `main` back into `staging`, require an approval and a CI run there, and add Playwright to CI.

## Contributions

| Student | Work on this change, with evidence |
|---|---|
| Thanwarat Chanthana, 67070501025 | Issue #89, contract and impact analysis (#91); review of #93 with changes requested, approval and merge; review, approval and merge of release #94 |
| Aphisaimai Kulpaibutr, 67070501077 | Review and approval of contract #91; tests, implementation and evidence (#93); release candidate and release record (#94); acceptance of the release limitations; sign in for the checks on the deployed service |

No pair session was recorded.

## AI use

**AI use, Aphisaimai:** the AI coding assistant Claude Code (Anthropic) wrote and posted one review round of #91 (29 Nov 22:07); whether AI was used for the other review rounds and the approval of #91 is not recorded. For the rest of this change the assistant wrote the Lab 7 tests, the implementation, the migration and the documents of #93; ran the test suites, the migration checks and the smoke tests; resolved the conflicts of the release candidate and wrote the descriptions and comments of #93, #94 and #95 and the commit messages; clicked through the checks on the deployed service after Aphisaimai signed in and took the screenshots; collected the metrics, proposed the interpretation, the readiness verdict and the wording of the three retrospective answers, which Aphisaimai accepted, and built this report. Aphisaimai gave the instructions to publish, to open Pull Requests and to accept release limitations, and is responsible for the result.

**AI use, Thanwarat** (as stated by Thanwarat in the review of Pull Request #95 on 1 December 2026 at 20:11): OpenAI Codex using the GPT-5.6-luna model. It was used to draft clear review comments for the teammate so that the required Pull Request changes were easy to understand, to summarize the remaining work and review findings, to help divide responsibilities between the two team members, and to organize the next steps for the Lab 7 implementation, release and report. Thanwarat reviewed the generated content and made the final decisions. Codex was used as a writing and planning assistant, not as a substitute for teammate review, approval or evidence.
