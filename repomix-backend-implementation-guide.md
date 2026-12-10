# CodeMayhem — Backend Implementation Guide (Frontend Repository Audit)

> **Purpose:** implementation handoff for the backend owner. This document records what the current frontend actually calls, what the supplied SurrealDB and Go Repomix snapshots actually implement, and where the two sides disagree. It is a guide, not a claim that the backend is complete.
>
> **Audited repository:** `ObscureOps/codemayhem-frontend`  
> **Audited ref:** `main` at `946c3c069b3ee155f4cf9e2a4340c0fcc7fec5e8`  
> **Audit date:** 2026-12-10  
> **Scope:** repository source, `CONTRACT.md`, `PROGRESS.md`, `repomix-backend-api.md`, `repomix-backend-compiler.md`, and the supplied project instructions / updated contract draft. No backend code was changed by this audit.

## 1. Executive summary

The frontend is a Vite + React 19 + TypeScript application. Its data boundary is primarily `src/api/client.ts`; the standalone Freestyle compiler path is in `src/api/freestyleClient.ts`. The current frontend is **not** a pure mock-only application:

- Authentication uses SurrealDB native `/signin` plus custom `DEFINE API` endpoints for OTP, signup, password change, email change, and profile.
- Problems list/detail and user relations are queried directly through SurrealDB's `/sql` endpoint using the authenticated bearer token.
- Problem create, submit, and judge-source update use custom SurrealDB APIs.
- Problem metadata edits, deletion, solved reset, attempts, marks, and community reads use direct SurrealQL through `/sql`.
- Freestyle discovers and invokes the Go compiler microservice over HTTP batch endpoints.
- Battle, Dashboard, Tutorial, Quiz, and Leaderboard are currently placeholders, not implemented backend integrations.

**The largest blocker is compiler compatibility.** The supplied SurrealDB function calls `/gcc`, `/java`, and `/sqlite3tmp` with `headers` / `sources` / `stdin` request shapes. The supplied Go compiler server registers `POST /c` and `POST /bash` (based on its config) and accepts only `{ files, input }`. It returns `toolchain`, while the frontend Freestyle client expects `versions`. The current snapshots therefore do not establish a working end-to-end compiler path.

Do not claim the Problems judge or Freestyle is fully live until the deployed services' actual routes, request/response shapes, and language support have been verified together.

## 2. Source-of-truth rules for implementation

Use this order when evidence conflicts:

1. Current individual frontend source files on the audited Git ref establish what the browser sends and expects.
2. Supplied backend source snapshots establish what those snapshots implement, not necessarily what is deployed today.
3. `CONTRACT.md`, `PROGRESS.md`, `UI-SOURCE.txt`, and prior Repomix output are documentation/snapshots; they can be stale.
4. A proposed API shape in `CONTRACT.updated.md` is a proposal unless explicitly marked confirmed by source.

Never silently reconcile a mismatch by inventing an endpoint, status, result field, language, or transport. Confirm the deployed service/version first, then update the contract and implementation together.

### Documentation drift already found

- Current `src/api/client.ts` uses `https://codemayhem-api.dcism.org`; current `CONTRACT.md` and `PROGRESS.md` refer to `https://code-api.dcism.org`. The supplied backend source does not prove which hostname is the live canonical host. Confirm DNS/deployment and align this before release.
- `CONTRACT.md` describes Problems as provisional/mock-only and initially describes an asynchronous `/api/submissions` flow. Current `src/api/client.ts` instead calls SurrealDB `/sql` and custom `/problem` APIs; current `ProblemPage.tsx` submits a single solution string synchronously.
- `CONTRACT.md` describes `problems_variants`; the supplied database schema snapshot defines a single `problems` table with a `language` field. No `problems_variants` table appears in that snapshot.
- `PROGRESS.md` describes a multi-file Problems editor and says the Problems flow is mock-only. Current `src/pages/ProblemPage.tsx` uses one code string and `POST /problem/:id`. Treat the individual current source files as authoritative.
- `CONTRACT.md` says profile is not called by a screen; current `useUsernames()` calls `apiClient.profiles.get()` to resolve author/community names.
- `UI-SOURCE.txt` is a bundled snapshot and can disagree with current individual source. For exact behavior, inspect the actual file path at the audited ref.

