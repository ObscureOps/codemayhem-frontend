import type { ApiClient } from './types/client'
import type { AuthSession, PocketBaseAuthResponse } from './types/auth'
import type {
  CreateProblemInput, Problem, ProblemSubmitResponse, ProblemSummary, Profile, SolvedInfo,
  UpdateProblemInput, UpdateProblemMetaInput,
} from './types/problems'

const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL || 'https://codemayhem-api.dcism.org').replace(/\/+$/, '')
const API_BASE = `${import.meta.env.DEV ? '' : API_ORIGIN}/api`
const COLLECTIONS = `${API_BASE}/collections`
const SESSION_KEY = 'codemayhem.pb.session'

type PbRecord = Record<string, unknown> & { id: string; created?: string; updated?: string }
type PbList<T> = { page: number; perPage: number; totalItems: number; totalPages?: number; items: T[] }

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

function mapProblem(row: PbRecord): Problem {
  const rawLanguage = String(row.language ?? 'C')
  const language = (rawLanguage.toLowerCase() === 'c' ? 'C' : rawLanguage) as ProblemSummary['language']
  const createdAt = String(row.created ?? '')
  const authorId = typeof row.author === 'string' ? row.author : null
  const isAuthor = !!authorId && authorId === readSession()?.record.id
  return {
    id: row.id,
    title: String(row.title ?? ''),
    language,
    difficulty: typeof row.difficulty === 'string' ? row.difficulty as ProblemSummary['difficulty'] : null,
    authorId,
    problemHash: String(row.problem_hash ?? row.updated ?? createdAt),
    createdAt,
    updatedAt: String(row.updated ?? createdAt),
    body: String(row.description ?? ''),
    boilerplate: String(row.boilerplate ?? ''),
    // The custom detail route includes judge source only for the author.
    // The list route never returns these fields; collection rules must still
    // keep direct problem reads locked in PocketBase.
    ...(isAuthor && typeof row.harness === 'string' ? { harness: row.harness } : {}),
    ...(isAuthor && typeof row.solution === 'string' ? { solution: row.solution } : {}),
  }
}

function mapSolved(row: PbRecord): { problem: string; info: SolvedInfo } {
  const problem = String(row.problem ?? '')
  // The deployed `solved` collection contains only author, problem, solution,
  // and timestamps. Do not read fields that do not exist in its schema.
  // An empty hash means the record proves the problem is solved, but cannot
  // distinguish a solve against an older judge version.
  return { problem, info: { hash: '', isPublic: false } }
}

async function listRecords<T extends PbRecord>(collection: string, filter = ''): Promise<T[]> {
  const perPage = 200
  const records: T[] = []
  let page = 1
  let hasMore = true

  // PocketBase paginates collection records. Keep fetching until every page
  // has been read so problem lists and a user's attempts/solves do not silently
  // disappear once a collection grows beyond the first 200 records.
  while (hasMore && page <= 1000) {
    const query = new URLSearchParams({ page: String(page), perPage: String(perPage), sort: '-created' })
    if (filter) query.set('filter', filter)
    const result = await request<PbList<T>>(`/collections/${collection}/records?${query}`)
    records.push(...result.items)
    const totalPages = result.totalPages ?? Math.ceil(result.totalItems / perPage)
    hasMore = page < totalPages
    page += 1
  }

  return records
}

async function getProblem(id: string): Promise<Problem | null> {
  try { return mapProblem(await request<PbRecord>(`/codemayhem/problems/${encodeURIComponent(id)}`)) }
  catch (error) { if ((error as { status?: number }).status === 404) return null; throw error }
}

async function listProblems(): Promise<ProblemSummary[]> {
  const perPage = 100
  const records: PbRecord[] = []
  for (let page = 1; page <= 1000; page += 1) {
    const result = await request<{ items: PbRecord[] }>(`/codemayhem/problems?page=${page}&perPage=${perPage}`)
    records.push(...result.items)
    if (result.items.length < perPage) break
  }
  return records.map(mapProblem)
}

function filterValue(value: string): string {
  return '"' + value.replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"'
}

