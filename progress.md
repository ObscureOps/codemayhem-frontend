# CodeMayhem frontend — progress tracker

Last updated: 2026-12-13

## Product boundary

The frontend consumes the backend documented in `Source_backend/`. Backend behavior and data contracts are authoritative. Do not edit backend files as part of frontend work unless explicitly requested.

### Services

- PocketBase: `https://codemayhem-api.dcism.org`
- Compiler service: `https://compilerms.dcism.org/`
- PocketBase version noted by backend: `0.43.1`

### Confirmed PocketBase collections

- `users` (auth): `name`, `avatar`, `colorscheme`, `fontSize`, email and auth metadata.
- `problems`: `title`, `description`, `language`, `harness`, `solution`, `boilerplate`, `author`. Problem-library queries request display fields only; the problem workspace loads `harness` and `solution` for execution.
- `attempted`: `author`, `problem`, `solution`; unique per author/problem in the supplied export.
- `solved`: `author`, `problem`, `solution`; created only after a successful harness comparison and displayed as recorded progress.

### Confirmed compiler API

- `GET /` → `{ "info": { [language]: { "toolchain": { [name]: versionText }, "allowedFiles": string[] } } }`
- `GET /{language}/allowedFiles` → allowed filename patterns.
- `POST /{language}` with `{ "files": { [filename]: sourceText }, "input": string }`.
- Response → `{ "toolchain": object, "name": string, "output": string, "status": number }`.
- Current supplied config includes: `bash`, `c`, `cpp`, `js`, `php`, `python`, `sqlite`.
- SQLite accepts SQL text through `input` and expects an empty `files` map.
- The compiler remains an execution service, not a judge endpoint. The frontend follows the backend-provided harness workflow: run reference and submitted code with the same harness, require status 0 from both, then compare returned output before recording solved progress.

## Work completed in this implementation pass

- [x] Read all four files in `Source_backend/` from the repository's `main` branch.
- [x] Extracted PocketBase collection names, fields, relation structure, and relevant user-facing rules.
- [x] Extracted compiler endpoints, request/response shapes, configured languages, and filename rules.
- [x] Chose original premium developer-product visual direction; documented it in `DESIGN.md`.
- [x] Build and connect the React + Vite + JavaScript application.
- [x] Implement Google OAuth, dashboard, problem library, code workspace, run output, saved attempts, progress, and preferences.
- [x] Run JavaScript lint, unit tests, and production build through GitHub Actions on the application commit.
- [x] Add a GitHub Actions workflow to repeat those checks on pushes and pull requests.
- [x] Record the application commit and CI run below.
- [x] User manually confirmed the core application workflows are working against the configured PocketBase and compiler services.
- [x] Add a standalone `/playground` route outside the authenticated app shell; it is independent of problem records and uses the existing compiler API. Unauthenticated live compiler access and deployed-origin CORS remain to be verified.

## UI and interaction implementation

- [x] Premium dark-first CodeMayhem UI with light theme, responsive sidebar navigation, account menu, and settings page.
- [x] Google OAuth sign-in through the existing PocketBase `users` auth collection.
- [x] Dashboard metrics read from PocketBase and compiler metadata.
- [x] Problem library with search, live compiler-language filters, and backend-recorded solved filtering.
- [x] Problem workspace with Monaco, file tabs, add-file dialog, run output, toolchain details, and output copy.
- [x] Dynamic editor language and file naming from the compiler's advertised language/allow-file catalog.
- [x] Save / restore workspace attempts using the existing `attempted.solution` text field.
- [x] Attempts history and solved-progress views backed by PocketBase.
- [x] User name, font size, and color-scheme preferences.
- [x] Keyboard shortcuts: Cmd/Ctrl+P for problem library, Cmd/Ctrl+K for problem search, Cmd/Ctrl+Enter to run, Cmd/Ctrl+S to save.
- [x] Lazy-load Monaco when opening the coding workspace rather than loading it on the login/dashboard route.
- [x] Add a public standalone Playground with dynamic language selection, user-named files validated against compiler-allowed patterns, Hello World starters for every configured language, stdin, execution output, toolchain metadata, and browser-local workspace persistence.
- [x] Add Apache, Netlify/Cloudflare Pages, and Vercel SPA route fallback configuration for direct URL navigation.
- [x] Increase interface typography and editor default font size for readability.
- [x] Add editor-level color-scheme and font-size controls to Playground and problem workspaces.
- [x] Add named Monaco schemes: GitHub Dark/Light, Gruvbox Dark, Nord, Acme, Dracula, Monokai, Solarized Dark, and Visual Studio. Persist theme and font size using the existing PocketBase `users.colorscheme` and `users.fontSize` fields.
- [x] Remove the explanatory note from Progress and remove the sidebar motivational callout.

