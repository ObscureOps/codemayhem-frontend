# PocketBase backend drop-in

This folder contains the backend deliverables requested by the project owner. Copy these files into the PocketBase server repository (not the React frontend deployment):

- \`pb_hooks/codemayhem.pb.js\`
- \`pb_migrations/1730000000_create_problem_judges.js\`

## What it changes

- Adds authenticated, field-whitelisting problem list/detail routes.
- Adds author-only create and judge-data update routes.
- Adds a submission route that runs the reference and candidate in the same harness and compares normalized stdout.
- Stores harness/reference solution in a separate private \`problem_judges\` collection.
- Migration copies existing judge data, removes the public fields from \`problems\`, and locks direct collection API rules.

## Deploy order

1. Back up PocketBase data.
2. Copy the migration and hook into the PocketBase project.
3. Run PocketBase migrations and restart the server.
4. Confirm the new collection has no API rules and that direct requests to \`/api/collections/problems/records\` are denied.
5. Switch the frontend to \`/api/codemayhem/...\` routes.
6. Only then re-enable problem publishing/submissions.

## Important constraints

- The compiler snapshot supplied to the frontend supports \`c\` and \`bash\`; this extension rejects other languages.
- C files are written as \`src/main.c\` (harness) and \`src/solution.c\` (candidate), matching the observed \`src/*.c\` allowlist.
- A Bash harness must explicitly source or invoke \`solution.sh\`.
- Acceptance compares normalized process output. It does not provide per-test-case details; the harness must print an unambiguous result and exit nonzero on any failed assertion.
- Verify the exact PocketBase version and JSVM API against a staging instance before production. This extension is supplied for owner review and activation; it has not been run against the live server.
