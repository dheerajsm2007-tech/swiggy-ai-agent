import { ShoppingCart, Moon, Sun, Menu, Plus, Zap } from 'lucide-react'
import { useStore } from '../../store/useStore'
import { motion, AnimatePresence } from 'framer-motion'

export function Header() {
  const { theme, toggleTheme, toggleCart, toggleSidebar, newSession, cart } = useStore()
  const cartCount = cart.cart.reduce((sum, i) => sum + i.quantity, 0)

  return (
    <header className="flex items-center justify-between px-4 py-2.5 border-b border-surface-border bg-surface-card/70 backdrop-blur-xl z-10 flex-shrink-0 relative">
      {/* Subtle top glow line */}
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-brand-500/40 to-transparent" />

      {/* Left */}
      <div className="flex items-center gap-3">
        <button
          onClick={toggleSidebar}
          className="p-2 rounded-xl hover:bg-surface-hover text-gray-500 hover:text-gray-200 transition-all"
          title="Toggle sidebar"
        >
          <Menu className="w-4.5 h-4.5" />
        </button>

        <div className="flex items-center gap-2.5">
          {/* Logo */}
          <div className="relative w-8 h-8 rounded-xl bg-brand-gradient flex items-center justify-center shadow-brand flex-shrink-0">
            <span className="text-base">🔥</span>
            {/* Live pulse */}
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-surface-card">
              <span className="absolute inset-0 rounded-full bg-green-400 animate-pulse-ring opacity-70" />
            </span>
          </div>

          <div>
            <h1 className="text-sm font-bold leading-none">
              <span className="text-gradient">Swiggy</span>
              <span className="text-gray-200"> AI</span>
            </h1>
            <p className="text-[10px] text-gray-600 leading-none mt-0.5 flex items-center gap-1">
              <Zap className="w-2.5 h-2.5 text-brand-500" />
              Powered by Groq
            </p>
          </div>
        </div>
      </div>

      {/* Right */}
      <div className="flex items-center gap-1">
        <button
          onClick={newSession}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl glass-brand text-brand-400 hover:text-brand-300 text-xs font-medium transition-all hover:bg-brand-500/15"
          title="New chat"
        >
          <Plus className="w-3.5 h-3.5" />
          New Chat
        </button>

        <button
          onClick={toggleTheme}
          className="relative p-2 rounded-xl hover:bg-surface-hover transition-all overflow-hidden"
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          <AnimatePresence mode="wait" initial={false}>
            {theme === 'dark' ? (
              <motion.span
                key="sun"
                initial={{ rotate: -90, opacity: 0, scale: 0.6 }}
                animate={{ rotate: 0, opacity: 1, scale: 1 }}
                exit={{ rotate: 90, opacity: 0, scale: 0.6 }}
                transition={{ duration: 0.2 }}
                className="block"
              >
                <Sun className="w-4 h-4 text-yellow-400" />
              </motion.span>
            ) : (
              <motion.span
                key="moon"
                initial={{ rotate: 90, opacity: 0, scale: 0.6 }}
                animate={{ rotate: 0, opacity: 1, scale: 1 }}
                exit={{ rotate: -90, opacity: 0, scale: 0.6 }}
                transition={{ duration: 0.2 }}
                className="block"
              >
                <Moon className="w-4 h-4 text-indigo-500" />
              </motion.span>
            )}
          </AnimatePresence>
        </button>

        <button
          onClick={toggleCart}
          className="relative p-2 rounded-xl hover:bg-surface-hover text-gray-400 hover:text-brand-400 transition-all"
          title="View cart"
        >
          <ShoppingCart className="w-5 h-5" />
          <AnimatePresence>
            {cartCount > 0 && (
              <motion.span
                key="badge"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                className="absolute -top-1 -right-1 min-w-[18px] h-[18px] bg-brand-gradient text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1 shadow-brand"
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
