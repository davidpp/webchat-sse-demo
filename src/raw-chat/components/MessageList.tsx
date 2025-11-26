import { ScrollArea } from '@/components/ui/scroll-area'
import { Loader2 } from 'lucide-react'
import type { Message } from '../api'

interface MessageListProps {
  messages: Message[]
  isTyping: boolean
}

function renderPayload(payload: Message['payload']): React.ReactNode {
  if (payload.type === 'text') {
    return <p>{payload.text}</p>
  }

  if (payload.type === 'file') {
    return (
      <a
        href={payload.fileUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="text-blue-600 underline"
      >
        {payload.title}
      </a>
    )
  }

  if (payload.type === 'image') {
    return (
      <img
        src={payload.imageUrl}
        alt="Image"
        className="max-w-[200px] rounded"
      />
    )
  }

  if (payload.type === 'bloc') {
    return (
      <div className="space-y-1">
        {payload.items.map((item, i) => (
          <div key={i}>
            {item.type === 'text' && <p>{String(item.payload.text ?? '')}</p>}
            {item.type === 'file' && (
              <a
                href={String(item.payload.fileUrl ?? '')}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 underline"
              >
                {String(item.payload.title ?? 'File')}
              </a>
            )}
          </div>
        ))}
      </div>
    )
  }

  return <pre className="text-xs">{JSON.stringify(payload, null, 2)}</pre>
}

export function MessageList({ messages, isTyping }: MessageListProps) {
  return (
    <ScrollArea className="flex-1 pr-2">
      <div className="space-y-2">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`rounded-lg p-2 text-sm ${
              msg.direction === 'incoming'
                ? 'bg-muted mr-8'
                : 'bg-primary text-primary-foreground ml-8'
            }`}
          >
            {renderPayload(msg.payload)}
          </div>
        ))}
        {isTyping && (
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <Loader2 className="h-3 w-3 animate-spin" />
            Bot is typing...
          </div>
        )}
      </div>
    </ScrollArea>
  )
}
