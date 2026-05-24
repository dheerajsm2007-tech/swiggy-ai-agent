import { motion } from 'framer-motion'
import { AlertCircle, ChevronDown, ChevronUp } from 'lucide-react'
import { useState } from 'react'
import type { Message, MenuItem, Restaurant } from '../../types'
import { RestaurantCard } from '../Restaurant/RestaurantCard'
import { MenuCard } from '../Menu/MenuCard'
import { CartSummaryCard } from '../Cart/CartSummaryCard'
import { OrderTrackerCard } from '../Cart/OrderTrackerCard'

interface Props {
  message: Message
}

function parseMarkdown(text: string): string {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`(.*?)`/g, '<code class="bg-white/10 px-1 rounded text-brand-300 text-sm">$1</code>')
    .replace(/\n/g, '<br />')
    .replace(/•/g, '•')
}

export function MessageBubble({ message }: Props) {
  const isUser = message.role === 'user'
  const [showRaw, setShowRaw] = useState(false)

  const timestamp = new Date(message.timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className={`flex items-end gap-2 px-4 py-1 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
    >
      {/* Avatar */}
      {!isUser && (
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-brand-500 to-brand-600 flex items-center justify-center flex-shrink-0 text-white text-xs font-bold shadow mb-1">
          AI
        </div>
      )}

      <div className={`flex flex-col gap-1 max-w-[80%] ${isUser ? 'items-end' : 'items-start'}`}>
        {/* Main bubble */}
        <div
          className={`relative rounded-2xl px-4 py-3 shadow-md text-sm leading-relaxed ${
            isUser
              ? 'bg-gradient-to-br from-brand-500 to-brand-600 text-white rounded-br-sm'
              : message.type === 'error'
              ? 'bg-red-900/40 border border-red-500/30 text-red-200 rounded-bl-sm'
              : 'bg-surface-card border border-surface-border text-gray-100 rounded-bl-sm'
          }`}
        >
          {message.type === 'error' && (
            <AlertCircle className="inline w-4 h-4 mr-1.5 text-red-400" />
          )}
          <span
            dangerouslySetInnerHTML={{ __html: parseMarkdown(message.content) }}
          />
        </div>

        {/* Structured data cards */}
        {!isUser && message.data && message.type === 'restaurants' && (
          <RestaurantCardsBlock data={message.data} />
        )}
        {!isUser && message.data && message.type === 'menu' && (
          <MenuCardsBlock data={message.data} />
        )}
        {!isUser && message.data && message.type === 'cart' && (
          <CartSummaryCard data={message.data} />
        )}
        {!isUser && message.data && message.type === 'order_status' && (
          <OrderTrackerCard data={message.data} />
        )}

        {/* Debug raw data toggle */}
        {!isUser && message.data && (
          <button
            onClick={() => setShowRaw((v) => !v)}
            className="flex items-center gap-1 text-xs text-gray-600 hover:text-gray-400 transition-colors mt-0.5"
          >
            {showRaw ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            {showRaw ? 'Hide' : 'Raw data'}
          </button>
        )}
        {showRaw && message.data && (
          <pre className="text-xs bg-black/40 border border-white/10 rounded-lg p-2 overflow-auto max-h-48 text-gray-400 mt-1">
            {JSON.stringify(message.data, null, 2)}
          </pre>
        )}

        {/* Timestamp */}
        <span className="text-xs text-gray-600 px-1">{timestamp}</span>
      </div>
    </motion.div>
  )
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function RestaurantCardsBlock({ data }: { data: Record<string, unknown> }) {
  const restaurants = (data.restaurants as Restaurant[]) ?? []
  if (!restaurants.length) return null
  return (
    <div className="grid gap-2 w-full mt-1">
      {restaurants.map((r, i) => (
        <RestaurantCard key={i} restaurant={r} />
      ))}
    </div>
  )
}

function MenuCardsBlock({ data }: { data: Record<string, unknown> }) {
  const categories = data.categories as Record<string, MenuItem[]> | undefined
  if (!categories) return null
  return (
    <div className="flex flex-col gap-3 w-full mt-1">
      {Object.entries(categories).map(([cat, items]) => (
        <div key={cat}>
          <p className="text-xs font-semibold text-brand-400 uppercase tracking-wider mb-1.5 px-0.5">
            {cat}
          </p>
          <div className="grid gap-1.5">
            {items.map((item, i) => (
              <MenuCard key={i} item={item} />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
