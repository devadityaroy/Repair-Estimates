import type { ClaimStatus } from '@/types/claim'

const CONFIG: Record<ClaimStatus, { label: string; className: string }> = {
  processing: { label: 'Processing', className: 'bg-case-light text-case border-case/30' },
  clear: { label: 'Clear', className: 'bg-teal-light text-teal border-teal/30' },
  flagged: { label: 'Flagged', className: 'bg-rust-light text-rust border-rust/30' },
  error: { label: 'Failed', className: 'bg-amber-light text-amber border-amber/30' },
}

export function StatusBadge({ status }: { status: ClaimStatus }) {
  const { label, className } = CONFIG[status]
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider ${className}`}
    >
      {status === 'processing' && (
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" aria-hidden />
      )}
      {label}
    </span>
  )
}
