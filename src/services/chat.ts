export type ChatMessagePayload = {
  role: 'user' | 'assistant'
  text: string
}

export type ChatReplyResponse = {
  reply: string
  source: 'gemini'
  resolvedModel?: string | null
  error?: string | null
  chart?: {
    title: string
    type: 'line' | 'bar'
    labels: string[]
    values: number[]
    unit?: string
    note?: string
  } | null
  image?: {
    url: string
    title?: string
    source?: string
  } | null
}

export async function fetchGeminiChatReply(messages: ChatMessagePayload[]): Promise<ChatReplyResponse> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 15000)

  try {
    const response = await fetch('/api/chat/respond', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages }),
      signal: controller.signal,
    })

    if (!response.ok) {
      const raw = await response.text()
      let message = raw || 'Chat request failed'
      try {
        const parsed = JSON.parse(raw) as { detail?: string }
        if (parsed?.detail) {
          message = parsed.detail
        }
      } catch {
        // Keep raw text when response is not JSON.
      }

      if (message.toLowerCase().includes('model not found')) {
        message =
          'Gemini model is unavailable. Set GEMINI_MODEL=gemini-2.5-flash in server/.env and restart server.'
      }
      throw new Error(message)
    }

    const data = (await response.json()) as ChatReplyResponse
    return {
      reply: data.reply?.trim() || '',
      source: 'gemini',
      resolvedModel: data.resolvedModel ?? null,
      error: data.error ?? null,
      chart: data.chart ?? null,
      image: data.image ?? null,
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error('Chat request timed out. Please try again.')
    }
    throw error
  } finally {
    clearTimeout(timeout)
  }
}