## UI redesign — The Arena, balanced (current direction)

- [x] Reframed the visual identity from underwater pixel-arcade to a restrained Roman Colosseum identity with Krillio/Terraria-inspired craft and typography.
- [x] Added original Colosseum artwork at `public/arena-world.svg` with stone arches, arena floor, sunlight, standards, and torches.
- [x] Added a balanced presentation layer to `src/arena.css`: professional SaaS layout first, subtle Colosseum atmosphere, softer surfaces, thinner borders, restrained bronze, and clear technical typography.
- [x] Kept the earlier Abyssal experiment as an inactive fallback file; it is not loaded by the active application.
- [x] Left React components, state, PocketBase operations, compiler calls, Monaco integration, and backend contracts untouched. No `Source_backend/` files were changed.
- [ ] Run CI and review rendered desktop/mobile pages before merging to `main`.

## Verification

- [x] GitHub Actions run `49066201859` on commit `1446a30af1c0638adc77be5310e656a8dd9f90d7`: lint passed, unit tests passed, and Vite production build passed.
- [x] Earlier CI run `49000569023` also passed after introducing lazy-loaded Monaco.
- [x] Google OAuth sign-in manually confirmed working by the user in their browser.
- [x] Core PocketBase reads/writes and compiler execution manually confirmed by the user.
- [ ] Verify direct `/playground` navigation after the hosting platform applies its SPA fallback; deployment-host configuration may require an Nginx `try_files` rule if the server does not consume the included Apache/redirect manifests.
- [ ] Verify the new editor theme and font-size preference writes in the deployed browser after this update is deployed.

## Implementation notes / known limitations

- Saved workspaces use the existing `attempted.solution` text field as a JSON envelope: `{ files, input }`. Older plain-text attempts should still load.
- Keep all compiler languages and allowed filename patterns dynamic from `GET /`; the checked-in Jsonnet config is useful context, but live service metadata wins.
- Do not hard-code a language as available if the compiler root endpoint does not advertise it.
- Do not claim the frontend was tested against production unless a live request actually succeeded.
- The successful production build reports a remaining large JavaScript chunk (about 727 kB minified); Monaco is lazy-loaded, but further bundle splitting is a future optimization.
- Confirm deployed-origin CORS and the configured Google OAuth provider redirect with the backend owner during deployment.

## Git history

- Target branch: `main`
- Latest UI update: `1446a30af1c0638adc77be5310e656a8dd9f90d7` (CI run `49066201859`, success)
- Backend reference files are preserved under `Source_backend/`; none were edited in this frontend pass.
- This tracker should be updated after each meaningful implementation / verification pass.

## Harness workflow

- `harness` is executable main/test code; `solution` is the reference implementation; `boilerplate` is the starter shown in the editor.
- C/C++ use `src/main.c` / `src/solution.c` and `src/main.cpp` / `src/solution.cpp`; Python, JavaScript, PHP, and Bash use paired main/solution files matching the compiler entry points.
- SQLite is sent as `solution + newline + harness` through the compiler `input` field and an empty `files` object.
- Language selection comes from the live compiler catalog. The examples cover the seven languages in the checked-in backend configuration.
- Core live backend reads/writes and compiler execution were confirmed by the user; newly added editor preference writes and direct-route hosting behavior still require post-deployment verification.


