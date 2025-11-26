import type { FileMetadata } from './types'

/**
 * STEP 4a: Create File Metadata
 *
 * File upload is a TWO-STEP process:
 * 1. Tell the server about the file (size, name) to get a signed S3 URL
 * 2. Upload the actual file content to that URL
 *
 * This separation allows the server to control storage without
 * handling large file transfers directly.
 *
 * The useWebchat hook combines both steps into a single uploadFile() call.
 */
export async function createFileMetadata(
  userKey: string,
  clientId: string,
  file: File,
  apiUrl: string
): Promise<FileMetadata> {
  const thirtyDaysFromNow = new Date()
  thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30)

  const response = await fetch(`${apiUrl}/${clientId}/files`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-key': userKey,
    },
    body: JSON.stringify({
      size: file.size,
      key: file.name,
      accessPolicies: ['public_content'],
      index: false,
      tags: { source: 'integration', integrationName: 'webchat' },
      expiresAt: thirtyDaysFromNow.toISOString(),
    }),
  })

  if (!response.ok) {
    throw new Error(`Failed to create file metadata: ${response.status}`)
  }

  const data = (await response.json()) as { file: FileMetadata }
  return data.file
}

/**
 * STEP 4b: Upload to S3
 *
 * Now we upload the actual file bytes to the pre-signed URL.
 * The 'x-amz-tagging' header is required for the file to be publicly accessible.
 */
export async function uploadToS3(
  uploadUrl: string,
  file: File,
  contentType: string
): Promise<void> {
  const buffer = await file.arrayBuffer()

  const response = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      'x-amz-tagging': 'public=true',
      'Content-Type': contentType,
    },
    body: buffer,
  })

  if (!response.ok) {
    throw new Error(`Failed to upload to S3: ${response.status}`)
  }
}

/**
 * Combined file upload function (what useWebchat does internally)
 */
export async function uploadFile(
  userKey: string,
  clientId: string,
  file: File,
  apiUrl: string
): Promise<{ fileUrl: string; fileName: string }> {
  const metadata = await createFileMetadata(userKey, clientId, file, apiUrl)
  await uploadToS3(metadata.uploadUrl, file, metadata.contentType)

  return {
    fileUrl: metadata.url,
    fileName: file.name,
  }
}
