export interface User {
  id: string
  createdAt: string
  updatedAt: string
}

export interface UserCredentials {
  userId: string
  userKey: string
}

export interface Conversation {
  id: string
  createdAt: string
  updatedAt: string
}

export interface Message {
  id: string
  conversationId: string
  userId: string
  payload: MessagePayload
  direction: 'incoming' | 'outgoing'
  createdAt: string
  updatedAt: string
}

export type MessagePayload =
  | { type: 'text'; text: string }
  | { type: 'file'; fileUrl: string; title: string }
  | { type: 'image'; imageUrl: string }
  | { type: 'bloc'; items: BlocItem[] }

export interface BlocItem {
  type: string
  payload: Record<string, unknown>
}

export interface FileMetadata {
  id: string
  url: string
  uploadUrl: string
  contentType: string
}

export interface SSEEvent {
  type: string
  data: Record<string, unknown>
}

export interface MessageCreatedEvent {
  type: 'message_created'
  data: {
    message: Message
  }
}

export interface MessageStatusChangedEvent {
  type: 'message_status_changed'
  data: {
    messageId: string
    status: 'pending' | 'processing' | 'processed' | 'failed'
  }
}

export type WebchatEvent = MessageCreatedEvent | MessageStatusChangedEvent | SSEEvent
