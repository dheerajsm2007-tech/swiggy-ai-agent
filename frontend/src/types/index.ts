// ─── Message ───────────────────────────────────────────────────────────────

export type MessageType =
  | 'text'
  | 'restaurants'
  | 'menu'
  | 'cart'
  | 'order_status'
  | 'error'

export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  type: MessageType
  data?: Record<string, unknown>
  timestamp: Date
  isLoading?: boolean
}

// ─── Restaurant ─────────────────────────────────────────────────────────────

export interface Restaurant {
  id: string
  name: string
  cuisine: string[]
  rating: number
  rating_count: string
  delivery_time: string
  minimum_order: number
  delivery_fee: number
  image: string
  address: string
  tags: string[]
  is_open: boolean
  offers?: string[]
}

// ─── Menu ──────────────────────────────────────────────────────────────────

export interface MenuItem {
  id: string
  name: string
  category: string
  price: number
  description: string
  is_veg: boolean
  is_bestseller: boolean
}

export interface MenuData {
  restaurant: Restaurant
  menu: MenuItem[]
  categories: Record<string, MenuItem[]>
  count: number
}

// ─── Cart ──────────────────────────────────────────────────────────────────

export interface CartItem {
  item_id: string
  item_name: string
  restaurant_key: string
  restaurant_name: string
  price: number
  quantity: number
}

export interface CartData {
  cart: CartItem[]
  total: number
  count: number
  is_empty: boolean
  restaurant_name?: string
}

// ─── Order ─────────────────────────────────────────────────────────────────

export interface OrderStep {
  label: string
  done: boolean
}

export interface Order {
  order_id: string
  user_id: string
  items: CartItem[]
  total: number
  status: string
  status_steps: OrderStep[]
  placed_at: string
  estimated_delivery: string
  restaurant_name: string
}

// ─── API shapes ─────────────────────────────────────────────────────────────

export interface ChatRequest {
  message: string
  user_id: string
  session_id?: string
}

export interface ChatResponse {
  response: string
  type: MessageType
  data?: Record<string, unknown>
  user_id: string
  session_id: string
}

// ─── Session ────────────────────────────────────────────────────────────────

export interface ConversationSession {
  id: string
  title: string
  timestamp: Date
  messageCount: number
  preview: string
}
