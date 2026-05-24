import { ShoppingCart, Trash2 } from 'lucide-react'
import { useChat } from '../../hooks/useChat'

interface Props {
  data: Record<string, unknown>
}

export function CartSummaryCard({ data }: Props) {
  const { send } = useChat()
  const cart = data.cart as Array<{
    item_name: string
    quantity: number
    price: number
  }>
  const total = data.total as number
  const isEmpty = data.is_empty as boolean

  if (isEmpty || !cart?.length) {
    return (
      <div className="bg-surface-card border border-surface-border rounded-xl p-4 w-full text-center">
        <ShoppingCart className="w-6 h-6 text-gray-500 mx-auto mb-2" />
        <p className="text-sm text-gray-400">Your cart is empty</p>
        <p className="text-xs text-gray-600 mt-0.5">
          Search for restaurants to start ordering!
        </p>
      </div>
    )
  }

  return (
    <div className="bg-surface-card border border-surface-border rounded-xl p-3 w-full">
      <div className="flex items-center gap-2 mb-2.5">
        <ShoppingCart className="w-4 h-4 text-brand-400" />
        <span className="text-sm font-semibold text-gray-200">Your Cart</span>
      </div>

      <div className="space-y-1.5 mb-3">
        {cart.map((item, i) => (
          <div key={i} className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className="text-brand-400 font-medium">{item.quantity}×</span>
              <span className="text-gray-300">{item.item_name}</span>
            </div>
            <span className="text-gray-400">₹{(item.price * item.quantity).toFixed(0)}</span>
          </div>
        ))}
      </div>

      <div className="border-t border-surface-border pt-2 flex items-center justify-between">
        <span className="text-sm font-semibold text-gray-200">Total</span>
        <span className="text-sm font-bold text-brand-400">₹{Number(total).toFixed(0)}</span>
      </div>

      <button
        onClick={() => send('checkout')}
        className="mt-2.5 w-full py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium transition-colors active:scale-[0.98]"
      >
        Checkout →
      </button>
    </div>
  )
}
