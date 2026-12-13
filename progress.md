# CodeMayhem product design

## Design intent

Build a premium, focused developer product: calm, precise, high-information, and dependable. The interface should feel deliberately designed rather than decorated.

## Visual principles

- Dark graphite is the primary canvas; a carefully tuned light theme is also supported.
- Use one violet brand accent for focus, selection, and primary actions. Reserve green and red for meaningful execution or save states.
- Typography is the hierarchy. Use a readable sans-serif for product UI and monospace only for code, filenames, and technical metadata.
- Prefer soft separators, consistent spacing, and aligned surfaces over heavy shadows, noisy gradients, or excessive cards.
- Keep navigation quiet. Give the problem statement, editor, and run output the strongest visual priority.
- Every control needs hover, focus-visible, disabled, loading, empty, and error states where applicable.
- Responsive layouts must remain usable on tablet and mobile; the coding workspace may prioritize a stacked layout on narrow screens.

## Interaction principles

- Navigation is predictable and preserves context.
- Search and filters update the visible problem list immediately.
- Monaco editor tabs reflect actual workspace files.
- Run output is clearly distinguished from saved attempts and solved progress.
- Saving has visible pending, success, and error feedback.
- Theme and profile preferences are persisted only through existing user fields.
- Never imply a backend capability that is not in the supplied API contract.

## Reference reading

The visual language is informed by public product-design writing and established SaaS interface patterns:

- Linear, “A calmer interface for a product in motion” (March 12, 2026): https://linear.app/now/behind-the-latest-design-refresh
- SaaSUI, product UI and interaction pattern library: https://www.saasui.design/saas-design-inspiration
- U.S. CMS Design System, designer guidance on consistency, patterns, and spacing: https://design.cms.gov/getting-started/for-designers/

This is an original CodeMayhem design direction. Do not copy other companies' logos, naming, or proprietary assets.