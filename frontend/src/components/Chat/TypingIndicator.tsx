export function TypingIndicator() {
  return (
    <div className="flex items-end gap-2 px-4 py-2 animate-fade-in">
      {/* Bot avatar */}
      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-brand-500 to-brand-600 flex items-center justify-center flex-shrink-0 text-white text-xs font-bold shadow">
        AI
      </div>

      {/* Bubble */}
      <div className="bg-surface-card border border-surface-border rounded-2xl rounded-bl-sm px-4 py-3 shadow-md">
        <div className="flex items-center gap-1.5">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="w-2 h-2 rounded-full bg-brand-400 animate-bounce-dot"
              style={{ animationDelay: `${i * 0.16}s` }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
