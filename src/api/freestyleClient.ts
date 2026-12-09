import type {
  FreestyleLanguage,
  FreestyleLanguagesResponse,
  FreestyleRequest,
  FreestyleResponse,
} from './types/freestyle'

const COMPILER_URL = 'https://compilerms.dcism.org'

async function readError(response: Response): Promise<string> {
  const body = await response.text()
  return body.trim() || `Compiler service returned HTTP ${response.status}.`
}

/**
 * Mirrors Go filepath.Match for the simple glob patterns currently published
 * by the compiler (for example `src/*.c`, `include/*.h`, and `*.sh`).
 * A wildcard never crosses a path separator, matching filepath.Match.
 */
function matchesAllowedPattern(filename: string, pattern: string): boolean {
  const escaped = pattern
    .replace(/[|\\{}()[\]^$+?.]/g, (character) =>
      character === '?' ? '[^/]' : `\\${character}`,
    )
    .replace(/\*/g, '[^/]*')

  return new RegExp(`^${escaped}$`).test(filename)
}

export function validateWorkspaceFiles(
  files: Record<string, string>,
  allowedPatterns: string[],
): string[] {
  return Object.keys(files).filter(
    (filename) => !allowedPatterns.some((pattern) => matchesAllowedPattern(filename, pattern)),
  )
}

export const freestyleClient = {
  async discover(signal?: AbortSignal): Promise<FreestyleLanguagesResponse> {
    const response = await fetch(`${COMPILER_URL}/`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    })

    if (!response.ok) {
      throw new Error(await readError(response))
    }

    const data = (await response.json()) as FreestyleLanguagesResponse

    if (
      !data ||
      typeof data.info !== 'object' ||
      data.info === null ||
      Array.isArray(data.info)
    ) {
      throw new Error('The compiler service returned an invalid language list.')
    }

    for (const [language, details] of Object.entries(data.info)) {
      if (
        !language ||
        !details ||
        typeof details.versions !== 'object' ||
        details.versions === null ||
        Array.isArray(details.versions) ||
        !Object.values(details.versions).every((version) => typeof version === 'string') ||
        !Array.isArray(details.allowedFiles) ||
        !details.allowedFiles.every((pattern) => typeof pattern === 'string')
      ) {
        throw new Error('The compiler service returned invalid language metadata.')
      }
    }

    return data
  },

  async run(
    language: FreestyleLanguage,
    request: FreestyleRequest,
    signal?: AbortSignal,
  ): Promise<FreestyleResponse> {
    const response = await fetch(`${COMPILER_URL}/${encodeURIComponent(language)}`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
      signal,
    })

    if (!response.ok) {
      throw new Error(await readError(response))
    }

    const data = (await response.json()) as FreestyleResponse

    if (
      !data ||
      typeof data.name !== 'string' ||
      typeof data.output !== 'string' ||
      typeof data.status !== 'number' ||
      typeof data.versions !== 'object' ||
      data.versions === null ||
      Array.isArray(data.versions) ||
      !Object.values(data.versions).every((version) => typeof version === 'string')
    ) {
      throw new Error('The compiler service returned an invalid execution result.')
    }

    return data
  },
}
