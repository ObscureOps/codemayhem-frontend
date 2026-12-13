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
