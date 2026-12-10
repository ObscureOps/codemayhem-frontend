import type { ApiClient } from './types/client'
import type { AuthSession } from './types/auth'
import type {
  CommunitySolution, CreateProblemInput, Marks, MarkKind, Problem, ProblemSubmitResponse,
  ProblemSummary, Profile, SolvedInfo, UpdateProblemInput, UpdateProblemMetaInput,
} from './types/problems'

const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL || 'https://codemayhem-api.dcism.org').replace(/\/+$/, '')
const API_BASE = `${import.meta.env.DEV ? '' : API_ORIGIN}/api`
const COLLECTIONS = `${API_BASE}/collections`
const SESSION_KEY = 'codemayhem.pb.session'

type PbRecord = Record<string, unknown> & { id: string; created?: string; updated?: string }
type PbList<T> = { page: number; perPage: number; totalItems: number; items: T[] }

function readSession(): AuthSession | null {
  const raw = localStorage.getItem(SESSION_KEY) ?? sessionStorage.getItem(SESSION_KEY)
  if (!raw) return null
  try { return JSON.parse(raw) as AuthSession } catch { return null }
}

function saveSession(session: AuthSession, persist = true) {
  localStorage.removeItem(SESSION_KEY)
  sessionStorage.removeItem(SESSION_KEY)
  ;(persist ? localStorage : sessionStorage).setItem(SESSION_KEY, JSON.stringify(session))
}

