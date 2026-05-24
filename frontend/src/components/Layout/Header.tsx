import { ShoppingCart, Moon, Sun, Menu, Plus } from 'lucide-react'
import { useStore } from '../../store/useStore'
import { motion, AnimatePresence } from 'framer-motion'

export function Header() {
  const { theme, toggleTheme, toggleCart, toggleSidebar, newSession, cart } = useStore()
  const cartCount = cart.cart.reduce((sum, i) => sum + i.quantity, 0)

  return (
    <header className="flex items-center justify-between px-4 py-3 border-b border-surface-border bg-surface-card/80 backdrop-blur-sm z-10 flex-shrink-0">
      {/* Left */}
      <div className="flex items-center gap-3">
        <button
          onClick={toggleSidebar}
          className="p-2 rounded-lg hover:bg-white/5 text-gray-400 hover:text-gray-100 transition-colors"
          title="Toggle sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-brand-500 to-brand-600 flex items-center justify-center shadow">
            <span className="text-white text-xs font-bold">S</span>
          </div>
          <div>
            <h1 className="text-sm font-semibold text-gray-100 leading-none">Swiggy AI</h1>
            <p className="text-xs text-gray-500 leading-none mt-0.5">Food ordering assistant</p>
          </div>
        </div>
      </div>

      {/* Right */}
      <div className="flex items-center gap-1">
        <button
          onClick={newSession}
          className="p-2 rounded-lg hover:bg-white/5 text-gray-400 hover:text-brand-400 transition-colors"
          title="New chat"
        >
          <Plus className="w-5 h-5" />
        </button>

        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg hover:bg-white/5 text-gray-400 hover:text-gray-100 transition-colors"
          title="Toggle theme"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4" />
          ) : (
            <Moon className="w-4 h-4" />
          )}
        </button>

        <button
          onClick={toggleCart}
          className="relative p-2 rounded-lg hover:bg-white/5 text-gray-400 hover:text-brand-400 transition-colors"
          title="View cart"
        >
          <ShoppingCart className="w-5 h-5" />
          <AnimatePresence>
            {cartCount > 0 && (
              <motion.span
                key="badge"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
                className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-brand-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center"
              >
                {cartCount > 9 ? '9+' : cartCount}
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </div>
    </header>
  )
}