async function listSolved(): Promise<Record<string, SolvedInfo>> {
  const user = readSession()?.record.id
  if (!user) return {}
  const rows = await listRecords<PbRecord>('solved', `author = ${filterValue(user)}`)
  return Object.fromEntries(rows.map(mapSolved).map(({ problem, info }) => [problem, info]))
}

async function submitProblem(id: string, solution: string, signal?: AbortSignal): Promise<ProblemSubmitResponse> {
  try {
    if (!readSession()?.record.id) throw Object.assign(new Error('Sign in to submit a solution.'), { status: 401 })
    const body = await request<unknown>(`/codemayhem/problems/${encodeURIComponent(id)}/submit`, {
      method: 'POST', signal, body: JSON.stringify({ solution }),
    })
    return { status: 201, body }
  } catch (error) {
    const e = error as Error & { status?: number; data?: unknown }
    return { status: e.status ?? 500, body: e.data ?? e.message }
  }
}

async function createProblem(input: CreateProblemInput, signal?: AbortSignal): Promise<ProblemSubmitResponse> {
  try {
    const body = await request<{ id: string }>('/codemayhem/problems', {
      method: 'POST', signal,
      body: JSON.stringify({
        title: input.title, description: input.body,
        language: input.language.toLowerCase(), boilerplate: input.boilerplate,
        harness: input.harness, solution: input.solution,
      }),
    })
    const record = await getProblem(body.id)
    return { status: 201, body: record ?? body }
  } catch (error) {
    const e = error as Error & { status?: number; data?: unknown }
    return { status: e.status ?? 500, body: e.data ?? e.message }
  }
}

async function updateProblem(id: string, input: UpdateProblemInput, signal?: AbortSignal): Promise<ProblemSubmitResponse> {
  try {
    await request<void>(`/codemayhem/problems/${encodeURIComponent(id)}/judge`, {
      method: 'PATCH', signal, body: JSON.stringify(input),
    })
    return { status: 204, body: null }
  } catch (error) {
    const e = error as Error & { status?: number; data?: unknown }
    return { status: e.status ?? 500, body: e.data ?? e.message }
  }
}