## Dashboard reference-match pass — 2026-12-13

- Rebuilt the dashboard composition around the supplied Colosseum reference: welcome hero, real progress overview, featured problems, quick actions, recent saved workspaces, and a next-challenge panel.
- Added an original pixel-art Colosseum SVG backdrop and pixel-framed featured problem artwork.
- Kept XP, streaks, leaderboard, and a daily challenge out of the interface because these are not supported by current backend data or existing product behavior.
- The progress panel uses existing solved, attempted, published-problem, and compiler-catalog data only. The next-challenge panel links to an existing unsolved problem (or the first available problem), not a scheduled daily challenge.
- Reorganized sidebar navigation to match the reference while keeping existing routes reachable through dashboard actions and links.
- No files under `Source_backend/` changed. No backend contracts, collections, endpoints, or API calls were added or changed.
- Verification still required: run lint, tests, production build, and inspect desktop/mobile browser rendering before merging to `main`.


## Gladiator login reference pass — 2026-12-13

- Rebuilt the login screen to follow the supplied gladiator-and-Colosseum reference: full-bleed arena artwork, gladiator foreground, centered brand story, laurel divider, framed sign-in panel, and matching footer.
- Added original local SVG artwork at `public/gladiator-arena.svg`; no third-party image service or runtime image dependency is required.
- Updated the CodeMayhem brand mark to a small temple-and-laurel emblem so the login header and authenticated shell share the same visual identity.
- Preserved the only existing sign-in action: PocketBase Google OAuth via the existing `authWithOAuth2({ provider: "google" })` call. No email/password form, registration flow, Discord option, XP, leaderboard, or other unsupported feature was added.
- Updated only frontend presentation and login markup. No PocketBase collection fields, auth rules, endpoints, compiler behavior, or files under `Source_backend/` were changed.
- Verification pending: run lint, unit tests, production build, and inspect the login page in desktop and mobile browsers before merging to `main`.


## Gladiator illustration refinement — 2026-12-13

- Replaced the original flat, blocky gladiator silhouette with a more detailed original SVG champion: three-quarter helmet profile, sculpted bronze-and-steel cuirass, layered shoulder armor and greaves, flowing oxblood cloak, horsehair crest, laurel insignia, and gladius.
- Refined the login backdrop overlay so the new illustration reads more clearly while preserving contrast behind the login copy and PocketBase sign-in panel.
- Removed the trophy glyph and circular medallion from the login card header. Replaced them with a custom Roman helmet-and-laurel mark with no enclosing circle.
- Kept the same single PocketBase Google OAuth action and all backend contracts unchanged. No new user-facing functionality was added.
- Verification pending: run lint, tests, production build, and inspect the rendered login at desktop and mobile sizes.


## Cinematic login background integration — 2026-12-13

- Updated the login page background reference to `/gladiator-arena-login.webp`, the generated Colosseum-and-gladiator artwork.
- The artwork includes the CodeMayhem temple wordmark in the upper-left, so the duplicate React header wordmark is visually hidden while retaining the existing sign-in layout and Google OAuth action.
- The background remains presentation-only. No auth flow, PocketBase calls, backend contracts, collections, or features were changed.
- Asset placement is pending: add the generated WebP file at `public/gladiator-arena-login.webp` before previewing the background.


## Login artwork and brand alignment — 2026-12-13

- Login background uses the artwork-only file at `/gladiator-arena-login.png`.
- Restored the real React CodeMayhem header brand so the site logo, not text baked into the artwork, supplies the page branding.
- Extracted the shared temple-and-laurel mark into `BrandMark` and reused it in the sign-in card; removed the trophy-style emblem and circular badge treatment.
- Google OAuth action, PocketBase integration, and all backend contracts remain unchanged.


## Login page visual integration refinement — 2026-12-13

