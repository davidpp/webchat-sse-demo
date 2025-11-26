/**
 * Copy this file to config.ts and fill in your Botpress credentials.
 *
 * To get your Client ID:
 * 1. Go to Botpress Cloud (app.botpress.cloud)
 * 2. Open your bot
 * 3. Go to Integrations > Webchat
 * 4. Copy the Client ID from the configuration
 */
export const CONFIG = {
  // Your Botpress Bot ID (optional, for display only)
  BOT_ID: 'your-bot-id-here',

  // Your Webchat Client ID (required)
  CLIENT_ID: 'your-client-id-here',

  // API URL - use this for Raw API side (through Caddy proxy)
  API_URL: 'http://localhost:8080/api',

  // Direct API URL - not used in this demo but available for reference
  DIRECT_API_URL: 'https://webchat.botpress.cloud',
} as const
