import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { fetchGeminiChatReply, type ChatMessagePayload } from '../services/chat'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useAuth } from '../contexts/AuthContext'

type ChartData = {
  title: string
  type: 'line' | 'bar'
  labels: string[]
  values: number[]
  unit?: string
  note?: string
}

type ImageData = {
  url: string
  title?: string
  source?: string
}

type Message = { role: 'user' | 'assistant'; text: string; chart?: ChartData | null; image?: ImageData | null }
type Conversation = { id: string; title: string; updatedAt: number; messages: Message[] }
type LanguageCode = 'en' | 'hi' | 'mr' | 'ur'

const STORAGE_KEY = 'pashumitra_chat_history_v1'

const UI_TEXT: Record<
  LanguageCode,
  {
    welcome: string
    subtitle: string
    online: string
    connected: string
    unavailable: string
    history: string
    newChat: string
    refreshChat: string
    emptyTitle: string
    emptyHint: string
    listening: string
    typing: string
    askPlaceholder: string
    send: string
    sending: string
    quickPrompts: string[]
  }
> = {
  en: {
    welcome:
      "Hello! I'm PashuMitra AI. Ask me about poultry farming, diseases, feed, vaccination, and farm management.",
    subtitle: 'Ask anything about poultry',
    online: 'Online',
    connected: 'Gemini connected',
    unavailable: 'Gemini unavailable',
    history: 'History',
    newChat: 'New Chat',
    refreshChat: 'Refresh Chat', 
    emptyTitle: 'Ask anything about your farm',
    emptyHint: 'Try a quick question below to start.',
    listening: 'Listening...',
    typing: 'PashuMitra Is Typing',
    askPlaceholder: 'Ask in simple words...',
    send: 'Send',
    sending: 'Sending...',
    quickPrompts: ['My hens are not eating', 'Farm is too hot', 'Disease symptoms in birds', 'Give egg sales graph near Pune'],
  },
  hi: {
    welcome:
      'नमस्ते! मैं पशुमित्र AI हूं। मुर्गी पालन, बीमारी, चारा, टीकाकरण और फार्म प्रबंधन के बारे में पूछें।',
    subtitle: 'पोल्ट्री के बारे में कुछ भी पूछें',
    online: 'ऑनलाइन',
    connected: 'Gemini जुड़ा है',
    unavailable: 'Gemini उपलब्ध नहीं',
    history: 'हिस्ट्री',
    newChat: 'नया चैट',
    refreshChat: 'चैट रीफ्रेश',
    emptyTitle: 'अपने फार्म के बारे में कुछ भी पूछें',
    emptyHint: 'शुरू करने के लिए नीचे से एक सवाल चुनें।',
    listening: 'सुन रहा है...',
    typing: 'AI लिख रहा है',
    askPlaceholder: 'सरल शब्दों में पूछें...',
    send: 'भेजें',
    sending: 'भेज रहा है...',
    quickPrompts: ['मेरी मुर्गियां खाना नहीं खा रहीं', 'फार्म में बहुत गर्मी है', 'बीमारी के लक्षण', 'पुणे के पास अंडे बिक्री का ग्राफ दें'],
  },
  mr: {
    welcome:
      'नमस्कार! मी पशुमित्र AI आहे. कुक्कुटपालन, रोग, खाद्य, लसीकरण आणि फार्म व्यवस्थापनाबद्दल विचारा.',
    subtitle: 'पोल्ट्रीबद्दल काहीही विचारा',
    online: 'ऑनलाइन',
    connected: 'Gemini जोडलेले आहे',
    unavailable: 'Gemini उपलब्ध नाही',
    history: 'इतिहास',
    newChat: 'नवीन चॅट',
    refreshChat: 'चॅट रीफ्रेश',
    emptyTitle: 'तुमच्या फार्मबद्दल काहीही विचारा',
    emptyHint: 'सुरुवात करण्यासाठी खालील झटपट प्रश्न वापरा.',
    listening: 'ऐकत आहे...',
    typing: 'AI उत्तर टाइप करत आहे',
    askPlaceholder: 'सोप्या शब्दांत विचारा...',
    send: 'पाठवा',
    sending: 'पाठवत आहे...',
    quickPrompts: ['माझ्या कोंबड्या खाणे खात नाहीत', 'फार्ममध्ये खूप उष्णता आहे', 'रोगाची लक्षणे', 'पुण्याजवळ अंडी विक्रीचा ग्राफ द्या'],
  },
  ur: {
    welcome:
      'السلام علیکم! میں پشومیترا AI ہوں۔ پولٹری فارمنگ، بیماری، فیڈ، ویکسینیشن اور فارم مینجمنٹ کے بارے میں پوچھیں۔',
    subtitle: 'پولٹری کے بارے میں کچھ بھی پوچھیں',
    online: 'آن لائن',
    connected: 'Gemini منسلک ہے',
    unavailable: 'Gemini دستیاب نہیں',
    history: 'ہسٹری',
    newChat: 'نیا چیٹ',
    refreshChat: 'چیٹ ریفریش',
    emptyTitle: 'اپنے فارم کے بارے میں کچھ بھی پوچھیں',
    emptyHint: 'شروع کرنے کے لیے نیچے سے فوری سوال منتخب کریں۔',
    listening: 'سن رہا ہے...',
    typing: 'AI ٹائپ کر رہا ہے',
    askPlaceholder: 'آسان الفاظ میں پوچھیں...',
    send: 'بھیجیں',
    sending: 'بھیج رہا ہے...',
    quickPrompts: ['میری مرغیاں کھانا نہیں کھا رہیں', 'فارم بہت گرم ہے', 'بیماری کی علامات', 'پونے کے قریب انڈوں کی فروخت کا گراف دیں'],
  },
}

