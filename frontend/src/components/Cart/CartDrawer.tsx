import { AnimatePresence, motion } from 'framer-motion'
import { X, ShoppingCart, Trash2, Plus, Minus, UtensilsCrossed } from 'lucide-react'
import { useStore } from '../../store/useStore'
import { useChat } from '../../hooks/useChat'

export function CartDrawer() {
  const { isCartOpen, toggleCart, cart, clearCart } = useStore()
  const { send } = useChat()

  const cartItems = cart.cart
  const total = cart.total
  const itemCount = cartItems.reduce((s, i) => s + i.quantity, 0)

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
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
          />

          {/* Drawer */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 320 }}
            className="fixed right-0 top-0 h-full w-full max-w-sm bg-surface-base border-l border-surface-border z-50 flex flex-col shadow-2xl"
          >
            {/* Top glow line */}
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-brand-500/50 to-transparent" />

            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-surface-border bg-surface-card/50 backdrop-blur-sm">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-brand-gradient flex items-center justify-center shadow-brand">
                  <ShoppingCart className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-gray-100">Your Cart</h2>
                  {cart.restaurant_name && (
                    <p className="text-[11px] text-gray-500">{cart.restaurant_name}</p>
                  )}
                </div>
                {itemCount > 0 && (
                  <span className="bg-brand-500/20 text-brand-400 text-xs font-bold px-2 py-0.5 rounded-full">
                    {itemCount} {itemCount === 1 ? 'item' : 'items'}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1">
                {cartItems.length > 0 && (
                  <button
                    onClick={clearCart}
                    className="p-1.5 text-gray-600 hover:text-red-400 transition-colors rounded-lg hover:bg-red-500/10"
                    title="Clear cart"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={toggleCart}
                  className="p-1.5 text-gray-500 hover:text-gray-200 transition-colors rounded-lg hover:bg-surface-hover"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-4">
              {cartItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full gap-5 text-center py-12">
                  <motion.div
                    animate={{ y: [0, -6, 0] }}
                    transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                    className="w-20 h-20 rounded-3xl bg-surface-card border border-surface-border flex items-center justify-center text-4xl shadow-card"
                  >
                    🛒
                  </motion.div>
                  <div>
                    <p className="text-sm font-bold text-gray-300">Cart is empty</p>
                    <p className="text-xs text-gray-600 mt-1">
                      Discover restaurants and add delicious items!
                    </p>
                  </div>
                  <button
                    onClick={() => { toggleCart(); send('Show me restaurants') }}
                    className="btn-brand px-5 py-2.5 rounded-xl text-sm"
                  >
                    Browse Restaurants
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {cartItems.map((item) => (
                    <motion.div
                      key={item.item_id}
                      layout
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="flex items-center gap-3 bg-surface-card border border-surface-border rounded-xl p-3 group"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-200 truncate">
                          {item.item_name}
                        </p>
                        <p className="text-xs text-gray-600 mt-0.5">
                          ₹{item.price} each
                        </p>
                      </div>

                      {/* Qty controls */}
                      <div className="flex items-center gap-1.5 bg-surface-elevated border border-surface-border rounded-lg overflow-hidden">
                        <button
                          onClick={() =>
                            item.quantity > 1
                              ? send(`update ${item.item_name} quantity to ${item.quantity - 1}`)
                              : send(`Remove ${item.item_name} from cart`)
                          }
                          className="p-1.5 text-gray-500 hover:text-brand-400 hover:bg-brand-500/10 transition-colors"
                        >
                          {item.quantity === 1 ? (
                            <Trash2 className="w-3 h-3" />
                          ) : (
                            <Minus className="w-3 h-3" />
                          )}
                        </button>
                        <span className="text-xs font-bold text-gray-200 min-w-[20px] text-center">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => send(`update ${item.item_name} quantity to ${item.quantity + 1}`)}
                          className="p-1.5 text-gray-500 hover:text-brand-400 hover:bg-brand-500/10 transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <span className="text-sm font-bold text-brand-400 min-w-[48px] text-right">
                        ₹{(item.price * item.quantity).toFixed(0)}
                      </span>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            {cartItems.length > 0 && (
              <div className="p-4 border-t border-surface-border bg-surface-card/60 backdrop-blur-sm">
                {/* Price breakdown */}
                <div className="space-y-1.5 mb-3">
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>Subtotal ({itemCount} items)</span>
                    <span className="text-gray-300">₹{Number(total).toFixed(0)}</span>
                  </div>
                  {cart.restaurant_name && (
                    <div className="flex justify-between text-xs text-gray-600">
                      <span className="flex items-center gap-1">
                        <UtensilsCrossed className="w-3 h-3" />
                        {cart.restaurant_name}
                      </span>
                    </div>
                  )}
                  <div className="h-px bg-surface-border my-1" />
                  <div className="flex justify-between text-sm font-bold">
                    <span className="text-gray-200">Total</span>
                    <span className="text-gradient text-base">₹{Number(total).toFixed(0)}</span>
                  </div>
                </div>

                <motion.button
                  whileTap={{ scale: 0.98 }}
                  onClick={() => { toggleCart(); send('checkout') }}
                  className="btn-brand w-full py-3 rounded-xl text-sm font-bold"
                >
                  Place Order · ₹{Number(total).toFixed(0)}
                </motion.button>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
