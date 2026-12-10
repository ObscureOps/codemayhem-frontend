export type FreestyleLanguage = string

/** Metadata returned by GET / for each configured compiler. */
export interface FreestyleLanguageInfo {
  toolchain: Record<string, string>
  allowedFiles: string[]
}

export interface FreestyleLanguagesResponse {
  info: Record<string, FreestyleLanguageInfo>
}

export interface FreestyleRequest {
  files: Record<string, string>
  input: string
}

export interface FreestyleResponse {
  /** The Go service returns the resolved toolchain, not a versions field. */
  toolchain: Record<string, string>
  name: string
  output: string
  /** Process exit status. A non-zero value is still a completed execution. */
  status: number
}
