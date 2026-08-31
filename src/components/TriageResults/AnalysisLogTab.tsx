import { STAGE_LABELS, type AnalysisLogEntry } from '@/types/claim'
import { formatMs } from '@/utils/formatters'

interface AnalysisLogTabProps {
  entries: AnalysisLogEntry[]
}

const STAGE_DOT: Record<AnalysisLogEntry['stage'], string> = {
  idle: 'bg-slate-faint',
  uploading: 'bg-case',
  'analyzing-photos': 'bg-case',
  'extracting-documents': 'bg-case',
  'cross-checking': 'bg-case',
  complete: 'bg-teal',
  error: 'bg-rust',
}

/**
 * Raw, step-by-step trace of every tool the cross-verification agent
 * invoked — object detection, depth estimation, document/table QA, VQA,
 * and the grounded synthesis + verification pass. This is the debugging
 * surface an engineer reaches for when the report looks wrong.
 */
export function AnalysisLogTab({ entries }: AnalysisLogTabProps) {
  if (entries.length === 0) {
    return <p className="rounded-md border border-slate-faint bg-paper p-4 text-sm text-slate">No log entries yet.</p>
  }

  return (
    <ol className="relative space-y-0 border-l border-slate-faint pl-5">
      {entries.map((entry) => (
        <li key={entry.id} className="relative pb-5 last:pb-0">
          <span
            className={`absolute -left-[25px] top-1 h-2.5 w-2.5 rounded-full ring-4 ring-paper-raised ${STAGE_DOT[entry.stage]}`}
            aria-hidden
          />
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
            <span className="font-mono text-xs font-semibold text-ink">{entry.tool}</span>
            <span className="font-mono text-[10px] text-slate-light">
              {STAGE_LABELS[entry.stage]} · {formatMs(entry.durationMs)}
            </span>
          </div>
          <p className="mt-1 font-mono text-[11px] text-slate">
            <span className="text-slate-light">in </span>
            {entry.input}
          </p>
          <p className="mt-0.5 font-mono text-[11px] leading-relaxed text-ink">
            <span className="text-slate-light">out </span>
            {entry.output}
          </p>
        </li>
      ))}
    </ol>
  )
}
