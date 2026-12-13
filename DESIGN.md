# CodeMayhem product design

## Design direction: The Arena

CodeMayhem's visual identity is a Roman Colosseum reimagined as a premium retro-RPG coding arena. The metaphor is simple: problems are trials, each execution is a test in the arena, and solved challenges are victories earned through skill.

The interface should feel atmospheric and distinctive without becoming a novelty costume. The workbench remains a serious programming environment: code, problem statements, execution output, and navigation always take priority over decoration.

## Visual principles

- Dark volcanic stone, weathered travertine, bronze, parchment, and deep oxblood accents.
- Warm torchlight and late-afternoon arena sunlight; restrained metallic highlights rather than constant glow.
- Classical Roman display typography for major headings, readable sans-serif for explanatory text, and IBM Plex Mono for technical metadata. Monaco remains the code editor.
- Original Colosseum architecture, arches, arena floor, standards, and torch motifs.
- Terraria-like tactile panel treatment: clear frames, layered borders, compact tabs, deliberate hover states, and satisfying active states.
- Retro-RPG/HUD information hierarchy: compact labels, challenge metrics, clear status indicators, and visible execution results.
- Keep a parchment/travertine light appearance available through the existing theme preference.
- Every control needs hover, focus-visible, disabled, loading, empty, and error states where applicable.
- Responsive layouts must remain usable on tablet and mobile.

## Interaction principles

- Navigation is predictable and preserves context.
- Search and filters update the visible problem list immediately.
- Monaco editor tabs reflect actual workspace files.
- Run output is clearly distinguished from saved attempts and solved progress.
- Saving has visible pending, success, and error feedback.
- Theme and profile preferences are persisted only through existing user fields.
- Visual redesigns must preserve current PocketBase collections/fields, authentication flow, compiler request/response contract, problem harness workflow, and all existing application behavior.
- `Source_backend/` is the source of truth and remains read-only during UI work. No new backend endpoint, collection, field, or business capability may be invented.

## Original assets

- `public/arena-world.svg` — original Colosseum panorama used as the atmospheric backdrop.
- `src/arena.css` — presentation-only theme layer imported after the existing app styles.
- The earlier Abyssal Depth experiment remains in the branch as an inactive fallback reference; it is not imported by the active application.

All CodeMayhem scenery and visual assets are original. The project uses broad visual principles, not copied logos, proprietary sprites, or exact branded screens.
