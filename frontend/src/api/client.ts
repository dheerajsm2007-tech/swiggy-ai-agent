import axios from 'axios'
import type { CartData, ChatRequest, ChatResponse, Order, Restaurant, MenuData } from '../types'

const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

const http = axios.create({
  baseURL: BASE,
  timeout: 30_000,
  headers: { 'Content-Type': 'application/json' },
})

// ─── Chat ───────────────────────────────────────────────────────────────────

export async function sendMessage(payload: ChatRequest): Promise<ChatResponse> {
  const { data } = await http.post<ChatResponse>('/chat', payload)
  return data
}

// ─── Cart ───────────────────────────────────────────────────────────────────

export async function fetchCart(userId: string): Promise<CartData> {
  const { data } = await http.get<CartData>(`/cart/${userId}`)
  return data
}

export async function apiAddToCart(params: {
  user_id: string
  restaurant_key: string
  item_name: string
  quantity: number
}): Promise<CartData> {
  const { data } = await http.post('/cart/add', null, { params })
  return data
}

export async function apiRemoveFromCart(params: {
  user_id: string
  item_name: string
}): Promise<CartData> {
  const { data } = await http.post('/cart/remove', null, { params })
  return data
}

export async function apiCheckout(userId: string): Promise<{ order_id: string; order: Order }> {
  const { data } = await http.post('/cart/checkout', null, { params: { user_id: userId } })
  return data
}

// ─── Discovery ──────────────────────────────────────────────────────────────

export async function fetchRestaurants(query?: string): Promise<{ restaurants: Restaurant[]; count: number }> {
  const { data } = await http.get('/restaurants', { params: query ? { query } : {} })
  return data
}

export async function fetchMenu(restaurantKey: string): Promise<MenuData> {
  const { data } = await http.get<MenuData>(`/menu/${restaurantKey}`)
  return data
}

// ─── Orders ─────────────────────────────────────────────────────────────────

export async function fetchOrder(orderId: string): Promise<Order> {
  const { data } = await http.get<Order>(`/track/${orderId}`)
  return data
}

// ─── Health ─────────────────────────────────────────────────────────────────

export async function checkHealth(): Promise<{ status: string; agent: string }> {
  const { data } = await http.get('/health')
  return data
}
