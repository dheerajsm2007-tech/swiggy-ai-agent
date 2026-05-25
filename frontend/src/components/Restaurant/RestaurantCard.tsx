import { Star, Clock, Bike, Tag, ArrowRight } from 'lucide-react'
import type { Restaurant } from '../../types'
import { useChat } from '../../hooks/useChat'

interface Props {
  restaurant: Restaurant
}

const CUISINE_COLORS: Record<string, string> = {
  Pizza:    'bg-orange-500/15 text-orange-400',
  Burgers:  'bg-yellow-500/15 text-yellow-400',
  Chicken:  'bg-red-500/15 text-red-400',
  Biryani:  'bg-amber-500/15 text-amber-400',
  Indian:   'bg-green-500/15 text-green-400',
  Chinese:  'bg-blue-500/15 text-blue-400',
  BBQ:      'bg-rose-500/15 text-rose-400',
  Momos:    'bg-purple-500/15 text-purple-400',
  Healthy:  'bg-emerald-500/15 text-emerald-400',
  default:  'bg-gray-500/15 text-gray-400',
}

function getCuisineColor(cuisine: string) {
  return CUISINE_COLORS[cuisine] ?? CUISINE_COLORS.default
}

function RatingStars({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`w-2.5 h-2.5 ${
            star <= Math.round(rating)
              ? 'text-yellow-400 fill-yellow-400'
              : 'text-gray-700 fill-gray-700'
          }`}
        />
      ))}
    </div>
  )
}

export function RestaurantCard({ restaurant: r }: Props) {
  const { send } = useChat()

  return (
    <div className="relative bg-surface-card border border-surface-border rounded-2xl p-3.5 hover:border-brand-500/35 transition-all duration-200 cursor-pointer group card-hover overflow-hidden">
      {/* Background glow */}
      <div className="absolute inset-0 bg-hero-gradient opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-2xl pointer-events-none" />

      <div className="relative flex gap-3">
        {/* Icon */}
        <div className="w-13 h-13 rounded-xl bg-surface-elevated border border-surface-border flex items-center justify-center text-3xl flex-shrink-0 group-hover:scale-105 transition-transform duration-200">
          {r.image}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-sm font-bold text-gray-100 truncate group-hover:text-brand-300 transition-colors">
              {r.name}
            </h3>
            <div className="flex flex-col items-end gap-0.5 flex-shrink-0">
              <div className="flex items-center gap-1">
                <Star className="w-3 h-3 text-yellow-400 fill-yellow-400" />
                <span className="text-xs font-bold text-gray-200">{r.rating}</span>
              </div>
              <span className="text-[10px] text-gray-600">{r.rating_count}</span>
            </div>
          </div>

          <RatingStars rating={r.rating} />

          {/* Cuisine pills */}
          <div className="flex flex-wrap gap-1 mt-1.5">
            {r.cuisine.slice(0, 3).map((c) => (
              <span key={c} className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${getCuisineColor(c)}`}>
                {c}
              </span>
            ))}
          </div>

          {/* Meta row */}
          <div className="flex items-center gap-3 mt-2 flex-wrap">
            <span className="flex items-center gap-1 text-[11px] text-gray-500">
              <Clock className="w-3 h-3 text-gray-600" />
              {r.delivery_time}
            </span>
            <span className="flex items-center gap-1 text-[11px] text-gray-500">
              <Bike className="w-3 h-3 text-gray-600" />
              ₹{r.delivery_fee}
            </span>
            <span className="text-[11px] text-gray-600">
              Min ₹{r.minimum_order}
            </span>
          </div>

          {/* Offer + CTA */}
          <div className="flex items-center justify-between mt-2">
            {r.offers && r.offers.length > 0 ? (
              <div className="flex items-center gap-1">
                <Tag className="w-2.5 h-2.5 text-green-400" />
                <span className="text-[10px] text-green-400 font-semibold truncate max-w-[140px]">
                  {r.offers[0]}
                </span>
              </div>
            ) : <span />}

            <button
              onClick={() => send(`Show me the menu for ${r.name}`)}
              className="flex items-center gap-1 text-[11px] text-brand-400 hover:text-brand-300 font-semibold transition-colors group/btn"
            >
              Menu
              <ArrowRight className="w-3 h-3 group-hover/btn:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </div>
      </div>

      {!r.is_open && (
        <div className="absolute inset-0 rounded-2xl bg-black/65 backdrop-blur-[1px] flex items-center justify-center">
          <span className="text-xs font-semibold text-gray-300 bg-black/80 px-4 py-1.5 rounded-full border border-white/10">
            Currently Closed
          </span>
        </div>
      )}
    </div>
  )
}
