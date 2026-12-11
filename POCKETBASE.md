# CodeMayhem PocketBase integration

**This document describes the active PocketBase implementation on `fix/backend-frontend-alignment` and `fix/production-hardening`.** It supersedes the historical notes below it in older revisions. The old SurrealDB backend/API snapshot is not runtime code for this branch.

## Deployment targets

- PocketBase API: `https://codemayhem-api.dcism.org`
- Compiler service: `https://compilerms.dcism.org`
- Auth provider: Google OAuth through the PocketBase `users` auth collection.
- Collection setup is managed through **PocketBase Admin UI → Settings → Import collections**. Do not use `pb_migrations` for this deployment process.

## Active hook

Install `backend/pocketbase/pb_hooks/codemayhem.pb.js` in the PocketBase server's `pb_hooks` directory and restart PocketBase.

The hook exposes authenticated routes:

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/codemayhem/profiles/{id}` | Return only `id`, `name`, and `created` for a display profile |
| GET | `/api/codemayhem/problems` | Paginated public problem metadata; no judge source |
| GET | `/api/codemayhem/problems/{id}` | Problem detail; judge source only for its author |
| POST | `/api/codemayhem/problems` | Validate reference solution, then create problem and private judge record |
| PATCH | `/api/codemayhem/problems/{id}` | Author-only metadata/starter-code update |
| PATCH | `/api/codemayhem/problems/{id}/judge` | Author-only judge source update after reference validation |
| DELETE | `/api/codemayhem/problems/{id}` | Author-only problem deletion and dependent-record cleanup |
| POST | `/api/codemayhem/problems/{id}/submit` | Run candidate and reference harnesses, compare normalized output, and award solve |

The frontend uses these routes for problem operations and public display-profile reads. It continues to use owner-scoped collection endpoints for `attempted` and for reading/deleting the signed-in user's `solved` records.

## Required collection configuration

Apply these rules in PocketBase Admin UI. Back up the database first. When importing a collection definition, use **Merge with existing collections** and inspect the preview; never accept an import that proposes deleting existing or system collections.

### `problem_judges`

- Required relations: `problem` (unique) and `author`.
- Required text fields: `harness` and `solution`.
- List, view, create, update, and delete API rules: locked/null.
- Move each existing problem's `harness` and `solution` into its matching judge record before removing those fields from `problems`.

### `problems`

- Keep public metadata fields: `author`, `title`, `description`, `language`, `boilerplate`, and timestamps.
- Remove `harness` and `solution` after their values have been copied into `problem_judges`.
- Lock all five direct API rules (list, view, create, update, delete). The browser must use the custom routes.

### `solved`

- List and view: owner-scoped (`author = @request.auth.id`).
- Create and update: locked/null. Only the judge hook may award or update a solved record. Owner-scoped create/update rules let a user forge an accepted result by calling the collection API directly.
- Delete: owner-scoped only if the product intentionally supports users resetting their own progress. Otherwise lock delete too.
- Preserve the unique index on `(author, problem)`.

### `users` auth collection

- List: locked/null. A list rule allowing every authenticated user exposes auth records, including email addresses.
- View: owner-only (`@request.auth.id = id`) so the signed-in user can refresh their own session.
- Create: retain the configured OAuth signup behavior; verify the desired account-creation policy before production.
- Update/delete: owner-only.
- Other users' display names are obtained through the sanitized `/api/codemayhem/profiles/{id}` route, not the auth collection API.

### `attempted`

Keep list, view, create, update, and delete owner-scoped. Updates must not allow changing `author`. Preserve the unique index on `(author, problem)`.

## Existing collection export and migration notes

The supplied export includes `users`, `problems`, `attempted`, `solved`, `problem_judges`, and PocketBase system collections. It originally allowed authenticated users to list/view all users and all problems, allowed direct problem CRUD by the author, and allowed owner-scoped solved create/update. Those original rules are **not safe for the active hook architecture** and must be changed as described above.

Before changing the live schema:

1. Back up the PocketBase database.
2. Import/verify `problem_judges` with locked API rules and a unique `problem` relation.
3. Copy existing `problems.harness` and `problems.solution` into matching `problem_judges` records. Verify record counts and sample values.
4. Remove the old judge fields from `problems`, then lock its five direct API rules.
5. Lock `solved` create/update and lock `users` list; restrict `users` view to the current user.
6. Install the hook and restart PocketBase.
7. Test all routes and direct collection denials with an ordinary authenticated account before enabling publishing/judging.

Do not lock the problem collection before the hook is installed and the frontend version using these routes is deployed; the currently deployed frontend may otherwise lose access.

## Compiler contract and limitations

- The inspected compiler snapshot supports C and Bash only. Problem authoring/judging must not be enabled for Java or SQLite.
- C workspace: harness is `src/main.c`; candidate/reference implementation is `src/solution.c`. The compiler builds all `src/*.c` files as separate translation units. The harness declares candidate prototypes and must not include `solution.c`.
- C uses strict warning flags including `-Wmissing-prototypes -Werror`; candidate implementations must declare prototypes before definitions.
- Bash workspace: harness is `main.sh`; candidate is `solution.sh`. The harness must explicitly source or invoke the candidate file.
- Judging runs the harness once with empty stdin for the reference and candidate, then compares normalized stdout. Normalization converts CRLF to LF, strips trailing spaces/tabs per line, and trims outer whitespace. This is not a general multi-testcase stdin judge; harnesses must encode all checks and exit nonzero on failure.
- The compiler request limit is 16 KiB. The frontend now enforces a conservative 12 KiB serialized workspace/stdin budget for Freestyle execution and 12 KiB import limits.
- The frontend currently keeps `PROBLEM_JUDGING_AVAILABLE=false`; authoring/submission remains disabled until the PocketBase rules, hook, and compiler behavior have been validated on staging.

## Verification status and known backend work

The repository CI checks TypeScript/Vite build and ESLint only. They do not run PocketBase, the compiler service, migrations, or end-to-end authentication/judging tests. The hook has not been verified against the live PocketBase instance or live compiler in this repository session.

Known remaining backend hardening:
- Create/delete workflows are not transactional; failures can leave partial records or cascades.
- The hook has no rate limiting or per-user submission quotas; enforce limits at the API gateway/reverse proxy before public judging.
- Concurrent first-time solves can race on the unique `(author, problem)` index; add conflict handling/retry.
- Verify output comparison policy and compiler time/resource limits against real workloads.
- Confirm the compiler service's deployment prerequisites and public access controls.

