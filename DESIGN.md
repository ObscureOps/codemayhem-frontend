# CodeMayhem product design

## Direction: The Arena, balanced

CodeMayhem is a serious coding practice platform with a subtle Roman Colosseum identity. The arena is a visual metaphor for focused practice, not a game world. Krillio/Terraria are references for distinctive typography, tactile detail, and crafted visual personality, not for copying game HUDs or pixel-game layouts.

## Visual principles

- Professional dashboard structure first: clear hierarchy, useful density, familiar navigation, readable cards, and calm spacing.
- Use the Colosseum as restrained atmosphere: architectural imagery, laurel details, muted oxblood, antique bronze, and warm stone.
- Palette: charcoal and slate for the dark interface; parchment and travertine for light mode; bronze is an accent, not a constant glow.
- Display typography may feel classical; interface copy stays highly legible; technical metadata uses a restrained monospace; Monaco remains the code editor.
- Use thin borders, soft depth, and small tactile details. Avoid heavy pixel frames, fantasy HUDs, oversized game badges, and decorative clutter.
- Keep problem statements, editor, compiler output, attempts, and progress as the main content.
- Responsive layouts and accessible focus/disabled/loading/error states remain required.

## Real product structure

The dashboard uses existing PocketBase data for available problems, saved attempts, solved problems, and live compiler language count. Featured cards are actual problems. Recent activity is actual saved attempts.

Existing navigation and workflows are Dashboard, Problem Library, Playground, My Attempts, Progress, Preferences, and Problem Studio. Problem Studio is an existing route linked from the Problem Library.

Do not visually imply features that do not exist. There is no current leaderboard, XP/level system, streak counter, or daily challenge feature. Do not fabricate data or add new backend-dependent functionality to imitate a mockup.

## Non-negotiable implementation boundary

- `Source_backend/` is the source of truth and remains read-only.
- No new endpoint, collection, field, backend business logic, or invented capability.
- Preserve existing PocketBase authentication, collection queries/writes, compiler request/response contracts, problem harness workflow, saved attempts, solved comparison, and editor behavior.
- Visual work should be presentation-only unless an explicitly requested frontend interaction can be implemented entirely with existing data and contracts.
