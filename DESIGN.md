# CodeMayhem product design

## Design direction: Abyssal Depth

CodeMayhem uses an original underwater pixel-arcade visual identity. Its primary references are the oceanic pixel-art atmosphere and CRT/HUD presentation of [Krillion](https://krillion.io/) and the tactile, modular inventory/panel language of [Terraria](https://terraria.org/).

The goal is not to turn the product into a generic gaming dashboard. It should feel like a distinctive world built around programming: immersive and playful at the edges, highly readable and dependable at the center.

## Visual principles

- Deep navy water, layered blue-green surfaces, cyan light, coral-pink action accents, and occasional treasure-gold highlights.
- Pixel-inspired display typography for headings and small HUD labels; readable sans-serif for descriptions; IBM Plex Mono for technical metadata; Monaco remains the code editor.
- Original pixel-art underwater scenery, subtle scanline/grid texture, depth-inspired atmosphere, and small environmental details.
- Terraria-inspired tactile panel frames: layered borders, bevel-like highlights, compact slot-like tabs, clear active states, and deliberate hover feedback.
- Krillion-inspired HUD hierarchy: compact technical labels, depth/score-style metrics, luminous cyan indicators, and vivid rare/action accents.
- Preserve information hierarchy: problem statement, editor, execution result, and navigation remain clear and easy to use. Visual effects must never reduce code readability or obscure controls.
- Keep a lighter sea-glass appearance available through the existing theme preference.
- Every control needs hover, focus-visible, disabled, loading, empty, and error states where applicable.
- Responsive layouts must remain usable on tablet and mobile.

## Interaction principles

- Navigation is predictable and preserves context.
- Search and filters update the visible problem list immediately.
- Monaco editor tabs reflect actual workspace files.
- Run output is clearly distinguished from saved attempts and solved progress.
- Saving has visible pending, success, and error feedback.
- Theme and profile preferences are persisted only through existing user fields.
- Visual redesigns must preserve the current PocketBase collections/fields, authentication flow, compiler request/response contract, problem harness workflow, and all existing application behavior.
- `Source_backend/` is the source of truth and remains read-only during UI work. No new backend endpoint, collection, field, or business capability may be invented.

## Reference reading

- Krillion official site: https://krillion.io/
- Krillion gameplay screenshots and visual description: https://neongamewall.com/game/krillion
- Terraria official UI screenshot gallery: https://terraria.wiki.gg/wiki/Category:UI_screenshots
- Terraria official wiki interface and inventory guidance: https://terraria.wiki.gg/wiki/Game_controls

All CodeMayhem scenery and visual assets are original. The project borrows high-level visual principles rather than reusing proprietary logos, sprites, artwork, or exact branded screens.
