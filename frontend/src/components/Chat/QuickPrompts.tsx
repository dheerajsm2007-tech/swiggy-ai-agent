import { motion } from 'framer-motion'

const PROMPTS = [
  { emoji: '🍕', label: 'Find pizza restaurants' },
  { emoji: '🍔', label: 'Show me burger places' },
  { emoji: '🛒', label: 'View my cart' },
  { emoji: '🍛', label: 'Order biryani' },
  { emoji: '🥟', label: 'Find momos near me' },
  { emoji: '📦', label: 'Track my order' },
]

interface Props {
  onSelect: (prompt: string) => void
}

export function QuickPrompts({ onSelect }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: 0.1 }}
      className="px-4 pb-3"
    >
      <p className="text-xs text-gray-500 mb-2 font-medium">Quick actions</p>
      <div className="flex flex-wrap gap-2">
        {PROMPTS.map(({ emoji, label }) => (
          <button
            key={label}
            onClick={() => onSelect(label)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-card border border-surface-border text-sm text-gray-300 hover:border-brand-500/50 hover:text-brand-300 hover:bg-brand-500/10 transition-all duration-150 active:scale-95"
          >
            <span>{emoji}</span>
            <span>{label}</span>
          </button>
        ))}
      </div>
    </motion.div>
  )
}
