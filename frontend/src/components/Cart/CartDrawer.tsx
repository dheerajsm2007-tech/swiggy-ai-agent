import { AnimatePresence, motion } from 'framer-motion'
import { X, ShoppingCart, Trash2, Plus, Minus } from 'lucide-react'
import { useStore } from '../../store/useStore'
import { useChat } from '../../hooks/useChat'

export function CartDrawer() {
  const { isCartOpen, toggleCart, cart, clearCart } = useStore()
  const { send } = useChat()

  const cartItems = cart.cart
  const total = cart.total

  return (
    <AnimatePresence>
      {isCartOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={toggleCart}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
          />

          {/* Drawer */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            className="fixed right-0 top-0 h-full w-full max-w-sm bg-surface-card border-l border-surface-border z-50 flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-surface-border">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-brand-400" />
                <h2 className="text-base font-semibold text-gray-100">Your Cart</h2>
                {cartItems.length > 0 && (
                  <span className="bg-brand-500/20 text-brand-400 text-xs font-medium px-2 py-0.5 rounded-full">
                    {cartItems.length}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1">
                {cartItems.length > 0 && (
                  <button
                    onClick={clearCart}
                    className="p-1.5 text-gray-500 hover:text-red-400 transition-colors rounded-lg hover:bg-red-500/10"
                    title="Clear cart"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={toggleCart}
                  className="p-1.5 text-gray-500 hover:text-gray-200 transition-colors rounded-lg hover:bg-white/5"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-4">
              {cartItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full gap-4 text-center py-12">
                  <div className="w-16 h-16 rounded-full bg-surface border border-surface-border flex items-center justify-center text-3xl">
                    🛒
                  </div>
                  <div>
                    <p className="text-gray-400 font-medium">Your cart is empty</p>
                    <p className="text-sm text-gray-600 mt-1">
                      Start by searching for restaurants!
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      toggleCart()
                      send('Show me restaurants')
                    }}
                    className="px-4 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium transition-colors"
                  >
                    Find Restaurants
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {cart.restaurant_name && (
                    <p className="text-xs text-gray-500 mb-3">
                      From: <span className="text-gray-300 font-medium">{cart.restaurant_name}</span>
                    </p>
                  )}
                  {cartItems.map((item) => (
                    <motion.div
                      key={item.item_id}
                      layout
                      className="flex items-center justify-between gap-3 bg-surface border border-surface-border rounded-xl p-3"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-200 truncate">
                          {item.item_name}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          ₹{item.price} × {item.quantity}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="text-sm font-semibold text-brand-400">
                          ₹{(item.price * item.quantity).toFixed(0)}
                        </span>
                        <button
                          onClick={() => send(`Remove ${item.item_name} from cart`)}
                          className="p-1 text-gray-600 hover:text-red-400 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            {cartItems.length > 0 && (
              <div className="p-4 border-t border-surface-border bg-surface-card/50">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-gray-400">Subtotal</span>
                  <span className="text-lg font-bold text-gray-100">₹{Number(total).toFixed(0)}</span>
                </div>
                <button
                  onClick={() => {
                    toggleCart()
                    send('checkout')
                  }}
                  className="w-full py-3 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-semibold transition-colors active:scale-[0.98] shadow-lg"
                >
                  Place Order · ₹{Number(total).toFixed(0)}
                </button>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
