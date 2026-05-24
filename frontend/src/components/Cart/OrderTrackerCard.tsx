import { Package, CheckCircle, Circle, Clock } from 'lucide-react'

interface Step {
  label: string
  done: boolean
}

interface Props {
  data: Record<string, unknown>
}

export function OrderTrackerCard({ data }: Props) {
  const order = (data.order ?? data) as {
    order_id: string
    status: string
    status_steps?: Step[]
    estimated_delivery: string
    restaurant_name: string
    total: number
  }

  const steps: Step[] = order.status_steps ?? [
    { label: 'Order Placed', done: true },
    { label: 'Restaurant Accepted', done: order.status !== 'pending' },
    { label: 'Preparing Food', done: ['preparing', 'out_for_delivery', 'delivered'].includes(order.status) },
    { label: 'Out for Delivery', done: ['out_for_delivery', 'delivered'].includes(order.status) },
    { label: 'Delivered', done: order.status === 'delivered' },
  ]

  const currentStep = steps.findLastIndex((s) => s.done)

  return (
    <div className="bg-surface-card border border-surface-border rounded-xl p-4 w-full">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Package className="w-4 h-4 text-brand-400" />
          <span className="text-sm font-semibold text-gray-200">Order Tracker</span>
        </div>
        <span className="text-xs font-mono text-brand-400">{order.order_id}</span>
      </div>

      <div className="mb-3">
        <p className="text-xs text-gray-500">{order.restaurant_name}</p>
        <p className="text-xs font-semibold text-gray-300 mt-0.5">
          Total: ₹{Number(order.total).toFixed(0)}
        </p>
      </div>

      {/* Step tracker */}
      <div className="space-y-2">
        {steps.map((step, i) => (
          <div key={i} className="flex items-center gap-2">
            {step.done ? (
              <CheckCircle className="w-4 h-4 text-green-400 flex-shrink-0" />
            ) : i === currentStep + 1 ? (
              <Circle className="w-4 h-4 text-brand-400 flex-shrink-0 animate-pulse" />
            ) : (
              <Circle className="w-4 h-4 text-gray-700 flex-shrink-0" />
            )}
            <span
              className={`text-xs ${
                step.done ? 'text-gray-300' : i === currentStep + 1 ? 'text-brand-400' : 'text-gray-600'
              }`}
            >
              {step.label}
            </span>
          </div>
        ))}
      </div>

      {order.estimated_delivery && (
        <div className="mt-3 flex items-center gap-1.5 text-xs text-gray-500">
          <Clock className="w-3.5 h-3.5" />
          <span>Estimated: {order.estimated_delivery}</span>
        </div>
      )}
    </div>
  )
}
