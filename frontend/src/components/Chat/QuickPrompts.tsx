import { motion } from 'framer-motion'

const CATEGORIES = [
  { emoji: '🍕', label: 'Pizza',    sub: 'Dominos · Pizza Hut', prompt: 'Find pizza restaurants' },
  { emoji: '🍔', label: 'Burgers',  sub: 'McDonald\'s · Burger King', prompt: 'Show me burger restaurants' },
  { emoji: '🍛', label: 'Biryani',  sub: 'Biryani Blues', prompt: 'Find biryani restaurants' },
  { emoji: '🥟', label: 'Momos',    sub: 'Wow Momo', prompt: 'Find momo restaurants' },
  { emoji: '🌱', label: 'Veg Only', sub: 'Haldirams & more', prompt: 'Show me veg restaurants' },
  { emoji: '📦', label: 'Track Order', sub: 'Check status', prompt: 'Track my order' },
]

interface Props {
  onSelect: (prompt: string) => void
}

export function QuickPrompts({ onSelect }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.05 }}
      className="px-4 pb-3"
    >
      <p className="text-[11px] text-gray-600 mb-2.5 font-medium uppercase tracking-wider">
        What are you craving?
      </p>
      <div className="grid grid-cols-3 gap-2">
        {CATEGORIES.map(({ emoji, label, sub, prompt }, idx) => (
          <motion.button
            key={label}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.06 + idx * 0.04 }}
            onClick={() => onSelect(prompt)}
            className="group flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-surface-card border border-surface-border
                       hover:border-brand-500/40 hover:bg-surface-elevated transition-all duration-200 active:scale-95"
          >
            <span className="text-2xl group-hover:animate-float">{emoji}</span>
            <div className="text-center">
              <p className="text-xs font-semibold text-gray-200 group-hover:text-brand-300 transition-colors">
                {label}
              </p>
              <p className="text-[10px] text-gray-600 truncate w-full">{sub}</p>
            </div>
          </motion.button>
        ))}
      </div>
    </motion.div>
  )
}
