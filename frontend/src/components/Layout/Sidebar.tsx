import { motion, AnimatePresence } from 'framer-motion'
import { MessageSquare, Clock, Sparkles } from 'lucide-react'
import { useStore } from '../../store/useStore'

function formatRelativeTime(date: Date): string {
  const now = new Date()
  const diff = Math.floor((now.getTime() - new Date(date).getTime()) / 1000)
  if (diff < 60)  return 'Just now'
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function Sidebar() {
  const { isSidebarOpen, sessions, newSession, selectSession, sessionId } = useStore()

  return (
    <AnimatePresence>
      {isSidebarOpen && (
        <motion.aside
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 268, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ duration: 0.24, ease: [0.32, 0.72, 0, 1] }}
          className="flex-shrink-0 overflow-hidden border-r border-surface-border bg-surface-card/50 backdrop-blur-xl flex flex-col"
        >
          {/* Header */}
          <div className="p-3 border-b border-surface-border">
            <button
              onClick={newSession}
              className="btn-brand w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm"
            >
              <Sparkles className="w-4 h-4" />
              Start New Chat
            </button>
          </div>

          {/* Session list */}
          <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
            {sessions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-14 gap-3">
                <div className="w-12 h-12 rounded-2xl bg-surface-elevated border border-surface-border flex items-center justify-center">
                  <MessageSquare className="w-5 h-5 text-gray-600" />
                </div>
                <div className="text-center">
                  <p className="text-xs font-medium text-gray-500">No chats yet</p>
                  <p className="text-[11px] text-gray-700 mt-0.5">
                    Start a new conversation
                  </p>
                </div>
              </div>
            ) : (
              sessions.map((s, idx) => (
                <motion.button
                  key={s.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.03 }}
                  onClick={() => selectSession(s.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl transition-all duration-150 group ${
                    s.id === sessionId
                      ? 'bg-brand-500/12 border border-brand-500/25 text-brand-300'
                      : 'hover:bg-surface-hover text-gray-400 hover:text-gray-200 border border-transparent'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <div className={`w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 ${
                      s.id === sessionId ? 'bg-brand-500/25' : 'bg-surface-elevated'
                    }`}>
                      <MessageSquare className={`w-3 h-3 ${s.id === sessionId ? 'text-brand-400' : 'text-gray-600'}`} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold truncate leading-snug">
                        {s.title}
                      </p>
                      <p className="text-[11px] text-gray-600 truncate mt-0.5 leading-snug">
                        {s.preview || `${s.messageCount} messages`}
                      </p>
                      <p className="text-[10px] text-gray-700 mt-1 flex items-center gap-1">
                        <Clock className="w-2.5 h-2.5" />
                        {formatRelativeTime(s.timestamp)}
                      </p>
                    </div>
                  </div>
                </motion.button>
              ))
            )}
          </div>

          {/* Footer */}
          <div className="p-3 border-t border-surface-border">
            <div className="flex items-center justify-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
              <p className="text-[10px] text-gray-600">
                Groq LLM · LangGraph · FastAPI
              </p>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}
