# Backend Implementation Handoff — CodeMayhem

> **Audience:** PocketBase/backend owner.  
> **Purpose:** One implementation specification derived from the current frontend branch, current checked-in PocketBase hook, the user-supplied PocketBase v0.43.1 collection export, and the checked-in compiler source snapshot.  
> **Status:** Proposal for backend review. This is NOT deployed code, NOT a database migration, and NOT a claim that the production service matches the checked-in snapshots.

## 0. Ownership and non-negotiable boundaries

- Backend team owns `pb_hooks`, PocketBase Admin UI rules, schema/data migration, compiler deployment, and production rollout.
- The frontend repository's `backend/pocketbase/pb_hooks/codemayhem.pb.js` was inspected as the current baseline and must remain unchanged by frontend work.
- The JavaScript below is a proposed consolidated implementation for backend review. Do not paste/deploy without compiling/testing it against the exact PocketBase v0.43.1 JSVM build and the live collection schema.
- No live PocketBase request, admin operation, compiler call, or deployment was performed to create this document.
- Treat `repomix-backend-compiler.md` as a packed source snapshot, not proof of the currently deployed compiler.

## 1. Source-of-truth files and observed contract

Repository branch: `fix/production-hardening`  
Base integration branch: `fix/backend-frontend-alignment`

Inspected sources:
- `backend/pocketbase/pb_hooks/codemayhem.pb.js` — current checked-in hook.
- `src/api/client.ts` — current frontend API calls and response assumptions.
- `src/api/types/problems.ts` and `src/api/capabilities.ts` — frontend model/capability contract (re-check exact branch before implementation).
- `src/features/problems/templates.ts` — C, Java, SQLite templates; active backend/compiler snapshot supports C and Bash only.
- `repomix-backend-compiler.md` — packed compiler source.
- `CONTRACT.md`, `POCKETBASE.md`, `PROGRESS.md`.
- PocketBase collection export supplied by the project owner in chat (v0.43.1).

### Current routes in checked-in hook

| Method | Current route | Current behavior |
|---|---|---|
| GET | `/api/codemayhem/problems` | Authenticated paginated metadata; returns `{page,perPage,items}` |
| GET | `/api/codemayhem/problems/{id}` | Metadata; adds harness/solution only for author |
| POST | `/api/codemayhem/problems` | Validates reference with compiler, then creates problem and judge |
| DELETE | `/api/codemayhem/problems/{id}` | Author-only dependent record deletion, currently sequential/non-atomic |
| PATCH | `/api/codemayhem/problems/{id}` | Author-only metadata update |
| PATCH | `/api/codemayhem/problems/{id}/judge` | Author-only reference/judge update after compiler validation |
| POST | `/api/codemayhem/problems/{id}/submit` | Runs reference and candidate, compares normalized stdout, stores solved |

### Frontend calls that must match exactly

The current `src/api/client.ts` calls:
- `GET /api/codemayhem/problems?page=N&perPage=N`
- `GET /api/codemayhem/problems/{id}`
- `POST /api/codemayhem/problems`
- `PATCH /api/codemayhem/problems/{id}` for metadata
- `PATCH /api/codemayhem/problems/{id}/judge` for harness/reference
- `DELETE /api/codemayhem/problems/{id}`
- `POST /api/codemayhem/problems/{id}/submit`
- `GET /api/codemayhem/profiles/{id}` — frontend expects this, but it is **missing from the inspected current hook**.

Do not rename `/{id}` metadata PATCH to `/{id}/meta` without changing the frontend client in the same coordinated release.

Frontend submission handling currently treats a successful HTTP response as status 201; create also expects `{id}`. Keep those compatible or deliberately update frontend parsing/tests.

### Existing current hook behavior / known risks

- Problem create saves public problem, then judge record; on judge failure it attempts a manual delete. Not atomic.
- Delete removes attempts, solves, judge, and problem sequentially. Partial failure can leave inconsistent state.
- Submit executes reference and candidate once each with empty stdin; harness must encode all test cases itself.
- Output normalization converts CRLF to LF, strips trailing spaces/tabs per line, then trims outer whitespace. This is not byte-exact comparison.
- Submit updates an existing solved record or creates one, but concurrency around the unique author/problem index is not handled explicitly.
- No rate limiting or quota is implemented in the hook.
- No profile route is implemented in the inspected hook.
- Hook header refers to a migration in `pb_migrations`, while checked-in setup documentation has described Admin UI collection import. Backend owner must settle the real deployment method.
- No transaction wrapper is currently used.

