import { useRef, useState } from 'react'
import { FileSearch, PanelLeftClose, PanelLeftOpen, ShieldCheck } from 'lucide-react'
import { UploadClaims, type UploadClaimsHandle } from './UploadClaims'
import { StatusTracker } from './StatusTracker'
import { ClaimsHistory } from '@/components/ClaimsHistory/ClaimsHistory'
import { TriageResults } from '@/components/TriageResults/TriageResults'
import { ThemeToggle } from '@/components/common/ThemeToggle'
import { useClaims } from '@/context/ClaimsContext'
import { useClaimProcessing } from '@/hooks/useClaimProcessing'
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts'

export function TriageDashboard() {
  const { claims, activeClaim, setActiveClaimId } = useClaims()
  const { startProcessing, isProcessing, liveLog } = useClaimProcessing()
  const [historyOpen, setHistoryOpen] = useState(true)
  const uploaderRef = useRef<UploadClaimsHandle>(null)

  useKeyboardShortcuts({
    onFocusUploader: () => uploaderRef.current?.focusUploader(),
    onTriggerAnalysis: () => uploaderRef.current?.triggerAnalysis(),
    enabled: !isProcessing,
  })

  return (
    <div className="min-h-screen bg-paper bg-grain-fade transition-colors">
      <header className="sticky top-0 z-30 border-b border-slate-faint bg-paper-raised/85 backdrop-blur-md transition-colors">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ink text-paper shadow-card">
              <ShieldCheck className="h-4 w-4" strokeWidth={2.25} />
            </span>
            <div className="min-w-0">
              <h1 className="truncate font-display text-base font-semibold leading-tight text-ink">ClaimSight</h1>
              <p className="truncate font-mono text-[11px] leading-tight text-slate-light">Claims triage console</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              onClick={() => setHistoryOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-faint bg-paper px-3 py-2 text-xs font-medium text-ink transition-colors hover:border-case hover:text-case focus:outline-none focus:ring-2 focus:ring-case"
              aria-pressed={historyOpen}
            >
              {historyOpen ? (
                <PanelLeftClose className="h-3.5 w-3.5" strokeWidth={2} />
              ) : (
                <PanelLeftOpen className="h-3.5 w-3.5" strokeWidth={2} />
              )}
              <span className="hidden sm:inline">History</span>
              <span className="rounded-full bg-slate-faint px-1.5 py-0.5 font-mono text-[10px] text-slate">{claims.length}</span>
            </button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className={`grid grid-cols-1 gap-6 ${historyOpen ? 'lg:grid-cols-[260px_minmax(0,1fr)]' : ''}`}>
          {historyOpen && (
            <aside className="animate-fade-in rounded-xl border border-slate-faint bg-paper-raised p-3 shadow-card transition-colors lg:sticky lg:top-[4.75rem] lg:h-[calc(100vh-6rem)]">
              <ClaimsHistory claims={claims} activeClaimId={activeClaim?.id ?? null} onSelect={setActiveClaimId} />
            </aside>
          )}

          <div className="space-y-6">
            <UploadClaims ref={uploaderRef} isProcessing={isProcessing} onSubmit={startProcessing} />

            {activeClaim && activeClaim.stage !== 'complete' && activeClaim.stage !== 'error' && (
              <StatusTracker stage={activeClaim.stage} />
            )}
            {activeClaim && activeClaim.stage === 'error' && (
              <StatusTracker stage={activeClaim.stage} errorMessage={activeClaim.errorMessage} />
            )}

            {activeClaim ? (
              <TriageResults claim={activeClaim} liveLog={liveLog} />
            ) : (
              <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-slate-faint bg-paper-raised px-6 py-14 text-center transition-colors">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-case-light text-case">
                  <FileSearch className="h-5 w-5" strokeWidth={2} />
                </span>
                <div>
                  <p className="font-display text-sm font-semibold text-ink">No claim selected</p>
                  <p className="mt-1 max-w-sm text-sm text-slate">
                    Upload a claim above, or enable Demo Mode to pre-fill the form and run the pipeline quickly.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
