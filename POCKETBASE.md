# CodeMayhem PocketBase integration

**Status:** frontend integration notes based on the PocketBase collection export and `pb_hooks/compiler.pb.js` supplied by the project owner. The older SurrealDB/API Repomix is obsolete.

## Connection

- PocketBase base URL: `https://codemayhem-api.dcism.org`
- REST root: `/api`
- Auth collection: `users` (PocketBase auth collection)
- OAuth provider: Google only
- Compiler service: `https://compilerms.dcism.org`

Set `VITE_API_BASE_URL` only when deploying to a different PocketBase host. In Vite development, `/api` is proxied to the configured host.

## Confirmed collections and fields

### `users` (auth collection)

Fields: `name` (required), `avatar` (optional image), `colorscheme`, `fontSize`, plus PocketBase auth fields and timestamps.

Rules supplied:
- list/view require an authenticated user
- create is public
- update/delete are restricted to the authenticated user's own record
- OAuth enabled; `name` and `avatarURL` are mapped to `name` and `avatar`
- password auth, OTP, and MFA are disabled
- Google is the only configured provider, per owner confirmation

The frontend must not offer email/password login, OTP signup, password reset, or password change.

### `problems`

Fields: `author` (users relation), `title`, `description`, `language`, `harness`, `solution`, `boilerplate`, timestamps.

Rules supplied:
- authenticated users can list/view
- users can create only records whose author is themselves
- only the author can update/delete, and updates cannot change author

### `attempted`

Fields: `author`, `problem`, `solution`, timestamps. Unique index on `(author, problem)`. All list/view/create/delete rules are owner-scoped; updates are owner-scoped and cannot change author.

### `solved`

Fields: `author`, `problem`, `solution`, timestamps. Unique index on `(author, problem)`. All CRUD rules are owner-scoped; updates cannot change author.

## Frontend record mapping

| Frontend concept | PocketBase source |
|---|---|
| Problem id | `problems.id` |
| Problem author | `problems.author` |
| Problem title | `problems.title` |
| Problem statement/body | `problems.description` |
| Language | `problems.language` |
| Starter code | `problems.boilerplate` |
| Private judge harness | `problems.harness` |
| Reference solution | `problems.solution` |
| Draft attempt | `attempted.solution` |
| Accepted submission record | `solved.solution` |
| Profile username/display name | `users.name` |
| Profile avatar | `users.avatar` |
| User settings | `users.colorscheme`, `users.fontSize` |

PocketBase record IDs are opaque strings; do not parse them as UUIDs or Surreal record references.

## Compiler hook behavior supplied

On problem create/update, the hook calls the compiler using the problem's `solution` and `harness`. On solved create/update, it loads the related problem and runs the submitted `solution` against the stored `harness`. A compiler result with non-zero process status throws a `BadRequestError`, rejecting the PocketBase write. The frontend should write to `solved` and display the PocketBase error response; it must not report acceptance before that write succeeds.

### Backend blockers in the supplied hook/compiler combination

These are confirmed by comparing the supplied hook with `repomix-backend-compiler.md`:

1. **The hook does not compare submission output to the reference solution.** `validateSolved` calls `compileSource(language, submittedSolution, harness)` and checks only `result.status === 0`. The compiler service's status is a process exit status. This proves successful compilation/execution, not a correct answer. A wrong answer that exits zero can be stored as solved.
2. **C file placement is incompatible.** The C compiler allows `include/*.h` and `src/*.c`; the hook uses only `allowedFiles[0]` and creates `main.h` and `solution.h`. It creates no `src/*.c` file, so the configured C build cannot compile the generated workspace.
3. **Bash harness contract is implicit.** The allowed pattern is `*.sh`; the hook creates `main.sh` from the harness and `solution.sh` from the candidate. The harness must explicitly source/use `solution.sh`, otherwise the candidate file is not run.
4. **Language mismatch.** The compiler Repomix exposes `bash` and `c`; the frontend's legacy problem language model also advertises Java and SQLite. Those languages cannot be treated as supported by this compiler configuration.

Until these are corrected in the backend hook/config, the frontend can only truthfully display “PocketBase accepted the record after its configured validation”; it cannot promise semantic correctness for submissions.

## Required schema/security work before enabling every feature