## 2. PocketBase collection export: required target configuration

The user-supplied export described these collections and rules:

### `users` auth collection

Exported state included Google OAuth; password auth disabled; OTP disabled. List and view were open to any authenticated user, create open, update/delete own.

Required target:
- List rule: locked (`null`).
- View rule: owner only, e.g. `@request.auth.id = id`.
- Update/delete: owner only.
- Create: preserve intended OAuth signup flow; verify whether open create is needed for OAuth in this exact PocketBase version/provider setup before changing it.
- Do not expose auth records for public display names. Add sanitized profile route returning only `id`, `name`, `created`.

### `problems`

Exported state had authenticated list/view and owner create/update/delete. Fields included `author`, `title`, `description`, `language`, `harness`, `solution`, `boilerplate`, timestamps; unique language/title.

Required target:
- Move judge fields `harness` and `solution` into `problem_judges`; verify every record before removing them from `problems`.
- Lock all five direct API rules (list/view/create/update/delete) after custom routes and matching frontend are deployed.
- Public metadata is returned through custom routes only.

### `problem_judges`

Exported state had all API rules locked. Fields: problem relation, author relation, harness, solution; unique problem.

Required target:
- Keep all direct API rules locked.
- Exactly one judge record per problem.
- Backend custom routes only.

### `solved`

Exported state had owner-scoped list/view/create/delete and owner-scoped update that prevented author reassignment. Fields author, problem, solution, timestamps; unique author/problem.

Required target:
- Owner-scoped list/view.
- Create and update locked (`null`): only the server-side judge route may award/update.
- Owner-scoped delete only if product intentionally supports reset; otherwise lock delete.
- Preserve unique (author, problem).

### `attempted`

Exported state had owner-scoped CRUD and update preventing author reassignment. Unique author/problem.

Required target:
- Keep owner-scoped CRUD; ensure update cannot change author.
- Preserve unique author/problem.

**Critical:** PocketBase API rules are record-level filters, not field-level column redaction. If `problems.harness` and `problems.solution` remain on records readable to authenticated users, they are exposed. Locking custom routes does not hide those fields from direct REST.

## 3. Compiler snapshot contract and assumptions

The packed compiler snapshot indicates:
- HTTP routes: root/health, `/{language}/allowedFiles`, and `/{language}` batch execution. No WebSocket/live interactive stdin route was found in the inspected server source.
- Supported language configurations: C and Bash.
- Request body max: 16 KiB (`MaxBytesReader: 16 << 10`).
- Max running steps: 4.
- Bash allows `*.sh`; C allows `include/*.h` and `src/*.c`.
- C compiles `/rodir/src/*` as separate translation units with strict flags including `-Wmissing-prototypes` and `-Werror`.
- Snapshot shows compiler step input caps around 8 KiB and output caps around 8 KiB for C / 16 KiB for Bash.
- Sandbox configuration uses systemd-run and resource restrictions; snapshot includes a hard-coded shlite path that must be verified on the deployment host.
- Snapshot config has permissive default CORS origins (`["*"]`) and no application authentication/rate limiting was identified in inspected service code.

**Implications:**
- Hook calls `POST https://compilerms.dcism.org/{language}` with JSON `{files,input}`.
- For C use `src/main.c` (harness) and `src/solution.c` (candidate/reference). Harness must declare function prototypes; do not `#include "solution.c"`, because compiler also compiles that file separately.
- For Bash use `main.sh` and `solution.sh`; harness should source/invoke solution as designed.
- Do not enable Java/SQLite judging based on frontend templates. Backend/compiler snapshot only supports C/Bash.
- Frontend has a 12 KiB conservative request budget in current hardening branch; backend still needs to enforce its own strict size limits.
- This judge model passes empty stdin to harness. It is a harness-based function judge, not a generic multi-test stdin runner.

**Unverified:** actual deployed compiler version, public endpoint exposure, reverse proxy, CORS, authentication, limits, shlite path, systemd user session, and whether deployed config matches snapshot.