## 3. Frontend architecture and feature status

### 3.1 Runtime and scripts

- Stack: Vite, React 19, TypeScript 6, React Router 7, Tailwind CSS 4, CodeMirror 6, Lucide.
- Package scripts: `npm run dev`, `npm run build`, `npm run lint`, `npm run preview`.
- There is no `test` script in `package.json`. A file named `diff.selftest.ts` exists, but no configured test runner script is declared.
- The backend-facing clients are `src/api/client.ts` and `src/api/freestyleClient.ts`.

### 3.2 Routes and implementation state

| Route | Access | Current state | Backend work implied |
|---|---|---|---|
| `/login` | Public | Live signin | SurrealDB native record access signin |
| `/signup` | Public | Live OTP + signup | SurrealDB custom APIs + mail delivery |
| `/freestyle` | Public | Live compiler batch UI | Go compiler discovery and batch execution |
| `/` | Protected | Placeholder | No dashboard data API wired |
| `/tutorial` | Protected | Placeholder | No tutorial API wired |
| `/problems` | Protected | Live DB reads | SurrealDB `/sql` and table permissions |
| `/problems/new` | Protected | Live authoring API | `POST /problem` + compiler integration |
| `/problems/:id` | Protected | Live reads/submission/relations | `/sql` + `POST /problem/:id` |
| `/problems/:id/edit` | Protected | Live metadata + judge-source edits | `/sql` + `PATCH /problem/:id` |
| `/battle` | Protected | Placeholder | Not specified/implemented |
| `/leaderboard` | Protected | Placeholder | No leaderboard contract |
| `/security` | Protected | Live password/email change | OTP + authenticated SurrealDB custom APIs |

The route definitions are in `src/App.tsx`. `ProtectedRoute` gates protected routes based on the frontend session; it does not replace backend authorization.

## 4. Authentication: exact current browser contract

### 4.1 Hosts and base paths

Current frontend source:

- `BASE_URL = https://codemayhem-api.dcism.org`
- `CUSTOM_API_BASE = {BASE_URL}/api/main/main`
- Native sign-in: `POST {BASE_URL}/signin`
- SQL: `POST {BASE_URL}/sql`

The current source uses namespace/database `main/main`. The host discrepancy with `CONTRACT.md` is unresolved and must be confirmed.

### 4.2 OTP request

**Browser request:** `POST /api/main/main/otp`

```json
{ "email": "student@university.edu" }
```

- Frontend trims and lowercases email before sending.
- Frontend expects HTTP `201`; it reads the body as text.
- Frontend maps `400` to invalid/unaccepted email and `429` to rate limiting.
- Security page reuses this endpoint for password change and both sides of email change.

**Supplied SurrealDB source:** `database/schema/api/otp.surql`

- Lowercases/trims the email.
- Requires a valid email and configured `$EMAIL_DOMAIN`.
- Checks existing OTP TTL and rate limiting via `fn::retry_at`.
- Generates a six-digit value, sends mail through configured mail service, then upserts the OTP.
- OTP records hash the pass value with Argon2; `fn::get_otp` checks Argon2 and TTL.
- Returns `201`, `400`, or `429` with a `Retry-After` header on rate limit.

The browser must never receive or persist the generated OTP.

### 4.3 Signup

**Browser request:** `POST /api/main/main/signup`

```json
{
  "email": "student@university.edu",
  "otp": "123456",
  "pass": "plain-text-password",
  "username": "student_handle"
}
```