- Refined the login composition around the existing gladiator artwork: proportional `cover` scaling, improved darkening gradients, and responsive layout sizing.
- Reworked the existing sign-in card into a translucent volcanic-stone surface with restrained bronze detailing and improved contrast.
- Restyled the existing Google OAuth button in muted crimson and bronze to harmonize with the artwork.
- Kept the existing BrandMark, login state, Google OAuth handler, PocketBase integration, and all backend contracts unchanged.
- No new routes, records, endpoints, or product features were introduced.
- Visual result still requires local browser review at desktop, tablet, and mobile sizes.


## Neon sunset login background — 2026-12-13

- Updated the login presentation to use the new neon sunset gladiator-and-Colosseum artwork as a clean background image, with no baked-in logo or text.
- Kept the real CodeMayhem temple logo, heading, footer, and Google OAuth button as HTML/React UI elements.
- Blended the sign-in panel into the authenticated app palette using deep indigo/plum glass, restrained bronze framing, and warm gold controls.
- Added a restrained pixel-display font accent for micro-labels while retaining the existing Cinzel/Cormorant display typography and readable body font.
- Preserved the existing PocketBase Google OAuth handler and all application behavior. No new features or backend changes.
- The new image file must be copied to `public/neon-sunset-gladiator-arena.png` before the local preview can display it.
- Verification pending: lint, tests, production build, and desktop/mobile browser review.


## Neon login typography refinement — 2026-12-13

- Replaced the login page's classical serif headline and italic body copy with bold geometric Space Grotesk typography that better matches the illustrated retro-game artwork.
- Reserved Silkscreen pixel lettering for small arena labels and IBM Plex Mono for technical footer metadata, keeping small text readable.
- Tightened the sign-in panel into a pixel-game-inspired dark indigo surface with stepped shadowing and warm gold controls.
- Kept the existing React login layout, CodeMayhem logo, Google OAuth handler, PocketBase integration, and all backend contracts unchanged.
- No new features, routes, collections, endpoints, or backend changes.
- Visual verification remains pending in the user's local browser.\n\n## Login brand lockup refinement — 2026-12-13\n\n- Updated the login header wordmark from classical serif lettering to a bold geometric arcade-style treatment that better matches the neon pixel-art background.\n- Added a restrained warm-gold and coral accent, subtle layered shadow, and glow to the existing temple-and-laurel mark.\n- Reused the existing BrandMark component; no replacement logo asset or duplicate branding was introduced.\n- Changes are limited to login presentation. Google OAuth, PocketBase behavior, routes, data contracts, and Source_backend/ remain unchanged.\n- Local browser review is still required to confirm the final appearance at desktop and mobile sizes.\n

## Login background framing refinement — 2026-12-13

- Adjusted wide-desktop framing to show the complete 16:9 gladiator illustration at its natural proportions instead of enlarging it until the top and bottom are cropped.
- Used a second cover layer of the same artwork behind the full-fit image to fill the small side gutters on ultrawide screens without stretching the foreground art or introducing letterbox bars.
- Kept tablet and mobile on a responsive cover crop, biased toward the gladiator so the subject remains visible while the login content stays readable.
- Changed the login background attachment to scroll for more predictable viewport sizing.
- Presentation-only CSS change. No React behavior, PocketBase OAuth, compiler integration, backend contract, or `Source_backend/` file was changed.
- Local browser review is still needed at desktop, tablet, and mobile breakpoints; no CI or visual test is claimed for this change.


## Responsive login layout correction — 2026-12-13

- Replaced the squeezed two-column login composition at tablet and narrow-window widths with a deliberate stacked layout.
- Moved the desktop-to-tablet breakpoint to 1179px so the hero copy no longer loses its usable width beside the OAuth card.
- Added compact tablet spacing and typography, hides only the nonessential proof list at narrower tablet widths, and keeps the existing login story and Google sign-in card readable.
- Added mobile-specific header wrapping, full-width sign-in card sizing, and horizontal overflow protection.
- Allows the page to scroll naturally when the available viewport height is short instead of compressing or clipping the login content.
- Presentation-only CSS. The existing Brand component, Google OAuth handler, PocketBase integration, routes, compiler behavior, and all Source_backend files remain unchanged.
- CI and local browser review at the target widths remain pending.