## 4. Required API contract

All custom routes below require PocketBase authentication. Enforce ownership on the server; never trust author IDs supplied by the browser.

### Profile

`GET /api/codemayhem/profiles/{id}`

200:
```json
{"id":"recordId","name":"Display name","created":"RFC3339 timestamp"}
```
404 for missing user. Return no email, OAuth metadata, token data, or arbitrary auth fields.

### Problem list

`GET /api/codemayhem/problems?page=1&perPage=30`

200:
```json
{"page":1,"perPage":30,"items":[{"id":"...","title":"...","description":"...","language":"c","boilerplate":"...","author":"...","created":"...","updated":"..."}]}
```
No harness/reference solution in list response. Validate page/perPage as finite positive integers; clamp perPage to a documented maximum (e.g. 100). Consider adding totalItems/totalPages in a versioned response if UI needs totals.

### Problem detail

`GET /api/codemayhem/problems/{id}`

200 public metadata as above. Add `harness` and `solution` only if authenticated user is the author. A non-author response must omit these keys entirely.

### Create

`POST /api/codemayhem/problems`

Request:
```json
{"title":"...","description":"...","language":"c","boilerplate":"...","harness":"...","solution":"..."}
```
Server sets author from auth context, validates lengths/language, runs reference harness, and atomically saves problem plus judge record. 201:
```json
{"id":"problemRecordId"}
```

### Metadata update

`PATCH /api/codemayhem/problems/{id}`

Request: `{"title":"...","description":"...","boilerplate":"..."}`. Author only. Must not permit author/language/judge field mutation. 204 empty response.

### Judge update

`PATCH /api/codemayhem/problems/{id}/judge`

Request: `{"harness":"...","solution":"..."}`. Author only. Validate new reference before atomically replacing judge data. 204 empty response.

### Delete

`DELETE /api/codemayhem/problems/{id}`

Author only. Delete attempts, solved rows, judge record, and problem atomically (or use a durable deletion workflow with recovery). 204 empty response.

### Submit

`POST /api/codemayhem/problems/{id}/submit`

Request: `{"solution":"..."}`. Authenticated. Apply rate/quota controls before compiler invocation. Run stored reference and candidate using the same harness and language. If reference fails, return 500 `reference_invalid`; if candidate compile/runtime fails, return 422 `execution_error`; if output differs, return 422 `wrong_answer`; accepted creates/updates solved server-side and returns 201:
```json
{"id":"solvedRecordId","accepted":true}
```

Recommended structured errors:
```json
{"code":"wrong_answer","message":"The output did not match the expected result.","details":{"compilerStatus":0,"output":"..."}}
{"code":"execution_error","message":"The submission failed to compile or execute.","details":{"compilerStatus":1,"output":"..."}}
{"code":"reference_invalid","message":"The problem reference solution failed; notify its author.","details":{}}
{"code":"rate_limited","message":"Submission limit reached. Try again later.","retryAfterSeconds":30}
{"code":"unsupported_language","message":"This problem language is not enabled.","details":{}}
```
Avoid returning secrets, stack traces, environment paths, or internal compiler diagnostics that reveal infrastructure. Decide deliberately which compiler output is safe to expose.

### Status semantics

- 400: malformed request / invalid fields.
- 401: unauthenticated.
- 403: authenticated but not authorized.
- 404: record not found.
- 409: state conflict only if client contract explicitly handles it.
- 413: request/workspace too large.
- 422: candidate rejected (wrong answer or execution error).
- 429: rate limited.
- 500/502/503: internal, compiler unavailable, or dependency failure.

Current frontend `submitProblem` wraps HTTP errors as `{status, body}`; update frontend classifiers if moving wrong-answer/execution errors to 422 or changing the JSON shape. Keep backend/frontend response fixtures in sync.

## 5. Complete proposed PocketBase JS hook (backend review draft)

The following is a consolidated draft based on the existing hook and required contract. It deliberately includes TODO gates for environment-specific details. It is not certified against PocketBase v0.43.1 JSVM. In particular, verify `$app.runInTransaction`, request path/query APIs, record APIs, and HTTP client response behavior against the exact installed PocketBase version before use.