- Frontend normalizes email, trims OTP and username, and sends the password as entered.
- Expected success: `201 Created`; frontend redirects to `/login` and does not expect a token.
- Expected failures: `400` invalid/expired OTP or malformed request; `409` duplicate email/username.

**Supplied source:** `database/schema/api/signup.surql` requires unauthenticated caller, checks OTP, checks duplicate email or username, creates the user, consumes OTP, returns `201`.

### 4.4 Sign-in and session

**Browser request:** `POST /signin`

```json
{
  "ns": "main",
  "db": "main",
  "ac": "users",
  "email": "student@university.edu",
  "pass": "plain-text-password"
}
```

- Frontend expects JSON with `code === 200` and a `token`.
- Supplied `users.surql` defines record access `users`, selecting by email and comparing the Argon2 password.
- Database token and session duration in the supplied schema: 12 hours each.
- Frontend stores `{ email, token }` under `ciscode.session` in localStorage when Remember Me is enabled, otherwise sessionStorage.
- The frontend decodes JWT `exp` only to discard an expired stored token; server authorization remains authoritative.
- A `401` from `/sql` clears the local session.
- `logout()` currently returns `{ success: true }` locally; it does not call a server-side revocation endpoint. `signOut()` then clears local storage and auth context.
- No refresh-token or token-renewal flow is implemented in the current client.

Backend requirements: preserve bearer token compatibility for `/sql` and custom API calls; enforce authorization on every server operation. Confirm whether native sign-in token behavior and session expiry still match the supplied schema.

### 4.5 Password and email changes

**Password change:** `PATCH /api/main/main/password`

```json
{ "pass": "new-password", "otp": "123456" }
```

- Authenticated bearer token required.
- OTP is checked against `$auth.email`.
- Success is `204 No Content`; invalid OTP/missing pass is `400`.
- Frontend sends OTP to the signed-in account email via `POST /otp`.

**Email change:** `PATCH /api/main/main/email`

```json
{
  "email": "new-address@university.edu",
  "otpOld": "123456",
  "otpNew": "654321"
}
```

- Authenticated bearer token required.
- `otpOld` proves access to the current authenticated email; `otpNew` proves access to the proposed email.
- Success `204`; invalid/expired OTP `400`; duplicate email `409`.
- Frontend updates its stored email after success while preserving local/session storage choice.
- The supplied API updates the user record but does not explicitly issue a replacement token. Whether old tokens remain valid after email change should be verified against deployed behavior.

There is no current frontend UI for unauthenticated password reset (`POST /password`), even though the supplied SurrealDB API defines that operation.

### 4.6 Profile

**Browser request:** `GET /api/main/main/profile/:id`, authenticated.

Supplied response fields: `created_at`, `updated_at`, `username`. Frontend maps this to `{ username, createdAt }`, caches by user UUID, and uses it to display problem authors and community solution authors. It does not expect an email from this endpoint.

## 5. SurrealDB data model and browser query usage

The following reflects the supplied `repomix-backend-api.md` snapshot and current frontend SQL strings.

### 5.1 Tables and permissions

| Table | Key fields / behavior | Permissions in supplied schema |
|---|---|---|
| `users` | UUID id, username, normalized university email, Argon2 pass, timestamps; unique email and username | User may select/update/delete own record; create is disabled to normal table clients |
| `otps` | email, Argon2-hashed pass, updated_at; unique email | No direct access |
| `ratelimits` | id, count, started_at | No direct access |
| `problems` | body, boilerplate, title, author, difficulty, harness, language, solution, problem_hash, timestamps; unique (language,title) | Signed-in select; author update/delete; create denied except API flow |
| `attempted` | user→problem relation, solution, timestamps; unique (in,out) | Owner may create/select/update/delete |
| `bookmarked` | user→problem relation; unique (in,out) | Owner may create/select/update/delete |
| `liked` | user→problem relation; unique (in,out) | Owner may create/select/update/delete |
| `solved` | user→problem relation, solution, problem_hash, is_public default false, created_at; unique (in,out) | Create denied to ordinary client; select requires signed-in AND public; owner update/delete |

