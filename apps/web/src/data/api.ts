export class ApiError extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export const isUnauthorized = (error: unknown) => error instanceof ApiError && error.status === 401
/** fetch échoue avec une TypeError quand le réseau est coupé. */
export const isOffline = (error: unknown) =>
  !(error instanceof ApiError) || [502, 503, 504].includes(error.status)

const TIMEOUT_MS = 20_000
const OFFLINE_MESSAGE = 'Pas de réseau. Réessaie quand tu es connecté.'

export async function callApi<Result>(
  method: 'GET' | 'POST' | 'DELETE',
  path: string,
  body?: unknown,
): Promise<Result> {
  const response = await fetch(`/api${path}`, {
    method,
    signal: AbortSignal.timeout(TIMEOUT_MS),
    ...(body !== undefined && {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  })
  const isJson = response.headers.get('content-type')?.includes('application/json')
  if (!isJson) throw new ApiError(response.ok ? 502 : response.status, OFFLINE_MESSAGE)
  const result = (await response.json()) as Result & { message?: string }
  if (!response.ok) throw new ApiError(response.status, result.message ?? OFFLINE_MESSAGE)
  return result
}

export const errorMessage = (error: unknown) =>
  error instanceof ApiError ? error.message : OFFLINE_MESSAGE
