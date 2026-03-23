import { useState, useRef, useEffect } from 'react'
import { motion } from 'framer-motion'

type Message = { role: 'user' | 'bot'; text: string }

const placeholderReplies = [
  'Thank you for your message. As an AI assistant for PashuMitra, I can help with poultry care, disease prevention, and best practices. How can I assist you today?',
  'For common poultry diseases, ensure proper vaccination, biosecurity, and clean water. If you see symptoms, isolate affected birds and consult a vet.',
  'You can list your farm from the Farm Listing module. Dealers and buyers are available in the Dealer Listing section.',
  'We recommend checking the Disease Alerts section regularly and following the Training module for preventive care.',
]

function getBotReply(): string {
  return placeholderReplies[Math.floor(Math.random() * placeholderReplies.length)]
}

export function Chatbot() {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'bot', text: 'Hello! I\'m PashuMitra AI. Ask me about poultry farming, diseases, or using the platform. How can I help?' },
  ])
  const [input, setInput] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const send = () => {
    const trimmed = input.trim()
    if (!trimmed) return
    setInput('')
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }])
    setTimeout(() => {
      setMessages((prev) => [...prev, { role: 'bot', text: getBotReply() }])
    }, 600)
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12"
    >
      <h1 className="text-3xl font-bold text-pashu-brown">AI Chatbot</h1>
      <p className="mt-2 text-pashu-brown/75">Get instant answers on poultry care, diseases, and platform features. Placeholder responses for demo.</p>

      <div className="mt-8 rounded-2xl border-2 border-pashu-brown/10 bg-pashu-white shadow-pashu overflow-hidden flex flex-col h-[480px]">
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((m, i) => (
            <div
              key={i}
              className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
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
          <div ref={bottomRef} />
        </div>
        <div className="p-4 border-t border-pashu-brown/10 flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && send()}
            placeholder="Type your question..."
            className="flex-1 rounded-xl border-2 border-pashu-brown/20 px-4 py-3 text-pashu-brown placeholder-pashu-brown/50 focus:border-pashu-red focus:outline-none"
          />
          <button
            type="button"
            onClick={send}
            className="px-6 py-3 bg-pashu-red text-white font-semibold rounded-xl hover:bg-red-700 btn-glow transition-colors"
          >
            Send
          </button>
        </div>
      </div>
    </motion.div>
  )
}
