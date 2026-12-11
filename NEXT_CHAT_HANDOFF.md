# Next Chat Handoff — CodeMayhem

> **Read this file first when starting a new CodeMayhem chat.** It is an operating brief, not a substitute for checking the current repository. Re-fetch the branch, pull request, CI status, and relevant source files before making changes.

Last handoff update: 2026-12-11  
Repository: `ObscureOps/codemayhem-frontend`  
Active implementation branch: `fix/production-hardening`  
Base/integration branch: `fix/backend-frontend-alignment`  
Do not use `main` as the current implementation baseline. Do not merge into `main` without explicit approval.

## 1. What the next chat must do first

Start with a fresh audit. Do not immediately start coding based only on this handoff.

1. Confirm repository and branch access. Inspect the open PR:
   - [Production hardening PR #4](https://github.com/ObscureOps/codemayhem-frontend/pull/4)
   - [Active PocketBase integration branch](https://github.com/ObscureOps/codemayhem-frontend/tree/fix/backend-frontend-alignment)
   - [Production hardening branch](https://github.com/ObscureOps/codemayhem-frontend/tree/fix/production-hardening)
2. Fetch the latest branch commit, PR diff, PR review comments, mergeability, and GitHub Actions status. The last recorded status in this handoff is not guaranteed to be current.
3. Compare `fix/production-hardening` against `fix/backend-frontend-alignment`. Identify exactly which files changed and whether any changes were subsequently edited, reverted, or superseded.
4. Read these files in full before changing architecture or API behavior:
   - `PROGRESS.md`
   - `CONTRACT.md`
   - `POCKETBASE.md`
   - `README.md`
   - `src/api/client.ts`
   - `src/api/capabilities.ts`
   - `backend/pocketbase/pb_hooks/codemayhem.pb.js` (read-only reference; do not edit)
   - `backend/pocketbase/README.md`
   - `src/features/problems/templates.ts`
   - `src/pages/FreestylePage.tsx`
   - `src/features/freestyle/FreestyleWorkspace.tsx`
   - `src/pages/OAuthCallbackPage.tsx`
   - `src/context/AuthContext.tsx`
   - `package.json` and `.github/workflows/ci.yml`
5. Inspect the full source tree and all imports/references before declaring files obsolete. Search for SurrealDB, `.surql`, Vite starter assets, stale feature claims, dead components, and unused hooks/styles. Do not delete a file merely because a text search finds no obvious import; check dynamic imports, route registration, tests, build configuration, and generated/static usage.
6. Run the checks available in the environment: `npm ci`, `npm run build`, and `npm run lint`. Add tests where useful. Report exact commands and outcomes; never claim a check ran if it did not.
7. Write a short audit update to `PROGRESS.md` before or alongside implementation: current commit, verified CI, completed items, remaining gaps, and any changed estimates.

## 2. Ownership boundary — PocketBase

**The backend team owns PocketBase hook implementation and deployment.**

The frontend chat/agent must not edit, replace, deploy, or apply changes to:
- `backend/pocketbase/pb_hooks/codemayhem.pb.js`
- PocketBase Admin UI collection rules
- the live PocketBase database or schema

The hook file is reference material for understanding the existing backend contract. The frontend agent may:
- inspect/read it to understand actual behavior;
- write a proposed JavaScript patch in a separate handoff document or code block when requested;
- specify endpoint requirements and security requirements in `CONTRACT.md` / `POCKETBASE.md`;
- update frontend API calls to match an agreed and backend-confirmed contract.

If a backend fix is needed, provide the backend team with a clearly scoped JS proposal and tests/acceptance criteria. Do not silently commit the proposal into the live hook file.

### Backend endpoint dependency

The frontend currently expects an authenticated endpoint:

`GET /api/codemayhem/profiles/{id}`

Expected response fields only: `id`, `name`, `created`. This is a backend implementation dependency. Confirm that the backend has implemented and deployed it before assuming profile lookups work. Do not claim it is live merely because the frontend references it.

The current frontend contract also expects these problem routes:
- `GET /api/codemayhem/problems`
- `GET /api/codemayhem/problems/{id}`
- `POST /api/codemayhem/problems`
- `PATCH /api/codemayhem/problems/{id}/meta`
- `PATCH /api/codemayhem/problems/{id}/judge`
- `DELETE /api/codemayhem/problems/{id}`
- `POST /api/codemayhem/problems/{id}/submit`

Check actual route names in the current hook and API client. If they differ, document the mismatch and coordinate with backend before changing either side.

## 3. PocketBase collection/security context

The user supplied a PocketBase collection export through the Admin UI (PocketBase v0.43.1). Use the actual export/current Admin UI state as the authority; this summary is not a substitute for inspecting a newly supplied export.

Important previously identified risks in that export:

- `problems` list/view rules allowed authenticated users to read records containing `harness` and `solution`. PocketBase API rules are record-level, not field-level. Private judge data must not remain readable in the public collection.
- Direct `problems` create/update/delete rules allowed owners to bypass custom route validation.
- `solved` create/update were owner-scoped, allowing a user to forge a solved record through the collection API unless locked.
- `users` list/view rules exposed other auth records, including email, unless restricted.
- `problem_judges` was locked, which is the intended private storage model.
- `attempted` owner-scoped rules were broadly appropriate.

Backend/admin requirements are documented in `POCKETBASE.md`:
1. Move existing `problems.harness` and `problems.solution` into matching `problem_judges` records, verify transfer, then remove public judge fields.
2. Lock all direct `problems` collection API rules after the custom routes and matching frontend are deployed.
3. Keep `problem_judges` direct rules locked.
4. Lock `solved` create/update; keep owner list/view and owner delete only if reset is intended.
5. Lock `users` list and restrict auth-record view to owner; expose other users' display names only through a sanitized backend endpoint.
6. Preserve owner-scoped `attempted` access.

**Do not apply these rules yourself.** The backend owner must back up, migrate, deploy, and test them.

## 4. Current implementation status from the previous audit

These are engineering estimates recorded by the previous audit, not measured line/file completion percentages. Reassess them after the fresh audit.

| Area | Previous estimate | Meaning |
|---|---:|---|
| Backend implementation | ~70% | Core PocketBase route/judge logic existed in the inspected hook, but security, transactions, rate limiting, and live verification remained |
| Frontend implementation | ~65% | Main pages and workflows existed, but capability mismatches, error handling, UX gaps, and tests remained |
| End-to-end verified | ~25–30% | Build/lint had passed on the base branch, but live PocketBase/compiler/OAuth/judging integration was not verified |
| Full platform scope | ~50% | Competitive/social features such as battles, rankings, and community were not implemented on the active branch |

Do not present these numbers as current fact until you have checked the latest branch and CI.

## 5. Work already attempted on `fix/production-hardening`

Verify each item in the actual PR diff before relying on it:

- C starter harness was adjusted to avoid including `solution.c` while the compiler separately builds `src/*.c`; prototypes were added to align with strict missing-prototype compiler flags.
- OAuth callback handling was changed to avoid a React StrictMode effect replay issue.
- AuthContext sign-in/sign-out callbacks were stabilized.
- Freestyle request-size checks were added with a conservative 12 KiB budget against a compiler request limit previously found to be 16 KiB.
- Root README was replaced with CodeMayhem-specific setup/verification guidance.
- Active authoring UI's obsolete `problem.surql` reference was removed.
- `CONTRACT.md`, `POCKETBASE.md`, and `PROGRESS.md` were updated to state the backend ownership boundary and API/security requirements.
- The attempted PocketBase hook modification was reverted. The hook should match the base branch unless a later explicit user-approved change says otherwise.
- A sanitized profile route is a required backend dependency; the frontend's use of it must be checked against the current client. Earlier handoff work changed some profile references, so inspect the exact current implementation rather than assuming it is consistent.

Known verification limitation: previous notes did not establish a live PocketBase request, Google OAuth round-trip, compiler integration run, or full end-to-end test. Check current CI and run local checks before claiming success.

## 6. Remaining gaps — priority order

### P0 — Security and backend coordination
- Confirm actual deployed PocketBase rules, not only exported JSON or documentation.
- Confirm public problem list/detail routes never expose private harness/reference solution to non-authors.
- Confirm direct problem collection CRUD is denied after coordinated rollout.
- Confirm direct `solved` create/update is denied; only judge endpoint can award/update solved records.
- Confirm users cannot list other auth records or read their email through REST.
- Confirm the sanitized profile endpoint exists, requires auth, and returns only safe fields.
- Ensure the frontend does not call a backend endpoint that has not been implemented/deployed.
- Keep `PROBLEM_JUDGING_AVAILABLE=false` until the backend and compiler contract has passed staging tests.

### P1 — Correctness and compiler integration
- Reconcile C/Bash support with frontend problem language types and templates. The inspected compiler snapshot supported C and Bash; frontend problem language types still included Java/SQLite.
- Ensure unsupported Java/SQLite problems cannot expose enabled submission controls.
- Verify exact compiler payload, file names, endpoint paths, request caps, stdin behavior, output caps, timeout, and response schema.
- Verify C starter harness and solution compile together using the actual deployed compiler.
- Verify Bash harness invokes/sources the candidate as expected.
- Current judge design previously inspected ran the harness with empty stdin for reference and candidate; confirm whether this is still true and whether it meets the intended product test model.
- Fix frontend error classification if backend returns PocketBase error objects rather than the custom result shapes expected by the UI.
- Reconcile stale UI copy that claims exact output matching or skip-already-solved behavior if actual backend behavior differs.

### P1 — Backend reliability (backend team owns implementation)
- Make problem + judge creation atomic or safely recoverable.
- Make dependent-record deletion atomic or safely recoverable.
- Handle concurrent unique `(author, problem)` solve writes.
- Add API-side rate limiting, quotas, and abuse controls for public compiler submissions.
- Document and test output normalization policy.
- Do not implement these in the frontend hook; send backend JS proposals separately when asked.

### P2 — Frontend correctness and UX
- Verify OAuth callback fix in React StrictMode and on a real OAuth redirect; ensure intended protected-route deep links are preserved.
- Ensure auth token expiration/401 handling updates AuthContext immediately, not only storage.
- Add a route fallback for unknown URLs if still missing.
- Verify reset-solved behavior against backend rules and product intent.
- Review profile display behavior if the sanitized route is unavailable or fails.
- Verify 12 KiB guard includes the complete serialized request and all files/stdin; align workspace import UI messages and limits.
- Revisit 2 MB legacy file limits and any remaining compiler request-size mismatch.
- Verify no stale references to unavailable battles, leaderboard, community, Java, or SQLite capabilities are presented as live functionality.

### P2 — Cleanup and documentation
- Audit stale snapshots and documentation: `UI-SOURCE.txt`, `repomix-backend-compiler.md`, historical SurrealDB references, old feature docs, and old setup notes. Mark historical snapshots clearly; do not delete useful audit evidence without confirmation.
- Inspect orphan candidates previously identified: `useMultiFileEditor.ts`, `useResizablePanes.ts`, `DiffView.tsx`, `diff.ts`, `diff.selftest.ts`, unused Vite assets/styles. Confirm no runtime/test/build references before removal.
- Remove unused imports/styles/assets only after confirming they are truly unused.
- Update `PROGRESS.md` and this handoff after substantive work.

### P3 — Automated verification
- Add unit tests for API response mapping, error classification, problem hash/solved status, compiler request-size validation, and OAuth callback behavior.
- Add backend contract tests with fixtures or a staging PocketBase instance.
- Add compiler integration tests for supported languages and error cases.
- Add end-to-end tests for OAuth, author/non-author permissions, problem creation/edit/delete, submission acceptance/rejection, and solved reset.
- CI currently had only frontend install/build/type-check/lint coverage in the previous audit. Confirm current workflow before stating this.

## 7. Compiler snapshot findings to re-verify

The repository contains `repomix-backend-compiler.md`, a packed source snapshot rather than a live/deployed compiler repository. The prior audit found:
- routes for health/root, allowed files, and batch language execution; no WebSocket/live stdin route in the inspected server;
- C and Bash support in the snapshot;
- strict C compilation flags including missing-prototype warnings as errors;
- compiler request body limit around 16 KiB;
- no compiler-service authentication/rate limiting identified in the inspected snapshot;
- runtime sandbox/resource limits and a hard-coded `shlite` path that needs deployment verification.

Treat these as snapshot findings only. Do not infer the deployed service has the same code or configuration. The compiler repository itself was not connected during the previous audit.

## 8. Working rules for the next chat

- Make changes on `fix/production-hardening` or a clearly named child branch; never silently work on `main`.
- Preserve the backend ownership boundary.
- Read the exact current file before editing it. Avoid blind string replacements.
- Keep changes small and reviewable. Do not mix large cleanup with security fixes in one commit.
- Do not claim a feature works because the UI compiles.
- Distinguish: code implemented, CI passed, staging verified, and production deployed. These are four different statuses.
- Never invent backend route behavior or assume a collection rule has been applied.
- For each PocketBase dependency, state clearly whether it is a frontend expectation, a backend code change proposal, or a live Admin UI change (the frontend agent must not apply the latter two).
- After each meaningful change, update this handoff and `PROGRESS.md`.
- Before finishing, report changed files, commit/PR, checks actually run, checks that failed or remain pending, and any backend action required.

## 9. Useful repository links

- [Production hardening branch](https://github.com/ObscureOps/codemayhem-frontend/tree/fix/production-hardening)
- [Active PocketBase integration branch](https://github.com/ObscureOps/codemayhem-frontend/tree/fix/backend-frontend-alignment)
- [Draft PR #4](https://github.com/ObscureOps/codemayhem-frontend/pull/4)
- [Progress](./PROGRESS.md)
- [API contract](./CONTRACT.md)
- [PocketBase deployment/security checklist](./POCKETBASE.md)
- [Backend PocketBase README](./backend/pocketbase/README.md)

---

**First instruction to the next chat:** perform the fresh repository/PR/CI audit in Section 1, reconcile the findings with this handoff, update progress, and only then choose the next implementation task.
