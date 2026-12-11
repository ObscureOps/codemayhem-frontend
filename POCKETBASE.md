# CodeMayhem PocketBase integration

**Backend ownership:** PocketBase hooks/custom routes and live collection configuration are implemented and deployed by the backend team. This frontend repository documents the required contract and consumes those endpoints. Do not implement or deploy `pb_hooks` from this frontend work.

## Deployment targets

- PocketBase API: `https://codemayhem-api.dcism.org`
- Compiler service: `https://compilerms.dcism.org`
- Auth: Google OAuth through the PocketBase `users` auth collection.
- Collection export/import workflow: PocketBase Admin UI → Settings → Export collections / Import collections. Use the supplied export as the schema baseline. Back up before importing or editing rules.

## Required backend API contract

The backend team owns implementation and deployment of these authenticated routes:

| Method | Route | Required behavior |
|---|---|---|
| GET | `/api/codemayhem/profiles/{id}` | Return only `id`, `name`, `created`; never expose email or other auth fields |
| GET | `/api/codemayhem/problems` | Paginated public metadata; no judge source |
| GET | `/api/codemayhem/problems/{id}` | Detail; include judge source only for author |
| POST | `/api/codemayhem/problems` | Validate reference harness and create problem + private judge record |
| PATCH | `/api/codemayhem/problems/{id}/meta` | Author-only metadata/starter-code update |
| PATCH | `/api/codemayhem/problems/{id}/judge` | Author-only judge update after reference validation |
| DELETE | `/api/codemayhem/problems/{id}` | Author-only delete and dependent-record cleanup |
| POST | `/api/codemayhem/problems/{id}/submit` | Execute reference and candidate against same harness; compare per documented policy; award solve server-side |

The profile route is a **frontend dependency request**, not implemented in this repository. Problem routes must be confirmed by the backend team against the active frontend client before deployment.

## Required collection rules (apply in PocketBase Admin UI)

Use the owner-provided collection export as the starting point. The export previously supplied showed these important rules and fields:

### `problems`
- Export includes `harness` and `solution` on the public problem collection.
- Authenticated list/view rules expose those fields to all authenticated users; PocketBase rules are record-level, not field-level.
- Move judge fields to `problem_judges`, verify all records were transferred, remove `harness` and `solution` from `problems`, and lock all five direct API rules (list/view/create/update/delete).
- Do not lock direct problem collection access until backend custom routes and matching frontend are deployed together.

### `problem_judges`
- Keep list/view/create/update/delete API rules locked.
- Store the private harness and reference solution here; enforce one judge record per problem.

### `solved`
- Owner-scoped list/view may remain.
- Lock create/update. A browser must never directly create or update an accepted solve.
- Owner-scoped delete may remain only if resetting progress is an intended feature.
- Preserve unique `(author, problem)`.

### `users`
- Lock list; an authenticated list rule exposes other auth records, including email.
- Restrict view to the current user (`@request.auth.id = id`).
- Use the sanitized backend profile route for other users' display names.
- Keep OAuth signup policy intentional and verified.

### `attempted`
- Keep owner-scoped list/view/create/update/delete.
- Updates must not allow changing author. Preserve unique `(author, problem)`.

## Safe Admin UI change sequence

1. Export and back up the current database/collection configuration.
2. Have backend owner verify/import `problem_judges` with locked rules.
3. Transfer every existing problem's harness/reference solution into its judge record; verify counts and samples.
4. Deploy backend routes/hook and verify them with an authenticated test account.
5. Deploy the matching frontend.
6. Remove old judge fields from `problems` and lock its five direct API rules.
7. Lock `solved` create/update and `users` list; restrict `users` view to owner.
8. Test both intended route access and direct collection denial before enabling problem publishing/judging.

## Compiler assumptions to verify with backend

- Inspected compiler snapshot lists C and Bash only; Java and SQLite should remain disabled.
- C compiles all `src/*.c` as separate translation units. Harness should declare prototypes and must not include `solution.c`.
- Compiler request cap is 16 KiB; frontend currently applies a conservative 12 KiB JSON budget for Freestyle workspace/stdin.
- Current judge contract executes reference and candidate harnesses with empty stdin; test cases must be encoded in the harness unless backend implements a richer input protocol.
- Confirm timeout, output/memory caps, file allowlists, compiler endpoint auth and rate limits in staging.

## Known backend risks

- Create/delete workflows may be non-transactional and leave partial state.
- Concurrent first solve writes may race on unique `(author, problem)`.
- Submission endpoint needs rate limits/quotas and robust error mapping.
- Output normalization must be documented and match the product's expected acceptance semantics.
- No live PocketBase/compiler integration has been verified by this frontend PR.

## Verification boundary

CI runs frontend install/build/type-check/lint only. It does not verify collection rules, backend hook routes, Google OAuth configuration, compiler deployment, or end-to-end judging. The backend team must confirm deployment and staging tests independently.