Important field rules:

- `problems.author` is assigned from `$auth.id`.
- `problems.language` is one of `C`, `Java`, `SQLite` and is READONLY after create.
- `harness` and `solution` are selectable only by the author and cannot be directly updated through table field permissions.
- `problem_hash` is derived from `solution + harness` using BLAKE3; metadata edits do not change it.
- `solved.is_public` defaults false; private solved rows may not be readable through ordinary `SELECT` because the table select permission only exposes public rows.
- `solved.problem_hash` and `solved.solution` are READONLY.

### 5.2 How the frontend reads data

All these operations use `sqlMany()` / `sql()` in `src/api/client.ts`, which sends:

- `POST {BASE_URL}/sql`
- `Surreal-NS: main`
- `Surreal-DB: main`
- `Authorization: Bearer {stored token}`
- `Content-Type: text/plain`
- SurrealQL text in the request body.

Current query behavior:

| Frontend method | SurrealQL / behavior |
|---|---|
| `problems.list()` | Selects `id,title,difficulty,language,author,problem_hash,created_at` from `problems`, newest first |
| `problems.get(id)` | Strict UUID check, then selects one problem record; returns body/boilerplate and optional author-only harness/solution |
| `problems.solved()` | Selects `out,problem_hash,is_public` from `solved` where `in = $auth.id`; best-effort because private rows can be hidden by select permission |
| `problems.marks()` | Reads `out` from `liked` and `bookmarked` for current user |
| `problems.saveAttempt(id,solution)` | Deletes previous user's attempted edge for that problem, then creates a replacement edge with solution |
| `problems.getAttempt(id)` | Reads latest/one attempted solution for user/problem |
| `problems.setMark(kind,id,on)` | Deletes existing edge first, then optionally RELATEs current user to problem; kind is restricted to liked/bookmarked |
| `problems.community(id)` | Reads up to 50 public solved solutions for problem, newest first |
| `problems.setPublic(id,on)` | Updates user's solved relation visibility |
| `problems.resetSolved(id)` | Deletes the current user's solved relation for the problem |
| `problems.updateMeta(id,input)` | Directly updates title, difficulty, body, boilerplate on author-owned problem |
| `problems.remove(id)` | Deletes author-owned problem |
| `profiles.get(id)` | Custom API, not SQL; cached by UUID |

The frontend's SurrealQL helper validates problem IDs as UUIDs before interpolating a record reference and uses JSON string quoting for stored attempt text. Keep the server-side table/field permissions as the security boundary; never treat frontend validation as authorization.

### 5.3 Important attempted/solved distinction

The current frontend calls `saveAttempt()` separately and best-effort immediately before `submit()`. The custom `POST /problem/:id` handler creates a `solved` relation on success; it does not itself create the `attempted` relation in the supplied source. Do not assume every submission is automatically recorded as an attempted relation unless the deployed handler changes.

## 6. Problems: exact API and response semantics

### 6.1 Create

**Browser:** `POST /api/main/main/problem`, authenticated JSON.

```json
{
  "title": "Example",
  "difficulty": "Easy",
  "language": "C",
  "body": "Problem statement",
  "boilerplate": "starter source",
  "harness": "judge harness",
  "solution": "reference solution"
}
```

Supplied `database/schema/api/problem.surql`:

1. Requires all listed fields.
2. Rejects duplicate `(title, language)` with `409`.
3. Calls `fn::solve_problem(harness, language, solution)` to test the reference solution.
4. If compiler result status is nonzero, returns `400` with the compiler result object.
5. Otherwise creates the `problems` record and returns `201 { "id": ... }`.