Rate limiting is enforced at the reverse proxy/API gateway in this draft (see Section 6); do not rely on an in-process JS map because it is not shared across instances/restarts and can be bypassed by horizontal scaling.

```javascript
// CodeMayhem PocketBase hook — BACKEND REVIEW DRAFT ONLY.
// Verify against the exact PocketBase v0.43.1 JSVM before deployment.

const CM_COMPILER_URL = "https://compilerms.dcism.org";
const CM_COMPILER_TIMEOUT_MS = 30000;
const CM_MAX_PAGE_SIZE = 100;
const CM_MAX_TITLE = 120;
const CM_MAX_DESCRIPTION = 12000;
const CM_MAX_CODE = 12000;
const CM_ALLOWED_LANGUAGES = ["c", "bash"];

function cmString(value) {
  return typeof value === "string" ? value : "";
}

function cmRequiredString(value, label, max) {
  const result = cmString(value).trim();
  if (!result) throw new BadRequestError(label + " is required.");
  if (result.length > max) throw new BadRequestError(label + " exceeds the maximum length.");
  return result;
}

function cmOptionalString(value, label, max) {
  const result = cmString(value);
  if (result.length > max) throw new BadRequestError(label + " exceeds the maximum length.");
  return result;
}

function cmPage(value, fallback, max) {
  const parsed = Number(value || fallback);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return Math.min(Math.floor(parsed), max);
}

function cmReadCompilerBody(response) {
  if (typeof response.body === "string") {
    try { return JSON.parse(response.body); }
    catch (_) { return { output: response.body }; }
  }
  return response.body || {};
}

function cmCompiler(language, solution, harness) {
  const lang = String(language || "").toLowerCase();
  if (CM_ALLOWED_LANGUAGES.indexOf(lang) < 0) {
    throw new BadRequestError("Unsupported judge language.");
  }

  const files = lang === "c"
    ? { "src/main.c": harness, "src/solution.c": solution }
    : { "main.sh": harness, "solution.sh": solution };

  const body = JSON.stringify({ files: files, input: "" });
  // Compiler snapshot has 16 KiB HTTP body max. Leave margin for JSON encoding.
  if (body.length > 12 * 1024) {
    throw new BadRequestError("Compiler workspace exceeds the supported request size.");
  }

  const response = $http.send({
    url: CM_COMPILER_URL + "/" + encodeURIComponent(lang),
    method: "POST",
    headers: { "Content-Type": "application/json", "Accept": "application/json" },
    body: body,
    timeout: CM_COMPILER_TIMEOUT_MS
  });
  const result = cmReadCompilerBody(response);
  if (response.statusCode < 200 || response.statusCode >= 300) {
    throw new BadGatewayError("Compiler service request failed.");
  }
  if (typeof result.status !== "number" || typeof result.output !== "string") {
    throw new BadGatewayError("Compiler returned an invalid response.");
  }
  return result;
}

function cmNormalizeOutput(value) {
  // Existing behavior, made explicit: CRLF -> LF; remove line-end spaces/tabs;
  // trim leading/trailing whitespace for the complete output.
  return String(value || "")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+$/gm, "")
    .trim();
}

function cmPublicProblem(record) {
  return {
    id: record.id,
    title: record.getString("title"),
    description: record.getString("description"),
    language: record.getString("language"),
    boilerplate: record.getString("boilerplate"),
    author: record.getString("author"),
    created: record.getString("created"),
    updated: record.getString("updated")
  };
}

function cmProblem(id) {
  if (!id) throw new BadRequestError("Problem ID is required.");
  return $app.findRecordById("problems", id);
}

function cmJudge(problemId, app) {
  return app.findFirstRecordByFilter(
    "problem_judges",
    "problem = {:problem}",
    { problem: problemId }
  );
}

function cmRequireAuthor(problem, auth) {
  if (!auth || problem.getString("author") !== auth.id) {
    throw new ForbiddenError("Only the problem author may perform this action.");
  }
}

function cmFindUser(id) {
  try { return $app.findRecordById("users", id); }
  catch (_) { throw new NotFoundError("Profile not found."); }
}

// Sanitized display profile. Never return the auth record itself.
routerAdd("GET", "/api/codemayhem/profiles/{id}", (e) => {
  const user = cmFindUser(e.request.pathValue("id"));
  e.json(200, {
    id: user.id,
    name: user.getString("name") || "User",
    created: user.getString("created")
  });
}, $apis.requireAuth());

// Public problem metadata (authentication required by current product contract).
routerAdd("GET", "/api/codemayhem/problems", (e) => {
  const query = e.request.url.query();
  const page = cmPage(query.get("page"), 1, 1000000);
  const perPage = cmPage(query.get("perPage"), 30, CM_MAX_PAGE_SIZE);
  const records = $app.findRecordsByFilter(
    "problems", "", "-created", perPage, (page - 1) * perPage
  );
  e.json(200, { page: page, perPage: perPage, items: records.map(cmPublicProblem) });
}, $apis.requireAuth());

routerAdd("GET", "/api/codemayhem/problems/{id}", (e) => {
  const problem = cmProblem(e.request.pathValue("id"));
  const result = cmPublicProblem(problem);
  if (problem.getString("author") === e.auth.id) {
    const judge = cmJudge(problem.id, $app);
    result.harness = judge.getString("harness");
    result.solution = judge.getString("solution");
  }
  e.json(200, result);
}, $apis.requireAuth());

routerAdd("POST", "/api/codemayhem/problems", (e) => {
  const data = new DynamicModel({
    title: "", description: "", language: "", boilerplate: "", harness: "", solution: ""
  });
  e.bindBody(data);

  const title = cmRequiredString(data.title, "Title", CM_MAX_TITLE);
  const description = cmOptionalString(data.description, "Description", CM_MAX_DESCRIPTION);
  const language = cmRequiredString(data.language, "Language", 16).toLowerCase();
  const boilerplate = cmOptionalString(data.boilerplate, "Starter code", CM_MAX_CODE);
  const harness = cmRequiredString(data.harness, "Harness", CM_MAX_CODE);
  const solution = cmRequiredString(data.solution, "Reference solution", CM_MAX_CODE);
  if (CM_ALLOWED_LANGUAGES.indexOf(language) < 0) {
    throw new BadRequestError("Only C and Bash are enabled.");
  }

  const reference = cmCompiler(language, solution, harness);
  if (reference.status !== 0) {
    throw new UnprocessableEntityError("Reference solution failed its harness.");
  }

  let problemId = "";
  // Verify PocketBase transaction API signature on the installed version.
  $app.runInTransaction((txApp) => {
    const problem = new Record(txApp.findCollectionByNameOrId("problems"));
    problem.set("author", e.auth.id);
    problem.set("title", title);
    problem.set("description", description);
    problem.set("language", language);
    problem.set("boilerplate", boilerplate);
    txApp.save(problem);

    const judge = new Record(txApp.findCollectionByNameOrId("problem_judges"));
    judge.set("problem", problem.id);
    judge.set("author", e.auth.id);
    judge.set("harness", harness);
    judge.set("solution", solution);
    txApp.save(judge);
    problemId = problem.id;
  });

  e.json(201, { id: problemId });
}, $apis.requireAuth());

routerAdd("PATCH", "/api/codemayhem/problems/{id}", (e) => {
  const problem = cmProblem(e.request.pathValue("id"));
  cmRequireAuthor(problem, e.auth);

  const data = new DynamicModel({ title: "", description: "", boilerplate: "" });
  e.bindBody(data);
  const title = cmRequiredString(data.title, "Title", CM_MAX_TITLE);
  const description = cmOptionalString(data.description, "Description", CM_MAX_DESCRIPTION);
  const boilerplate = cmOptionalString(data.boilerplate, "Starter code", CM_MAX_CODE);

  problem.set("title", title);
  problem.set("description", description);
  problem.set("boilerplate", boilerplate);
  $app.save(problem);
  e.noContent(204);
}, $apis.requireAuth());

routerAdd("PATCH", "/api/codemayhem/problems/{id}/judge", (e) => {
  const problem = cmProblem(e.request.pathValue("id"));
  cmRequireAuthor(problem, e.auth);

  const data = new DynamicModel({ harness: "", solution: "" });
  e.bindBody(data);
  const harness = cmRequiredString(data.harness, "Harness", CM_MAX_CODE);
  const solution = cmRequiredString(data.solution, "Reference solution", CM_MAX_CODE);
  const language = problem.getString("language");

  const reference = cmCompiler(language, solution, harness);
  if (reference.status !== 0) {
    throw new UnprocessableEntityError("Reference solution failed its harness.");
  }

  $app.runInTransaction((txApp) => {
    const judge = cmJudge(problem.id, txApp);
    judge.set("harness", harness);
    judge.set("solution", solution);
    txApp.save(judge);
  });
  e.noContent(204);
}, $apis.requireAuth());

routerAdd("DELETE", "/api/codemayhem/problems/{id}", (e) => {
  const problem = cmProblem(e.request.pathValue("id"));
  cmRequireAuthor(problem, e.auth);
  const problemId = problem.id;

  // Transaction prevents partial cascades. Verify findRecordsByFilter/delete
  // transaction APIs in the deployed PocketBase version.
  $app.runInTransaction((txApp) => {
    const attempts = txApp.findRecordsByFilter(
      "attempted", "problem = {:problem}", "", 0, 0, { problem: problemId }
    );
    for (const row of attempts) txApp.delete(row);

    const solves = txApp.findRecordsByFilter(
      "solved", "problem = {:problem}", "", 0, 0, { problem: problemId }
    );
    for (const row of solves) txApp.delete(row);

    const judges = txApp.findRecordsByFilter(
      "problem_judges", "problem = {:problem}", "", 0, 0, { problem: problemId }
    );
    for (const row of judges) txApp.delete(row);

    const current = txApp.findRecordById("problems", problemId);
    txApp.delete(current);
  });
  e.noContent(204);
}, $apis.requireAuth());

routerAdd("POST", "/api/codemayhem/problems/{id}/submit", (e) => {
  const problem = cmProblem(e.request.pathValue("id"));
  const data = new DynamicModel({ solution: "" });
  e.bindBody(data);
  const candidate = cmRequiredString(data.solution, "Solution", CM_MAX_CODE);
  const judge = cmJudge(problem.id, $app);
  const language = problem.getString("language");

  // IMPORTANT: enforce per-user and per-IP limits at the reverse proxy before
  // this handler reaches the compiler. See Section 6; do not use a JS memory map.
  const reference = cmCompiler(language, judge.getString("solution"), judge.getString("harness"));
  if (reference.status !== 0) {
    throw new InternalServerError("Stored reference solution failed its harness.");
  }

  const actual = cmCompiler(language, candidate, judge.getString("harness"));
  if (actual.status !== 0) {
    e.json(422, {
      code: "execution_error",
      message: "The submission failed to compile or execute.",
      details: { compilerStatus: actual.status, output: actual.output }
    });
    return;
  }

  if (cmNormalizeOutput(actual.output) !== cmNormalizeOutput(reference.output)) {
    e.json(422, {
      code: "wrong_answer",
      message: "The output did not match the expected result.",
      details: { compilerStatus: actual.status, output: actual.output }
    });
    return;
  }

  let solvedId = "";
  // Unique index (author, problem) remains the final integrity constraint.
  // Transaction alone does not eliminate concurrent insert races. On unique
  // conflict, re-read the row and update it in a second transaction/retry.
  try {
    $app.runInTransaction((txApp) => {
      let solved;
      try {
        solved = txApp.findFirstRecordByFilter(
          "solved",
          "author = {:author} && problem = {:problem}",
          { author: e.auth.id, problem: problem.id }
        );
      } catch (_) {
        solved = new Record(txApp.findCollectionByNameOrId("solved"));
      }
      solved.set("author", e.auth.id);
      solved.set("problem", problem.id);
      solved.set("solution", candidate);
      txApp.save(solved);
      solvedId = solved.id;
    });
  } catch (err) {
    // TODO backend owner: detect the PocketBase unique-index conflict precisely,
    // re-fetch (author,problem), update it transactionally, and only then fail.
    throw err;
  }

  e.json(201, { id: solvedId, accepted: true });
}, $apis.requireAuth());
```

