export interface LogoutResponse { success: boolean }
export interface AuthSession {
  email: string
  token: string
  record: { id: string; name: string; avatar?: string; colorscheme?: string; fontSize?: number }
}
export interface PocketBaseAuthResponse { token: string; record: AuthSession['record'] & { email: string } }
