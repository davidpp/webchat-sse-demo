import { CONFIG } from './config'
import { RawChat } from './raw-chat/RawChat'
import { HookChat } from './hook-chat/HookChat'

function App() {
  return (
    <div className="h-screen flex flex-col">
      <header className="shrink-0 border-b p-4">
        <h1 className="text-xl font-bold">Webchat SSE Demo</h1>
        <p className="text-sm text-muted-foreground">
          Raw API (via Caddy proxy) vs useWebchat Hook - Side by side comparison
        </p>
      </header>

      <main className="flex-1 grid grid-cols-2 gap-4 p-4 overflow-hidden">
        <RawChat clientId={CONFIG.CLIENT_ID} apiUrl={CONFIG.API_URL} />
        <HookChat clientId={CONFIG.CLIENT_ID} />
      </main>

      <footer className="shrink-0 border-t p-2 text-center text-xs text-muted-foreground">
        Bot ID: {CONFIG.BOT_ID} | Client ID: {CONFIG.CLIENT_ID}
      </footer>
    </div>
  )
}

export default App