### Important review notes on the draft

1. `$app.runInTransaction` and transaction app methods must be confirmed against the exact PocketBase v0.43.1 runtime. If the API differs, backend owner must adapt before deployment.
2. `UnprocessableEntityError` / `BadGatewayError` constructor names must be checked against the installed JSVM. If unavailable, return structured `e.json(status, body)` responses using supported APIs.
3. The transaction around solved upsert shows the intended shape, but its catch-all lookup is not a sufficient unique-conflict retry. Implement exact conflict detection and retry against the unique index.
4. Compiler calls are intentionally outside database transactions: never hold a database transaction open while waiting for an external compiler.
5. Profile lookup route requires a decision whether any authenticated user may view display-safe profiles or whether profile visibility should be restricted further.
6. The draft currently returns compiler output in rejection details. Backend owner must sanitize/truncate it and ensure it does not leak internal paths or infrastructure details.
7. Add request-body size and per-field limits at the reverse proxy as well as hook validation.
8. Consider a problem revision/version field and store the revision on solved records. Current schema/export does not include `problem_hash`; frontend currently maps missing solve hash to an empty string, so “outdated solve” semantics are not reliable.

## 6. Rate limiting and abuse controls (required; do not skip)

The compiler snapshot did not show application authentication or rate limiting. The PocketBase hook calls the compiler synchronously, so an authenticated user could otherwise trigger expensive compile/run work repeatedly.

