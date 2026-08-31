import { useEffect } from 'react'

interface ShortcutHandlers {
  /** Ctrl/Cmd+U — focus the file uploader */
  onFocusUploader?: () => void
  /** Ctrl/Cmd+S — trigger the analysis run */
  onTriggerAnalysis?: () => void
  enabled?: boolean
}

/**
 * Registers global keyboard shortcuts for the triage dashboard.
 * Both shortcuts hijack browser defaults (Ctrl+U = view source, Ctrl+S =
 * save page) so preventDefault is required — that's intentional and scoped
 * to this dashboard's lifetime via the effect cleanup.
 */
export function useKeyboardShortcuts({ onFocusUploader, onTriggerAnalysis, enabled = true }: ShortcutHandlers) {
  useEffect(() => {
    if (!enabled) return

    function handleKeyDown(e: KeyboardEvent) {
      const isModifier = e.ctrlKey || e.metaKey
      if (!isModifier) return

      const target = e.target as HTMLElement | null
      const isTypingField =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)

      if (e.key.toLowerCase() === 'u' && !isTypingField) {
        e.preventDefault()
        onFocusUploader?.()
      } else if (e.key.toLowerCase() === 's') {
        e.preventDefault()
        onTriggerAnalysis?.()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [enabled, onFocusUploader, onTriggerAnalysis])
}
