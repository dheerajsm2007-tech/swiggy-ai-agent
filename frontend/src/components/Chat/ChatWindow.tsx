import { useEffect, useRef, useState, KeyboardEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { SendHorizontal, Mic } from 'lucide-react'
import { useStore } from '../../store/useStore'
import { useChat } from '../../hooks/useChat'
import { MessageBubble } from './MessageBubble'
import { TypingIndicator } from './TypingIndicator'
import { QuickPrompts } from './QuickPrompts'

function WelcomeHero() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="flex flex-col items-center justify-center flex-1 pb-4 px-4"
    >
      <motion.div
        animate={{ y: [0, -8, 0] }}
        transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
        className="text-6xl mb-5 drop-shadow-2xl"
      >
        🔥
      </motion.div>

      <h2 className="text-2xl font-bold text-center mb-2">
        <span className="text-gradient">Hey there!</span>
        <span className="text-gray-100"> What are you craving?</span>
      </h2>
      <p className="text-sm text-gray-500 text-center max-w-xs leading-relaxed">
        I can find restaurants, browse menus, manage your cart, and track orders — all through conversation.
      </p>

      <div className="flex items-center gap-2 mt-5 flex-wrap justify-center">
        {['🍕 Pizza', '🍔 Burgers', '🍛 Biryani', '🥟 Momos'].map((tag) => (
          <span key={tag} className="text-xs px-3 py-1 rounded-full glass-brand text-brand-300 font-medium">
            {tag}
          </span>
        ))}
      </div>
    </motion.div>
  )
}

export function ChatWindow() {
  const messages = useStore((s) => s.messages)
  const isLoading = useStore((s) => s.isLoading)
  const [input, setInput] = useState('')
  const [focused, setFocused] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const { send } = useChat()

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isLoading])

  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = Math.min(el.scrollHeight, 160) + 'px'
  }, [input])

  const handleSend = () => {
    const text = input.trim()
    if (!text || isLoading) return
    send(text)
    setInput('')
    if (textareaRef.current) textareaRef.current.style.height = 'auto'
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const isWelcome = messages.length <= 1

  return (
    <div className="flex flex-col h-full bg-surface">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto py-3">
        {isWelcome ? (
          <div className="flex flex-col h-full">
            <WelcomeHero />
          </div>
        ) : (
          <div className="space-y-0.5 pb-1">
            <AnimatePresence initial={false}>
              {messages.map((msg) =>
                msg.isLoading ? null : (
                  <MessageBubble key={msg.id} message={msg} />
                )
              )}
            </AnimatePresence>

            {isLoading && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <TypingIndicator />
              </motion.div>
            )}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick prompts (welcome state only) */}
      {isWelcome && (
        <QuickPrompts onSelect={(p) => send(p)} />
      )}

      {/* Input bar */}
      <div className="border-t border-surface-border bg-surface-card/60 backdrop-blur-xl p-3">
        <div
          className={`flex items-end gap-2 bg-surface-elevated border rounded-2xl px-4 py-2.5 transition-all duration-200 ${
            focused ? 'border-brand-500/50 shadow-input' : 'border-surface-border'
          }`}
        >
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder="Ask me anything about food... 🍽️"
            disabled={isLoading}
            rows={1}
            className="flex-1 bg-transparent text-gray-100 placeholder-gray-600 text-sm resize-none outline-none min-h-[20px] max-h-[160px] disabled:opacity-50 leading-relaxed"
          />

          <div className="flex items-center gap-1.5 flex-shrink-0 mb-0.5">
            <button
              className="p-1.5 text-gray-600 hover:text-gray-400 transition-colors rounded-lg hover:bg-surface-hover"
              title="Voice input (coming soon)"
              disabled
            >
              <Mic className="w-4 h-4" />
            </button>
            <motion.button
              whileTap={{ scale: 0.93 }}
              onClick={handleSend}
              disabled={!input.trim() || isLoading}
              className="p-2 rounded-xl btn-brand text-white disabled:opacity-35 disabled:cursor-not-allowed disabled:shadow-none disabled:hover:transform-none"
              title="Send (Enter)"
            >
              <SendHorizontal className="w-4 h-4" />
            </motion.button>
          </div>
        </div>

        <p className="text-[11px] text-gray-700 text-center mt-1.5">
          <kbd className="bg-surface-elevated px-1.5 py-0.5 rounded text-gray-500 font-mono text-[10px]">Enter</kbd>
          {' to send · '}
          <kbd className="bg-surface-elevated px-1.5 py-0.5 rounded text-gray-500 font-mono text-[10px]">Shift+Enter</kbd>
          {' for new line'}
        </p>
      </div>
    </div>
  )
}
