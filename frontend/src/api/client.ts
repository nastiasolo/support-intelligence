import type { ConversationAnalysis, ScanResponse } from '../types'

/** An error whose message is safe to show in the UI. */
export class ApiError extends Error {}

/**
 * POST a JSON body and return the parsed JSON response.
 * Error messages never include the request body (the transcript).
 */
async function postJson<T>(url: string, body: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    // Network error: the backend is not running or not reachable.
    throw new ApiError('Could not reach the backend. Is the API server running on port 8000?')
  }

  if (!response.ok) {
    throw new ApiError(await readErrorMessage(response))
  }
  return (await response.json()) as T
}

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const data = await response.json()
    if (typeof data.detail === 'string') {
      const firstError = data.errors?.[0]?.message
      return firstError ? `${data.detail}: ${firstError}` : data.detail
    }
  } catch {
    // Response was not JSON (e.g. the Vite proxy could not reach the backend).
  }
  return `Request failed (HTTP ${response.status}). Is the API server running on port 8000?`
}

/** Step 1 of the privacy workflow. Runs locally on our backend, never calls OpenAI. */
export function scanTranscript(transcript: string): Promise<ScanResponse> {
  return postJson<ScanResponse>('/api/transcripts/scan', { transcript })
}

/**
 * Step 2: send the reviewed, anonymized transcript for AI analysis.
 * The backend scans it again and refuses if anything sensitive remains.
 */
export function analyzeTranscript(anonymizedTranscript: string): Promise<ConversationAnalysis> {
  return postJson<ConversationAnalysis>('/api/transcripts/analyze', {
    anonymized_transcript: anonymizedTranscript,
  })
}