**Required at reverse proxy/API gateway before PocketBase:**
- Per-authenticated-user submit limit (example starting policy: 10 submissions/minute, 100/day; product owner/backend must choose final values).
- Per-IP unauthenticated/auth endpoint limits and general API burst controls.
- Separate lower limit for problem create and judge update (these invoke reference compilation).
- Maximum request body size, connection/read timeout, concurrency cap, and upstream timeout.
- Return HTTP 429 with `Retry-After` and JSON `{code:"rate_limited",message:"...",retryAfterSeconds:N}`.
- Ensure proxy forwards a trustworthy client IP header and PocketBase only trusts that header from the proxy.
- If multiple PocketBase instances exist, rate limit centrally at gateway/Redis, not process-local memory.
- Monitor compiler request count, queue depth, latency, non-2xx responses, and per-user quota events.

The example values are recommendations only, not current policy or measured capacity.

## 7. Required database/schema migration sequence

Do not apply changes directly to production without a verified backup and rollback plan.

1. Export collection definitions and back up the full PocketBase database/files.
2. Verify the exact current collection IDs, names, field types, relations, unique indexes, and API rules against the Admin UI/export.
3. Ensure `problem_judges` exists with required fields and a unique relation/index on `problem`; all five API rules locked.
4. For every existing problem, copy `problems.harness` and `problems.solution` into its corresponding `problem_judges` row. Preserve author and problem relation. Make the script idempotent and log failures.
5. Compare counts; verify no problem lacks a judge row; sample-check content hashes/lengths. Do not delete old fields until transfer is proven.
6. Deploy backend hook/routes that read judge data only from `problem_judges`.
7. Deploy matching frontend client.
8. Remove `harness` and `solution` fields from `problems` only after backup/transfer and compatibility validation.
9. Lock all five direct `problems` API rules.
10. Lock `solved` create/update. Keep owner list/view; owner delete only if reset feature is retained.
11. Lock `users` list; restrict view to owner. Confirm Google OAuth signup still works.
12. Test direct REST denial using an ordinary authenticated account, then test intended custom routes.
13. Run staging smoke tests and only then plan production rollout.

