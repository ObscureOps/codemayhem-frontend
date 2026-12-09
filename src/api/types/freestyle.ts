export type FreestyleLanguage = string

export interface FreestyleLanguageInfo {
  versions: Record<string, string>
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
  /** Batch execution returns captured stdout/stderr as one output string. */
  versions: Record<string, string>
  name: string
  output: string
  status: number
}
