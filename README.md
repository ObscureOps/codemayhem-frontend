# CodeMayhem frontend

React 19 + TypeScript + Vite frontend for CodeMayhem.

## Active backend

- PocketBase API: `https://codemayhem-api.dcism.org`
- Compiler service: `https://compilerms.dcism.org`
- Auth: Google OAuth through PocketBase.

The frontend calls backend operations through `src/api/client.ts`. PocketBase hooks/custom routes are owned and deployed by the backend team; this repository must not implement or deploy those hooks. See [CONTRACT.md](./CONTRACT.md) for the exact API/security contract and [POCKETBASE.md](./POCKETBASE.md) for the collection configuration and deployment checklist.

## Development

```sh
npm ci
npm run dev
npm run build
npm run lint
```

Set `VITE_API_BASE_URL` and `VITE_COMPILER_URL` for environments where the development proxy is not being used. Verify `vite.config.ts` before relying on overrides in dev mode.

## Verification boundary

CI currently verifies dependency installation, frontend build/type-check, and ESLint. It does not run PocketBase, compiler, OAuth, or end-to-end judge integration tests. Do not treat a green frontend build as proof that backend endpoints or live judging are operational.