Frontend authoring currently enables only `C`; `Java` and `SQLite` are visible but disabled. The DB schema allows all three labels, but that does not prove the compiler deployment supports all three.

### 6.2 Submit

**Browser:** `POST /api/main/main/problem/:id`, authenticated JSON.

```json
{ "solution": "student source code" }
```

Supplied handler:

1. Loads the problem by UUID.
2. Requires solution.
3. Returns `409` if this user already has a solved relation for the problem.
4. Runs the stored reference solution and submitted solution through `fn::solve_problem`.
5. Compares the complete returned result objects.
6. If equal, creates the solved relation and returns `201 { "id": solvedRelationId }`.
7. If unequal, returns `400 { "expected": ..., "got": ... }`.

Current frontend `ProblemPage.tsx` submits one source string; `useProblemSubmissionFlow.ts` calls this API once and classifies the HTTP status/body. The browser sees one synchronous HTTP response. It does **not** receive a submission ID, a queued/compiling/running event stream, or per-test-case results from the supplied handler. The UI shows elapsed time while waiting; that is not evidence of backend stage progress.

Frontend verdict classification:
- `201` → accepted
- `409` → already solved
- `401/403` → unauthorized/session expired
- `400` with `expected` and `got` run objects → compile error, runtime error, or wrong answer (based on optional `reason` and integer status)
- other `400` → invalid
- other statuses → server error

The frontend's `RunResult` type expects `output`, `status`, and optional `reason`. The supplied Go compiler response has `output`, `status`, `name`, and `toolchain`, but does not show a `reason` field. A reliable compile-vs-runtime distinction therefore requires an explicit backend contract change or a documented, tested mapping; do not guess from status integers.

### 6.3 Update judge source

**Browser:** `PATCH /api/main/main/problem/:id`, authenticated JSON.

```json
{ "harness": "updated harness", "solution": "updated reference solution" }
```

- Only author can update.
- Handler reruns harness + reference solution; failure returns `400` with compiler result.
- Success updates only harness and solution and returns `204`.
- Frontend refetches the problem after a successful response to verify the data actually changed.

### 6.4 Update metadata and delete

These are direct `/sql` operations, not custom `/problem` calls:

- Metadata update: `title`, `difficulty`, `body`, `boilerplate` only.
- Language is READONLY.
- Harness and solution are deliberately excluded from direct metadata update.
- Delete removes the author-owned problem.
- Solved reset deletes the current user's solved relation only.

## 7. Compiler microservice: supplied Go implementation

Source snapshot: `repomix-backend-compiler.md`.

### 7.1 Actual routes registered in Go

The supplied `server.go` registers:

- `GET /` — language metadata.
- For every configured language key: `POST /{language}` — batch execution.
- For every configured language key: `GET /{language}/allowedFiles` — allowed file metadata.

The supplied `config.jsonnet` configures only `c` and `bash`. Therefore the snapshot routes are `POST /c`, `POST /bash`, and corresponding allowed-files routes. There is no `/gcc`, `/java`, or `/sqlite3tmp` route in the supplied server configuration.

### 7.2 Go wire formats (from implementation)

`GET /` response:

```json
{
  "info": {
    "c": {
      "toolchain": { "gcc": "version output", "as": "version output" },
      "allowedFiles": ["include/*.h", "src/*.c"]
    }
  }
}
```

The exact toolchain keys depend on config. In implementation, the metadata field is **`toolchain`**, not `versions`.

`POST /{language}` request:

```json
{
  "files": {
    "src/main.c": "#include <stdio.h>\\nint main(void) { return 0; }"
  },
  "input": ""
}
```

`POST /{language}` response:

```json
{
  "toolchain": { "gcc": "version output" },
  "name": "/usr/bin/program",
  "output": "",
  "status": 0
}
```

The implementation's response metadata key is **`toolchain`**, not `versions`. `status` is the process exit status (zero means success); the server's JSON handler returns HTTP 200 for a completed run even when the process exit status is nonzero. Request/validation/server failures can use non-200 HTTP statuses.

