import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { fetchGeminiChatReply, type ChatMessagePayload } from '../services/chat'

type Message = { role: 'user' | 'assistant'; text: string }
type Conversation = { id: string; title: string; updatedAt: number; messages: Message[] }

const STORAGE_KEY = 'pashumitra_chat_history_v1'

const WELCOME_TEXT =
  "Hello! I'm PashuMitra AI. Ask me about poultry farming, diseases, feed, vaccination, and farm management."

function buildInitialConversation(): Conversation {
  return {
    id: crypto.randomUUID(),
    title: 'New Chat',
    updatedAt: Date.now(),
    messages: [{ role: 'assistant', text: WELCOME_TEXT }],
  }
}

export function Chatbot() {
  const [conversations, setConversations] = useState<Conversation[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return [buildInitialConversation()]
      const parsed = JSON.parse(raw) as Conversation[]
      return parsed.length > 0 ? parsed : [buildInitialConversation()]
    } catch {
      return [buildInitialConversation()]
    }
  })
  const [activeId, setActiveId] = useState<string>(() => conversations[0]?.id ?? buildInitialConversation().id)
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

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isSending])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations))
  }, [conversations])

  const upsertConversation = (next: Conversation) => {
    setConversations((prev) =>
      [next, ...prev.filter((conv) => conv.id !== next.id)].sort((a, b) => b.updatedAt - a.updatedAt),
    )
  }

  const deriveTitle = (text: string) => {
    const trimmed = text.trim()
    if (!trimmed) return 'New Chat'
    return trimmed.length > 32 ? `${trimmed.slice(0, 32)}...` : trimmed
  }

  const send = async () => {
    const trimmed = input.trim()
    if (!trimmed || isSending || !activeConversation) return

    const nextMessages: Message[] = [...activeConversation.messages, { role: 'user', text: trimmed }]
    const draft: Conversation = {
      ...activeConversation,
      title: activeConversation.title === 'New Chat' ? deriveTitle(trimmed) : activeConversation.title,
      updatedAt: Date.now(),
      messages: nextMessages,
    }

    setInput('')
    setError(null)
    upsertConversation(draft)
    setIsSending(true)

    try {
      const result = await fetchGeminiChatReply(nextMessages as ChatMessagePayload[])
      setChatSource('gemini')
      setResolvedModel(result.resolvedModel ?? null)
      setError(null)
      if (!result.reply.trim()) {
        throw new Error('Gemini returned an empty response. Please try again.')
      }
      const finalConversation: Conversation = {
        ...draft,
        updatedAt: Date.now(),
        messages: [...draft.messages, { role: 'assistant', text: result.reply }],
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

  const newChat = () => {
    const conv = buildInitialConversation()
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
      title: 'New Chat',
      updatedAt: Date.now(),
      messages: [{ role: 'assistant', text: WELCOME_TEXT }],
    }
    upsertConversation(cleared)
    setError(null)
    setInput('')
  }

  const deleteConversation = (id: string) => {
    setConversations((prev) => {
      const rest = prev.filter((item) => item.id !== id)
      if (rest.length === 0) {
        const starter = buildInitialConversation()
        setActiveId(starter.id)
        return [starter]
      }
      if (activeId === id) {
        setActiveId(rest[0].id)
      }
      return rest
    })
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8"
    >
      <div className="rounded-3xl border border-pashu-brown/10 bg-white shadow-pashu overflow-hidden">
        <div className="flex items-center justify-between border-b border-pashu-brown/10 px-4 py-3 bg-gradient-to-r from-pashu-yellow/25 to-white">
          <div>
            <h1 className="text-xl font-bold text-pashu-brown">PashuMitra AI Assistant</h1>
            <p className="text-xs text-pashu-brown/70">
              Smart poultry guidance with Gemini
              {chatSource === 'gemini' ? ' | Gemini Live' : ' | Gemini Error'}
              {resolvedModel ? ` (${resolvedModel})` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSidebarOpen((s) => !s)}
              className="lg:hidden rounded-lg border border-pashu-brown/20 px-3 py-1.5 text-sm text-pashu-brown"
            >
              History
            </button>
            <button
              type="button"
              onClick={newChat}
              className="rounded-lg bg-pashu-red px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-700"
            >
              New Chat
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] min-h-[620px]">
          <aside className={`${sidebarOpen ? 'block' : 'hidden'} lg:block border-r border-pashu-brown/10 bg-pashu-yellow/10`}>
            <div className="p-3 space-y-2">
              {conversations.map((conv) => (
                <div
                  key={conv.id}
                  className={`group rounded-xl border px-3 py-2 cursor-pointer ${
                    conv.id === activeId
                      ? 'border-pashu-red/40 bg-white'
                      : 'border-transparent bg-white/60 hover:bg-white hover:border-pashu-brown/20'
                  }`}
                  onClick={() => {
                    setActiveId(conv.id)
                    setSidebarOpen(false)
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-pashu-brown line-clamp-1">{conv.title}</p>
                    <button
                      type="button"
                      className="text-xs text-red-700 opacity-70 hover:opacity-100"
                      onClick={(e) => {
                        e.stopPropagation()
                        deleteConversation(conv.id)
                      }}
                    >
                      Delete
                    </button>
                  </div>
                  <p className="mt-1 text-[11px] text-pashu-brown/60">
                    {new Date(conv.updatedAt).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          </aside>

          <div className="flex flex-col">
            <div className="border-b border-pashu-brown/10 px-4 py-2 flex items-center justify-between">
              <p className="text-sm font-semibold text-pashu-brown">{activeConversation?.title ?? 'Chat'}</p>
              <button
                type="button"
                onClick={clearActiveChat}
                className="rounded-lg border border-pashu-brown/20 px-3 py-1 text-xs text-pashu-brown hover:bg-pashu-yellow/20"
              >
                Refresh Chat
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#fcfcfb]">
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                      m.role === 'user'
                        ? 'bg-pashu-red text-white rounded-br-md'
                        : 'bg-pashu-yellow text-pashu-brown border border-pashu-brown/10 rounded-bl-md'
                    }`}
                  >
                    <p className="text-sm whitespace-pre-wrap">{m.text}</p>
                  </div>
                </div>
              ))}

              {isSending && (
                <div className="flex justify-start">
                  <div className="max-w-[85%] rounded-2xl px-4 py-3 bg-pashu-yellow text-pashu-brown border border-pashu-brown/10 rounded-bl-md">
                    <p className="text-sm">Thinking...</p>
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            {error && (
              <p className="px-4 py-2 text-xs text-red-700 bg-red-50 border-t border-red-200">{error}</p>
            )}

            <div className="p-4 border-t border-pashu-brown/10 flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && void send()}
                placeholder="Ask in simple words. Example: My birds are not eating. What should I do?"
                className="flex-1 rounded-xl border-2 border-pashu-brown/20 px-4 py-3 text-pashu-brown placeholder-pashu-brown/50 focus:border-pashu-red focus:outline-none"
                disabled={isSending}
              />
              <button
                type="button"
                onClick={() => void send()}
                className="px-6 py-3 bg-pashu-red text-white font-semibold rounded-xl hover:bg-red-700 btn-glow transition-colors disabled:opacity-60"
                disabled={isSending}
              >
                {isSending ? 'Sending...' : 'Send'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  )
}
