import type { FileKind } from '@/types/claim'

export const ACCEPTED_TYPES: Record<FileKind, string[]> = {
  photo: ['image/jpeg', 'image/png', 'image/webp', 'image/heic'],
  'claim-form': ['application/pdf'],
  'repair-estimate': ['application/pdf'],
}

export const ACCEPT_ATTR: Record<FileKind, string> = {
  photo: '.jpg,.jpeg,.png,.webp,.heic,image/*',
  'claim-form': '.pdf,application/pdf',
  'repair-estimate': '.pdf,application/pdf',
}

const MAX_SIZE_BYTES = 25 * 1024 * 1024 // 25MB

export interface FileValidationResult {
  valid: boolean
  reason?: string
}

/**
 * Validates an uploaded file's MIME type and size before it ever reaches
 * the ingestion pipeline. Anything caught here should surface as a toast,
 * per the "unsupported file format" requirement — it should never silently
 * fail or crash the render tree (that's what the ErrorBoundary is for).
 */
export function validateFile(file: File, kind: FileKind): FileValidationResult {
  const accepted = ACCEPTED_TYPES[kind]
  const typeOk =
    accepted.includes(file.type) ||
    // Some OSes report empty MIME types for HEIC/edge cases — fall back to extension sniffing.
    accepted.some((t) => {
      const ext = t.split('/')[1]
      return file.name.toLowerCase().endsWith(`.${ext}`)
    })

  if (!typeOk) {
    const label = kind === 'photo' ? 'image (JPG, PNG, WEBP)' : 'PDF document'
    return {
      valid: false,
      reason: `"${file.name}" isn't a supported ${label}. Unsupported file format.`,
    }
  }

  if (file.size === 0) {
    return { valid: false, reason: `"${file.name}" is empty. Choose a different file.` }
  }

  if (file.size > MAX_SIZE_BYTES) {
    return {
      valid: false,
      reason: `"${file.name}" is larger than 25MB. Choose a smaller file.`,
    }
  }

  return { valid: true }
}