The README's prose mentions live mode, but the supplied `server.go` registers no WebSocket handler. Do not implement or promise WebSocket support based on that prose alone.

### 7.3 Configured languages and allowed files

| Config key | Toolchain / runtime | Allowed files |
|---|---|---|
| `c` | gcc-based compile then execute | `include/*.h`, `src/*.c` |
| `bash` | bash execution | `*.sh` |

C compiler configuration uses a strict warning set, C23, hardening flags, and an isolated compile/run step. The C program's input and output caps are configured to 8 KiB each. The Go service globally limits request body size (16 KiB in the supplied default config) and concurrent running steps (4 in default config). Each run uses a temporary directory, validates filenames against configured patterns, and executes under systemd-run sandboxing with resource/syscall restrictions. The server is Linux/systemd-specific in this snapshot.

### 7.4 Frontend Freestyle adapter is currently incompatible

Current `src/api/freestyleClient.ts` expects:

- Discovery: `data.info[language].versions` (object of strings) and `allowedFiles`.
- Run response: `versions`, `name`, `output`, `status`.
- Run request: `{ files, input }`.

Comparison with Go implementation:

| Concern | Frontend expects/sends | Supplied Go source |
|---|---|---|
| Discovery metadata | `info[lang].versions` | `info[lang].toolchain` |
| Run request | `{ files, input }` | `{ files, input }` — matches |
| Run response metadata | `versions` | `toolchain` |
| Language keys | Dynamically discovered; editor recognizes C/Java/SQL-ish names | Only `c`, `bash` in supplied config |
| Transport | HTTP GET + POST | HTTP GET + POST; no WebSocket route |

As written, the frontend's discovery validation will reject the supplied Go response because `versions` is absent. Even if discovery is adapted, run validation will reject the Go response for the same reason. A compatibility change must pick one canonical field name and update the frontend type/client or Go JSON tags; do not support two silently divergent schemas indefinitely.

### 7.5 SurrealDB-to-Go compiler call mismatch (critical)

Supplied `database/schema/function/solve_problem.surql` calls:

- C: `POST $COMPILERMS_URL + "/gcc"` with `{ headers: { "solution.c": solution }, sources: { "harness.c": harness } }`.
- Java: `POST ... + "/java"` with `{ sources: { "Main.java": harness, "Solution.java": solution } }`.
- SQLite: `POST ... + "/sqlite3tmp"` with `{ stdin: harness + ";" + solution }`.

Supplied Go server expects `POST /{language}` with `{ files: Record<string,string>, input: string }`.

Specific incompatibilities:
1. C path `/gcc` is not the configured language key `c`.
2. Java and SQLite paths are not configured in the supplied Go service.
3. API payload keys `headers`, `sources`, and `stdin` are not the Go request keys `files` and `input`; Go uses strict JSON unknown-member rejection.
4. The API C filenames `solution.c` and `harness.c` do not match Go C allowed patterns `src/*.c` and `include/*.h`.
5. The Go response field `toolchain` is not a `versions` field.
6. The frontend judge's optional `reason` is not present in the Go response shape.

This is a release blocker for Problem create/submit. Confirm the deployed compiler build and either update the SurrealDB function to the real compiler API or deploy a compatibility adapter that deliberately implements the API's expected paths and payloads. Then test C creation, accepted submission, wrong answer, compile failure, runtime failure, and duplicate solved behavior against the deployed environment. Do not assume Java/SQLite work because the database function contains branches for them.

## 8. Battle and future product areas

Current `BattlePage.tsx` only renders a title, explanatory placeholder copy, and a static `00:00` timer. No battle client, endpoint, schema, matchmaking logic, room lifecycle, opponent state, or persistence contract exists in the audited frontend source or supplied backend snapshots.

