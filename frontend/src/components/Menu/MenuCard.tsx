import { Plus, Minus, Flame } from 'lucide-react'
import type { MenuItem } from '../../types'
import { useStore } from '../../store/useStore'
import { useChat } from '../../hooks/useChat'

interface Props {
  item: MenuItem
}

export function MenuCard({ item }: Props) {
  const isLoading = useStore((s) => s.isLoading)
  const cart = useStore((s) => s.cart)
  const { send } = useChat()

  const cartItem = cart.cart.find((c) => c.item_name === item.name)
  const qty = cartItem?.quantity ?? 0

  return (
    <div className="flex items-center justify-between gap-3 bg-surface-card border border-surface-border rounded-xl p-3
                    hover:border-brand-500/25 transition-all duration-200 group">
      <div className="flex items-start gap-2.5 flex-1 min-w-0">
        {/* Veg / Non-veg */}
        <div className="flex-shrink-0 mt-0.5">
          <div className={`w-4 h-4 border-2 rounded-sm flex items-center justify-center ${
            item.is_veg ? 'border-green-500' : 'border-red-500'
          }`}>
            <div className={`w-1.5 h-1.5 rounded-full ${item.is_veg ? 'bg-green-500' : 'bg-red-500'}`} />
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h4 className="text-sm font-semibold text-gray-200 truncate group-hover:text-gray-100">
              {item.name}
            </h4>
            {item.is_bestseller && (
              <span className="flex items-center gap-0.5 text-[10px] bg-brand-500/20 text-brand-400 px-1.5 py-0.5 rounded-full font-bold flex-shrink-0">
                <Flame className="w-2.5 h-2.5" />
                Hit
              </span>
            )}
          </div>
          <p className="text-xs text-gray-600 mt-0.5 line-clamp-1">{item.description}</p>
        </div>
      </div>

      <div className="flex flex-col items-end gap-2 flex-shrink-0">
        <span className="text-sm font-bold text-gray-100">₹{item.price}</span>

        {qty > 0 ? (
          <div className="flex items-center gap-1.5 bg-surface-elevated border border-brand-500/40 rounded-lg overflow-hidden">
            <button
              onClick={() => send(`update ${item.name} quantity to ${qty - 1}`)}
              disabled={isLoading}
              className="p-1.5 text-brand-400 hover:bg-brand-500/20 transition-colors disabled:opacity-40"
            >
              <Minus className="w-3 h-3" />
            </button>
            <span className="text-xs font-bold text-brand-300 min-w-[16px] text-center">{qty}</span>
            <button
              onClick={() => send(`update ${item.name} quantity to ${qty + 1}`)}
              disabled={isLoading}
              className="p-1.5 text-brand-400 hover:bg-brand-500/20 transition-colors disabled:opacity-40"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
        ) : (
          <button
            onClick={() => send(`Add 1 ${item.name}`)}
            disabled={isLoading}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-brand-500/40 text-brand-400
                       hover:bg-brand-500/15 hover:border-brand-500 text-xs font-bold transition-all active:scale-95
                       disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Plus className="w-3 h-3" />
            Add
          </button>
        )}
      </div>
    </div>
  )
}
