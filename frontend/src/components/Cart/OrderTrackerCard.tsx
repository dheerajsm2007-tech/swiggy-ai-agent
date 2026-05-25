import { Package, CheckCircle, Clock, MapPin } from 'lucide-react'
import { motion } from 'framer-motion'

interface Step { label: string; done: boolean }

interface Props { data: Record<string, unknown> }

const STEP_ICONS = ['🧾', '🍽️', '👨‍🍳', '🛵', '🎉']

export function OrderTrackerCard({ data }: Props) {
  const order = (data.order ?? data) as {
    order_id: string
    status: string
    status_steps?: Step[]
    estimated_delivery: string
    restaurant_name: string
    total: number
    items?: Array<{ item_name: string; quantity: number }>
  }

  const steps: Step[] = order.status_steps ?? [
    { label: 'Order Placed',        done: true },
    { label: 'Restaurant Accepted', done: order.status !== 'pending' },
    { label: 'Preparing Food',      done: ['preparing', 'out_for_delivery', 'delivered'].includes(order.status) },
    { label: 'Out for Delivery',    done: ['out_for_delivery', 'delivered'].includes(order.status) },
    { label: 'Delivered',           done: order.status === 'delivered' },
  ]

  const currentIdx = steps.reduce((last, s, i) => (s.done ? i : last), -1)

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-surface-card border border-surface-border rounded-2xl p-4 w-full shadow-card"
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-brand-gradient flex items-center justify-center shadow-brand">
            <Package className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="text-sm font-bold text-gray-100">Order Tracker</p>
            <p className="text-xs text-gray-500">{order.restaurant_name}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-[11px] font-mono text-brand-400 bg-brand-500/10 px-2 py-0.5 rounded-lg">
            {order.order_id}
          </p>
          <p className="text-xs font-bold text-gray-200 mt-1">₹{Number(order.total).toFixed(0)}</p>
        </div>
      </div>

      {/* Items summary */}
      {order.items && order.items.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {order.items.map((item, i) => (
            <span key={i} className="text-[11px] bg-surface-elevated border border-surface-border px-2 py-0.5 rounded-full text-gray-400">
              {item.quantity}× {item.item_name}
            </span>
          ))}
        </div>
      )}

      {/* Timeline */}
      <div className="space-y-0">
        {steps.map((step, i) => {
          const isDone    = step.done
          const isCurrent = !isDone && i === currentIdx + 1
          const isFuture  = !isDone && !isCurrent

          return (
            <div key={i} className="flex gap-3">
              {/* Line + dot */}
              <div className="flex flex-col items-center">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs flex-shrink-0 border transition-all ${
                  isDone
                    ? 'bg-green-500/20 border-green-500/50'
                    : isCurrent
                    ? 'bg-brand-500/20 border-brand-500/60 animate-glow'
                    : 'bg-surface-elevated border-surface-border'
                }`}>
                  {isDone ? (
                    <CheckCircle className="w-3.5 h-3.5 text-green-400" />
                  ) : (
                    <span className={isCurrent ? 'text-brand-400' : 'text-gray-700'}>
                      {STEP_ICONS[i]}
                    </span>
                  )}
                </div>
                {i < steps.length - 1 && (
                  <div className={`w-px flex-1 my-1 min-h-[12px] ${isDone ? 'bg-green-500/30' : 'bg-surface-border'}`} />
                )}
              </div>

              {/* Label */}
              <div className="pb-2 pt-0.5">
                <p className={`text-xs font-medium ${
                  isDone ? 'text-green-400' : isCurrent ? 'text-brand-300 font-bold' : 'text-gray-600'
                }`}>
                  {step.label}
                  {isCurrent && <span className="ml-2 text-[10px] text-brand-500 animate-pulse">● Live</span>}
                </p>
              </div>
            </div>
          )
        })}
      </div>

      {/* ETA */}
      {order.estimated_delivery && (
        <div className="mt-3 flex items-center gap-2 bg-surface-elevated border border-surface-border rounded-xl px-3 py-2">
          <Clock className="w-3.5 h-3.5 text-brand-400 flex-shrink-0" />
          <div>
            <p className="text-[10px] text-gray-600">Estimated delivery</p>
            <p className="text-xs font-bold text-gray-200">{order.estimated_delivery}</p>
          </div>
          <MapPin className="w-3.5 h-3.5 text-gray-600 ml-auto" />
        </div>
      )}
    </motion.div>
  )
}
