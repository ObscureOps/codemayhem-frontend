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
  CommunitySolution,
  CreateProblemInput,
  Marks,
  MarkKind,
  Problem,
  ProblemSubmitResponse,
  ProblemSummary,
  Profile,
  LeaderboardEntry,
  SolvedInfo,
  UpdateProblemInput,
  UpdateProblemMetaInput,
} from './problems'

export interface ApiClient {
  auth: {
    requestOtp(req: OtpRequest): Promise<OtpResponse>

    signup(req: {
      email: string
      otp: string
      pass: string
      username: string
    }): Promise<SignupResponse>

    signin(req: { email: string; pass: string }): Promise<SigninResponse>

    changePassword(req: { pass: string; otp: string }): Promise<ChangePasswordResponse>

    resetPassword(req: { email: string; otp: string; pass: string }): Promise<ChangePasswordResponse>

    changeEmail(req: {
      email: string
      otpOld: string
      otpNew: string
    }): Promise<ChangeEmailResponse>

    logout(): Promise<LogoutResponse>

    getSession(): Promise<AuthSession | null>
    setSession(session: AuthSession, persist: boolean): Promise<void>
    clearSession(): Promise<void>
    updateSessionEmail(email: string): Promise<void>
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

    setPublic(id: string, isPublic: boolean): Promise<void>
    community(id: string): Promise<CommunitySolution[]>
    leaderboard(): Promise<LeaderboardEntry[]>

    marks(): Promise<Marks>
    setMark(kind: MarkKind, id: string, on: boolean): Promise<void>
  }

  profiles: {
    get(id: string): Promise<Profile | null>
  }
}
