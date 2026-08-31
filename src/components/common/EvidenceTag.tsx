import { Camera, FileText, Receipt } from 'lucide-react'
import type { ReactNode } from 'react'

const ICON = {
  photo: Camera,
  form: FileText,
  estimate: Receipt,
} as const

/**
 * The recurring "evidence tag" — the product's signature visual element.
 * Every citation (a photo region, a form field, an estimate row) renders
 * with this same dashed, monospace tag so the chain of custody between
 * photo → form → estimate is instantly recognizable throughout the UI.
 */
export function EvidenceTag({
  kind,
  children,
  onClick,
}: {
  kind: keyof typeof ICON
  children: ReactNode
  onClick?: () => void
}) {
  const Icon = ICON[kind]
  const Comp = onClick ? 'button' : 'span'

  return (
    <Comp
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-md border border-dashed border-slate-light bg-paper px-2 py-1 font-mono text-[11px] text-slate transition-colors ${
        onClick
          ? 'cursor-pointer hover:border-case hover:bg-case-light hover:text-case focus:outline-none focus:ring-2 focus:ring-case'
          : ''
      }`}
    >
      <Icon className="h-3 w-3 shrink-0" strokeWidth={2} aria-hidden />
      {children}
    </Comp>
  )
}
