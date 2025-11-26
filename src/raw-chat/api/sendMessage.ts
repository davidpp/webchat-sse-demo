import type { Message, MessagePayload } from './types'

/**
 * STEP 3: Send a Message
 *
 * Messages have a payload structure that varies by type.
 * For combined file + text, you must use the 'bloc' type.
 *
 * The useWebchat hook provides client.sendMessage() which:
 * - Adds optimistic UI update before server confirms
 * - Handles the bloc wrapping automatically
 * - Emits events on success/error
 */
export async function sendMessage(
  userKey: string,
  clientId: string,
  conversationId: string,
  payload: MessagePayload,
  apiUrl: string
): Promise<Message> {
  const response = await fetch(`${apiUrl}/${clientId}/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-key': userKey,
    },
    body: JSON.stringify({
      conversationId,
      payload,
    }),
  })

  if (!response.ok) {
    throw new Error(`Failed to send message: ${response.status}`)
  }

  const data = (await response.json()) as { message: Message }
  return data.message
}

/**
 * Helper to create a bloc payload for file + text messages
 */
export function createBlocPayload(
  fileUrl: string,
  fileName: string,
  text?: string
): MessagePayload {
  const items: Array<{ type: string; payload: Record<string, unknown> }> = [
    { type: 'file', payload: { fileUrl, title: fileName } },
  ]

  if (text) {
    items.push({ type: 'text', payload: { text } })
  }

  return { type: 'bloc', items }
}
