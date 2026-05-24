import { Plus, Flame } from 'lucide-react'
import type { MenuItem } from '../../types'
import { useStore } from '../../store/useStore'
import { useChat } from '../../hooks/useChat'

interface Props {
  item: MenuItem
}

export function MenuCard({ item }: Props) {
  const isLoading = useStore((s) => s.isLoading)
  const { send } = useChat()

  const handleAdd = () => {
    send(`Add 1 ${item.name}`)
  }

  return (
    <div className="flex items-center justify-between gap-3 bg-surface-card border border-surface-border rounded-xl p-3 hover:border-brand-500/20 transition-colors group">
      <div className="flex items-start gap-2 flex-1 min-w-0">
        {/* Veg / Non-veg indicator */}
        <div className="flex-shrink-0 mt-0.5">
          {item.is_veg ? (
            <div className="w-4 h-4 border-2 border-green-500 rounded-sm flex items-center justify-center">
              <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
            </div>
          ) : (
            <div className="w-4 h-4 border-2 border-red-500 rounded-sm flex items-center justify-center">
              <div className="w-1.5 h-1.5 rounded-full bg-red-500" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h4 className="text-sm font-medium text-gray-200 truncate">
              {item.name}
            </h4>
            {item.is_bestseller && (
              <span className="flex items-center gap-0.5 text-[10px] bg-brand-500/20 text-brand-400 px-1.5 py-0.5 rounded-full font-medium flex-shrink-0">
                <Flame className="w-2.5 h-2.5" />
                Bestseller
              </span>
            )}
          </div>
          <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{item.description}</p>
        </div>
      </div>

      <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
        <span className="text-sm font-semibold text-gray-100">₹{item.price}</span>
        <button
          onClick={handleAdd}
          disabled={isLoading}
          className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-brand-500/40 text-brand-400 hover:bg-brand-500/15 hover:border-brand-500 text-xs font-medium transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Plus className="w-3 h-3" />
          Add
        </button>
      </div>
    </div>
  )
}
