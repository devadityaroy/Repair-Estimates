import { useRef, useState } from 'react'
import { LayoutGrid, Images, FileStack, ScrollText } from 'lucide-react'
import { ConfidenceScore } from './ConfidenceScore'
import { InconsistencyList } from './InconsistencyList'
import { PhotoLightbox, type PhotoLightboxHandle } from './PhotoLightbox'
import { PDFViewerPanel, type PDFViewerHandle } from './PDFViewerPanel'
import { AnalysisLogTab } from './AnalysisLogTab'
import { DownloadReportButton } from './DownloadReportButton'
import { ExportDataButton } from './ExportDataButton'
import { StatusBadge } from '@/components/common/StatusBadge'
import type { AnalysisLogEntry, ClaimRecord } from '@/types/claim'
import { formatDateTime } from '@/utils/formatters'

interface TriageResultsProps {
  claim: ClaimRecord
  /** Live log entries while a claim is still processing (report isn't final yet). */
  liveLog?: AnalysisLogEntry[]
}

type TabKey = 'overview' | 'photos' | 'documents' | 'log'

const TABS: { key: TabKey; label: string; icon: typeof LayoutGrid }[] = [
  { key: 'overview', label: 'Overview', icon: LayoutGrid },
  { key: 'photos', label: 'Photos', icon: Images },
  { key: 'documents', label: 'Documents', icon: FileStack },
  { key: 'log', label: 'Analysis Log', icon: ScrollText },
]

export function TriageResults({ claim, liveLog }: TriageResultsProps) {
  const [tab, setTab] = useState<TabKey>('overview')
  const lightboxRef = useRef<PhotoLightboxHandle>(null)
  const pdfViewerRef = useRef<PDFViewerHandle>(null)

  const report = claim.report
  const log = report?.analysisLog ?? liveLog ?? []

  function goToPhoto(photoId: string) {
    setTab('photos')
    // Let the tab paint before opening the lightbox overlay.
    requestAnimationFrame(() => lightboxRef.current?.open(photoId))
  }

  function goToEstimateRow(rowIndex: number) {
    setTab('documents')
    requestAnimationFrame(() => pdfViewerRef.current?.openEstimateRow(rowIndex))
  }

  return (
    <div className="rounded-xl border border-slate-faint bg-paper-raised shadow-card transition-colors">
      <div className="flex flex-col gap-3 border-b border-slate-faint p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="truncate font-display text-lg font-semibold text-ink">{claim.claimantName}</h2>
            <StatusBadge status={claim.status} />
          </div>
          <p className="mt-0.5 truncate font-mono text-xs text-slate-light">
            {claim.id} · {claim.report ? `Generated ${formatDateTime(claim.report.generatedAt)}` : 'Processing…'}
          </p>
        </div>
        {report && (
          <div className="flex shrink-0 items-center gap-2">
            <ExportDataButton report={report} />
            <DownloadReportButton claim={claim} />
          </div>
        )}
      </div>

      {claim.status === 'error' ? (
        <div className="p-5">
          <div className="rounded-md border border-rust/30 bg-rust-light p-4 text-sm text-rust">
            <p className="font-semibold">Triage failed</p>
            <p className="mt-1">{claim.errorMessage}</p>
          </div>
        </div>
      ) : !report ? (
        <div className="p-5">
          <p className="text-sm text-slate">This claim is still processing — results will appear here once cross-checking completes.</p>
          {log.length > 0 && (
            <div className="mt-4">
              <AnalysisLogTab entries={log} />
            </div>
          )}
        </div>
      ) : (
        <>
          <nav className="flex gap-1 overflow-x-auto px-3 pt-2" role="tablist">
            {TABS.map((t) => {
              const Icon = t.icon
              const isActive = tab === t.key
              return (
                <button
                  key={t.key}
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setTab(t.key)}
                  className={`relative flex items-center gap-1.5 whitespace-nowrap rounded-t-md px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive ? 'text-case' : 'text-slate hover:text-ink'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={2} />
                  {t.label}
                  {t.key === 'photos' && report.photos.length > 0 && (
                    <span className="text-xs text-slate-light">{report.photos.length}</span>
                  )}
                  {t.key === 'log' && <span className="text-xs text-slate-light">{report.analysisLog.length}</span>}
                  {isActive && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-case" aria-hidden />}
                </button>
              )
            })}
          </nav>
          <div className="border-b border-slate-faint" />

          <div className="animate-fade-in p-5">
            {tab === 'overview' && (
              <div className="space-y-5">
                <ConfidenceScore score={report.confidenceScore} />
                <p className="text-sm leading-relaxed text-ink">{report.summary}</p>
                <div>
                  <h3 className="mb-2 font-mono text-[11px] uppercase tracking-wider text-slate">
                    Inconsistencies ({report.inconsistencies.length})
                  </h3>
                  <InconsistencyList
                    inconsistencies={report.inconsistencies}
                    onViewPhoto={goToPhoto}
                    onViewEstimateRow={goToEstimateRow}
                  />
                </div>
              </div>
            )}

            {tab === 'photos' && <PhotoLightbox ref={lightboxRef} photos={report.photos} inconsistencies={report.inconsistencies} />}

            {tab === 'documents' && (
              <PDFViewerPanel
                ref={pdfViewerRef}
                claimForm={claim.files?.claimForm ?? null}
                estimate={claim.files?.estimate ?? null}
                estimateLineItems={report.estimateLineItems}
                formFields={report.formFields}
              />
            )}

            {tab === 'log' && <AnalysisLogTab entries={report.analysisLog} />}
          </div>
        </>
      )}
    </div>
  )
}
