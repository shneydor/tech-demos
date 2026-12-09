import type { NoulQuestion } from './questions.ts'

// REST shape from https://aistudio.google.com/docs/decisions-api
// and https://aistudio.google.com/api-reference/decisions/create-decision
export const DECISIONS_URL = 'https://generativelanguage.googleapis.com/v1beta/decisions'
export const DECISIONS_MODEL = 'gemini-decision-1'

export type NoulAnswer = {
  type: 'noul'
  noul: number
  confidence: number
}

export type DecisionUsage = {
  total_input_tokens: number
  total_output_tokens: number
}

export type DecisionResult = {
  answers: Record<string, NoulAnswer>
  usage: DecisionUsage | null
}

export class DecisionRequestError extends Error {
  fatal: boolean

  constructor(message: string, fatal: boolean) {
    super(message)
    this.name = 'DecisionRequestError'
    this.fatal = fatal
  }
}

export function decisionRequestBody(
  imageBase64: string,
  mimeType: string,
  questions: Record<string, NoulQuestion>,
) {
  return {
    model: DECISIONS_MODEL,
    input: [
      {
        type: 'image' as const,
        data: imageBase64,
        mime_type: mimeType,
        resolution: 'low' as const,
      },
    ],
    questions,
  }
}

export function readDecisionResult(body: unknown, ids: readonly string[]): DecisionResult {
  if (!body || typeof body !== 'object') {
    throw new DecisionRequestError('The Decisions API response was not a JSON object.', false)
  }
  const record = body as { answers?: unknown; usage?: unknown }
  if (!record.answers || typeof record.answers !== 'object') {
    throw new DecisionRequestError('The Decisions API response did not include answers.', false)
  }
  const answers: Record<string, NoulAnswer> = {}
  const bag = record.answers as Record<string, unknown>
  for (const id of ids) {
    const row = bag[id]
    if (!row || typeof row !== 'object') {
      throw new DecisionRequestError(`The response had no answer for "${id}".`, false)
    }
    const answer = row as Record<string, unknown>
    if (answer.type !== 'noul' || typeof answer.noul !== 'number' || !Number.isFinite(answer.noul)) {
      throw new DecisionRequestError(`The answer for "${id}" was not a yes/no probability.`, false)
    }
    if (typeof answer.confidence !== 'number' || !Number.isFinite(answer.confidence)) {
      throw new DecisionRequestError(`The answer for "${id}" did not include confidence.`, false)
    }
    answers[id] = { type: 'noul', noul: answer.noul, confidence: answer.confidence }
  }
  return { answers, usage: readUsage(record.usage) }
}

function readUsage(usage: unknown): DecisionUsage | null {
  if (!usage || typeof usage !== 'object') return null
  const row = usage as Record<string, unknown>
  if (typeof row.total_input_tokens !== 'number' || typeof row.total_output_tokens !== 'number') {
    return null
  }
  return {
    total_input_tokens: row.total_input_tokens,
    total_output_tokens: row.total_output_tokens,
  }
}

function scrub(message: string, apiKey: string): string {
  if (!apiKey) return message
  return message.split(apiKey).join('…')
}

export function browserReadError(): DecisionRequestError {
  return new DecisionRequestError(
    'The browser could not read a response from the Decisions API. The call may have been blocked by the network or by CORS, so this page left the probabilities blank. A preflight from https://shneydor.github.io is allowed for POST with content-type and x-goog-api-key. Your key remains in this browser.',
    true,
  )
}

async function errorFromResponse(response: Response, apiKey: string): Promise<DecisionRequestError> {
  let message = `The Decisions API returned HTTP ${response.status}.`
  try {
    const body = (await response.json()) as { error?: { message?: unknown; status?: unknown } }
    const error = body?.error
    if (error && typeof error.message === 'string' && error.message.trim()) {
      message = error.message.trim()
    }
    if (error && typeof error.status === 'string' && !message.includes(error.status)) {
      message = `${message} (${error.status})`
    }
  } catch {
    // Keep the status line when the body is not JSON.
  }
  message = scrub(message, apiKey)
  const fatal =
    response.status === 401 ||
    response.status === 403 ||
    response.status === 404 ||
    response.status === 429 ||
    response.status >= 500 ||
    /api key/i.test(message)
  return new DecisionRequestError(message, fatal)
}

export async function blobToBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

export async function createDecision(options: {
  apiKey: string
  imageBase64: string
  mimeType: string
  questions: Record<string, NoulQuestion>
  signal: AbortSignal
}): Promise<DecisionResult> {
  let response: Response
  try {
    response = await fetch(DECISIONS_URL, {
      method: 'POST',
      signal: options.signal,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': options.apiKey,
      },
      body: JSON.stringify(
        decisionRequestBody(options.imageBase64, options.mimeType, options.questions),
      ),
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw browserReadError()
  }

  if (!response.ok) throw await errorFromResponse(response, options.apiKey)
  let body: unknown
  try {
    body = await response.json()
  } catch {
    throw new DecisionRequestError('The Decisions API returned a response that was not JSON.', false)
  }
  return readDecisionResult(body, Object.keys(options.questions))
}
