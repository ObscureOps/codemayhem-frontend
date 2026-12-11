# CodeMayhem Frontend — Progress

Last updated: 2026-12-11

## Current milestone: protected PocketBase problem routes

**Status: implementation updated; staging/live verification still required.**

- Frontend problem list, detail, create, judge update, metadata update, delete, and submission now target the authenticated `/api/codemayhem/...` extension routes rather than direct `problems` collection CRUD.
- The hook's detail endpoint includes `harness` and reference `solution` only for the authenticated problem author. List responses omit both fields.
- Added author-only metadata update and delete routes. Delete explicitly removes related attempted and solved records and the private judge record before deleting the problem.
- Judge failures now return structured `got` compiler output/status data. Wrong-answer responses no longer return the reference output; the UI reports mismatch and shows only the user's output.
- Updated the backend README and `POCKETBASE.md` to use the owner's required **Settings → Import collections** Admin UI workflow. Do not use `pb_migrations`.
- The imported `problem_judges` collection is present in the owner's latest export. That export still showed `problems.harness`, `problems.solution`, and authenticated list/view rules. The owner must copy existing judge data, remove those two fields, and lock all five direct `problems` API rules in the Admin UI.
- Do not lock `problems` until the updated hook is installed and the frontend build is deployed. The owner must install the updated hook file and restart PocketBase.

## Verification and blockers

- No live PocketBase or compiler request has been run from this environment.
- GitHub Actions did not return a workflow run for the latest PR head at the time of this update; build/lint status is therefore pending, not passed.
- Google OAuth round-trip and SDK-based auth lifecycle still need live verification.
- Compiler assumptions need staging tests: C harness owns `main()` and calls implementation symbols; Bash harness explicitly sources/invokes `solution.sh`.
- The current frontend editor is not yet a complete Bash authoring experience. Do not expose Bash authoring in the UI until editor support is implemented.
- Deleting a problem removes its related attempted and solved records. Confirm that this is the intended product behavior before enabling deletion in production.
- The old `pb_migrations/1730000000_create_problem_judges.js` file has been removed from this PR; deployment is Admin UI import only. The owner must verify the manual transfer of every existing harness/reference solution into `problem_judges` before deleting the original fields.

## Earlier frontend/backend alignment notes

**Status: in progress — PocketBase migration foundation committed; full frontend integration is not complete.**

### Confirmed backend contract

- PocketBase base URL: `https://codemayhem-api.dcism.org`; REST prefix: `/api`.
- Authentication is the PocketBase `users` auth collection with Google OAuth only.
- Confirmed collections: `users`, `problems`, `attempted`, and `solved`.
- Compiler service: `https://compilerms.dcism.org`; supplied compiler configuration lists C and Bash.
- Source of truth: owner-supplied PocketBase collection export and `pb_hooks/compiler.pb.js`. The older SurrealDB Repomix assumptions are superseded for this integration.

### Implemented on `fix/backend-frontend-alignment`

- Added a Google OAuth start/exchange flow using PocketBase `auth-methods` and `auth-with-oauth2`, with a dedicated `/auth/callback` route and persisted PocketBase auth session.
- Replaced login/signup UI with Google-only sign-in; signup is now provider-driven.
- Replaced password recovery and account password/email/MFA screens with accurate Google-managed account guidance.
- Added a one-shot guard to prevent the OAuth callback from exchanging the same authorization code twice during React rerenders.

**OAuth verification remains outstanding:** provider configuration, redirect URL registration, callback response and session restoration have not been tested against the live PocketBase deployment.

- Replaced the legacy SurrealDB-oriented `src/api/client.ts` foundation with PocketBase REST operations for problems, attempted drafts, solved records, and user profiles.
- Added complete frontend Google OAuth start/callback exchange handling, with callback replay protection. The flow is implemented but still needs live deployment verification.
- Made record listing follow PocketBase pagination instead of silently stopping at the first 200 records.
- Removed difficulty editing/filtering from the active problem flows because the confirmed deployed `problems` schema has no `difficulty` field. The list now shows an em dash for records without the optional field; adding difficulty requires a backend schema migration.
- Removed like/bookmark toggles, bookmarked filtering, public-solution sharing, and the Community tab from active problem pages because the confirmed schema has no corresponding collections/fields or public-solutions endpoint. Dashboard/tutorial now avoid presenting bookmarks as a working feature, and problem data hooks no longer make no-op marks requests. These features must return only after the required backend schema/API migration is deployed.
- Preserved a locally stored auth session when PocketBase is temporarily unreachable; a confirmed 401 still clears the session.
- Restricted judge fields in the frontend problem model to the record author so non-author UI does not mistake globally readable judge fields for author access. The model now explicitly documents this as a UI projection, not field-level authorization; the backend confidentiality defect remains unresolved.
- Updated auth session types for PocketBase record/token data.
- Updated Vite API/compiler proxy configuration for PocketBase and the compiler service.
- Removed the obsolete `repomix-backend-api.md` reference.
- Replaced `CONTRACT.md` with the PocketBase frontend contract.
- Added `POCKETBASE.md` documenting supplied collections/rules, field mapping, compiler-hook behavior, unsupported schema features, and backend security blockers.
- Changed the legacy email/password login flow so it no longer calls the unsupported old authentication endpoint.

