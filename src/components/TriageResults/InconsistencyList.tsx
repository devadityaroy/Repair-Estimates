import { SeverityBadge } from '@/components/common/SeverityBadge'
import { EvidenceTag } from '@/components/common/EvidenceTag'
import type { Inconsistency } from '@/types/claim'
import { formatCurrency } from '@/utils/formatters'

interface InconsistencyListProps {
  inconsistencies: Inconsistency[]
  onViewPhoto: (photoId: string) => void
  onViewEstimateRow: (rowIndex: number) => void
}

export function InconsistencyList({ inconsistencies, onViewPhoto, onViewEstimateRow }: InconsistencyListProps) {
  if (inconsistencies.length === 0) {
    return (
      <div className="rounded-lg border border-teal/30 bg-teal-light px-4 py-6 text-center transition-colors">
        <p className="font-display text-sm font-semibold text-teal">No inconsistencies detected</p>
        <p className="mt-1 text-xs text-teal/80">
          Every line item is consistent with the detected damage severity across all submitted photos.
        </p>
      </div>
    )
  }

  return (
    <ul className="space-y-3">
      {inconsistencies.map((inc, i) => (
        <li key={inc.id} className="rounded-lg border border-slate-faint bg-paper p-4 transition-colors">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 font-mono text-xs text-slate-light">#{i + 1}</span>
              <p className="text-sm font-medium text-ink">{inc.summary}</p>
            </div>
            <SeverityBadge severity={inc.severity} />
          </div>
          <p className="mt-2 pl-6 text-sm leading-relaxed text-slate">{inc.explanation}</p>

          <div className="mt-3 flex flex-wrap gap-2 pl-6">
            {inc.photoCitation && (
              <EvidenceTag kind="photo" onClick={() => onViewPhoto(inc.photoCitation!.photoId)}>
                {inc.photoCitation.photoLabel} · region
              </EvidenceTag>
            )}
            {inc.formCitation && (
              <EvidenceTag kind="form">
                {inc.formCitation.fieldName}: &ldquo;{inc.formCitation.value}&rdquo;
              </EvidenceTag>
            )}
            {inc.estimateCitation && (
              <EvidenceTag kind="estimate" onClick={() => onViewEstimateRow(inc.estimateCitation!.rowIndex)}>
                Row {inc.estimateCitation.rowIndex} · {formatCurrency(inc.estimateCitation.amount)}
              </EvidenceTag>
            )}
          </div>
        </li>
      ))}
    </ul>
  )
}
