export type WeatherInsightResponse = {
  snapshot: {
    source: string
    location: string
    temperatureC: number
    humidity: number
    windKph: number
    condition: string
  }
  alerts: string[]
}

export type SuggestionResponse = {
  model: string
  suggestions: string[]
  source?: 'gemini' | 'fallback'
  resolvedModel?: string | null
  error?: string | null
}

export async function fetchWeatherInsights(location: string): Promise<WeatherInsightResponse> {
  const response = await fetch('/api/insights/weather', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ location }),
  })

  if (!response.ok) {
    const message = await response.text()
    throw new Error(message || 'Weather insight request failed')
  }

  return (await response.json()) as WeatherInsightResponse
}

export async function fetchGeminiSuggestions(payload: {
  location: string
  findings: Array<{ zone: string; issue: string; action: string; severity: string }>
  score: Record<string, number>
  weatherAlerts: string[]
  language?: 'en' | 'hi' | 'mr' | 'ur'
}): Promise<SuggestionResponse> {
  const response = await fetch('/api/insights/suggestions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    const message = await response.text()
    throw new Error(message || 'Gemini suggestion request failed')
  }

  return (await response.json()) as SuggestionResponse
}

export async function fetchGeminiVisionSuggestions(
  payload: {
    location: string
    findings: Array<{ zone: string; issue: string; action: string; severity: string }>
    score: Record<string, number>
    weatherAlerts: string[]
    language?: 'en' | 'hi' | 'mr' | 'ur'
  },
  images: File[],
): Promise<SuggestionResponse> {
  const form = new FormData()
  form.append('payload_json', JSON.stringify(payload))

  for (const image of images.slice(0, 5)) {
    form.append('images', image)
  }

  const response = await fetch('/api/insights/suggestions-vision', {
    method: 'POST',
    body: form,
  })

  if (!response.ok) {
    const message = await response.text()
    throw new Error(message || 'Gemini vision suggestion request failed')
  }

  return (await response.json()) as SuggestionResponse
}
