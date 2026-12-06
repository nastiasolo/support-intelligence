// Tests for the API client's error handling, with a fake fetch().
// The key privacy rule: error messages shown in the UI never contain the
// transcript that was sent.

import { afterEach, describe, expect, it, vi } from 'vitest'
import { analyzeTranscript, ApiError, scanTranscript } from './client'

const TRANSCRIPT = 'Customer: my email is anna@example.com'

function mockFetchResponse(status: number, body: unknown) {
  const text = typeof body === 'string' ? body : JSON.stringify(body)
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(text, { status })))
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('scanTranscript', () => {
  it('sends the transcript and returns the parsed response', async () => {
    const body = { anonymized_text: 'Customer: my email is <EMAIL_ADDRESS>', privacy_report: {} }
    mockFetchResponse(200, body)

    const result = await scanTranscript(TRANSCRIPT)

    expect(result).toEqual(body)
    const [url, options] = vi.mocked(fetch).mock.calls[0]
    expect(url).toBe('/api/transcripts/scan')
    expect(JSON.parse(options!.body as string)).toEqual({ transcript: TRANSCRIPT })
  })

  it('explains a network failure without echoing the transcript', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))

    const error = await scanTranscript(TRANSCRIPT).catch((e) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error.message).toContain('Could not reach the backend')
    expect(error.message).not.toContain('anna@example.com')
  })

  it('shows the server detail plus the first validation error', async () => {
    mockFetchResponse(422, {
      detail: 'Invalid request',
      errors: [{ field: 'transcript', message: 'String should have at most 20000 characters' }],
    })

    await expect(scanTranscript(TRANSCRIPT)).rejects.toThrow(
      'Invalid request: String should have at most 20000 characters',
    )
  })

  it('falls back to a generic message when the error body is not JSON', async () => {
    mockFetchResponse(502, '<html>Bad Gateway</html>')

    await expect(scanTranscript(TRANSCRIPT)).rejects.toThrow('Request failed (HTTP 502)')
  })
})

describe('analyzeTranscript', () => {
  it('sends only the anonymized_transcript field', async () => {
    mockFetchResponse(200, {})

    await analyzeTranscript('Customer: I am <PERSON>')

    const [url, options] = vi.mocked(fetch).mock.calls[0]
    expect(url).toBe('/api/transcripts/analyze')
    expect(JSON.parse(options!.body as string)).toEqual({ anonymized_transcript: 'Customer: I am <PERSON>' })
  })

  it('passes on the privacy guard rejection message', async () => {
    const detail = 'Sensitive information is still present (1 × Email address). The transcript was not sent for analysis.'
    mockFetchResponse(422, { detail })

    await expect(analyzeTranscript(TRANSCRIPT)).rejects.toThrow(detail)
  })
})