- Removed the dashboard's fake bookmark count and updated the getting-started guide to describe attempt saving rather than unsupported bookmarks. Updated remaining dashboard/editor copy so it no longer implies that publishing or judging is available. The problem-authoring page now distinguishes preparing a C draft from publishing, and removes unused form-error state.

### Not complete / must not be represented as working

- Google OAuth is wired through login/signup, callback, and AuthContext session persistence, but has not been verified against the deployed provider configuration. The callback now displays provider-returned OAuth errors without attempting an invalid code exchange.
- Old OTP/password/recovery UI and assumptions still need an audit and removal or replacement.
- Removed dead SurrealDB OTP/password/email-change methods from the active `ApiClient` contract and PocketBase adapter; removed the unused `AuthContext.updateEmail` method and obsolete auth response types. Removed unsupported public-solution/like/bookmark methods from the active client interface and adapter. Deleted orphaned OTP/password/email-change auth flows, the unused OTP input, and inactive community/mark hooks and panel; active pages had no imports of these retired features. Solved-record submission and attempted-draft saving now upsert the owner's unique `(author, problem)` row, including a concurrent-create conflict retry. PocketBase filter values are escaped before interpolation, and resetting a solved record now explicitly requires an authenticated session. The active client interface now reflects only implemented PocketBase operations. Remaining compiler, UI, and runtime verification is outstanding.
- Existing Problems UI still has assumptions from the prior schema. Missing fields/collections (difficulty, problem hash/version, likes, bookmarks, public solutions) are documented as proposals only; they are not deployed.
- The supplied `validateSolved` hook checks process exit status but does not compare candidate output to the reference solution. A successful write is therefore not proof of a correct answer.
- The supplied C allowed-file patterns and hook-generated file layout do not match. Bash requires the harness to explicitly invoke/source the candidate file.
- The `problems` collection's authenticated read rules expose both `harness` and `solution` to authenticated readers. Frontend hiding cannot secure these fields; backend data separation/protected reads are required.
- The live PocketBase schema, OAuth provider settings, and compiler deployment have not been modified or independently verified by this frontend work.

## Earlier frontend milestones retained

- Design tokens, layout shell, typography primitives, routing scaffold, page stubs, and route guarding were previously implemented.
- Problems list/detail, mock submission flow, and CodeMirror 6 editor were previously implemented.
- Problem workspace milestones 4a–4c were implemented: three-pane resizable layout, left-panel content, multi-file editor tabs, editor theme/settings, and multi-file submission request shape. Manual verification was outstanding.
- Freestyle has a compiler client with batch and WebSocket execution, multi-file editor support, and workspace file import/management. Compiler discovery remains authoritative for deployed language availability.

- Added a GitHub Actions workflow to run `npm ci`, the TypeScript/Vite production build, and ESLint on pull requests to `main` and pushes to the working branch. The latest completed run before the pagination/lint fixes passed dependency installation and the TypeScript/Vite production build, then failed on one ESLint `no-useless-assignment` diagnostic in pagination. That diagnostic has been fixed; new runs for the fixes are queued/in progress and not yet verified.

## Verification status

- No local checkout/build environment was available during this GitHub-only change session.
- GitHub Actions has verified dependency installation and a successful TypeScript/Vite production build on commit `ff26d2f`; the same run's lint step failed on a pagination assignment that has since been corrected. The new CI runs for commits `6cf3dd2` and `5b7cfb3` are not yet complete.
- Lint on the latest commit, browser interaction, PocketBase live requests, Google OAuth round-trip, and compiler integration have **not** yet been verified.
- Do not mark the migration complete until those checks pass and the backend blockers above are resolved.

## Next steps

1. Finish the API client and caller audit, including remaining legacy auth/API types and compiler language compatibility.
2. Align schema-dependent UI with the confirmed PocketBase fields and clearly label anything that requires a schema migration.
3. Keep semantic judging disabled until the hook compares candidate output with the reference and C file generation is corrected.
4. Resolve the judge-data confidentiality defect in the backend before real problem content is published.
5. Run build/lint and live integration checks in a local environment; record actual results here.

## Design and implementation constraints

- Preserve the CISCODE design tokens and non-generic visual direction.
- Keep all backend calls behind the typed API client and preserve a mock/demo mode where the existing architecture supports it.
- Model asynchronous flows with explicit states.
- Keep responsive behavior, visible keyboard focus, and reduced-motion support.
- Update `CONTRACT.md` before calling any newly introduced backend operation.
- At the end of each code-changing session, update this file and provide complete changed-file contents or a committed GitHub snapshot.
