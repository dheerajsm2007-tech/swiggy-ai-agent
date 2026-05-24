import { useEffect, useRef, useState, KeyboardEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { SendHorizontal, Paperclip } from 'lucide-react'
import { useStore } from '../../store/useStore'
import { useChat } from '../../hooks/useChat'
import { MessageBubble } from './MessageBubble'
import { TypingIndicator } from './TypingIndicator'
import { QuickPrompts } from './QuickPrompts'

export function ChatWindow() {
  const messages = useStore((s) => s.messages)
  const isLoading = useStore((s) => s.isLoading)
  const [input, setInput] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const { send } = useChat()

  // Auto-scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isLoading])

  // Auto-resize textarea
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
    textareaRef.current && (textareaRef.current.style.height = 'auto')
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const showQuickPrompts = messages.length <= 1

  return (
    <div className="flex flex-col h-full bg-surface">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto py-4 space-y-0.5">
        <AnimatePresence initial={false}>
          {messages.map((msg) =>
            msg.isLoading ? null : (
              <MessageBubble key={msg.id} message={msg} />
            )
          )}
        </AnimatePresence>

        {isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <TypingIndicator />
          </motion.div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick prompts (shown only on fresh chat) */}
      {showQuickPrompts && (
        <QuickPrompts onSelect={(p) => { send(p) }} />
      )}

      {/* Input bar */}
      <div className="border-t border-surface-border bg-surface-card/50 backdrop-blur-sm p-3">
        <div className="flex items-end gap-2 bg-surface-card border border-surface-border rounded-2xl px-4 py-2.5 shadow-lg focus-within:border-brand-500/50 transition-colors">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask me anything about food... 🍽️"
            disabled={isLoading}
            rows={1}
            className="flex-1 bg-transparent text-gray-100 placeholder-gray-500 text-sm resize-none outline-none min-h-[20px] max-h-[160px] disabled:opacity-50 leading-relaxed"
          />

          <div className="flex items-center gap-1 flex-shrink-0 mb-0.5">
            <button
              className="p-1.5 text-gray-500 hover:text-gray-300 transition-colors rounded-lg hover:bg-white/5"
              title="Attach file (coming soon)"
              disabled
            >
              <Paperclip className="w-4 h-4" />
            </button>
            <button
              onClick={handleSend}
              disabled={!input.trim() || isLoading}
              className="p-2 rounded-xl bg-brand-500 text-white disabled:opacity-40 disabled:cursor-not-allowed hover:bg-brand-600 active:scale-95 transition-all duration-150 shadow-md"
              title="Send (Enter)"
            >
              <SendHorizontal className="w-4 h-4" />
            </button>
          </div>
        </div>
        <p className="text-xs text-gray-600 text-center mt-1.5">
          Press <kbd className="bg-white/10 px-1 py-0.5 rounded text-gray-400">Enter</kbd> to send ·{' '}
          <kbd className="bg-white/10 px-1 py-0.5 rounded text-gray-400">Shift+Enter</kbd> for new line
        </p>
      </div>
    </div>
  )
}
