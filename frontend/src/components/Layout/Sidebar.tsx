import { motion, AnimatePresence } from 'framer-motion'
import { MessageSquare, ChevronRight } from 'lucide-react'
import { useStore } from '../../store/useStore'

export function Sidebar() {
  const { isSidebarOpen, sessions, newSession, selectSession, sessionId } = useStore()

  return (
    <AnimatePresence>
      {isSidebarOpen && (
        <motion.aside
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 260, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ duration: 0.22, ease: 'easeInOut' }}
          className="flex-shrink-0 overflow-hidden border-r border-surface-border bg-surface-card/60 flex flex-col"
        >
          <div className="p-4 border-b border-surface-border">
            <button
              onClick={newSession}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium transition-colors active:scale-95 shadow"
            >
              <span>+ New Chat</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-2">
            {sessions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-gray-600 gap-2">
                <MessageSquare className="w-8 h-8 opacity-30" />
                <p className="text-xs text-center">
                  Your conversations will appear here
                </p>
              </div>
            ) : (
              <div className="space-y-0.5">
                {sessions.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => selectSession(s.id)}
                    className={`w-full text-left px-3 py-2.5 rounded-xl group transition-colors ${
                      s.id === sessionId
                        ? 'bg-brand-500/15 border border-brand-500/20 text-brand-300'
                        : 'hover:bg-white/5 text-gray-400 hover:text-gray-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-medium truncate leading-snug">
                          {s.title}
                        </p>
                        <p className="text-[11px] text-gray-600 truncate mt-0.5 leading-snug">
                          {s.preview || `${s.messageCount} messages`}
                        </p>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 flex-shrink-0 mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                    <p className="text-[10px] text-gray-700 mt-1">
                      {new Date(s.timestamp).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="p-3 border-t border-surface-border">
            <p className="text-[10px] text-gray-700 text-center">
              Powered by Claude AI + LangGraph
            </p>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}