async function request<T>(path: string, init: RequestInit = {}, authenticated = true): Promise<T> {
  const session = readSession()
  const headers = new Headers(init.headers)
  headers.set('Accept', 'application/json')
  if (init.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json')
  if (authenticated && session?.token) headers.set('Authorization', session.token)
  const response = await fetch(`${API_BASE}${path}`, { ...init, headers })
  const raw = await response.text()
  let data: unknown = raw
  try { data = raw ? JSON.parse(raw) : null } catch { /* retain plain text */ }
  if (!response.ok) {
    if (response.status === 401) {
      localStorage.removeItem(SESSION_KEY)
      sessionStorage.removeItem(SESSION_KEY)
    }
    const message = typeof data === 'object' && data !== null && 'message' in data
      ? String((data as { message: unknown }).message)
      : typeof data === 'string' && data ? data : `PocketBase request failed (${response.status})`
    throw Object.assign(new Error(message), { status: response.status, data })
  }
  return data as T
}

function authHeaders() {
  const session = readSession()
  if (!session) throw new Error('Your session has expired. Please sign in again.')
  return { Authorization: session.token }
}

function mapProblem(row: PbRecord): Problem {
  const language = String(row.language ?? 'C') as ProblemSummary['language']
  const createdAt = String(row.created ?? '')
  return {
    id: row.id,
    title: String(row.title ?? ''),
    language,
    difficulty: (row.difficulty ?? 'Medium') as ProblemSummary['difficulty'],
    authorId: typeof row.author === 'string' ? row.author : null,
    problemHash: String(row.problem_hash ?? row.updated ?? createdAt),
    createdAt,
    updatedAt: String(row.updated ?? createdAt),
    body: String(row.description ?? ''),
    boilerplate: String(row.boilerplate ?? ''),
    ...(typeof row.harness === 'string' ? { harness: row.harness } : {}),
    ...(typeof row.solution === 'string' ? { solution: row.solution } : {}),
  }
}

function mapSolved(row: PbRecord): { problem: string; info: SolvedInfo } {
  const problem = String(row.problem ?? '')
  return { problem, info: { hash: String(row.problem_hash ?? ''), isPublic: row.is_public === true } }
}

async function listRecords<T extends PbRecord>(collection: string, filter = ''): Promise<T[]> {
  const query = new URLSearchParams({ perPage: '200', sort: '-created' })
  if (filter) query.set('filter', filter)
  const result = await request<PbList<T>>(`/collections/${collection}/records?${query}`)
  return result.items
}

async function getProblem(id: string): Promise<Problem | null> {
  try { return mapProblem(await request<PbRecord>(`/collections/problems/records/${encodeURIComponent(id)}`)) }
  catch (error) { if ((error as { status?: number }).status === 404) return null; throw error }
}

async function listSolved(): Promise<Record<string, SolvedInfo>> {
  const user = readSession()?.record.id
  if (!user) return {}
  const rows = await listRecords<PbRecord>('solved', `author = "${user}"`)
  return Object.fromEntries(rows.map(mapSolved).map(({ problem, info }) => [problem, info]))
}

async function submitProblem(id: string, solution: string, signal?: AbortSignal): Promise<ProblemSubmitResponse> {
  try {
    const record = await request<PbRecord>('/collections/solved/records', {
      method: 'POST', signal,
      body: JSON.stringify({ author: readSession()?.record.id, problem: id, solution }),
    })
    return { status: 200, body: record }
  } catch (error) {
    const e = error as Error & { status?: number; data?: unknown }
    return { status: e.status ?? 500, body: e.data ?? e.message }
  }
}

async function createProblem(input: CreateProblemInput, signal?: AbortSignal): Promise<ProblemSubmitResponse> {
  try {
    const record = await request<PbRecord>('/collections/problems/records', {
      method: 'POST', signal,
      body: JSON.stringify({
        author: readSession()?.record.id, title: input.title, description: input.body,
        language: input.language, harness: input.harness, solution: input.solution,
        boilerplate: input.boilerplate,
      }),
    })
    return { status: 200, body: mapProblem(record) }
  } catch (error) {
    const e = error as Error & { status?: number; data?: unknown }
    return { status: e.status ?? 500, body: e.data ?? e.message }
  }
}

async function updateProblem(id: string, input: UpdateProblemInput, signal?: AbortSignal): Promise<ProblemSubmitResponse> {
  try {
    const record = await request<PbRecord>(`/problems/records/${encodeURIComponent(id)}`, {
      method: 'PATCH', signal, body: JSON.stringify(input),
    })
    return { status: 200, body: mapProblem(record) }
  } catch (error) {
    const e = error as Error & { status?: number; data?: unknown }
    return { status: e.status ?? 500, body: e.data ?? e.message }
  }
}

async function updateMeta(id: string, input: UpdateProblemMetaInput) {
  await request(`/problems/records/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ title: input.title, description: input.body, boilerplate: input.boilerplate }),
  })
}

async function resetSolved(id: string) {
  const user = readSession()?.record.id
  const rows = await listRecords<PbRecord>('solved', `author = "${user}" && problem = "${id}"`)
  await Promise.all(rows.map((row) => request(`/collections/solved/records/${row.id}`, { method: 'DELETE' })))
}

async function saveAttempt(id: string, solution: string) {
  const user = readSession()?.record.id
  if (!user) throw new Error('Sign in to save your attempt.')
  const rows = await listRecords<PbRecord>('attempted', `author = "${user}" && problem = "${id}"`)
  if (rows[0]) {
    await request(`/collections/attempted/records/${rows[0].id}`, { method: 'PATCH', body: JSON.stringify({ solution }) })
  } else {
    await request('/collections/attempted/records', {
      method: 'POST', body: JSON.stringify({ author: user, problem: id, solution }),
    })
  }
}

async function getAttempt(id: string): Promise<string | null> {
  const user = readSession()?.record.id
  if (!user) return null
  const rows = await listRecords<PbRecord>('attempted', `author = "${user}" && problem = "${id}"`)
  return rows[0] && typeof rows[0].solution === 'string' ? rows[0].solution : null
}

const unsupported = (feature: string): never => {
  throw new Error(`${feature} is not available in the supplied PocketBase schema. Add the documented collection/fields before enabling it.`)
}

export const apiClient: ApiClient = {
  auth: {
    requestOtp: async () => ({ status: 501, body: 'OTP authentication is disabled in PocketBase.' }),
    signup: async () => ({ status: 501, body: 'Use Google OAuth to create an account.' }),
    signin: async () => ({ code: 501, details: 'Email/password authentication is disabled.' }),
    changePassword: async () => ({ status: 501, body: 'Password authentication is disabled.' }),
    resetPassword: async () => ({ status: 501, body: 'Password authentication is disabled.' }),
    changeEmail: async () => ({ status: 501, body: 'Change email through the connected OAuth account.' }),
    logout: async () => ({ success: true }),
    getSession: async () => {
      const session = readSession()
      if (!session) return null
      try {
        const record = await request<AuthSession['record']>('/users/records/' + session.record.id)
        const refreshed = { ...session, record, email: session.email }
        saveSession(refreshed, localStorage.getItem(SESSION_KEY) !== null)
        return refreshed
      } catch { return null }
    },
    setSession: async (session, persist) => { saveSession(session, persist) },
    clearSession: async () => { localStorage.removeItem(SESSION_KEY); sessionStorage.removeItem(SESSION_KEY) },
    updateSessionEmail: async () => unsupported('Email changes'),
  },
  problems: {
    list: async () => (await listRecords<PbRecord>('problems')).map(mapProblem),
    get: getProblem,
    solved: listSolved,
    submit: submitProblem,
    create: createProblem,
    update: updateProblem,
    updateMeta,
    remove: async (id) => { await request(`/problems/records/${encodeURIComponent(id)}`, { method: 'DELETE' }) },
    resetSolved,
    saveAttempt,
    getAttempt,
    setPublic: async () => unsupported('Public solved solutions'),
    community: async (): Promise<CommunitySolution[]> => unsupported('Community solutions'),
    marks: async (): Promise<Marks> => ({ liked: [], bookmarked: [] }),
    setMark: async (_kind: MarkKind, _id: string, _on: boolean) => unsupported('Likes and bookmarks'),
  },
  profiles: {
    get: async (id): Promise<Profile | null> => {
      try {
        const user = await request<{ id: string; name?: string; created?: string }>(`/collections/users/records/${encodeURIComponent(id)}`)
        return { username: user.name ?? 'user', createdAt: user.created ?? '' }
      } catch { return null }
    },
  },
}

export const pocketBaseConfig = { apiOrigin: API_ORIGIN, collections: COLLECTIONS }
