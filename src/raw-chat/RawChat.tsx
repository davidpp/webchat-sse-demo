import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { RefreshCw, Loader2 } from 'lucide-react'
import { useRawWebchat } from './useRawWebchat'
import { StepsIndicator } from './components/StepsIndicator'
import { MessageInput } from './components/MessageInput'

interface RawChatProps {
  clientId: string
  apiUrl: string
}

export function RawChat({ clientId, apiUrl }: RawChatProps) {
  const { messages, rawEvents, isTyping, isConnected, steps, error, send, reset } = useRawWebchat({
    clientId,
    apiUrl,
  })

  const [showRaw, setShowRaw] = useState(true)

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const renderMessage = (msg: any, index: number) => {
    if (!msg) return null
    // User messages have a userId starting with 'user_', bot messages don't
    const isOutgoing = msg.userId?.startsWith('user_') ?? false

    if (showRaw) {
      return (
        <div
          key={msg.id || index}
          className={`rounded-lg p-2 text-sm ${
            isOutgoing ? 'bg-primary text-primary-foreground ml-8' : 'bg-muted mr-8'
          }`}
        >
          <pre className="text-xs overflow-auto whitespace-pre-wrap">
            {JSON.stringify(msg, null, 2)}
          </pre>
        </div>
      )
    }

    // Try to extract text from various structures
    const text = msg.payload?.text || msg.text || JSON.stringify(msg.payload || msg)

    return (
      <div
        key={msg.id || index}
        className={`rounded-lg p-2 text-sm ${
          isOutgoing ? 'bg-primary text-primary-foreground ml-8' : 'bg-muted mr-8'
        }`}
      >
        <p>{text}</p>
      </div>
    )
  }

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-2 shrink-0">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Raw API</CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant={isConnected ? 'default' : 'secondary'}>
              {isConnected ? 'Connected' : 'Disconnected'}
            </Badge>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={reset}>
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          ~250 lines of code, 6 API calls to manage
        </p>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col gap-3 overflow-hidden">
        <div className="shrink-0">
          <StepsIndicator steps={steps} />
        </div>

        {error && (
          <div className="text-xs text-destructive bg-destructive/10 rounded p-2">
            {error}
          </div>
        )}

        <div className="shrink-0 flex items-center justify-between">
          <span className="text-xs text-muted-foreground">
            SSE Events: {rawEvents.length} | Messages: {messages.length}
          </span>
          <Button
            variant="outline"
            size="sm"
            className="text-xs h-6"
            onClick={() => setShowRaw(!showRaw)}
          >
            {showRaw ? 'Formatted' : 'Raw JSON'}
          </Button>
        </div>

        <ScrollArea className="flex-1 pr-2">
          <div className="space-y-2">
            {/* Show raw SSE events if we have them but no parsed messages */}
            {messages.length === 0 && rawEvents.length > 0 && (
              <div className="text-xs text-muted-foreground mb-2">
                <p className="font-medium mb-1">Raw SSE Events received:</p>
                {rawEvents.map((evt, i) => (
                  <div key={i} className="bg-yellow-50 dark:bg-yellow-950 rounded p-2 mb-1">
                    <pre className="overflow-auto whitespace-pre-wrap">
                      {JSON.stringify(evt, null, 2)}
                    </pre>
                  </div>
                ))}
              </div>
            )}

            {messages.map(renderMessage)}

            {isTyping && (
              <div className="flex items-center gap-2 text-muted-foreground text-sm">
                <Loader2 className="h-3 w-3 animate-spin" />
                Bot is typing...
              </div>
            )}
          </div>
        </ScrollArea>

        <div className="shrink-0">
          <MessageInput onSend={send} disabled={!isConnected} />
        </div>
      </CardContent>
    </Card>
  )
}
