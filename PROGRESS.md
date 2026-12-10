# CodeMayhem Frontend — Progress

Last updated: 2026-12-10

## Current backend alignment milestone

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
- Updated auth session types for PocketBase record/token data.
- Updated Vite API/compiler proxy configuration for PocketBase and the compiler service.
- Removed the obsolete `repomix-backend-api.md` reference.
- Replaced `CONTRACT.md` with the PocketBase frontend contract.
- Added `POCKETBASE.md` documenting supplied collections/rules, field mapping, compiler-hook behavior, unsupported schema features, and backend security blockers.
- Changed the legacy email/password login flow so it no longer calls the unsupported old authentication endpoint.

### Not complete / must not be represented as working

- Google OAuth has not yet been fully wired through the login/signup UI and persisted AuthContext lifecycle.
- Old OTP/password/recovery UI and assumptions still need an audit and removal or replacement.
- The API client and all callers still need a full type/path audit against the current branch.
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

## Verification status

- No local checkout/build environment was available during this GitHub-only change session.
- TypeScript build, lint, browser interaction, PocketBase live requests, Google OAuth round-trip, and compiler integration have **not** been verified in this session.
- Do not mark the migration complete until those checks pass and the backend blockers above are resolved.

## Next steps

1. Audit the current branch's API client, auth context, login/signup screens, and all API callers for stale SurrealDB/OTP/password assumptions and PocketBase path/type mismatches.
2. Complete Google OAuth-only authentication and session restoration using the PocketBase SDK/client contract.
3. Remove or disable unsupported account-management and schema-dependent UI without breaking the mock/demo path.
4. Keep semantic judging disabled until the hook compares candidate output with the reference and C file generation is corrected.
5. Run build/lint and live integration checks in a local environment; record actual results here.

## Design and implementation constraints

- Preserve the CISCODE design tokens and non-generic visual direction.
- Keep all backend calls behind the typed API client and preserve a mock/demo mode where the existing architecture supports it.
- Model asynchronous flows with explicit states.
- Keep responsive behavior, visible keyboard focus, and reduced-motion support.
- Update `CONTRACT.md` before calling any newly introduced backend operation.
- At the end of each code-changing session, update this file and provide complete changed-file contents or a committed GitHub snapshot.
