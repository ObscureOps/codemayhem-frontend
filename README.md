# CodeMayhem frontend

A React + Vite + JavaScript frontend for the services and contracts documented in \`Source_backend/\`.

## Requirements

- Node.js 20.19+ or 22.12+
- npm

## Local setup

\`\`\`bash
cp .env.example .env
npm install
npm run dev
\`\`\`

Open the local URL printed by Vite.

## Environment variables

| Variable | Default |
| --- | --- |
| \`VITE_POCKETBASE_URL\` | \`https://codemayhem-api.dcism.org\` |
| \`VITE_COMPILERMS_URL\` | \`https://compilerms.dcism.org\` |

The defaults come from \`Source_backend/note.md\`. Override them for local development or staging.

## Backend integration

### PocketBase

The app uses the collections defined in \`Source_backend/PocketBaseExportCollection.json\`:

- \`users\`: Google OAuth identity, avatar, display name, and editor preferences.
- \`problems\`: title, description, language, boilerplate, and author.
- \`attempted\`: the user's saved workspace per problem.
- \`solved\`: existing backend-created progress records, shown read-only.

Problem queries explicitly select display fields and do not request the \`harness\` or \`solution\` fields. A saved editor workspace is serialized to JSON in the existing \`attempted.solution\` text field, preserving multiple files and standard input. Legacy plain-text attempts remain readable.

### Compiler microservice

The app discovers language names, toolchain versions, and allowed file patterns using \`GET /\`. Code execution uses \`POST /{language}\` with:

\`\`\`json
{
  "files": { "main.py": "print('Hello World!')" },
  "input": ""
}
\`\`\`

The result uses the backend's \`toolchain\`, \`name\`, \`output\`, and \`status\` fields. SQLite receives its query as \`input\` and an empty \`files\` object, matching its supplied configuration.

The current compiler contract is an execution service, not an online-judge verdict API. The UI therefore displays actual output and exit status, but does not invent Accepted/Wrong Answer results or create \`solved\` records from a successful process exit.

## Quality checks

\`\`\`bash
npm run lint
npm test
npm run build
\`\`\`

## Deployment

Serve the Vite \`dist/\` output and configure history fallback to \`index.html\`. The deployed origin must be permitted by the PocketBase and compiler-service CORS configuration.