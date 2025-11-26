# Webchat SSE Demo: Raw API vs useWebchat Hook

This demo shows two approaches to integrate Botpress webchat with Server-Sent Events (SSE):

1. **Raw API** - Direct HTTP calls through a Caddy proxy
2. **useWebchat Hook** - Botpress React hook that handles everything

## Why This Demo Exists

When proxying the Botpress Chat API through nginx/Caddy, SSE requires proper configuration. This demo proves it works, while showing that `useWebchat` is significantly simpler.

## Real-Time Event Options

The Botpress Chat API offers **two ways** to listen for events:

| Method | Use Case | Browser Support |
|--------|----------|-----------------|
| **Server-Sent Events (SSE)** | Standard way, real-time browser updates | Yes |
| **Webhooks** | HTTP callback URLs, server-side only | No (server-to-server) |

This demo uses **SSE** since the client wants browser-based real-time updates.

## Complexity Comparison

| Aspect | Raw API | useWebchat Hook |
|--------|---------|-----------------|
| Lines of code | ~250 | ~30 |
| API calls to manage | 6 | 0 |
| SSE reconnection | Manual (10 retries) | Built-in |
| File upload | 2-step (metadata + S3) | 1 call |
| State management | Manual | Zustand (built-in) |
| User persistence | Manual localStorage | Automatic |
| Error handling | 6+ points | 1 central |

## Raw API Steps (What useWebchat Abstracts)

```
1. Create User          POST /{clientId}/users         → userKey
2. Create Conversation  POST /{clientId}/conversations → conversationId
3. Subscribe SSE        GET  /{clientId}/conversations/{id}/listen
4. Send Message         POST /{clientId}/messages
5. Upload File          POST /{clientId}/files         → uploadUrl
                        PUT  {uploadUrl}               → (to S3)
```

## Quick Start

### Prerequisites
- Node.js 18+ or Bun
- Caddy (for SSE proxy)

### Setup

```bash
# Install dependencies
bun install

# Copy config and add your credentials
cp src/config.example.ts src/config.ts
```

Edit `src/config.ts` with your Botpress webchat credentials:

```typescript
export const CONFIG = {
  BOT_ID: 'your-bot-id',           // Optional, for display only
  CLIENT_ID: 'your-client-id',     // Required - from Botpress Cloud
  API_URL: 'http://localhost:8080/api',
}
```

**To get your Client ID:**
1. Go to [Botpress Cloud](https://app.botpress.cloud)
2. Open your bot
3. Go to **Integrations > Webchat**
4. Copy the **Client ID** from the configuration

### Run

```bash
# Terminal 1: Start Vite dev server
bun dev

# Terminal 2: Start Caddy proxy
caddy run
```

Open http://localhost:8080 to see both implementations side-by-side.

## File Structure

```
webchat-sse-demo/
├── Caddyfile                    # SSE-friendly reverse proxy
├── src/
│   ├── config.example.ts        # Copy to config.ts and add your IDs
│   ├── App.tsx                  # Side-by-side layout
│   │
│   ├── raw-chat/                # Raw API implementation (~250 lines)
│   │   ├── api/                 # Each API step as separate file
│   │   │   ├── createUser.ts
│   │   │   ├── createConversation.ts
│   │   │   ├── sendMessage.ts
│   │   │   ├── uploadFile.ts    # Two-step process
│   │   │   └── subscribeSSE.ts
│   │   ├── useRawWebchat.ts     # Hook orchestrating everything
│   │   └── RawChat.tsx
│   │
│   └── hook-chat/               # useWebchat implementation (~30 lines)
│       └── HookChat.tsx
```

## Caddy Configuration

The key settings for SSE through a proxy:

```caddyfile
:8080 {
  handle /api/* {
    uri strip_prefix /api
    reverse_proxy https://webchat.botpress.cloud {
      header_up Host webchat.botpress.cloud
      header_up Connection ""

      flush_interval -1  # Critical: disable response buffering

      transport http {
        read_timeout 0      # No timeout for long-lived SSE
        write_timeout 0
        response_header_timeout 30s
        dial_timeout 30s
        keepalive off
      }
    }
  }
  handle {
    reverse_proxy localhost:5175
  }
}
```

## Key Takeaway

While you **can** use the raw API through a proxy, `useWebchat` provides:
- Automatic reconnection with exponential backoff
- Built-in state management
- Single-call file uploads
- User/conversation persistence
- Typing indicators
- Sound effects

The raw API is useful for:
- Server-side integrations
- Non-React frameworks
- Custom implementations with specific requirements

## Demo Features

- Send text messages
- Upload files with messages (uses `bloc` message type)
- Real-time bot responses via SSE
- Visual step indicator showing API calls (raw side only)