The supplied schema does **not** contain `difficulty`, `problem_hash`, `is_public`, likes, bookmarks, or a public-solutions collection. The owner approved adding these capabilities, but this frontend repository cannot change the live PocketBase instance. Add and deploy the following backend schema before enabling the corresponding UI.

### Add fields to `problems`

- `difficulty`: select `Easy | Medium | Hard`, required, default `Medium`.
- `problem_hash`: text, server-maintained hash/version of the judge-relevant fields (at minimum language, harness, and reference solution).

### Add field to `solved`

- `problem_hash`: text, captured from the problem when the solve is created.
- Do not expose private solved records to other users.

### Add `public_solutions`

- `author`: relation to users, required.
- `problem`: relation to problems, required.
- `solution`: text, required.
- `problem_hash`: text, required.
- timestamps.
- Unique index on `(author, problem)`.
- Create/update/delete restricted to the record's author.
- List/view must expose only records intentionally shared publicly. The backend must ensure the author has a solved record before allowing a public solution to be created.

### Add `liked` and `bookmarked`

Each collection needs `author` (users relation) and `problem` (problems relation), a unique index on `(author, problem)`, and owner-only list/view/create/update/delete rules. These are separate records, not fields on `problems`.

### Critical confidentiality issue: judge fields on `problems`

The supplied `problems` list/view rule allows every authenticated user to view a problem record. PocketBase collection API rules do not provide per-field read permissions. Therefore `harness` and `solution` are returned to every authenticated reader unless they are moved out of the readable collection or served through an author-only/custom endpoint. Hiding them in React is not security. Move judge data to a separate private collection or expose it only through protected backend operations before deploying real problem content.

## OAuth

The frontend must use PocketBase's `users` auth collection and the Google provider. The exact provider settings (client ID, redirect allowlist, provider enablement) live in PocketBase admin configuration and are not part of the supplied collection export. Configure the deployed app's exact OAuth redirect URL in PocketBase. Do not add email/password or OTP fallbacks.

## Current frontend limitations

The REST client is being migrated to the supplied collections. Features absent from the deployed schema must remain disabled until the schema additions are actually deployed. A documentation proposal is not proof that a collection or field exists in production.


## Replacement judge/privacy extension (owner review)

A deployable PocketBase JSVM hook and migration are now included in this repository:

- `backend/pocketbase/pb_hooks/codemayhem.pb.js`
- `backend/pocketbase/pb_migrations/1730000000_create_problem_judges.js`
- `backend/pocketbase/README.md`

The migration creates a locked `problem_judges` collection, copies existing `harness` and `solution` values into it, removes those fields from `problems`, and locks direct CRUD access to `problems`. The hook adds authenticated field-whitelisting read routes plus author-only create/judge-update routes and a submit route that compares candidate output with the stored reference output.

**Do not activate without a database backup and staging test.** The migration is intentionally not reversible automatically because a rollback that restores public judge fields would recreate the confidentiality vulnerability. The current frontend still needs to be switched from direct collection calls to these custom routes before the migration is enabled. The hook/migration have not been executed against the live PocketBase version or compiler.


## Current deployment path (supersedes the earlier migration proposal)

The project owner explicitly requires the **PocketBase Admin UI → Settings → Import collections** workflow. Do not use `pb_migrations` for this setup. The repository's former migration file is not part of the deployment procedure.

- Import `problem_judges` with **Merge with the existing collections** enabled. Confirm the import preview adds only `problem_judges`; never apply a preview that deletes existing or system collections.
- Verify the new collection's five API rules are locked/null and its unique index is on `problem`.
- Copy existing judge values from `problems` to `problem_judges` before deleting the old `harness` and `solution` fields.
- Then remove those two fields from `problems` and lock all five direct API rules in the Admin UI.
- Install only `backend/pocketbase/pb_hooks/codemayhem.pb.js` in the PocketBase server's `pb_hooks` directory and restart PocketBase.

The hook now exposes authenticated routes for list/detail/create, metadata update, judge update, delete, and submit. The detail route includes judge fields only when the authenticated user is the problem author. The frontend adapter has been changed to use those protected routes for problem operations. Attempt and solved records continue to use their existing owner-scoped collections.

**Do not lock the `problems` collection until the updated hook is installed and the updated frontend is deployed.** Otherwise the current production frontend will lose access. The export shared by the owner still showed `harness` and `solution` on `problems`, with authenticated list/view rules; those fields/rules must be changed manually after verifying that judge data has been copied successfully.