## Authenticated UI visual unification — 2026-12-13

- Carried the neon sunset login palette into the authenticated application: midnight indigo and violet-black surfaces, restrained magenta/oxblood accents, warm gold highlights, and matching readable body/display/technical typography.
- Restyled the application shell, sidebar, top bar, dashboard panels, problem cards, progress components, filters, settings, dialogs, editor surfaces, buttons, and activity states using the shared visual language.
- Kept the pixel-art Colosseum as the authenticated workspace atmosphere; the full-bleed gladiator login artwork remains exclusive to the login screen so the main app stays readable and task-focused.
- Added a subtle authenticated-shell entrance transition to soften the login-to-dashboard handoff; respects reduced-motion preferences.
- Presentation-only changes. No React behavior, navigation, PocketBase operations, compiler requests, editor behavior, data fields, or Source_backend files changed.
- Verification pending: run lint, tests, production build, and inspect dashboard plus key workspace routes at desktop, tablet, and mobile widths.


## Neon Colosseum dashboard and dark-only appearance — 2026-12-13

- Reworked the authenticated dashboard to use the existing `public/neon-sunset-gladiator-arena.png` artwork as the shared atmospheric background and mirrored hero artwork, placing the gladiator on the right while keeping dashboard copy readable on the left.
- Matched the dashboard panels, progress card, featured problem area, and quick actions to the login palette: midnight plum, indigo-black, neon rose, sunset coral, and warm gold.
- Removed the light/dark toggle from the authenticated shell and public Playground header.
- Removed light editor palettes from the selectable editor themes. Legacy stored light preferences now normalize to GitHub Dark so existing user profiles remain compatible.
- Kept the current PocketBase OAuth, problem, attempt, solved, compiler, editor, and navigation behavior unchanged. No new backend endpoints, collections, fields, or features; `Source_backend/` remains untouched.
- Verification pending: lint, tests, production build, and desktop/tablet/mobile browser review.

## Neon sidebar visual correction — 2026-12-13

- Reworked the authenticated sidebar to share the neon sunset Colosseum artwork and deep plum/magenta glass treatment used by the dashboard reference.
- Updated the brand lockup, temple mark, workspace caption, navigation typography, hover and active states, Settings section, and account footer with matching coral, rose, and warm-gold accents.
- Kept the sidebar's existing navigation destinations, responsive drawer behavior, account menu, and sign-out behavior unchanged.
- Presentation-only CSS. No React logic, PocketBase calls, compiler behavior, backend contract, or `Source_backend/` files changed.
- Desktop and mobile visual verification remains pending.


## Pixel gladiator dashboard artwork — 2026-12-13

- Switched the authenticated app atmosphere, dashboard welcome panel, and sidebar image layer to the new pixel-art gladiator-at-sunset asset at `/pixel-gladiator-at-sunset.png`.
- Removed the hero image's horizontal mirroring because the new artwork already places the gladiator on the right, preserving the intended text-safe area on the left.
- Kept the neon plum glass overlays, dashboard layout, navigation, and all application/backend behavior unchanged.
- Asset placement is pending: copy `Pixel Gladiator at Sunset.png` from the local Downloads folder into `public/pixel-gladiator-at-sunset.png`.
- Run lint, tests, production build, and review desktop/tablet/mobile rendering after the asset is added.


- Sidebar artwork crop refined: anchor the sidebar background to the left edge of the new pixel-art image at desktop and mobile widths. This keeps the fire/torch and left-side Colosseum masonry visible instead of the gladiator on the right.


## Dashboard lower sections restored — 2026-12-13

- Removed an unintended presentation rule that hid the entire lower dashboard row and its footnote.
- Restored the existing Recent Activity and Your Next Challenge panels, along with the dashboard closing note. Their existing data queries, links, and empty/loading states were already present in the React dashboard and remain unchanged.
- No backend or Source_backend changes.
- Verification pending: lint, tests, production build, and browser review at desktop/tablet/mobile widths.


## Language-specific featured problem artwork — 2026-12-13

