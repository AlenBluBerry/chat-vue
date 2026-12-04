
const API_BASE = (
  import.meta.env.VITE_POLICYMIND_API ||
  'http://127.0.0.1:8000'
).replace(/\/+$/, '')

const API_KEY = import.meta.env.VITE_POLICYMIND_API_KEY || ''

export interface PolicySource {
  document_id: string
  filename: string
  page: number | null
  chunk_id: string
  score: number
  text: string
}

export interface PolicyResponse {
  question: string
  answer: string
  found: boolean
  mode: string
  sources: PolicySource[]
  notice: string
}

// Compatibility with the chat page's existing import
export type PolicyMindResponse = PolicyResponse

export function usePolicyMind() {
  async function ask(
    question: string,
    signal?: AbortSignal
  ): Promise<PolicyResponse> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    }

    if (API_KEY) {
      headers['X-API-Key'] = API_KEY
    }

    const response = await fetch(`${API_BASE}/api/v1/chat`, {
      method: 'POST',
      headers,
      signal,
      body: JSON.stringify({
        question,
        top_k: 5,
        score_threshold: 0.25
      })
    })

    if (!response.ok) {
      const result = await response.json().catch(() => ({}))

      throw new Error(
        result.detail || `PolicyMind API error: ${response.status}`
      )
    }

    return await response.json() as PolicyResponse
  }

  return { ask }
}
