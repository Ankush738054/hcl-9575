// Validates, uploads, deletes, and fetches protected JPG/PNG images via Axios.
import client, { toApiError } from './client'
import { parseBlobApiError } from './resumes'

const MAX_IMAGE_SIZE_BYTES = 2 * 1024 * 1024
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png']
const ALLOWED_TYPES = ['image/jpeg', 'image/png']

export function validateImageFile(file: File): string | null {
  const lowerName = file.name.toLowerCase()
  const hasAllowedExtension = ALLOWED_EXTENSIONS.some((ext) =>
    lowerName.endsWith(ext),
  )
  if (!hasAllowedExtension) {
    return 'Only JPG and PNG images are allowed.'
  }
  if (file.type && !ALLOWED_TYPES.includes(file.type.toLowerCase())) {
    return 'Only JPG and PNG images are allowed.'
  }
  if (file.size === 0) {
    return 'Selected image file is empty.'
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return 'Image size must not exceed 2MB.'
  }
  return null
}

export async function uploadImage(url: string, file: File): Promise<void> {
  const formData = new FormData()
  formData.append('file', file)

  await client.put(url, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  })
}

export async function deleteImage(url: string): Promise<void> {
  await client.delete(url)
}

export async function fetchProtectedImage(
  url: string,
  signal?: AbortSignal,
): Promise<string | null> {
  try {
    const response = await client.get<Blob>(url, {
      responseType: 'blob',
      ...(signal ? { signal } : {}),
    })
    return URL.createObjectURL(response.data)
  } catch (error: unknown) {
    const apiError = toApiError(error)
    if (apiError.status === 404) {
      return null
    }
    throw await parseBlobApiError(error)
  }
}
