import { useState } from 'react'
import { ChevronDown, FileJson, FileSpreadsheet } from 'lucide-react'
import { exportReportAsCsv, exportReportAsJson } from '@/services/exportService'
import { useToast } from '@/context/ToastContext'
import type { TriageReport } from '@/types/claim'

interface ExportDataButtonProps {
  report: TriageReport
}

/** Exports the structured triage report data as CSV or JSON for offline analysis. */
export function ExportDataButton({ report }: ExportDataButtonProps) {
  const [open, setOpen] = useState(false)
  const { showToast } = useToast()

  function handleExport(format: 'csv' | 'json') {
    if (format === 'csv') exportReportAsCsv(report)
    else exportReportAsJson(report)
    setOpen(false)
    showToast('success', `Exported as ${format.toUpperCase()}`, `${report.claimId}-triage-report.${format}`)
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1.5 rounded-md border border-slate-faint bg-paper px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-case hover:text-case focus:outline-none focus:ring-2 focus:ring-case"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        Export data
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} strokeWidth={2} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} aria-hidden />
          <div
            role="menu"
            className="absolute right-0 z-20 mt-1.5 w-40 animate-slide-up overflow-hidden rounded-lg border border-slate-faint bg-paper-raised shadow-raised"
          >
            <button
              role="menuitem"
              onClick={() => handleExport('csv')}
              className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-ink transition-colors hover:bg-case-light hover:text-case"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" strokeWidth={2} /> Export as CSV
            </button>
            <button
              role="menuitem"
              onClick={() => handleExport('json')}
              className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-ink transition-colors hover:bg-case-light hover:text-case"
            >
              <FileJson className="h-3.5 w-3.5" strokeWidth={2} /> Export as JSON
            </button>
          </div>
        </>
      )}
    </div>
  )
}
