import { StatusBadge } from '@/components/common/StatusBadge'
import { initials, formatDateTime } from '@/utils/formatters'
import type { ClaimRecord } from '@/types/claim'

interface ClaimsHistoryItemProps {
  claim: ClaimRecord
  active: boolean
  onSelect: (id: string) => void
}

export function ClaimsHistoryItem({ claim, active, onSelect }: ClaimsHistoryItemProps) {
  return (
    <li>
      <button
        onClick={() => onSelect(claim.id)}
        className={`flex w-full items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-colors ${
          active ? 'border-case bg-case-light' : 'border-transparent hover:border-slate-faint hover:bg-paper'
        }`}
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink font-mono text-[11px] font-semibold text-paper">
          {initials(claim.claimantName)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-ink">{claim.claimantName}</span>
          <span className="block truncate font-mono text-[10px] text-slate-light">
            {claim.id} · {formatDateTime(claim.createdAt)}
          </span>
        </span>
        <StatusBadge status={claim.status} />
      </button>
    </li>
  )
}
