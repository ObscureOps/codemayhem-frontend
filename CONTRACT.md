# CodeMayhem Frontend — PocketBase contract

**Status:** frontend contract derived from the owner-supplied PocketBase collection export and compiler hook. This replaces the prior SurrealDB contract. See [POCKETBASE.md](./POCKETBASE.md) for the full schema mapping, rules, security blockers, and proposed schema extensions.

## Confirmed deployment

- PocketBase: `https://codemayhem-api.dcism.org`
- REST API prefix: `/api`
- Authentication: PocketBase OAuth2, Google only
- Compiler service: `https://compilerms.dcism.org`

## Confirmed collections

### users

Auth collection with `name`, optional `avatar`, `colorscheme`, `fontSize`, and PocketBase auth fields. OAuth is enabled. Password auth, OTP, and MFA are disabled. Owner confirmed Google is the only provider.

### problems

`author`, `title`, `description`, `language`, `harness`, `solution`, `boilerplate`, timestamps. Authenticated users can list/view; only authors can create/update/delete their own records.

### attempted

`author`, `problem`, `solution`, timestamps; unique `(author, problem)`. Private to its owner.

### solved

`author`, `problem`, `solution`, timestamps; unique `(author, problem)`. Private to its owner. The PocketBase hook validates writes before they are stored.

## Google OAuth browser flow

- The login/signup UI requests `/api/collections/users/auth-methods` for the configured Google provider and redirects to the provider authorization URL.
- PocketBase returns the OAuth state and PKCE verifier; the frontend stores these transiently in `sessionStorage`.
- The `/auth/callback` route validates the returned state and exchanges the authorization code at `/api/collections/users/auth-with-oauth2` using the provider, code, verifier, and exact redirect URL.
- The returned PocketBase token and user record are persisted as the frontend session. This flow is implemented but has not yet been verified against the deployed OAuth configuration.

## Frontend operations

| Operation | PocketBase operation |
|---|---|
| Login/signup | Google OAuth via `users` auth collection |
| Current user | PocketBase auth record/session |
| List problems | `GET /api/collections/problems/records` |
| Read problem | `GET /api/collections/problems/records/:id` |
| Create problem | `POST /api/collections/problems/records` with `author` and supplied problem fields |
| Edit problem | `PATCH /api/collections/problems/records/:id` |
| Delete problem | `DELETE /api/collections/problems/records/:id` |
| Save draft | Create/update own `attempted` record |
| Load draft | List own `attempted` records filtered by problem |
| Submit solution | Create own `solved` record; PocketBase hook validates before save |
| Load solved status | List own `solved` records |

All requests are made through `src/api/client.ts`. Components must not issue PocketBase requests directly.

## Compiler validation contract

The supplied hook runs on problem create/update and solved create/update. It invokes `compilerms` with `{ files, input }` and rejects a PocketBase write if the compiler process status is non-zero.

**Important:** the hook currently does not compare candidate output with reference-solution output. It checks only whether the candidate process exits successfully. The frontend must not describe this as a correct-answer judge until the backend implements output comparison and stores a trustworthy accepted result.

The supplied compiler configuration lists Bash and C only. Java and SQLite cannot be assumed available.

## Unsupported until backend schema is extended

The supplied export has no `difficulty`, `problem_hash`, `is_public`, `liked`, `bookmarked`, or `public_solutions`. The owner approved adding them, but they are not live merely because this document proposes them. See POCKETBASE.md for the proposed fields/collections.

There is also a critical confidentiality issue: all authenticated users can read `problems`, and PocketBase collection rules do not hide individual fields. The current schema therefore exposes `harness` and `solution` to authenticated readers. Move those fields to a private collection or protected endpoint before publishing real judge data.

## Explicitly retired

The frontend must not call or depend on:
- SurrealDB SQL endpoint or SurrealQL
- `/signin`, `/sql`, `/api/main/main/*` custom endpoints
- OTP signup/recovery
- email/password authentication
- Surreal record IDs, UUID parsing, or relation syntax