- Featured problem art now receives a language-specific visual class from the existing language catalog.
- Bash, C, C++, JavaScript, PHP, Python, and SQLite each have distinct arena lighting, image crop, accent color, and code sigil while retaining the shared pixel-Colosseum artwork.
- No problem schema, backend calls, or Source_backend files changed.
- Verification pending: lint, unit tests, production build, and browser review.


## Distinct Greek and Roman landmark artwork — 2026-12-13

- Replaced language-colored crops and overlaid programming text/symbols with seven standalone pixel-art SVG landmarks.
- Featured cards now use landmark-only artwork: aqueduct, Colosseum, Pantheon, triumphal arch, Greek temple, Parthenon-inspired temple, and Roman forum architecture.
- Language names remain in the existing normal card metadata, outside the image.
- No backend contracts, PocketBase behavior, or Source_backend files changed.
- Verification pending: CI and browser review.

## Featured problem landmark artwork refresh (2026-12-13)

- Replaced all seven placeholder-like featured-problem SVGs with individually composed pixel-art scenes.
- The artwork now uses distinct architectural silhouettes: aqueduct, Colosseum, Pantheon, triumphal arch, Greek Doric temple, Roman Forum ruins, and Roman thermae.
- Shared palette and lighting tie the illustrations to the neon sunset / Colosseum visual language; each image remains text-free so language metadata stays in the card UI.
- Frontend-only asset changes. No React behavior, PocketBase integration, compiler calls, or `Source_backend/` files changed.
- CI and browser rendering have not yet been verified for this refresh.


## Playground customization and UI readability — 2026-12-13

- Expanded the Monaco color-scheme catalog with Catppuccin Mocha, Tokyo Night, One Dark Pro, Rosé Pine, Ayu Dark, Night Owl, Kanagawa, Palenight, and Everforest.
- Added a Playground-only font-family selector with JetBrains Mono, Fira Code, IBM Plex Mono, Cascadia Code, Source Code Pro, Consolas, and system monospace choices. The selection is saved locally in this browser; no new profile field is assumed.
- Added rename and delete controls for Playground source files, with compiler allow-list validation, collision checks, active-file switching, and protection against deleting the final file.
- Preserved SQLite's special compiler input contract while allowing its single SQL document to be renamed.
- Removed PocketBase-specific implementation captions from the login and settings UI, generalized the problem-loading error, and removed the Playground backend-contract explainer under the heading.
- Increased secondary interface typography and control sizing with a restrained minimum type scale; Monaco editor font-size remains independently controlled.
- No new backend endpoints, collections, fields, or behavior. No files under `Source_backend/` changed.
- CI and browser verification are pending.


## Optional eye-comfort display control — 2026-12-13

- Added an Eye comfort slider to Settings, with adjustable screen dimming from the original brightness to a maximum 30% reduction.
- The dimming is applied as a neutral, screen-wide overlay so the existing neon Colosseum palette, artwork, and theme selections are preserved rather than recolored.
- The setting updates immediately and persists in the current browser using local storage. It does not add profile fields or require backend changes.
- The default remains unchanged (off), so users who prefer the original vivid appearance keep it.
- No PocketBase operations, compiler behavior, routes, collections, endpoints, or Source_backend files changed.
- CI and browser verification are pending.


## Playground navigation and Bash starter refinement — 2026-12-13

- Added the CodeMayhem workspace sidebar to the standalone Playground route, with links to Dashboard, Problem Library, Playground, Problem Studio, and Settings when signed in.
- Added a collapsible sidebar. On wide screens it can reduce to an icon rail; on smaller screens it opens/closes as a drawer.
- The sidebar toggle fades after 2.8 seconds without pointer/focus activity and reappears when the user moves or interacts with the page.
- Removed the unnecessary #!/usr/bin/env bash line from the Bash Playground starter; the sample now starts directly with echo.
- Added a unit assertion to ensure the Bash starter does not begin with a shebang.
- No compiler API contract, PocketBase schema, backend service, or Source_backend file changed.
- CI and browser verification are pending.
