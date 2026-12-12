# CodeMayhem frontend — progress tracker

Last updated: 2026-12-13

## Product boundary

The frontend consumes the backend documented in \`Source_backend/\`. Backend behavior and data contracts are authoritative. Do not edit backend files as part of frontend work unless explicitly requested.

### Services

- PocketBase: \`https://codemayhem-api.dcism.org\`
- Compiler service: \`https://compilerms.dcism.org/\`
- PocketBase version noted by backend: \`0.43.1\`

### Confirmed PocketBase collections

- \`users\` (auth): \`name\`, \`avatar\`, \`colorscheme\`, \`fontSize\`, email and auth metadata.
- \`problems\`: \`title\`, \`description\`, \`language\`, \`harness\`, \`solution\`, \`boilerplate\`, \`author\`. For the user-facing problem query, request only fields needed for display and editing; do not ask for judge-only \`harness\` / \`solution\`.
- \`attempted\`: \`author\`, \`problem\`, \`solution\`; unique per author/problem in the supplied export.
- \`solved\`: \`author\`, \`problem\`, \`solution\`; treat as backend-owned progress and display existing records only.

### Confirmed compiler API

- \`GET /\` → \`{ "info": { [language]: { "toolchain": { [name]: versionText }, "allowedFiles": string[] } } }\`
- \`GET /{language}/allowedFiles\` → allowed filename patterns.
- \`POST /{language}\` with \`{ "files": { [filename]: sourceText }, "input": string }\`.
- Response → \`{ "toolchain": object, "name": string, "output": string, "status": number }\`.
- Current supplied config includes: \`bash\`, \`c\`, \`cpp\`, \`js\`, \`php\`, \`python\`, \`sqlite\`.
- SQLite accepts SQL text through \`input\` and expects an empty \`files\` map.
- The documented service executes code; no verdict / hidden-test / submit endpoint is documented. Never infer Accepted or create a solved record from exit status.

## Work completed in this implementation pass

- [x] Read all four files in \`Source_backend/\` from the repository's \`main\` branch.
- [x] Extracted PocketBase collection names, fields, relation structure, and relevant user-facing rules.
- [x] Extracted compiler endpoints, request/response shapes, configured languages, and filename rules.
- [x] Chose original premium developer-product visual direction; documented it in \`DESIGN.md\`.
- [x] Build and connect the React + Vite + JavaScript application.
- [x] Implement Google OAuth, dashboard, problem library, code workspace, run output, saved attempts, progress, and preferences.
- [ ] Run lint, unit tests, production build, and browser-level checks where available. (CI workflow is being added; local environment cannot reach GitHub/npm.)
- [ ] Verify GitHub commit and record the resulting SHA below.

## Implementation notes / known limitations

- Saved workspaces use the existing \`attempted.solution\` text field as a JSON envelope: \`{ files, input }\`. Older plain-text attempts should still load.
- Keep all compiler languages and allowed filename patterns dynamic from \`GET /\`; the checked-in Jsonnet config is useful context, but live service metadata wins.
- Do not hard-code a language as available if the compiler root endpoint does not advertise it.
- Do not claim the frontend was tested against production unless a live request actually succeeded.
- Confirm deployed-origin CORS and the configured Google OAuth provider redirect with the backend owner during deployment.

## Git history

- Target branch: \`main\`
- Backend reference files are preserved under \`Source_backend/\`.
- This tracker should be updated after each meaningful implementation / verification pass.