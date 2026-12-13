# CodeMayhem frontend

A React + Vite + JavaScript frontend for the services and contracts documented in `Source_backend/`.

## Requirements

- Node.js 20.19+ or 22.12+
- npm

## Local setup

```bash
cp .env.example .env
npm install
npm run dev
```

Open the local URL printed by Vite.

## Environment variables

| Variable | Default |
| --- | --- |
| `VITE_POCKETBASE_URL` | `https://codemayhem-api.dcism.org` |
| `VITE_COMPILERMS_URL` | `https://compilerms.dcism.org` |

The defaults come from `Source_backend/note.md`. Override them for local development or staging.

## Backend integration

### PocketBase

The app uses the collections defined in `Source_backend/PocketBaseExportCollection.json`:

- `users`: Google OAuth identity, avatar, display name, editor color scheme (`colorscheme`), and editor font size (`fontSize`). Named Monaco themes are stored in the existing `colorscheme` text field.
- `problems`: title, description, language, harness, reference solution, boilerplate, and author.
- `attempted`: the user's saved workspace per problem.
- `solved`: progress records created after the frontend runs the same harness against the reference and submitted solutions, confirms both exit statuses are zero, and compares output.

Problem-library queries select display fields only. Opening a problem loads its harness and reference solution for the execution workflow. Problem Studio validates a reference solution before creating the record. A saved editor workspace is serialized to JSON in the existing `attempted.solution` text field.

### Compiler microservice

The app discovers language names, toolchain versions, and allowed file patterns using `GET /`. Code execution uses `POST /{language}` with:

```json
{
  "files": { "main.py": "print('Hello World!')" },
  "input": ""
}
```

The result uses the backend's `toolchain`, `name`, `output`, and `status` fields. SQLite receives its query as `input` and an empty `files` object, matching its supplied configuration.

The compiler is an execution service, not an online-judge verdict API. The frontend implements the backend-specified harness workflow: execute the reference and submitted solution with the same harness, require both statuses to be zero, and compare their outputs. SQLite is the exception: send reference/submitted SQL followed by harness SQL as `input`, with an empty `files` object. Normal language harnesses use separate main and solution files and do not use standard input.

The Playground starts each language with a Hello World example. Additional source files can be named freely within the filename patterns advertised by the compiler catalog. The editor offers GitHub Dark/Light, Gruvbox Dark, Nord, Acme, Dracula, Monokai, Solarized Dark, and Visual Studio themes. Editor appearance changes are saved to the existing PocketBase user fields.

## Quality checks

```bash
npm run lint
npm test
npm run build
```

## Deployment

Serve the Vite `dist/` output and configure history fallback to `index.html` so direct links such as `/playground` work. Hosting fallbacks are included for Apache (`public/.htaccess`), Netlify/Cloudflare Pages (`public/_redirects`), and Vercel (`vercel.json`). For Nginx, use `try_files $uri $uri/ /index.html;` in the site location block. The deployed origin must be permitted by the PocketBase and compiler-service CORS configuration.