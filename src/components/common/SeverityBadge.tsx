import type { Severity } from '@/types/claim'

const CONFIG: Record<Severity, { label: string; className: string }> = {
  high: { label: 'High', className: 'bg-rust text-paper' },
  medium: { label: 'Medium', className: 'bg-amber text-paper' },
  low: { label: 'Low', className: 'bg-slate text-paper' },
}

export function SeverityBadge({ severity }: { severity: Severity }) {
  const { label, className } = CONFIG[severity]
  return (
    <span className={`inline-block rounded px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${className}`}>
      {label}
    </span>
  )
}