const LANGUAGE_META: Record<LanguageCode, { label: string; speechLang: string; aiName: string }> = {
  en: { label: 'English', speechLang: 'en-IN', aiName: 'English' },
  hi: { label: 'Hindi', speechLang: 'hi-IN', aiName: 'Hindi' },
  mr: { label: 'Marathi', speechLang: 'mr-IN', aiName: 'Marathi' },
  ur: { label: 'Urdu', speechLang: 'ur-IN', aiName: 'Urdu' },
}

const MIC_TEXT: Record<LanguageCode, { start: string; stop: string; unsupported: string }> = {
  en: { start: 'Start Mic', stop: 'Stop Mic', unsupported: 'Voice input is not supported in this browser.' },
  hi: { start: 'Start Mic', stop: 'Stop Mic', unsupported: 'Voice input is not supported in this browser.' },
  mr: { start: 'Start Mic', stop: 'Stop Mic', unsupported: 'Voice input is not supported in this browser.' },
  ur: { start: 'Start Mic', stop: 'Stop Mic', unsupported: 'Voice input is not supported in this browser.' },
}

const ENGLISH_AUTO_CORRECT: Array<[RegExp, string]> = [
  [/\bhenns?\b/gi, 'hens'],
  [/\bhenss\b/gi, 'hens'],
  [/\beatng\b/gi, 'eating'],
  [/\btemprature\b/gi, 'temperature'],
  [/\bvaccinaton\b/gi, 'vaccination'],
  [/\bdesease\b/gi, 'disease'],
  [/\bventilaton\b/gi, 'ventilation'],
]

function buildInitialConversation(language: LanguageCode): Conversation {
  return {
    id: crypto.randomUUID(),
    title: UI_TEXT[language].newChat,
    updatedAt: Date.now(),
    messages: [{ role: 'assistant', text: UI_TEXT[language].welcome, chart: null, image: null }],
  }
}

