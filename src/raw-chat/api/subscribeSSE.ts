import type { WebchatEvent } from './types'

/**
 * STEP 5: Subscribe to Real-time Events via SSE
 *
 * To receive bot responses, you must subscribe to the conversation's SSE stream.
 * This is a long-lived connection that receives events like:
 * - message_created: New message from bot or user
 * - message_status_changed: Processing indicator
 * - participant_added/removed: HITL handoffs
 *
 * The useWebchat hook:
 * - Automatically reconnects on failure (up to 10 retries, 3s interval)
 * - Parses events and updates Zustand stores
 * - Manages typing indicators
 *
 * NOTE: EventSource doesn't support custom headers natively, so we use
 * a workaround with fetch + ReadableStream for the x-user-key header.
 */

const MAX_RETRIES = 10
const RETRY_INTERVAL = 3000

export interface SSECallbacks {
  onMessage: (event: WebchatEvent) => void
  onError: (error: Error) => void
  onConnect: () => void
  onDisconnect: () => void
}

export function subscribeToConversation(
  userKey: string,
  clientId: string,
  conversationId: string,
  apiUrl: string,
  callbacks: SSECallbacks
): () => void {
  let retryCount = 0
  let abortController: AbortController | null = null
  let isActive = true

  async function connect() {
    if (!isActive) return

    abortController = new AbortController()

    try {
      const url = `${apiUrl}/${clientId}/conversations/${conversationId}/listen`
      console.log('[SSE] Connecting to:', url)

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'x-user-key': userKey,
          Accept: 'text/event-stream',
        },
        signal: abortController.signal,
      })

      console.log('[SSE] Response status:', response.status, response.statusText)

      if (!response.ok) {
        const text = await response.text()
        console.error('[SSE] Error response:', text)
        throw new Error(`SSE connection failed: ${response.status} - ${text}`)
      }

      if (!response.body) {
        throw new Error('No response body')
      }

      callbacks.onConnect()
      retryCount = 0
      console.log('[SSE] Connected, reading stream...')

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (isActive) {
        const { done, value } = await reader.read()

        if (done) {
          console.log('[SSE] Stream ended')
          break
        }

        const chunk = decoder.decode(value, { stream: true })
        buffer += chunk

        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const payload = line.slice(6)
            // Skip ping keepalives
            if (payload === 'ping') {
              continue
            }
            try {
              const data = JSON.parse(payload) as WebchatEvent
              console.log('[SSE] Event:', data.type)
              callbacks.onMessage(data)
            } catch (e) {
              console.warn('[SSE] Failed to parse:', payload, e)
            }
          }
        }
      }
    } catch (error) {
      if (!isActive) return

      if (error instanceof Error && error.name === 'AbortError') {
        return
      }

      callbacks.onError(error instanceof Error ? error : new Error('Unknown error'))

      if (retryCount < MAX_RETRIES) {
        retryCount++
        setTimeout(connect, RETRY_INTERVAL)
      } else {
        callbacks.onDisconnect()
      }
    }
  }

  connect()

  return () => {
    isActive = false
    abortController?.abort()
    callbacks.onDisconnect()
  }
}
