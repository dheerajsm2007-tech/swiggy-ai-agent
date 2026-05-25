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
    .replace(/`(.*?)`/g, '<code class="bg-white/10 px-1.5 py-0.5 rounded-md text-brand-300 text-xs font-mono">$1</code>')
    .replace(/\n/g, '<br />')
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
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      className={`flex items-end gap-2.5 px-4 py-1 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
    >
      {/* Avatar */}
      {!isUser && (
        <div className="w-7 h-7 rounded-full bg-brand-gradient flex items-center justify-center flex-shrink-0 text-base shadow-brand mb-1">
          🔥
        </div>
      )}

      <div className={`flex flex-col gap-1.5 max-w-[82%] ${isUser ? 'items-end' : 'items-start'}`}>
        {/* Bubble */}
        <div
          className={`relative rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-card ${
            isUser
              ? 'bg-brand-gradient text-white rounded-br-sm'
              : message.type === 'error'
              ? 'bg-red-950/60 border border-red-500/30 text-red-200 rounded-bl-sm'
              : 'bg-surface-card border border-surface-border text-gray-100 rounded-bl-sm'
          }`}
          style={isUser ? { boxShadow: '0 4px 18px rgba(255,107,53,0.3)' } : {}}
        >
          {message.type === 'error' && (
            <AlertCircle className="inline w-4 h-4 mr-1.5 text-red-400 -mt-0.5" />
          )}
          <span
            dangerouslySetInnerHTML={{ __html: parseMarkdown(message.content) }}
          />
        </div>

        {/* Structured cards */}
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

        {/* Raw data toggle (dev) */}
        {!isUser && message.data && (
          <button
            onClick={() => setShowRaw((v) => !v)}
            className="flex items-center gap-1 text-[11px] text-gray-700 hover:text-gray-500 transition-colors mt-0.5"
          >
            {showRaw ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            {showRaw ? 'Hide raw' : 'Raw data'}
          </button>
        )}
        {showRaw && message.data && (
          <pre className="text-xs bg-black/50 border border-white/10 rounded-xl p-3 overflow-auto max-h-48 text-gray-500 font-mono mt-0.5 w-full">
            {JSON.stringify(message.data, null, 2)}
          </pre>
        )}

        <span className="text-[11px] text-gray-700 px-1">{timestamp}</span>
      </div>
    </motion.div>
  )
}

function RestaurantCardsBlock({ data }: { data: Record<string, unknown> }) {
  const restaurants = (data.restaurants as Restaurant[]) ?? []
  const note = data.note as string | undefined
  if (!restaurants.length) return null
  return (
    <div className="w-full mt-1">
      {note && (
        <p className="text-xs text-gray-600 mb-2 px-0.5 italic">{note}</p>
      )}
      <div className="grid gap-2">
        {restaurants.map((r, i) => (
          <RestaurantCard key={i} restaurant={r} />
        ))}
      </div>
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
          <p className="text-[11px] font-bold text-brand-400/80 uppercase tracking-widest mb-2 px-0.5">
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