Before implementing Battle, define and agree on:
- create/join/leave room operations and authorization;
- matchmaking behavior and idempotency;
- room/player state and reconnect behavior;
- authoritative clock/deadline and server-side state transitions;
- opponent progress visibility and rate limits;
- submission/judge integration and final result persistence;
- polling vs SSE vs WebSocket (not decided in current sources);
- abuse prevention, disconnect/timeout handling, and room cleanup.

Dashboard, Tutorial, Quiz, and Leaderboard are also placeholders. There is no current API contract for their data. Do not invent a leaderboard metric or user activity model without product agreement.

## 9. Backend implementation priorities

Recommended order, based on dependencies and current live frontend behavior:

### P0 — Confirm the deployed system

- Confirm canonical API hostname (frontend source currently says `codemayhem-api.dcism.org`; docs say `code-api.dcism.org`).
- Confirm SurrealDB namespace/database, version, deployed schema, custom API paths, and auth access method.
- Confirm deployed compiler URL/build/config and actual route list.
- Decide which compiler contract is canonical and record it in `CONTRACT.md`.

### P1 — Make Problems judge path genuinely work

- Resolve all six API-to-compiler mismatches in §7.5.
- Decide C source filenames and harness inclusion strategy. The supplied Go C compiler accepts `src/*.c` and `include/*.h`; the supplied API function sends `solution.c` and `harness.c`.
- Define a stable compiler result object. At minimum document process name, output, exit status, and how compile failure differs from runtime failure.
- Confirm output comparison semantics. The supplied SurrealDB handler compares complete compiler response objects, which can be problematic if non-deterministic metadata (toolchain/name) is included. If comparison is meant to compare program output only, change and test that behavior explicitly.
- Test create and submit flows through the actual SurrealDB custom APIs, not only direct compiler POSTs.

### P2 — Validate database access and privacy

- Verify every table and field permission with authenticated and unauthenticated tests.
- Verify non-author cannot read harness/solution; author can.
- Verify private solved records remain private and understand how the frontend determines solved state when the row is not selectable.
- Verify own solved reset works; verify community queries only return public solutions.
- Verify attempts, likes, bookmarks, duplicate-edge behavior, and problem deletion cascades/unsets as intended.
- Ensure all user-supplied values are handled safely in SurrealQL and compiler file paths.

### P3 — Auth/session hardening

- Verify OTP expiry, resend/rate-limit behavior, domain restriction, duplicate account handling, and OTP single-use behavior.
- Verify session/token expiry and `401` handling across `/sql` and custom APIs.
- Decide whether email change invalidates the current token.
- Decide whether logout needs server-side revocation or whether local token deletion is the intended model.
- Confirm CORS, TLS, credential handling, mail service secrets, and deployment configuration.

### P4 — Future product APIs

- Define Battle before building it.
- Define leaderboard aggregation and ranking semantics before exposing rankings.
- Define dashboard/tutorial/quiz data models and contracts before wiring the placeholder pages.

## 10. Minimum integration test matrix

