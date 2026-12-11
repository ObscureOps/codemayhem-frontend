# CodeMayhem Frontend — PocketBase API contract

**Ownership:** The backend team implements and deploys all PocketBase hooks/custom routes. This repository documents the frontend contract and consumes those endpoints; frontend contributors must not implement or deploy `pb_hooks` code.

## Confirmed deployment

- PocketBase: `https://codemayhem-api.dcism.org`
- Compiler service: `https://compilerms.dcism.org`
- Authentication: PocketBase Google OAuth.

## Confirmed collection model (from owner-provided export)

- `users`: PocketBase auth collection with profile fields and Google OAuth.
- `problems`: author, title, description, language, harness, solution, boilerplate, timestamps.
- `attempted`: author, problem, solution, timestamps; unique author/problem.
- `solved`: author, problem, solution, timestamps; unique author/problem.
- `problem_judges`: private judge data, unique problem relation, author, harness, solution.

## Frontend API contract

The frontend must call typed functions in `src/api/client.ts`; React components must not call PocketBase directly.

| Operation | Frontend-facing API |
|---|---|
| List problem metadata | `GET /api/codemayhem/problems` |
| Read problem | `GET /api/codemayhem/problems/{id}` |
| Create problem | `POST /api/codemayhem/problems` |
| Update problem metadata | `PATCH /api/codemayhem/problems/{id}/meta` |
| Update judge source | `PATCH /api/codemayhem/problems/{id}/judge` |
| Delete problem | `DELETE /api/codemayhem/problems/{id}` |
| Submit solution | `POST /api/codemayhem/problems/{id}/submit` |
| Read display-safe profile | `GET /api/codemayhem/profiles/{id}` |
| Save/load attempts | Owner-scoped `attempted` collection operations |
| Load/reset own solved status | Owner-scoped `solved` list/delete operations; browser must not create/update solved records |

The profile endpoint above is a **required backend implementation**, not an endpoint implemented by this frontend repository. Backend must return only `id`, `name`, and `created`, and must require authentication.

## Backend-owned security and judging requirements

1. Lock all direct `problems` collection API rules; frontend uses the custom problem routes.
2. Keep `problem_judges` direct API rules locked.
3. Lock `solved` create/update. Only the server-side submit/judge operation may award a solve. Owner list/view may remain; owner delete may remain only if reset is intended.
4. Lock `users` list and restrict auth-record view to the current user. Public display names come from the sanitized profile endpoint.
5. Move legacy `problems.harness` and `problems.solution` data into `problem_judges` and remove those fields from the public collection after a verified backup and transfer.
6. Judge candidate and reference against the same harness; document normalization semantics and return structured outcomes.
7. Make create/delete workflows atomic or implement compensating recovery; handle concurrent unique solve writes; add submission rate limits/quotas.
8. Confirm compiler routes, supported languages, file layout, input/output limits, and timeout behavior with staging integration tests.

## Verification status

The frontend branch does not apply collection rules or install hooks. No live PocketBase/compiler or end-to-end judging verification is claimed. See `POCKETBASE.md` for the deployment checklist and known blockers.
