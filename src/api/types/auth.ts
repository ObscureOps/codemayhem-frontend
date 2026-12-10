export interface LogoutResponse { success: boolean }

export interface AuthSession {
  email: string
  token: string
  record: {
    id: string
    name: string
    avatar?: string
    colorscheme?: string
    fontSize?: number
  }
}

export interface PocketBaseAuthResponse {
  token: string
  record: AuthSession['record'] & { email: string }
}

// Kept as explicit unsupported responses while legacy screens are migrated.
export interface OtpRequest { email: string }
export interface OtpResponse { status: number; body: string }
export interface SignupResponse { status: number; body: string }
export interface SigninResponse { code: number; details: string; token?: string; description?: string; information?: string }
export interface ChangePasswordResponse { status: number; body: string }
export interface ChangeEmailResponse { status: number; body: string }