export function Chatbot() {
  const { user } = useAuth()
  const [language, setLanguage] = useState<LanguageCode>('en')
  const [isListening, setIsListening] = useState(false)
  const recognitionRef = useRef<{
    start: () => void
    stop: () => void
    lang: string
    interimResults: boolean
    continuous: boolean
    onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
    onerror: ((event: { error?: string }) => void) | null
    onend: (() => void) | null
  } | null>(null)
  const userStorageKey = useMemo(
    () => `${STORAGE_KEY}_${user?.uid ?? 'guest'}`,
    [user?.uid],
  )
  const [conversations, setConversations] = useState<Conversation[]>([buildInitialConversation('en')])
  const [activeId, setActiveId] = useState<string>(() => buildInitialConversation('en').id)
  const [input, setInput] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [chatSource, setChatSource] = useState<'gemini' | 'error'>('error')
  const [resolvedModel, setResolvedModel] = useState<string | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? conversations[0],
    [conversations, activeId],
  )
  const messages = activeConversation?.messages ?? []
  const t = UI_TEXT[language]
  const micText = MIC_TEXT[language]
  const micSupported = useMemo(() => {
    const speechApi = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }
    return Boolean(speechApi.SpeechRecognition || speechApi.webkitSpeechRecognition)
  }, [])

  const autoCorrectText = (value: string) => {
    if (language !== 'en') return value
    return ENGLISH_AUTO_CORRECT.reduce((text, [pattern, replacement]) => text.replace(pattern, replacement), value)
  }

  const languageInstruction = useMemo(() => {
    const target = LANGUAGE_META[language].aiName
    return `Reply only in ${target}. Keep response short, practical, and farmer-friendly with bullet points when useful.`
  }, [language])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isSending])

  useEffect(() => {
    try {
      const raw = localStorage.getItem(userStorageKey)
      if (!raw) {
        const starter = buildInitialConversation(language)
        setConversations([starter])
        setActiveId(starter.id)
        return
      }
      const parsed = JSON.parse(raw) as Conversation[]
      if (parsed.length === 0) {
        const starter = buildInitialConversation(language)
        setConversations([starter])
        setActiveId(starter.id)
        return
      }
      setConversations(parsed)
      setActiveId(parsed[0].id)
    } catch {
      const starter = buildInitialConversation(language)
      setConversations([starter])
      setActiveId(starter.id)
    }
  }, [userStorageKey, language])

  useEffect(() => {
    localStorage.setItem(userStorageKey, JSON.stringify(conversations))
  }, [conversations, userStorageKey])

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop()
      }
    }
  }, [])

  const upsertConversation = (next: Conversation) => {
    setConversations((prev) =>
      [next, ...prev.filter((conv) => conv.id !== next.id)].sort((a, b) => b.updatedAt - a.updatedAt),
    )
  }

  const deriveTitle = (text: string) => {
    const trimmed = text.trim()
    if (!trimmed) return t.newChat
    return trimmed.length > 32 ? `${trimmed.slice(0, 32)}...` : trimmed
  }

  const send = async (forcedText?: string) => {
    const corrected = autoCorrectText(forcedText ?? input)
    const trimmed = corrected.trim()
    if (!trimmed || isSending || !activeConversation) return

    const nextMessages: Message[] = [...activeConversation.messages, { role: 'user', text: trimmed, chart: null, image: null }]
    const isDefaultTitle = Object.values(UI_TEXT).some((langText) => langText.newChat === activeConversation.title)
    const draft: Conversation = {
      ...activeConversation,
      title: isDefaultTitle ? deriveTitle(trimmed) : activeConversation.title,
      updatedAt: Date.now(),
      messages: nextMessages,
    }

    setInput('')
    setError(null)
    upsertConversation(draft)
    setIsSending(true)

    try {
      const payloadMessages = nextMessages.map((item, index) => {
        const isLastUser = index === nextMessages.length - 1 && item.role === 'user'
        if (!isLastUser) return item
        return {
          ...item,
          text: `${item.text}\n\n${languageInstruction}`,
        }
      })
      const result = await fetchGeminiChatReply(payloadMessages as ChatMessagePayload[])
      setChatSource('gemini')
      setResolvedModel(result.resolvedModel ?? null)
      setError(null)
      if (!result.reply.trim()) {
        throw new Error('Gemini returned an empty response. Please try again.')
      }
      const finalConversation: Conversation = {
        ...draft,
        updatedAt: Date.now(),
        messages: [...draft.messages, { role: 'assistant', text: result.reply, chart: result.chart ?? null, image: result.image ?? null }],
      }
      upsertConversation(finalConversation)
    } catch (err) {
      const text = err instanceof Error ? err.message : 'Failed to contact chat service.'
      setChatSource('error')
      setError(text)
    } finally {
      setIsSending(false)
    }
  }

  const sendQuickPrompt = async (prompt: string) => {
    if (isSending) return
    setInput(prompt)
    await send(prompt)
  }

  const toggleVoiceInput = () => {
    if (isSending) return
    const SpeechRecognitionImpl =
      (window as unknown as { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any }).SpeechRecognition ??
      (window as unknown as { webkitSpeechRecognition?: new () => any }).webkitSpeechRecognition

    if (!SpeechRecognitionImpl) {
      setError(micText.unsupported)
      return
    }

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop()
      setIsListening(false)
      return
    }

    const recognition = new SpeechRecognitionImpl()
    recognition.lang = LANGUAGE_META[language].speechLang
    recognition.interimResults = false
    recognition.continuous = false
    recognition.onresult = (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => {
      const transcript = event.results[0]?.[0]?.transcript ?? ''
      if (!transcript.trim()) return
      setInput((prev) => autoCorrectText(`${prev} ${transcript}`.trim()))
    }
    recognition.onerror = (event: { error?: string }) => {
      setError(event.error ? `Voice input error: ${event.error}` : 'Voice input failed. Please try again.')
      setIsListening(false)
    }
    recognition.onend = () => {
      setIsListening(false)
      recognitionRef.current = null
    }
    recognitionRef.current = recognition
    setError(null)
    setIsListening(true)
    recognition.start()
  }

  const newChat = () => {
    const conv = buildInitialConversation(language)
    setActiveId(conv.id)
    upsertConversation(conv)
    setSidebarOpen(false)
    setError(null)
    setInput('')
  }

  const clearActiveChat = () => {
    if (!activeConversation) return
    const cleared: Conversation = {
      ...activeConversation,
      title: t.newChat,
      updatedAt: Date.now(),
      messages: [{ role: 'assistant', text: t.welcome, chart: null, image: null }],
    }
    upsertConversation(cleared)
    setError(null)
    setInput('')
  }

  const deleteConversation = (id: string) => {
    setConversations((prev) => {
      const rest = prev.filter((item) => item.id !== id)
      if (rest.length === 0) {
        const starter = buildInitialConversation(language)
        setActiveId(starter.id)
        return [starter]
      }
      if (activeId === id) {
        setActiveId(rest[0].id)
      }
      return rest
    })
  }

  const hasUserMessages = messages.some((item) => item.role === 'user')

  useEffect(() => {
    if (!activeConversation) return
    if (activeConversation.messages.length !== 1) return
    if (activeConversation.messages[0].role !== 'assistant') return
    if (hasUserMessages) return

    const updated: Conversation = {
      ...activeConversation,
      title: t.newChat,
      updatedAt: activeConversation.updatedAt,
      messages: [{ role: 'assistant', text: t.welcome, chart: null, image: null }],
    }
    upsertConversation(updated)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language])

  const renderAssistantText = (text: string) => {
    const lines = text
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)

    if (lines.length === 0) {
      return <p className="text-sm leading-relaxed text-[#365314]">{text}</p>
    }

    return (
      <div className="space-y-2">
        {lines.map((line, idx) => {
          const isBullet = /^[-*]\s+/.test(line)
          const clean = line.replace(/^[-*]\s+/, '')
          return (
            <p key={`${idx}-${clean}`} className="text-sm leading-relaxed text-[#365314]">
              {isBullet ? <span className="mr-2 text-[#16A34A]">•</span> : null}
              {clean}
            </p>
          )
        })}
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 bg-[#F8F5F0] h-[calc(100vh-64px)]"
    >
      <div className="rounded-[20px] border border-[#DED6CC] bg-[#FFFDF9] shadow-[0_20px_45px_rgba(17,24,39,0.12)] overflow-hidden h-full flex flex-col">
        <div className="flex items-center justify-between border-b border-[#E8E1D8] px-3 sm:px-4 py-3 bg-gradient-to-r from-[#FFF6D6] to-[#FFFDF9]">
          <div>
            <h1 className="text-xl font-bold text-[#3F2A1D]">PashuMitra AI Assistant</h1>
            <p className="text-xs text-[#6B4D3A]">
              <span className="text-[#16A34A]">{t.online}</span> • {t.subtitle}
              {chatSource === 'gemini' ? ` • ${t.connected}` : ` • ${t.unavailable}`}
              {resolvedModel ? ` (${resolvedModel})` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-2 rounded-xl border border-[#D8CCBF] bg-white px-2 py-1.5">
              <span className="text-sm" aria-hidden="true">🌐</span>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                className="bg-transparent text-sm text-[#3F2A1D] focus:outline-none"
              >
                {(Object.keys(LANGUAGE_META) as LanguageCode[]).map((code) => (
                  <option key={code} value={code}>
                    {LANGUAGE_META[code].label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen((s) => !s)}
              className="lg:hidden rounded-xl border border-[#D8CCBF] px-3 py-1.5 text-sm text-[#3F2A1D] hover:bg-[#FFF6D6] transition-colors"
            >
              {t.history}
            </button>
            <button
              type="button"
              onClick={newChat}
              className="inline-flex items-center gap-2 rounded-xl bg-[#16A34A] px-3 py-1.5 text-sm font-semibold text-white hover:bg-[#15803D] transition-all hover:scale-[1.02]"
            >
              <span className="text-base leading-none">+</span>
              {t.newChat}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] flex-1 min-h-0">
          <aside className={`${sidebarOpen ? 'block' : 'hidden'} lg:block border-r border-[#E8E1D8] bg-[#FFFAEE] min-h-0`}>
            <div className="h-full overflow-y-auto p-3 space-y-2">
              {conversations.map((conv) => (
                <div
                  key={conv.id}
                  className={`group rounded-2xl border px-3 py-3 cursor-pointer transition-all ${
                    conv.id === activeId
                      ? 'border-[#16A34A]/40 bg-white shadow-sm'
                      : 'border-transparent bg-white/70 hover:bg-white hover:border-[#D9CFBF]'
                  }`}
                  onClick={() => {
                    setActiveId(conv.id)
                    setSidebarOpen(false)
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-[#3F2A1D] line-clamp-1">
                      <span className="mr-2">💬</span>
                      {conv.title}
                    </p>
                    <button
                      type="button"
                      className="text-xs text-[#B91C1C] opacity-70 hover:opacity-100"
                      onClick={(e) => {
                        e.stopPropagation()
                        deleteConversation(conv.id)
                      }}
                    >
                      Delete
                    </button>
                  </div>
                  <p className="mt-1 text-[11px] text-[#7C5A45]/70">
                    {new Date(conv.updatedAt).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          </aside>

          <div className="flex flex-col min-h-0">
            <div className="border-b border-[#E8E1D8] px-3 sm:px-4 py-2 flex items-center justify-between bg-white/80">
              <p className="text-sm font-semibold text-[#3F2A1D]">{activeConversation?.title ?? 'Chat'}</p>
              <button
                type="button"
                onClick={clearActiveChat}
                className="rounded-xl border border-[#D8CCBF] px-3 py-1 text-xs text-[#3F2A1D] hover:bg-[#FFF6D6] transition-colors"
              >
                {t.refreshChat}
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 space-y-4 bg-[#F8F5F0]">
              {!hasUserMessages && (
                <div className="rounded-2xl border border-dashed border-[#D8CCBF] bg-white/80 p-6 text-center">
                  <div className="text-5xl">🐔</div>
                  <p className="mt-3 text-base font-semibold text-[#3F2A1D]">{t.emptyTitle}</p>
                  <p className="mt-1 text-sm text-[#7C5A45]">{t.emptyHint}</p>
                </div>
              )}

              <AnimatePresence initial={false}>
                {messages.map((m, i) => (
                  <motion.div
                    key={`${m.role}-${i}-${m.text.slice(0, 24)}`}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22 }}
                    className={`flex items-end gap-2 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    {m.role === 'assistant' && (
                      <div className="h-8 w-8 rounded-full bg-[#FFF6D6] border border-[#E8E1D8] flex items-center justify-center text-sm">
                        🤖
                      </div>
                    )}
                    <div
                      className={`max-w-[88%] rounded-2xl px-4 py-3 shadow-sm ${
                        m.role === 'user'
                          ? 'bg-[#DCFCE7] text-[#14532D] border border-[#86EFAC] rounded-br-md'
                          : 'bg-[#FFFEFB] text-[#3F2A1D] border border-[#E8E1D8] rounded-bl-md'
                      }`}
                    >
                      {m.role === 'assistant' ? renderAssistantText(m.text) : <p className="text-sm whitespace-pre-wrap">{m.text}</p>}
                      {m.role === 'assistant' && m.chart && m.chart.labels.length === m.chart.values.length ? (
                        <div className="mt-3 rounded-xl border border-[#E8E1D8] bg-white p-3">
                          <p className="text-xs font-semibold text-[#3F2A1D] mb-2">{m.chart.title}</p>
                          <div className="h-48 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                              {m.chart.type === 'bar' ? (
                                <BarChart
                                  data={m.chart.labels.map((label, idx) => ({ label, value: m.chart?.values[idx] ?? 0 }))}
                                  margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                                >
                                  <CartesianGrid strokeDasharray="3 3" stroke="#e6ddd3" />
                                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                                  <YAxis tick={{ fontSize: 11 }} />
                                  <Tooltip />
                                  <Bar dataKey="value" fill="#16A34A" radius={[4, 4, 0, 0]} />
                                </BarChart>
                              ) : (
                                <LineChart
                                  data={m.chart.labels.map((label, idx) => ({ label, value: m.chart?.values[idx] ?? 0 }))}
                                  margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                                >
                                  <CartesianGrid strokeDasharray="3 3" stroke="#e6ddd3" />
                                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                                  <YAxis tick={{ fontSize: 11 }} />
                                  <Tooltip />
                                  <Line type="monotone" dataKey="value" stroke="#16A34A" strokeWidth={2.5} dot={{ r: 3 }} />
                                </LineChart>
                              )}
                            </ResponsiveContainer>
                          </div>
                          {m.chart.unit ? <p className="mt-1 text-[11px] text-[#7C5A45]">Unit: {m.chart.unit}</p> : null}
                          {m.chart.note ? <p className="mt-1 text-[11px] text-[#7C5A45]">{m.chart.note}</p> : null}
                        </div>
                      ) : null}
                      {m.role === 'assistant' && m.image?.url ? (
                        <div className="mt-3 rounded-xl border border-[#E8E1D8] bg-white p-3">
                          <img
                            src={m.image.url}
                            alt={m.image.title || 'Poultry reference'}
                            className="h-56 w-full rounded-lg object-cover"
                            loading="lazy"
                          />
                          {m.image.title ? <p className="mt-2 text-xs text-[#7C5A45]">{m.image.title}</p> : null}
                          {m.image.source ? <p className="text-[11px] text-[#7C5A45]/85">Source: {m.image.source}</p> : null}
                        </div>
                      ) : null}
                    </div>
                    {m.role === 'user' && (
                      <div className="h-8 w-8 rounded-full bg-[#DCFCE7] border border-[#86EFAC] flex items-center justify-center text-sm">
                        👨‍🌾
                      </div>
                    )}
                  </motion.div>
                ))}
              </AnimatePresence>

              {isSending && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-end gap-2 justify-start">
                  <div className="h-8 w-8 rounded-full bg-[#FFF6D6] border border-[#E8E1D8] flex items-center justify-center text-sm">
                    🤖
                  </div>
                  <div className="max-w-[85%] rounded-2xl px-4 py-3 bg-[#FFFEFB] border border-[#E8E1D8] rounded-bl-md shadow-sm">
                    <div className="flex items-center gap-2 text-[#365314]">
                      <span className="text-sm font-medium">{t.typing}</span>
                      <span className="inline-flex gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#65A30D] animate-bounce" />
                        <span className="h-1.5 w-1.5 rounded-full bg-[#65A30D] animate-bounce [animation-delay:120ms]" />
                        <span className="h-1.5 w-1.5 rounded-full bg-[#65A30D] animate-bounce [animation-delay:240ms]" />
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-40 rounded bg-[#F3F4F6] overflow-hidden">
                      <div className="h-full w-1/2 bg-gradient-to-r from-[#DCFCE7] via-[#16A34A]/35 to-[#DCFCE7] animate-[pulse_1.1s_ease-in-out_infinite]" />
                    </div>
                  </div>
                </motion.div>
              )}

              <div ref={bottomRef} />
            </div>

            {error && (
              <p className="px-4 py-2 text-xs text-red-700 bg-red-50 border-t border-red-200">{error}</p>
            )}
            <div className="border-t border-[#E8E1D8] bg-white p-3 sm:p-4">
              <div className="mb-3 flex sm:hidden items-center gap-2 rounded-xl border border-[#D8CCBF] bg-[#FFFEFB] px-3 py-2">
                <span className="text-sm" aria-hidden="true">??</span>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                  className="w-full bg-transparent text-sm text-[#3F2A1D] focus:outline-none"
                >
                  {(Object.keys(LANGUAGE_META) as LanguageCode[]).map((code) => (
                    <option key={code} value={code}>
                      {LANGUAGE_META[code].label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="mb-3 flex flex-wrap gap-2 max-h-20 sm:max-h-none overflow-y-auto pr-1">
                {t.quickPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendQuickPrompt(prompt)}
                    disabled={isSending}
                    className="rounded-full border border-[#E8E1D8] bg-[#FFFDF9] px-3 py-1.5 text-xs font-medium text-[#3F2A1D] hover:bg-[#FFF6D6] hover:border-[#FACC15] transition-all disabled:opacity-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                <button
                  type="button"
                  onClick={toggleVoiceInput}
                  className={`inline-flex h-12 w-full sm:w-12 items-center justify-center rounded-xl border p-0 leading-none text-[#3F2A1D] transition-colors ${
                    !micSupported
                      ? 'cursor-not-allowed border-[#E5DED5] bg-[#F7F4EF] text-[#A08A78]'
                      : isListening
                      ? 'border-[#16A34A] bg-[#DCFCE7]'
                      : 'border-[#D8CCBF] hover:bg-[#FFF6D6]'
                  }`}
                  title={isListening ? micText.stop : micText.start}
                  disabled={!micSupported || isSending}
                >
                  {isListening ? (
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="6" y="6" width="12" height="12" rx="2" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="9" y="3" width="6" height="11" rx="3" />
                      <path d="M5 10a7 7 0 0 0 14 0" />
                      <path d="M12 17v4" />
                    </svg>
                  )}
                </button>
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(autoCorrectText(e.target.value))}
                  onKeyDown={(e) => e.key === "Enter" && void send()}
                  placeholder={t.askPlaceholder}
                  spellCheck
                  className="flex-1 h-12 rounded-xl border-2 border-[#D8CCBF] bg-[#FFFEFB] px-4 py-3 text-[#3F2A1D] placeholder-[#9D826B] focus:border-[#16A34A] focus:ring-4 focus:ring-[#16A34A]/15 focus:outline-none transition-all"
                  disabled={isSending}
                />
                <button
                  type="button"
                  onClick={() => void send()}
                  className="h-12 px-5 w-full sm:w-auto bg-[#16A34A] text-white font-semibold rounded-xl hover:bg-[#15803D] transition-all hover:scale-[1.02] disabled:opacity-60"
                  disabled={isSending}
                >
                  {isSending ? t.sending : t.send}
                </button>
              </div>
              {!micSupported && (
                <p className="mt-2 text-xs text-[#92400E]">{micText.unsupported}</p>
              )}
              {isListening && (
                <p className="mt-2 text-xs text-[#166534]">{t.listening}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  )
}