Rollback: restore the database backup and previous hook/frontend versions as a coordinated set. Do not merely reopen public judge fields as a shortcut.

## 8. Backend acceptance test plan

Use a staging PocketBase instance and non-superuser accounts A and B. Never run security tests with a superuser token because superusers bypass normal API rules.

### Authentication/profile
- Unauthenticated call to every custom route returns 401.
- Authenticated user can read permitted safe profile fields.
- Profile response contains only id/name/created; no email, avatar unless explicitly approved, OAuth metadata, or tokens.
- User A cannot list auth records or fetch User B's raw auth record.
- Google OAuth signup/login/refresh works after rule changes.

### Problem authorization
- User A creates problem; author is set to A regardless of submitted author field.
- User B can list/read public metadata.
- User B never receives harness/reference solution from list/detail.
- User A can read own judge source.
- User B cannot update metadata, judge, or delete A's problem.
- Direct REST list/view/create/update/delete on `problems` is denied after lock.
- Direct REST access to `problem_judges` is denied for A and B.

### Integrity
- Direct REST create/update to `solved` denied for A and B.
- Only accepted judge submission creates/updates solved row.
- Repeated accepted submissions do not create duplicates.
- Two simultaneous accepted submissions for same user/problem result in one solved row and deterministic final state.
- Reset/delete works only if explicitly allowed and remains owner-scoped.
- Attempted records remain isolated by owner; author cannot be changed by update.

