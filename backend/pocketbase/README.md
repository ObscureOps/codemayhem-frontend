# PocketBase backend drop-in

This folder contains the JSVM hook for the PocketBase server. Install only:

- `pb_hooks/codemayhem.pb.js`

**Do not use `pb_migrations`.** Create and adjust collections in the PocketBase Admin UI using **Settings → Import collections**.

## Required Admin UI configuration

1. Back up the PocketBase database before changing collection schemas.
2. Import the `problem_judges` collection definition supplied by the project owner. In the import review screen, enable **Merge with the existing collections** so existing collections are preserved. Review that only `problem_judges` is added; do not apply an import that proposes deleting `users`, `problems`, `attempted`, `solved`, or system collections.
3. Verify `problem_judges` has required `problem` and `author` relations, required `harness` and `solution` text fields, the unique index on `problem`, and null list/view/create/update/delete API rules.
4. Copy existing `problems.harness` and `problems.solution` values into the matching `problem_judges` records before removing the old fields. Match by problem ID and set the author relation to the problem author. Verify record counts and sample values.
5. In the Admin UI, remove `harness` and `solution` from `problems`.
6. Set all five `problems` API rules (list, view, create, update, delete) to locked/null. The browser must use the custom authenticated routes instead.
7. Install `pb_hooks/codemayhem.pb.js` and restart PocketBase so the custom routes register.
8. **Lock solved writes to the server.** Set the `solved` create and update API rules to locked/null. Keep list/view owner-scoped, and keep delete owner-scoped only if users are allowed to reset their own progress. The hook writes accepted records server-side; a browser must never be able to create or update a solved record directly.
9. **Protect auth profiles.** Set the `users` list rule to locked/null and the view rule to owner-only (`@request.auth.id = id`). The frontend now reads public display names through `GET /api/codemayhem/profiles/{id}`, which returns only `id`, `name`, and `created`; it must not expose email or other auth fields.
10. Test as an ordinary authenticated account: custom problem list/detail and sanitized profile reads should work; direct problem and judge collection reads/writes should be denied; direct solved create/update should be denied; own solved list/delete should follow the chosen reset policy; non-authors must not receive judge fields; only the author can edit or delete their problem.
11. Only after these checks should problem publishing and judging be enabled.

## Protected routes

- `GET /api/codemayhem/profiles/{id}` — authenticated, sanitized profile lookup returning only display-safe fields.
- `GET /api/codemayhem/problems?page=1&perPage=100` — authenticated public problem list, no judge fields.
- `GET /api/codemayhem/problems/{id}` — authenticated detail; includes harness/reference solution only for the author.
- `POST /api/codemayhem/problems` — authenticated create; validates and stores public problem and private judge record.
- `PATCH /api/codemayhem/problems/{id}` — author-only metadata/starter-code update.
- `PATCH /api/codemayhem/problems/{id}/judge` — author-only judge data update, after validating the reference run.
- `DELETE /api/codemayhem/problems/{id}` — author-only delete including dependent attempted/solved/judge records.
- `POST /api/codemayhem/problems/{id}/submit` — authenticated judge submission; compares normalized candidate stdout with the stored reference stdout and records accepted submissions.

## Important constraints and staging requirements

- The supplied compiler configuration supports `c` and `bash`; frontend problem authoring currently only supports its implemented editor languages. Do not advertise a language until its editor and compiler workspace are both configured.
- C files are written as `src/main.c` (harness) and `src/solution.c` (candidate), matching the observed `src/*.c` allowlist. This assumes the harness owns `main()` and calls candidate implementation symbols; verify this with actual problem templates.
- A Bash harness must explicitly source or invoke `solution.sh`.
- Acceptance compares normalized process output from a single harness run. The harness must exercise all required cases and fail nonzero for any failed assertion. This is not a general per-test-case judge protocol.
- The hook and routes have not been executed against the live PocketBase 0.43.1 instance or compiler. Verify JSVM route compatibility, compiler workspace assumptions, auth behavior, and data migration on staging before production.
- The browser must not use direct problem collection CRUD after the Admin UI rules are locked. It must also never create/update `solved` records directly; only the judge hook may award a solve. Keep auth-user list access locked and use the sanitized profile route for display names.