async function updateMeta(id: string, input: UpdateProblemMetaInput) {
  await request(`/codemayhem/problems/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ title: input.title, description: input.body, boilerplate: input.boilerplate }),
  })
}

async function resetSolved(id: string) {
  const user = readSession()?.record.id
  if (!user) throw new Error('Sign in to reset your solved record.')
  const rows = await listRecords<PbRecord>('solved', `author = ${filterValue(user)} && problem = ${filterValue(id)}`)
  await Promise.all(rows.map((row) => request(`/collections/solved/records/${row.id}`, { method: 'DELETE' })))
}

async function saveAttempt(id: string, solution: string) {
  const user = readSession()?.record.id
  if (!user) throw new Error('Sign in to save your attempt.')
  const filter = 'author = ' + filterValue(user) + ' && problem = ' + filterValue(id)
  const rows = await listRecords<PbRecord>('attempted', filter)
  if (rows[0]) {
    await request('/collections/attempted/records/' + encodeURIComponent(rows[0].id), {
      method: 'PATCH', body: JSON.stringify({ solution }),
    })
    return
  }
  try {
    await request('/collections/attempted/records', {
      method: 'POST', body: JSON.stringify({ author: user, problem: id, solution }),
    })
  } catch (createError) {
    // A second tab may have created the unique (author, problem) row.
    const status = (createError as { status?: number }).status
    if (status !== 400 && status !== 409) throw createError
    const raced = await listRecords<PbRecord>('attempted', filter)
    if (!raced[0]) throw createError
    await request('/collections/attempted/records/' + encodeURIComponent(raced[0].id), {
      method: 'PATCH', body: JSON.stringify({ solution }),
    })
  }
}

async function getAttempt(id: string): Promise<string | null> {
  const user = readSession()?.record.id
  if (!user) return null
  const rows = await listRecords<PbRecord>('attempted', `author = ${filterValue(user)} && problem = ${filterValue(id)}`)
  return rows[0] && typeof rows[0].solution === 'string' ? rows[0].solution : null
}

export const apiClient: ApiClient = {
  auth: {
    logout: async () => ({ success: true }),
    getSession: async () => {
      const session = readSession()
      if (!session) return null
      try {
        const record = await request<AuthSession['record']>('/collections/users/records/' + session.record.id)
        const refreshed = { ...session, record, email: session.email }
        saveSession(refreshed, localStorage.getItem(SESSION_KEY) !== null)
        return refreshed
      } catch (error) {
        // A temporary network failure must not erase a still-valid local login.
        // A 401 is already cleared by request(), so only that case signs out.
        if ((error as { status?: number }).status === 401) return null
        return session
      }
    },
    setSession: async (session, persist) => { saveSession(session, persist) },
    clearSession: async () => { localStorage.removeItem(SESSION_KEY); sessionStorage.removeItem(SESSION_KEY) },
  },
  problems: {
    list: listProblems,
    get: getProblem,
    solved: listSolved,
    submit: submitProblem,
    create: createProblem,
    update: updateProblem,
    updateMeta,
    remove: async (id) => { await request(`/codemayhem/problems/${encodeURIComponent(id)}`, { method: 'DELETE' }) },
    resetSolved,
    saveAttempt,
    getAttempt,
  },
  profiles: {
    get: async (id): Promise<Profile | null> => {
      try {
        const user = await request<{ id: string; name?: string; created?: string }>(`/codemayhem/profiles/${encodeURIComponent(id)}`)
        return { username: user.name ?? 'user', createdAt: user.created ?? '' }
      } catch { return null }
    },
  },
}

export const pocketBaseConfig = { apiOrigin: API_ORIGIN, collections: COLLECTIONS }


const OAUTH_SESSION_KEY = 'codemayhem.pb.oauth'
type OAuthProviderInfo = { name: string; state: string; codeVerifier: string; authUrl: string }
type OAuthMethodsResponse = { oauth2?: { providers?: OAuthProviderInfo[] } }

export async function beginGoogleOAuth(): Promise<void> {
  const redirectURL = window.location.origin + '/auth/callback'
  const methods = await request<OAuthMethodsResponse>(
    '/collections/users/auth-methods',
    {},
    false,
  )
  const provider = methods.oauth2?.providers?.find((item) => item.name === 'google')
  if (!provider?.authUrl || !provider.state || !provider.codeVerifier) {
    throw new Error('Google OAuth is not enabled or is missing provider configuration.')
  }
  sessionStorage.setItem(OAUTH_SESSION_KEY, JSON.stringify({
    state: provider.state,
    codeVerifier: provider.codeVerifier,
    redirectURL,
  }))
  // PocketBase returns the provider URL with an empty redirect_uri placeholder.
  // The manual OAuth flow requires the frontend callback URL to be appended here.
  const authorizationURL = new URL(provider.authUrl)
  authorizationURL.searchParams.set('redirect_uri', redirectURL)
  window.location.assign(authorizationURL.toString())
}

export async function completeGoogleOAuth(search: string): Promise<AuthSession> {
  const params = new URLSearchParams(search)
  const code = params.get('code')
  const returnedState = params.get('state')
  const raw = sessionStorage.getItem(OAUTH_SESSION_KEY)
  sessionStorage.removeItem(OAUTH_SESSION_KEY)
  if (!code || !returnedState || !raw) throw new Error('Google did not return a complete authorization response.')
  let oauth: { state: string; codeVerifier: string; redirectURL: string }
  try { oauth = JSON.parse(raw) as typeof oauth } catch { throw new Error('The sign-in session expired. Please try again.') }
  if (oauth.state !== returnedState) throw new Error('The sign-in state did not match. Please try again.')
  const form = new FormData()
  form.set('provider', 'google')
  form.set('code', code)
  form.set('codeVerifier', oauth.codeVerifier)
  form.set('redirectURL', oauth.redirectURL)
  const result = await request<PocketBaseAuthResponse>('/collections/users/auth-with-oauth2', {
    method: 'POST',
    body: form,
  }, false)
  const session: AuthSession = { token: result.token, email: result.record.email || '', record: result.record }
  saveSession(session, true)
  return session
}


/** Normalize a PocketBase identifier to the string form used by routes and UI state. */
export function uuidOf(value: unknown): string {
  return typeof value === 'string' ? value : String(value ?? '')
}