### Compiler/judging
- C reference and candidate both compile with separate `src/main.c` and `src/solution.c`.
- C harness declares prototypes and does not include solution.c.
- Bash harness can source solution.sh and execute its tests.
- Correct candidate accepted; incorrect output rejected.
- Compile failure/runtime nonzero returned as execution_error.
- Reference failure returns server error and never awards a solve.
- CRLF/trailing-space/leading-trailing whitespace behavior matches documented policy.
- Oversized body/workspace rejected before compiler invocation.
- Timeout, compiler unavailable, malformed compiler response, and output truncation handled safely.
- Confirm harness's empty-stdin model is acceptable for product requirements.

### Rate limits/operations
- User quota and IP limits return 429 with Retry-After.
- Burst concurrency cannot exhaust compiler capacity.
- Metrics/logs record route, user ID, compiler latency/status, and correlation ID without logging source code, auth tokens, or secrets.
- Proxy spoofed client-IP headers are not trusted from arbitrary clients.

## 9. Frontend coordination requirements

Before backend deploy:
- Confirm profile route is implemented because `src/api/client.ts` calls it; current checked-in hook did not contain it.
- Keep route paths exactly aligned with client: metadata PATCH `/{id}`, judge PATCH `/{id}/judge`.
- Keep create response `{id}`, submit accepted response `{id,accepted:true}`, and status semantics aligned.
- Frontend currently supports legacy Java/SQLite template types while compiler snapshot only supports C/Bash. Keep problem publish/judge disabled for unsupported languages until UI types, templates, and backend capability checks are reconciled.
- Frontend currently reads and deletes the user's `solved` records directly. Locking solved create/update is compatible; locking delete breaks reset functionality and requires moving reset to a backend route or removing the feature.
- Frontend stores attempts through owner-scoped direct collection CRUD; preserve those rules if that workflow remains.
- Frontend currently maps missing `problem_hash` to empty string; if stale/outdated solve tracking is required, define a schema and API version/revision contract rather than assuming `updated` is a stable judge hash.
- Update frontend response classifiers if backend uses the proposed 422 error schema.

## 10. Release gates

Do not enable problem judging/publishing in production until all are true:
- [ ] Backend owner reviewed and adapted this draft for PocketBase v0.43.1.
- [ ] Collection migration backed up, transferred, verified, and deployed.
- [ ] Direct collection security rules tested with ordinary auth users.
- [ ] Profile route implemented and tested.
- [ ] Compiler deployment contract verified on staging.
- [ ] C and Bash reference/candidate tests pass.
- [ ] Transactions and duplicate solve race behavior tested.
- [ ] Rate limiting active at gateway.
- [ ] Frontend response/error handling matches backend.
- [ ] CI and staging end-to-end checks pass.
- [ ] Rollback plan tested/documented.

## 11. Explicitly unverified / backend owner must confirm

- PocketBase v0.43.1 JSVM API signatures for transaction, record lookup, route request path/query, error classes, and response helpers used in the draft.
- Exact deployed schema IDs/field names/rules versus the owner-supplied export.
- Whether profile display should be visible to every authenticated user.
- Whether OAuth signup depends on the current open users create rule.
- Whether the production hook currently matches the checked-in hook.
- Whether production compiler source/config matches `repomix-backend-compiler.md`.
- Compiler public reachability, auth, CORS, systemd/shlite runtime prerequisites, resource limits, and current request caps.
- Desired test-case model: one harness execution with empty stdin versus multiple input cases.
- Exact accepted-output comparison semantics.
- Rate-limit thresholds and retention/monitoring infrastructure.
- Whether reset-solved remains a supported user feature.

**Final instruction:** backend owner should treat this as a reviewed implementation target, not a drop-in certified production file. Adapt, test, and return a final backend-owned hook/versioned contract before the frontend enables judging.
