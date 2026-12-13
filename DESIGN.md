# CodeMayhem product design

## Direction: Colosseum pixel-art coding workspace

The dashboard reference is the primary visual target: a pixel-illustrated Roman arena, deep navy stone panels, oxblood banners, antique gold trim, classical serif display type, and a compact technical monospace for metadata. The interface should feel crafted and atmospheric, but remain clearly a real coding product.

## Dashboard composition

- Sidebar: Dashboard, Problem Library, Playground, Problem Studio, and Settings. Existing My Attempts and Progress routes remain reachable from the dashboard and their relevant links.
- Top feature area: welcome panel with Colosseum artwork beside a real progress summary.
- Main content: three featured problems beside quick actions.
- Lower content: recent saved workspaces beside a next-challenge card drawn from an actual published problem.
- Use pixel-art scene crops and framed panels to echo the supplied reference. Keep text legible and actions obvious.

## Real-data constraints

- The progress panel shows actual solved count, saved attempt count, published problem count, and compiler language count. It does not imply XP, player levels, streaks, or ranking.
- Featured problem cards come from the existing `problems` collection.
- Recent activity is based on existing saved `attempted` records.
- The next-challenge panel links to an existing unsolved problem (or the first available problem). It is not a daily challenge schedule.
- No leaderboard, XP system, streak counter, or daily challenge feature exists in the current product structure. Do not fabricate these.

## Non-negotiable implementation boundary

- `Source_backend/` is the source of truth and remains read-only.
- Do not add endpoints, collections, fields, backend business logic, or invented capabilities.
- Preserve PocketBase authentication, collection queries/writes, compiler request/response contracts, harness execution, attempt saving, solved comparison, and editor behavior.
- Visual and navigation work must preserve the existing workflows and route destinations.


## Login page reference

- The unauthenticated page uses a full-screen original gladiator and Colosseum illustration, warm sunset lighting, oxblood banners, antique gold details, and the same Cinzel/Cormorant/IBM Plex type system as the authenticated shell.
- Layout follows the supplied reference: CodeMayhem temple/laurel identity at top-left, arena slogan at top-right, story and laurel divider near center-left, Google sign-in panel at right, and restrained footer.
- The Google OAuth button is the only authentication control because that is the only login provider present in the current frontend/backend integration. Do not add email/password, sign-up, Discord, or reset-password UI without verified support in `Source_backend/`.
- The illustration is a static local SVG asset. It does not introduce a service, endpoint, feature, or backend dependency.


## Shared login and authenticated visual language

- The login and authenticated app share the same midnight-indigo foundation, violet/plum panel tones, sunset-gold controls, restrained crimson accents, and typography roles.
- The gladiator artwork stays on the login screen. Authenticated pages retain the pixel Colosseum environment so the coding workspace remains legible and visually functional.
- Use Cormorant Garamond for expressive headings, Space Grotesk for interface/body text, IBM Plex Mono for technical metadata, and Silkscreen sparingly for tiny game-like labels. Avoid using pixel lettering for long text or primary headings.
- Keep transitions subtle and respect reduced-motion preferences. Do not add new game mechanics, metrics, or backend features for visual effect.