| Area | Test | Expected behavior from current contract/source |
|---|---|---|
| OTP | Valid allowed-domain email | `201`, email sent, hashed OTP stored |
| OTP | Invalid domain/email | `400` |
| OTP | Too many requests / active OTP | `429`, `Retry-After` |
| Signup | Valid OTP and unique email/username | `201`, user created, OTP consumed |
| Signup | Expired/wrong OTP | `400` |
| Signup | Duplicate email or username | `409` |
| Signin | Correct credentials | `code: 200` and token |
| Signin | Wrong credentials | Verify actual deployed response; current UI maps non-success to invalid credentials |
| SQL | Valid token | Queries execute in `main/main` |
| SQL | Expired/invalid token | `401`; frontend clears local session |
| Profile | Existing signed-in user | username and timestamps |
| Profile | Missing user | `404` |
| Problem list/detail | Signed-in user | Public fields returned; author-only judge fields hidden from other users |
| Problem create | Unique title/language and valid reference solution | `201 {id}` |
| Problem create | Duplicate title/language | `409` |
| Problem create | Reference solution fails | `400` with documented run result |
| Problem submit | Correct solution | `201 {id}`, solved edge created |
| Problem submit | Wrong output | `400 {expected,got}` |
| Problem submit | Already solved | `409` |
| Problem edit | Author updates valid harness/solution | `204`; problem hash updates |
| Problem edit | Non-author | rejected |
| Marks | Like/bookmark on/off repeatedly | idempotent final relation state |
| Attempts | Save a second attempt | one current edge per user/problem |
| Community | Public/private solved solutions | only public rows returned |
| Freestyle | Discover compilers | frontend and Go metadata schema match |
| Freestyle | Valid C batch request | `POST /c`, process result parsed |
| Freestyle | Invalid filename | `422` from Go implementation |
| Freestyle | Compiler/process nonzero exit | HTTP 200 with nonzero `status` in supplied Go implementation |
| Battle | Not implemented | do not expose a live-ready status until a contract exists |

## 11. Files examined

### Frontend application and routing
- `src/App.tsx`
- `src/context/AuthContext.tsx`
- `src/components/auth/ProtectedRoute.tsx`
- `src/pages/LoginPage.tsx`
- `src/pages/SignupPage.tsx`
- `src/pages/SecurityPage.tsx`
- `src/pages/BattlePage.tsx`
- `src/pages/DashboardPage.tsx`
- `src/pages/TutorialPage.tsx`
- `src/pages/QuizPage.tsx`
- `src/pages/LeaderboardPage.tsx`

### API client, types, and feature flows
- `src/api/client.ts`
- `src/api/freestyleClient.ts`
- `src/api/types/auth.ts`
- `src/api/types/client.ts`
- `src/api/types/problems.ts`
- `src/api/types/freestyle.ts`
- `src/features/auth/emailFlow.ts`
- `src/features/auth/loginFlow.ts`
- `src/features/auth/passwordFlow.ts`
- `src/features/auth/signupFlow.ts`
- `src/features/problems/useProblemData.ts`
- `src/features/problems/useProblemSubmissionFlow.ts`
- `src/features/problems/useCommunity.ts`
- `src/features/problems/useMark.ts`
- `src/features/problems/verdict.ts`
- `src/features/problems/authoring.ts`
- `src/features/freestyle/FreestyleWorkspace.tsx`

### Pages and UI that exercise backend contracts
- `src/pages/ProblemsPage.tsx`
- `src/pages/ProblemPage.tsx`
- `src/pages/CreateProblemPage.tsx`
- `src/pages/EditProblemPage.tsx`
- `src/pages/FreestylePage.tsx`

### Project/backend reference documents
- `CONTRACT.md`
- `PROGRESS.md`
- `README.md`
- `package.json`
- `repomix-backend-api.md` (supplied SurrealDB/API source snapshot)
- `repomix-backend-compiler.md` (supplied Go/compiler source snapshot)
- supplied `CONTRACT.updated.md` (proposal/audit draft)
- supplied frontend master prompt and design instructions

## 12. Audit limitations

- This was a GitHub source audit of the recorded `main` ref plus supplied source snapshots. It did not execute the frontend build, run a test suite, connect to the live SurrealDB instance, call the deployed compiler, or verify DNS/deployment configuration.
- The two backend Repomix files are snapshots. They do not prove the deployed services are identical to those snapshots today.
- No backend implementation was changed. This file is a handoff guide intended to prevent backend work from being based on stale docs or guessed contracts.

**Definition of done for the backend integration:** every browser-facing operation described above has a confirmed deployed contract, all compiler routes/payloads/results agree across SurrealDB and Go, privacy/authorization tests pass, and the frontend build plus end-to-end integration tests pass against the target environment.
