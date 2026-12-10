# CISCODE Frontend — Progress
Last updated: 2026-11-22

## Done

- Design tokens, layout shell, typography primitives, routing scaffold, page stubs, and route guarding — unchanged, previously verified working.
- **Authentication — current backend integration is working:**
  - Sign-in uses the native SurrealDB `/signin` endpoint with `ns: 'main'`, `db: 'main'`, `ac: 'users'`.
  - Signup uses the backend's custom OTP flow rather than native `/signup`.
  - OTP request: `POST https://code-api.dcism.org/api/main/main/otp`.
  - Account creation: `POST https://code-api.dcism.org/api/main/main/signup`.
  - Signup requires email, six-digit OTP, username, and password.
  - Successful OTP request returns `201 Created`.
  - Successful signup returns `201 Created` and redirects to `/login`; signup does not return a token.
  - Email is normalized before OTP and signup requests so the stored OTP lookup uses the same email value.
  - OTP error handling covers invalid email/domain (`400`) and rate limiting (`429`); signup handles invalid/expired OTP (`400`) and duplicate email/username (`409`).
  - Remember Me/session storage remains behind the typed client interface.
  - No Google OAuth, JWT verification, or direct component-level `fetch()`.
- Milestone 3 (Problems list + detail, mock submission flow, CodeMirror 6 editor) — unchanged, previously verified.
- **Milestone 4a (three-pane layout shell — draggable dividers, collapse controls)** — implemented; manual verification remains.
- **Milestone 4b (left panel content)** — implemented; tags, sample outputs, and hint/solution reveal are in place; manual verification remains.
- **Milestone 4c (center panel)** — complete:
  - `src/features/problems/useMultiFileEditor.ts` — manages a `files: {name, content}[]` array plus the active file. `addFile` validates `.c`/`.h` and rejects duplicate names; `closeFile` refuses to close `main.c`. Rename is intentionally out of scope.
  - `src/features/problems/FileTabs.tsx` — file tab bar with inline add-file input and per-file close button; `main.c` has no close control.
  - `src/features/problems/editorTheme.ts` — exports `buildEditorTheme(theme, fontSize)` plus Ink/Chalk highlight styles, using the existing design-token palette.
  - `src/features/problems/CodeEditor.tsx` — uses CodeMirror Compartments so theme, font size, and word-wrap reconfigure without remounting; file/language changes still remount deliberately.
  - `src/features/problems/EditorSettingsPopover.tsx` — Ink/Chalk toggle, font size 12/14/16/18, and word-wrap; IBM Plex Mono remains locked.
  - `src/api/types/problems.ts` — `ProblemSubmitRequest` now uses `files: ProblemSubmitFile[]` instead of `code: string`.
  - `src/api/mocks/problems.ts` — mock submission accepts `files[]`; an empty submission is detected when every file is blank.
  - `src/features/problems/useProblemSubmissionFlow.ts` — `submit()` now accepts `files`.
  - `src/pages/ProblemPage.tsx` — center pane now has static `c`/`java`/`sql` language tabs with only C enabled, file tabs, settings popover, and multi-file submission.
  - `CONTRACT.md` — updated to record the multi-file submission shape.
2. **PAUSED — 4d, Right panel Test Cases:** blocked on confirming with andrieee44
   whether Problems submissions will eventually return the general
   `CodeResult.tests[]` shape or stay at the narrower provisional
   `{stdout?, stderr?}`. Message drafted, waiting on their answer before
   any 4d code is written.
## In progress

- Lint cleanup on `fix/lint-cleanup`: addressed the reported React Hooks, React Refresh, and effect dependency diagnostics across eight source files. Verification remains pending because npm scripts cannot be run through the GitHub connector.

## Next up (in order)

1. **Manual verification:**
   - 4a: drag both dividers through min/max ranges; verify the editor never drops below its 360px floor; collapse/expand both side panes; Tab to each divider and resize with Arrow keys.
   - 4b: verify tags, sample outputs, and hint → solution reveal.
   - 4c: on a C problem, add/close files; try a bad extension, duplicate name, and closing `main.c`; switch Ink ↔ Chalk; change font size and word-wrap and confirm cursor/undo survive; verify C submission still runs queued → compiling → running → result.
   - Open Student Enrollment Query and Deadlock Detection and verify they show coming-soon instead of an editor.
2. **4d — Right panel / Test Cases:** resolve the provisional Problems result shape first. The current Problems result only exposes `stdout?`/`stderr?`, while the test-case UI needs per-test `tests[]` data. Do not guess this contract.
3. **4e — Diff view:** implement and test an LCS-based client-side diff in isolation before wiring it to “see what’s wrong.”
4. **4f — Executions tab:** save-on-check, View vs Restore, and confirmation before Restore. Depends on 4d.
5. **4g — Wrap-up:** consolidate `CONTRACT.md` and `PROGRESS.md` after 4d–4f.

## Decisions / notes

