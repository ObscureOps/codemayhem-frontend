# CodeMayhem Frontend — Progress

Last updated: 2026-12-11

## Current milestone: frontend production hardening and backend contract alignment

**Next-chat instructions:** Start with [`NEXT_CHAT_HANDOFF.md`](./NEXT_CHAT_HANDOFF.md). It contains the required fresh-audit checklist, branch/ownership rules, current progress estimates, prioritized gaps, and verification boundaries.

**Backend implementation specification:** [`BACKEND_IMPLEMENTATION_HANDOFF.md`](./BACKEND_IMPLEMENTATION_HANDOFF.md) contains the current-hook/client/compiler findings, supplied collection-rule baseline, proposed backend JS draft, API/error contracts, rate-limit design, migration sequence, tests, release gates, and unverified assumptions. Backend owner must review/adapt it; it is not deployed.

**Status: frontend changes committed to `fix/production-hardening`; CI and integration verification pending.**

### Implemented in this branch
- Corrected the default C problem harness so it does not include `solution.c` while the compiler separately builds all `src/*.c` files.
- Added C function prototypes to match the compiler's strict missing-prototype warning policy.
- Made the OAuth callback exchange shared across React StrictMode effect replays and stabilized AuthContext sign-in/sign-out callbacks.
- Added a conservative 12 KiB serialized workspace/stdin guard before Freestyle compiler requests and a 12 KiB import file/workspace guard.
- Replaced the root Vite starter README with CodeMayhem setup and verification guidance.
- Removed the last identified active UI reference to the retired SurrealDB `problem.surql` table.
- Rewrote `CONTRACT.md` to define the backend-owned PocketBase API contract, including a required sanitized profile endpoint and server-only solved writes.
- Rewrote `POCKETBASE.md` deployment guidance to distinguish frontend responsibilities from backend-owned hooks and Admin UI configuration.

### Explicit PocketBase ownership boundary
- The backend team owns all `pb_hooks` implementation and deployment.
- The hook file in this PR has been restored byte-for-byte from `fix/backend-frontend-alignment`; this PR does **not** implement or deploy a hook.
- The frontend now expects `GET /api/codemayhem/profiles/{id}` to be implemented by the backend. Until it exists on the target backend, profile lookup through this route will fail.
- No PocketBase collection rules have been changed. The owner-provided export remains the configuration reference. Backend/admin work is still required to lock direct problem CRUD, lock solved create/update, lock users list, restrict users view to owner, and keep problem_judges private.
- No database import, schema mutation, live hook installation, or live PocketBase request was performed.

## Remaining critical work
1. Backend team implements and deploys the sanitized profile route and confirms all custom problem routes match `CONTRACT.md`.
2. Backend team applies the collection API rules from `POCKETBASE.md` after backup and migration of judge data.
3. Confirm candidate/reference comparison and output normalization in the backend judge; keep `PROBLEM_JUDGING_AVAILABLE=false` until verified.
4. Fix non-transactional problem create/delete and concurrent unique solve handling; add API-side submission rate limits.
5. Run staging tests for OAuth, problem CRUD, author-only judge data, forged solved-record denial, compiler C/Bash execution, timeout and request limits.
6. Resolve remaining frontend capability mismatches (Java/SQLite legacy problem language paths versus C/Bash compiler support) and audit remaining orphaned utilities/styles.
7. Add automated unit/integration/E2E tests; current CI only checks frontend build/type-check and ESLint.

## Verification
- GitHub Actions for this branch has been observed in progress; no final green result is recorded yet.
- No local build, browser test, live PocketBase request, OAuth round-trip, compiler request, or end-to-end judge test is claimed.
- Do not merge/deploy until CI completes and backend contract/rule changes are coordinated.

## Product scope and retired functionality
- Current active branch is the PocketBase implementation. Older SurrealDB snapshots and notes are not runtime source.
- Battles, leaderboards, community/social features, and other unimplemented concepts must not be advertised as available.
- The root README and active authoring notice have been cleaned of starter/SurrealDB references; further orphan-file cleanup remains to be audited.
