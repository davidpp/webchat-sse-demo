import { useState, useRef } from 'react'
import { useWebchat } from '@botpress/webchat'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Paperclip, Send, X, Loader2, RefreshCw } from 'lucide-react'

interface HookChatProps {
  clientId: string
}

/**
 * This component shows how simple it is to use the useWebchat hook.
 * Compare this ~80 lines with the raw implementation's ~250 lines.
 */
export function HookChat({ clientId }: HookChatProps) {
  const { client, clientState, messages, isTyping, newConversation } = useWebchat({
    clientId,
  })

  const [text, setText] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [isSending, setIsSending] = useState(false)
  const [showRaw, setShowRaw] = useState(true)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const isConnected = clientState === 'connected'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if ((!text.trim() && !file) || !client || isSending) return

    setIsSending(true)
    try {
      if (file) {
        const { fileUrl, name } = await client.uploadFile(file)
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await client.sendMessage({
          type: 'bloc',
          items: [
            { type: 'file' as const, payload: { fileUrl, title: name } },
            ...(text.trim() ? [{ type: 'text' as const, payload: { text: text.trim() } }] : []),
          ],
        } as any)
      } else {
        await client.sendMessage({ type: 'text', text: text.trim() })
      }
      setText('')
      setFile(null)
    } finally {
      setIsSending(false)
    }
  }

  // Extract text from the webchat message structure
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const getMessageText = (msg: any): string => {
    // Try block.block.text (webchat structure)
    if (msg.block?.block?.text) return msg.block.block.text
    // Try payload.text
    if (msg.payload?.text) return msg.payload.text
    // Try direct text
    if (msg.text) return msg.text
    return ''
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const isOutgoing = (msg: any): boolean => {
    // Check authorId - if it contains 'user_' at start, it's from user (outgoing)
    if (msg.authorId?.startsWith('user_')) return true
    if (msg.direction === 'outgoing') return true
    return false
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const renderMessage = (msg: any, index: number) => {
    const outgoing = isOutgoing(msg)
    const messageText = getMessageText(msg)

    if (showRaw) {
      return (
        <div
          key={msg.id || index}
          className={`rounded-lg p-2 text-sm ${
            outgoing ? 'bg-primary text-primary-foreground ml-8' : 'bg-muted mr-8'
          }`}
        >
          <pre className="text-xs overflow-auto whitespace-pre-wrap">
            {JSON.stringify(msg, null, 2)}
          </pre>
        </div>
      )
    }

    return (
      <div
        key={msg.id || index}
        className={`rounded-lg p-2 text-sm ${
          outgoing ? 'bg-primary text-primary-foreground ml-8' : 'bg-muted mr-8'
        }`}
      >
        <p>{messageText || JSON.stringify(msg.block || msg.payload || msg)}</p>
      </div>
    )
  }

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-2 shrink-0">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">useWebchat Hook</CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant={isConnected ? 'default' : 'secondary'}>
              {clientState}
            </Badge>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => newConversation()}
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          ~30 lines of code, everything handled automatically
        </p>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col gap-3 overflow-hidden">
        <div className="shrink-0 flex items-center justify-between">
          <span className="text-xs text-green-700 dark:text-green-300 bg-green-50 dark:bg-green-950 rounded px-2 py-1">
            Hook abstracts: user, conversation, SSE, file uploads, state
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
            {messages.map(renderMessage)}
            {isTyping && (
              <div className="flex items-center gap-2 text-muted-foreground text-sm">
                <Loader2 className="h-3 w-3 animate-spin" />
                Bot is typing...
              </div>
            )}
          </div>
        </ScrollArea>

        <form onSubmit={handleSubmit} className="shrink-0 space-y-2">
          {file && (
            <div className="flex items-center gap-2 text-xs bg-muted rounded p-2">
              <Paperclip className="h-3 w-3" />
              <span className="truncate flex-1">{file.name}</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-5 w-5 p-0"
                onClick={() => {
                  setFile(null)
                  if (fileInputRef.current) fileInputRef.current.value = ''
                }}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          )}
          <div className="flex gap-2">
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="shrink-0"
              onClick={() => fileInputRef.current?.click()}
              disabled={!isConnected || isSending}
            >
              <Paperclip className="h-4 w-4" />
            </Button>
            <Input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type a message..."
              disabled={!isConnected || isSending}
            />
            <Button
              type="submit"
              size="icon"
              className="shrink-0"
              disabled={!isConnected || isSending || (!text.trim() && !file)}
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