- Auth uses the current custom OTP + signup APIs; the stale native-signup description is not the source of truth.
- Custom auth API routing is namespaced: `/api/main/main/otp` and `/api/main/main/signup`; native signin remains `/signin`.
- Signup is intentionally not auto-login: the backend returns `201 Created` without a token, so the frontend redirects to `/login`.
- Auth backend is SurrealDB directly; Go is reserved for compile/sandbox work and remains a stub as of the current backend snapshot.
- Mobile is deferred for the current Problem workspace; the three-pane workspace is desktop-focused while the rest of the app remains responsive.
- Only `c` is enabled in the 4c editor; `java` and `sql` remain visible but disabled with “soon”. Student Enrollment Query (SQL-only) and Deadlock Detection (Java-only) therefore show coming-soon instead of the editor.
- Rename is intentionally not implemented for multi-file tabs.
- Editor settings are frontend-only, session-only `useState`, with no persistence and no contract entry.
- `ProblemSubmitRequest` now uses `files[]` rather than `code: string`; the contract records the change.
- Problems result shape remains provisional until backend confirmation; the richer general `CodeResult.tests[]` shape must not be silently assumed for Problems.
- Tailwind v4.3.3 is installed.
- **Next concrete step:** run the 4a–4c manual test pass, then resolve the Problems result-shape decision before implementing 4d.
# CodeMayhem frontend — Freestyle milestone update

Last updated: 2026-11-20

## Implemented in this change set

- Extended the typed Freestyle compiler client with a live WebSocket session adapter while retaining compiler discovery and batch `POST /{language}` execution.
- Live sessions send the initial `{ files }` JSON text frame, stream UTF-8 stdin as binary messages, and decode binary process output.
- Ctrl+D sends binary byte `0x04` to close stdin without closing the WebSocket; the client continues listening for output and the final JSON response.
- Final process metadata, toolchain versions, and exit status are surfaced from the final JSON response.
- Freestyle supports Interactive and Batch modes with a shared output/execution area.
- Added a multi-file explorer with add-file validation and active-file switching.
- Added language-aware CodeMirror extensions for C, Java, and SQL where the compiler identifier indicates those languages.
- Kept compiler discovery dynamic; the compiler endpoint remains the authority for which compilers are available.
- Preserved the existing standalone `freestyleClient` API and did not replace `src/api/client.ts` or remove any authentication, Problems, or profile methods.

## Protocol and product boundaries

- The binary stream is rendered as one output stream because the confirmed protocol does not provide a stdout/stderr channel discriminator.
- The UI's Stop-equivalent action is named Disconnect. The backend has confirmed EOF behavior, but server-side process cancellation on socket close is not confirmed.
- C's confirmed entry path is `src/main.c`; the current C configuration accepts source/header patterns under `src/` and `include/`.
- Compiler identifiers and deployed language availability are discovered at runtime. Java and SQL support in the editor does not imply those compiler runtimes are deployed.

## Verification still required

This generated change set has not been run inside the user's local repository. After applying it, run the project's existing typecheck/build and manually verify:

1. `GET /` discovers the live compiler list.
2. C batch execution still runs using `src/main.c`.
3. A program that reads multiple values accepts multiple separate Enter submissions.
4. Ctrl+D closes stdin, while output continues arriving and the final JSON response is received.
5. A non-zero process exit status is displayed.
6. Batch mode continues to pass its input in the existing request shape.
7. Disconnect and route unmount clean up the browser WebSocket.
8. Existing login, Problems, and profile flows remain unaffected.

## Next concrete step

Apply the files, run the repository's typecheck/build, then test a C program that performs two separate reads before EOF. Confirm WebSocket-close cancellation semantics with the compiler service owner before changing the UI label from Disconnect to Stop.


## Freestyle — Milestone 1: workspace and file management

- Added `src/features/freestyle/FreestyleWorkspace.tsx` for workspace file listing, adding, importing files/folders, drag-and-drop, renaming, deletion with confirmation, and per-file downloads.
- Updated `src/pages/FreestylePage.tsx` to delegate explorer UI to the workspace component and maintain file rename/delete/import actions in the existing reducer.
- Import uses browser File APIs only; no backend endpoints or new dependencies. Files over 2 MB are skipped; same-path imports replace the existing file.
- Existing compiler discovery, batch execution, WebSocket protocol, and editor client remain unchanged.

## In progress

- Milestone 1 implementation is prepared; TypeScript build and browser interaction checks have not yet been run in the user's repository.

## Next up (in order)

1. Apply the two Freestyle source files and run `npm run build`; fix any TypeScript issues revealed by the local toolchain.
2. Manually verify importing nested folders, drag-and-drop, rename, delete, and download; verify renamed active files remain editable and execute correctly.
3. Continue with workspace folders/tree operations and editor tabs/settings as the next Freestyle milestone.

## Decisions / notes

- Workspace files remain a flat `{ name, content }[]` model with relative paths; the explorer presents nested paths without introducing a second filesystem model.
- Importing a file with an existing path replaces its content.
- Compiler-specific filename validation remains in the existing API helper and is still enforced before execution.
- This milestone does not claim Java or SQL runtime availability; compiler discovery remains authoritative.


## Lint cleanup — 2026-12-10

- Moved CodeEditor callback/completion ref synchronization into an effect.
- Initialized the Freestyle editor with an empty document and synchronized active-file content separately, avoiding editor recreation on each keystroke.
- Moved login/signup loading-dot resets into user actions; timer effects now only manage intervals.
- Destructured split-pane hook values before rendering in ProblemPage.
- Added narrow, documented lint suppressions for intentional route-transition state synchronization and the colocated `useAuth` export.
- `npm run lint` and `npm run build` still need to be run in a local checkout; this connector cannot execute project npm scripts.

- Follow-up: derive `activeFileName` directly from workspace state rather than aliasing `activeFile?.name`, so the editor initialization effect depends on the primitive filename without triggering the exhaustive-deps alias warning.
- Follow-up lint pass: changed the Freestyle editor initialization guard to use the already-declared `activeFileName` dependency instead of reading `activeFile` directly; this addresses the remaining `react-hooks/exhaustive-deps` warning reported at line 309. Local lint/build verification is still pending.
