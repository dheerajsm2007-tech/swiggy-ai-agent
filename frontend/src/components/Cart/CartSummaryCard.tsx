import { AlertTriangle, ShoppingCart, Tag } from 'lucide-react'
import { useChat } from '../../hooks/useChat'
import { motion } from 'framer-motion'

interface Props {
  data: Record<string, unknown>
}

export function CartSummaryCard({ data }: Props) {
  const { send } = useChat()
  const cart = data.cart as Array<{ item_name: string; quantity: number; price: number }>
  const total = data.total as number
  const isEmpty = data.is_empty as boolean
  const minOrderWarning = data.min_order_warning as string | null | undefined
  const offers = data.offers as string[] | null | undefined
  const isFirstItem = data.is_first_item as boolean | undefined

  if (isEmpty || !cart?.length) {
    return (
      <div className="bg-surface-card border border-surface-border rounded-2xl p-4 w-full text-center">
        <ShoppingCart className="w-6 h-6 text-gray-600 mx-auto mb-2" />
        <p className="text-sm text-gray-400 font-medium">Your cart is empty</p>
        <p className="text-xs text-gray-600 mt-0.5">Search for restaurants to start ordering!</p>
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-surface-card border border-surface-border rounded-2xl p-4 w-full shadow-card"
    >
      {/* Header */}
      <div className="flex items-center gap-2 mb-3">
        <div className="w-6 h-6 rounded-lg bg-brand-gradient flex items-center justify-center shadow-brand">
          <ShoppingCart className="w-3 h-3 text-white" />
        </div>
        <span className="text-sm font-bold text-gray-100">Cart Summary</span>
        <span className="ml-auto text-xs text-brand-400 font-bold">
          {cart.reduce((s, i) => s + i.quantity, 0)} items
        </span>
      </div>

      {/* Offer banner */}
      {isFirstItem && offers && offers.length > 0 && (
        <div className="flex items-center gap-1.5 bg-green-500/10 border border-green-500/20 rounded-xl px-3 py-2 mb-3">
          <Tag className="w-3 h-3 text-green-400 flex-shrink-0" />
          <p className="text-xs text-green-400 font-semibold">{offers[0]}</p>
        </div>
      )}

      {/* Items */}
      <div className="space-y-1.5 mb-3">
        {cart.map((item, i) => (
          <div key={i} className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className="text-brand-400 font-bold w-5">{item.quantity}×</span>
              <span className="text-gray-300">{item.item_name}</span>
            </div>
            <span className="text-gray-400 font-medium">₹{(item.price * item.quantity).toFixed(0)}</span>
          </div>
        ))}
      </div>

      {/* Total */}
      <div className="border-t border-surface-border pt-2.5 flex items-center justify-between mb-3">
        <span className="text-sm font-bold text-gray-200">Total</span>
        <span className="text-sm font-bold text-gradient">₹{Number(total).toFixed(0)}</span>
      </div>

      {/* Min order warning */}
      {minOrderWarning && (
        <div className="flex items-start gap-1.5 bg-amber-900/25 border border-amber-500/25 rounded-xl px-3 py-2 mb-3">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-400 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-amber-300">{minOrderWarning}</p>
        </div>
      )}

      <button
        onClick={() => send('checkout')}
        className="btn-brand w-full py-2.5 rounded-xl text-sm font-bold"
      >
        Checkout →
      </button>
    </motion.div>
  )
}
