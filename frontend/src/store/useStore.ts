import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { CartData, CartItem, ConversationSession, Message } from '../types'

// ─── Helpers ────────────────────────────────────────────────────────────────

const uid = () => crypto.randomUUID()

const emptyCart: CartData = { cart: [], total: 0, count: 0, is_empty: true }

function makeWelcome(): Message {
  return {
    id: 'welcome-' + uid(),
    role: 'assistant',
    content:
      "Hi! 👋 I'm **Swiggy AI**, your personal food ordering assistant.\n\nI can help you:\n• 🍽️ **Find restaurants** by cuisine or name\n• 📋 **Browse menus** and get recommendations\n• 🛒 **Order food** and manage your cart\n• 📦 **Track your orders** in real-time\n\nWhat are you craving today?",
    type: 'text',
    timestamp: new Date(),
  }
}

// ─── Store interface ─────────────────────────────────────────────────────────

interface AppStore {
  theme: 'dark' | 'light'
  toggleTheme: () => void

  userId: string

  sessionId: string
  sessions: ConversationSession[]
  sessionMessages: Record<string, Message[]>
  newSession: () => void
  selectSession: (id: string) => void

  messages: Message[]
  addMessage: (msg: Message) => void
  removeMessage: (id: string) => void
  clearMessages: () => void

  cart: CartData
  updateCart: (cart: CartData) => void
  clearCart: () => void

  isCartOpen: boolean
  toggleCart: () => void

  isSidebarOpen: boolean
  toggleSidebar: () => void
  setSidebarOpen: (v: boolean) => void

  isLoading: boolean
  setLoading: (v: boolean) => void
}

// ─── Store ──────────────────────────────────────────────────────────────────

export const useStore = create<AppStore>()(
  persist(
    (set, get) => ({
      // Theme
      theme: 'dark',
      toggleTheme: () => {
        const next = get().theme === 'dark' ? 'light' : 'dark'
        document.documentElement.classList.toggle('dark', next === 'dark')
        set({ theme: next })
      },

      // Identity
      userId: uid(),

      // Session
      sessionId: uid(),
      sessions: [],
      sessionMessages: {},

      newSession: () => {
        const { sessionId, messages, sessions, sessionMessages } = get()
        const updatedSessions = [...sessions]
        if (messages.length > 1) {
          const firstUser = messages.find((m) => m.role === 'user')
          const last = messages[messages.length - 1]
          const session: ConversationSession = {
            id: sessionId,
            title: firstUser?.content.slice(0, 44) ?? 'New chat',
            timestamp: new Date(),
            messageCount: messages.length,
            preview: last?.content.slice(0, 80) ?? '',
          }
          updatedSessions.unshift(session)
        }
        set({
          sessions: updatedSessions.slice(0, 30),
          sessionMessages: { ...sessionMessages, [sessionId]: messages },
          sessionId: uid(),
          messages: [makeWelcome()],
        })
      },

      selectSession: (id) => {
        const { sessionId, messages, sessionMessages } = get()
        set({
          sessionMessages: { ...sessionMessages, [sessionId]: messages },
          sessionId: id,
          messages: sessionMessages[id] ?? [makeWelcome()],
        })
      },

      // Messages
      messages: [makeWelcome()],
      addMessage: (msg) =>
        set((s) => {
          const updated = [...s.messages, msg]
          return {
            messages: updated,
            sessionMessages: { ...s.sessionMessages, [s.sessionId]: updated },
          }
        }),
      removeMessage: (id) =>
        set((s) => {
          const updated = s.messages.filter((m) => m.id !== id)
          return {
            messages: updated,
            sessionMessages: { ...s.sessionMessages, [s.sessionId]: updated },
          }
        }),
      clearMessages: () => set({ messages: [makeWelcome()] }),

      // Cart
      cart: emptyCart,
      updateCart: (cart) => set({ cart }),
      clearCart: () => set({ cart: emptyCart }),

      // UI
      isCartOpen: false,
      toggleCart: () => set((s) => ({ isCartOpen: !s.isCartOpen })),

      isSidebarOpen: true,
      toggleSidebar: () => set((s) => ({ isSidebarOpen: !s.isSidebarOpen })),
      setSidebarOpen: (v) => set({ isSidebarOpen: v }),

      isLoading: false,
      setLoading: (v) => set({ isLoading: v }),
    }),
    {
      name: 'swiggy-ai-v1',
      partialize: (s) => ({
        theme: s.theme,
        userId: s.userId,
        sessionId: s.sessionId,
        messages: s.messages,
        sessions: s.sessions,
        sessionMessages: s.sessionMessages,
        cart: s.cart,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) return
        // Fix Date objects lost during JSON serialisation
        if (state.messages) {
          state.messages = state.messages.map((m) => ({
            ...m,
            timestamp: new Date(m.timestamp),
          }))
        }
        if (state.sessions) {
          state.sessions = state.sessions.map((s) => ({
            ...s,
            timestamp: new Date(s.timestamp),
          }))
        }
        if (state.sessionMessages) {
          for (const key of Object.keys(state.sessionMessages)) {
            state.sessionMessages[key] = state.sessionMessages[key].map((m) => ({
              ...m,
              timestamp: new Date(m.timestamp),
            }))
          }
        }
      },
    }
  )
)
