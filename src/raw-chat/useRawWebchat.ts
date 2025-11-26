import { useState, useEffect, useCallback, useRef } from 'react'
import {
  createUser,
  createConversation,
  sendMessage,
  uploadFile,
  subscribeToConversation,
  createBlocPayload,
  type Message,
  type MessagePayload,
  type UserCredentials,
  type WebchatEvent,
} from './api'

export type StepStatus = 'pending' | 'loading' | 'done' | 'error'

export interface Steps {
  createUser: StepStatus
  createConversation: StepStatus
  subscribeSSE: StepStatus
  sendMessage: StepStatus
  uploadFile: StepStatus
}

interface UseRawWebchatConfig {
  clientId: string
  apiUrl: string
}

interface UseRawWebchatReturn {
  messages: Message[]
  rawEvents: WebchatEvent[]
  isTyping: boolean
  isConnected: boolean
  steps: Steps
  error: string | null
  send: (text: string, file?: File) => Promise<void>
  reset: () => void
}

/**
 * This hook shows ALL the complexity that useWebchat abstracts away.
 *
 * Compare this file (~200 lines) with using @botpress/webchat's useWebchat (~10 lines)
 */
export function useRawWebchat(config: UseRawWebchatConfig): UseRawWebchatReturn {
  const { clientId, apiUrl } = config

  const [credentials, setCredentials] = useState<UserCredentials | null>(null)
  const [conversationId, setConversationId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [rawEvents, setRawEvents] = useState<WebchatEvent[]>([])
  const [isTyping, setIsTyping] = useState(false)
  const [isConnected, setIsConnected] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [steps, setSteps] = useState<Steps>({
    createUser: 'pending',
    createConversation: 'pending',
    subscribeSSE: 'pending',
    sendMessage: 'pending',
    uploadFile: 'pending',
  })

  const unsubscribeRef = useRef<(() => void) | null>(null)
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const updateStep = useCallback((step: keyof Steps, status: StepStatus) => {
    setSteps((prev) => ({ ...prev, [step]: status }))
  }, [])

  const handleSSEEvent = useCallback((event: WebchatEvent) => {
    console.log('[Raw SSE Event]', event)

    // Store raw event for display
    setRawEvents((prev) => [...prev.slice(-20), event]) // Keep last 20 events

    if (event.type === 'message_created') {
      // Message data is directly in event.data (has id, payload, etc.)
      const msg = event.data as unknown as Message
      if (!msg?.id) return
      setMessages((prev) => {
        if (prev.some((m) => m?.id === msg.id)) return prev
        return [...prev, msg]
      })
      setIsTyping(false)
    } else if (event.type === 'message_status_changed') {
      const status = event.data?.status as string
      if (status === 'processing') {
        setIsTyping(true)
        if (typingTimeoutRef.current) {
          clearTimeout(typingTimeoutRef.current)
        }
        typingTimeoutRef.current = setTimeout(() => setIsTyping(false), 5000)
      } else if (status === 'processed' || status === 'failed') {
        setIsTyping(false)
      }
    }
  }, [])

  const initialize = useCallback(async () => {
    try {
      setError(null)

      updateStep('createUser', 'loading')
      const creds = await createUser(clientId, apiUrl)
      console.log('[Raw API] User created:', creds)
      setCredentials(creds)
      updateStep('createUser', 'done')

      updateStep('createConversation', 'loading')
      const convId = await createConversation(creds.userKey, clientId, apiUrl)
      console.log('[Raw API] Conversation created:', convId)
      setConversationId(convId)
      updateStep('createConversation', 'done')

      updateStep('subscribeSSE', 'loading')
      console.log('[Raw API] Subscribing to SSE...')
      unsubscribeRef.current = subscribeToConversation(
        creds.userKey,
        clientId,
        convId,
        apiUrl,
        {
          onMessage: handleSSEEvent,
          onConnect: () => {
            console.log('[Raw API] SSE Connected!')
            setIsConnected(true)
            updateStep('subscribeSSE', 'done')
          },
          onDisconnect: () => {
            console.log('[Raw API] SSE Disconnected')
            setIsConnected(false)
            updateStep('subscribeSSE', 'error')
          },
          onError: (err) => {
            console.error('[Raw API] SSE Error:', err)
            setError(err.message)
          },
        }
      )
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error'
      console.error('[Raw API] Init error:', message)
      setError(message)

      if (steps.createUser === 'loading') updateStep('createUser', 'error')
      if (steps.createConversation === 'loading') updateStep('createConversation', 'error')
      if (steps.subscribeSSE === 'loading') updateStep('subscribeSSE', 'error')
    }
  }, [clientId, apiUrl, handleSSEEvent, updateStep, steps])

  useEffect(() => {
    initialize()

    return () => {
      unsubscribeRef.current?.()
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current)
      }
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const send = useCallback(
    async (text: string, file?: File) => {
      if (!credentials || !conversationId) {
        setError('Not connected')
        return
      }

      try {
        let payload: MessagePayload

        if (file) {
          updateStep('uploadFile', 'loading')
          const { fileUrl, fileName } = await uploadFile(
            credentials.userKey,
            clientId,
            file,
            apiUrl
          )
          console.log('[Raw API] File uploaded:', fileUrl)
          updateStep('uploadFile', 'done')

          payload = createBlocPayload(fileUrl, fileName, text || undefined)
        } else {
          payload = { type: 'text', text }
        }

        updateStep('sendMessage', 'loading')
        const msg = await sendMessage(
          credentials.userKey,
          clientId,
          conversationId,
          payload,
          apiUrl
        )
        console.log('[Raw API] Message sent:', msg)
        updateStep('sendMessage', 'done')

        setMessages((prev) => {
          if (!msg?.id) return prev
          if (prev.some((m) => m?.id === msg.id)) return prev
          return [...prev, msg]
        })
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to send'
        console.error('[Raw API] Send error:', message)
        setError(message)
        updateStep('sendMessage', 'error')
        updateStep('uploadFile', 'error')
      }
    },
    [credentials, conversationId, clientId, apiUrl, updateStep]
  )

  const reset = useCallback(() => {
    unsubscribeRef.current?.()
    setCredentials(null)
    setConversationId(null)
    setMessages([])
    setRawEvents([])
    setIsTyping(false)
    setIsConnected(false)
    setError(null)
    setSteps({
      createUser: 'pending',
      createConversation: 'pending',
      subscribeSSE: 'pending',
      sendMessage: 'pending',
      uploadFile: 'pending',
    })
    initialize()
  }, [initialize])

  return {
    messages,
    rawEvents,
    isTyping,
    isConnected,
    steps,
    error,
    send,
    reset,
  }
}
