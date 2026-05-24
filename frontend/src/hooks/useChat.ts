import { useCallback } from 'react'
import { sendMessage } from '../api/client'
import { useStore } from '../store/useStore'
import type { CartData, Message, MessageType } from '../types'

export function useChat() {
  const {
    userId,
    sessionId,
    addMessage,
    removeMessage,
    setLoading,
    isLoading,
    updateCart,
  } = useStore()

  const send = useCallback(
    async (text: string) => {
      if (!text.trim() || isLoading) return

      // 1. Add user bubble
      const userMsg: Message = {
        id: crypto.randomUUID(),
        role: 'user',
        content: text.trim(),
        type: 'text',
        timestamp: new Date(),
      }
      addMessage(userMsg)

      // 2. Add loading placeholder
      const loadingId = crypto.randomUUID()
      const loadingMsg: Message = {
        id: loadingId,
        role: 'assistant',
        content: '',
        type: 'text',
        timestamp: new Date(),
        isLoading: true,
      }
      addMessage(loadingMsg)
      setLoading(true)

      try {
        const response = await sendMessage({
          message: text.trim(),
          user_id: userId,
          session_id: sessionId,
        })

        // 3. Replace loading with real response
        removeMessage(loadingId)
        const assistantMsg: Message = {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: response.response,
          type: (response.type as MessageType) ?? 'text',
          data: response.data ?? undefined,
          timestamp: new Date(),
        }
        addMessage(assistantMsg)

        // 4. Sync cart state if tool returned cart data
        if (response.data && ['cart', 'add_to_cart', 'remove_cart'].includes(response.type)) {
          const cartPayload = response.data as unknown as CartData
          if (cartPayload.cart !== undefined) {
            updateCart(cartPayload)
          }
        }
      } catch (err) {
        removeMessage(loadingId)
        const errMsg: Message = {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: "Sorry, I couldn't reach the server. Please check your connection and try again.",
          type: 'error',
          timestamp: new Date(),
        }
        addMessage(errMsg)
      } finally {
        setLoading(false)
      }
    },
    [userId, sessionId, addMessage, removeMessage, setLoading, isLoading, updateCart]
  )

  return { send, isLoading }
}
