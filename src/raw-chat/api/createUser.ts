import type { User, UserCredentials } from './types'

/**
 * STEP 1: Create a User
 *
 * Before you can chat, you need a user identity.
 * This returns a userKey (JWT) that authenticates all subsequent requests.
 *
 * The useWebchat hook handles this automatically and persists credentials in localStorage.
 */
export async function createUser(
  clientId: string,
  apiUrl: string
): Promise<UserCredentials> {
  const response = await fetch(`${apiUrl}/${clientId}/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({}),
  })

  if (!response.ok) {
    throw new Error(`Failed to create user: ${response.status}`)
  }

  const data = (await response.json()) as { user: User; key: string }

  return {
    userId: data.user.id,
    userKey: data.key,
  }
}
