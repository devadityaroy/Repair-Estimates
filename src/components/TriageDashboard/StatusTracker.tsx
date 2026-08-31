import { Check, Loader2, ScanSearch, TriangleAlert, UploadCloud, FileSearch2, GitCompareArrows } from 'lucide-react'
import { ProgressBar } from '@/components/common/ProgressBar'
import { STAGE_LABELS, STAGE_ORDER, type ProcessingStage } from '@/types/claim'

interface StatusTrackerProps {
  stage: ProcessingStage
  errorMessage?: string
}

const STAGE_ICON: Record<(typeof STAGE_ORDER)[number], typeof UploadCloud> = {
  uploading: UploadCloud,
  'analyzing-photos': ScanSearch,
  'extracting-documents': FileSearch2,
  'cross-checking': GitCompareArrows,
}

/** STAGE_ORDER only contains the 4 in-flight stages; 'idle'/'complete'/'error' correctly return -1 here. */
function indexOfStage(stage: ProcessingStage): number {
  return (STAGE_ORDER as readonly ProcessingStage[]).indexOf(stage)
}

function stageProgress(stage: ProcessingStage): number {
  if (stage === 'idle') return 0
  if (stage === 'complete') return 100
  if (stage === 'error') return 100
  const idx = indexOfStage(stage)
  if (idx === -1) return 0
  // Each stage occupies an even slice; show the slice as "in progress" (half-filled feel via +0.5).
  return ((idx + 0.6) / STAGE_ORDER.length) * 100
}

export function StatusTracker({ stage, errorMessage }: StatusTrackerProps) {
  const activeIdx = indexOfStage(stage)

  return (
    <div className="animate-fade-in rounded-xl border border-slate-faint bg-paper-raised p-5 shadow-card transition-colors">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display text-sm font-semibold text-ink">Pipeline status</h3>
        <span className="rounded-full bg-paper px-2 py-0.5 font-mono text-[11px] uppercase tracking-wider text-slate">
          {stage === 'error' ? 'Failed' : STAGE_LABELS[stage]}
        </span>
      </div>

      <div className="mt-3">
        <ProgressBar value={stageProgress(stage)} tone={stage === 'error' ? 'rust' : 'case'} />
      </div>

      <ol className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {STAGE_ORDER.map((s, idx) => {
          const isDone = stage === 'complete' || (activeIdx > -1 && idx < activeIdx)
          const isActive = s === stage
          const isFailed = stage === 'error' && idx === Math.max(activeIdx, 0)
          const StageIcon = STAGE_ICON[s]
          return (
            <li
              key={s}
              className={`flex items-center gap-2 rounded-md border px-2.5 py-2 text-xs transition-colors ${
                isFailed
                  ? 'border-rust/40 bg-rust-light text-rust'
                  : isActive
                    ? 'border-case/40 bg-case-light text-case'
                    : isDone
                      ? 'border-teal/30 bg-teal-light text-teal'
                      : 'border-slate-faint bg-paper text-slate-light'
              }`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                  isFailed
                    ? 'bg-rust text-white'
                    : isActive
                      ? 'bg-case text-white'
                      : isDone
                        ? 'bg-teal text-white'
                        : 'bg-slate-faint text-slate'
                }`}
                aria-hidden
              >
                {isFailed ? (
                  <TriangleAlert className="h-3 w-3" strokeWidth={2.5} />
                ) : isActive ? (
                  <Loader2 className="h-3 w-3 animate-spin" strokeWidth={2.5} />
                ) : isDone ? (
                  <Check className="h-3 w-3" strokeWidth={2.5} />
                ) : (
                  <StageIcon className="h-3 w-3" strokeWidth={2} />
                )}
              </span>
              <span className="truncate font-medium">{STAGE_LABELS[s]}</span>
            </li>
          )
        })}
      </ol>

      {stage === 'error' && errorMessage && (
        <p className="mt-3 rounded-md border border-rust/30 bg-rust-light px-3 py-2 text-xs text-rust">{errorMessage}</p>
      )}
    </div>
  )
}
