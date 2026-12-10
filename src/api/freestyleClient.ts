import type {
  FreestyleLanguage,
  FreestyleLanguagesResponse,
  FreestyleRequest,
  FreestyleResponse,
} from './types/freestyle'

const COMPILER_ORIGIN = 'https://compilerms.dcism.org'\nconst COMPILER_URL = import.meta.env.DEV\n  ? '/compiler'\n  : (import.meta.env.VITE_COMPILER_URL || COMPILER_ORIGIN).replace(/\\/+$/, '')

async function readError(response: Response): Promise<string> {
  const body = await response.text()
  return body.trim() || `Compiler service returned HTTP ${response.status}.`
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isStringRecord(value: unknown): value is Record<string, string> {
  return isRecord(value) && Object.values(value).every((entry) => typeof entry === 'string')
}

/**
 * Mirrors Go filepath.Match for the simple glob patterns currently published
 * by the compiler (for example src/*.c, include/*.h, and *.sh).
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

    const data: unknown = await response.json()
    if (!isRecord(data) || !isRecord(data.info)) {
      throw new Error('The compiler service returned an invalid language list.')
    }

    const info: FreestyleLanguagesResponse['info'] = {}
    for (const [language, details] of Object.entries(data.info)) {
      if (
        !language ||
        !isRecord(details) ||
        !isStringRecord(details.toolchain) ||
        !Array.isArray(details.allowedFiles) ||
        !details.allowedFiles.every((pattern) => typeof pattern === 'string')
      ) {
        throw new Error('The compiler service returned invalid language metadata.')
      }

      info[language] = {
        toolchain: details.toolchain,
        allowedFiles: details.allowedFiles,
      }
    }

    return { info }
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

    const data: unknown = await response.json()
    if (
      !isRecord(data) ||
      typeof data.name !== 'string' ||
      typeof data.output !== 'string' ||
      typeof data.status !== 'number' ||
      !Number.isInteger(data.status) ||
      !isStringRecord(data.toolchain)
    ) {
      throw new Error('The compiler service returned an invalid execution result.')
    }

    return {
      name: data.name,
      output: data.output,
      status: data.status,
      toolchain: data.toolchain,
    }
  },
}
