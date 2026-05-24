import { Star, Clock, Bike, Tag } from 'lucide-react'
import type { Restaurant } from '../../types'

interface Props {
  restaurant: Restaurant
}

export function RestaurantCard({ restaurant: r }: Props) {
  return (
    <div className="flex gap-3 bg-surface-card border border-surface-border rounded-xl p-3 hover:border-brand-500/30 transition-colors cursor-pointer group">
      {/* Emoji icon */}
      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-brand-500/20 to-brand-600/10 border border-brand-500/20 flex items-center justify-center text-2xl flex-shrink-0">
        {r.image}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-sm font-semibold text-gray-100 truncate group-hover:text-brand-300 transition-colors">
            {r.name}
          </h3>
          <div className="flex items-center gap-1 flex-shrink-0">
            <Star className="w-3 h-3 text-yellow-400 fill-yellow-400" />
            <span className="text-xs font-medium text-gray-300">{r.rating}</span>
            <span className="text-xs text-gray-600">({r.rating_count})</span>
          </div>
        </div>

        <p className="text-xs text-gray-500 mt-0.5 truncate">
          {r.cuisine.join(' · ')}
        </p>

        <div className="flex items-center gap-3 mt-1.5 flex-wrap">
          <span className="flex items-center gap-1 text-xs text-gray-500">
            <Clock className="w-3 h-3" />
            {r.delivery_time}
          </span>
          <span className="flex items-center gap-1 text-xs text-gray-500">
            <Bike className="w-3 h-3" />
            ₹{r.delivery_fee} delivery
          </span>
          <span className="text-xs text-gray-600">
            Min ₹{r.minimum_order}
          </span>
        </div>

        {r.offers && r.offers.length > 0 && (
          <div className="flex items-center gap-1 mt-1.5">
            <Tag className="w-3 h-3 text-green-400" />
            <span className="text-xs text-green-400 font-medium truncate">
              {r.offers[0]}
            </span>
          </div>
        )}
      </div>

      {!r.is_open && (
        <div className="absolute inset-0 rounded-xl bg-black/50 flex items-center justify-center">
          <span className="text-xs font-medium text-gray-400 bg-black/80 px-3 py-1 rounded-full">
            Currently Closed
          </span>
        </div>
      )}
    </div>
  )
}
