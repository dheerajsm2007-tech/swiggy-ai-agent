export function TypingIndicator() {
  return (
    <div className="flex items-end gap-2.5 px-4 py-1.5 animate-fade-in">
      {/* Avatar */}
      <div className="w-7 h-7 rounded-full bg-brand-gradient flex items-center justify-center flex-shrink-0 shadow-brand text-base">
        🔥
      </div>

      {/* Bubble */}
      <div className="bg-surface-card border border-surface-border rounded-2xl rounded-bl-sm px-4 py-3 shadow-card">
        <div className="flex items-center gap-1.5">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="w-2 h-2 rounded-full bg-brand-400 animate-bounce-dot"
              style={{ animationDelay: `${i * 0.18}s` }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
