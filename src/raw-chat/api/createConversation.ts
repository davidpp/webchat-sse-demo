import type { Conversation } from './types'

/**
 * STEP 2: Create a Conversation
 *
 * Each chat session needs a conversation ID.
 * Messages are scoped to conversations, and SSE subscriptions require one.
 *
 * The useWebchat hook manages this and can restore previous conversations from storage.
 */
export async function createConversation(
  userKey: string,
  clientId: string,
  apiUrl: string
): Promise<string> {
  const response = await fetch(`${apiUrl}/${clientId}/conversations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-key': userKey,
    },
    body: JSON.stringify({}),
  })

  if (!response.ok) {
    throw new Error(`Failed to create conversation: ${response.status}`)
  }

  const data = (await response.json()) as { conversation: Conversation }
  return data.conversation.id
}
