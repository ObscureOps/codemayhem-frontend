import type {
  AuthSession,
  ChangeEmailResponse,
  ChangePasswordResponse,
  LogoutResponse,
  OtpRequest,
  OtpResponse,
  SigninResponse,
  SignupResponse,
} from './auth'
import type {
  CreateProblemInput,
  Problem,
  ProblemSubmitResponse,
  ProblemSummary,
  Profile,
  SolvedInfo,
  UpdateProblemInput,
  UpdateProblemMetaInput,
} from './problems'

export interface ApiClient {
  auth: {
    logout(): Promise<LogoutResponse>

    getSession(): Promise<AuthSession | null>
    setSession(session: AuthSession, persist: boolean): Promise<void>
    clearSession(): Promise<void>
  }

  problems: {
    list(): Promise<ProblemSummary[]>
    get(id: string): Promise<Problem | null>
    solved(): Promise<Record<string, SolvedInfo>>

    submit(id: string, solution: string, signal?: AbortSignal): Promise<ProblemSubmitResponse>
    create(input: CreateProblemInput, signal?: AbortSignal): Promise<ProblemSubmitResponse>
    update(id: string, input: UpdateProblemInput, signal?: AbortSignal): Promise<ProblemSubmitResponse>

    updateMeta(id: string, input: UpdateProblemMetaInput): Promise<void>
    remove(id: string): Promise<void>
    resetSolved(id: string): Promise<void>

    saveAttempt(id: string, solution: string): Promise<void>
    getAttempt(id: string): Promise<string | null>

  }

  profiles: {
    get(id: string): Promise<Profile | null>
  }
}
