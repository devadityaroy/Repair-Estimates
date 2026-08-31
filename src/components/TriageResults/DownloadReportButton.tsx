import { useState } from 'react'
import { Download, Loader2 } from 'lucide-react'
import { useToast } from '@/context/ToastContext'
import type { ClaimRecord } from '@/types/claim'

interface DownloadReportButtonProps {
  claim: ClaimRecord
}

/**
 * Generates and downloads a structured PDF summary of the triage report,
 * client-side. jsPDF (and its transitive html2canvas/dompurify deps) is
 * ~250KB, so it's dynamically imported here rather than bundled into the
 * initial page load — most sessions never click this button.
 */
export function DownloadReportButton({ claim }: DownloadReportButtonProps) {
  const [isGenerating, setIsGenerating] = useState(false)
  const { showToast } = useToast()

  async function handleDownload() {
    if (!claim.report) return
    setIsGenerating(true)
    try {
      const { generateTriagePdf } = await import('@/services/pdfReportGenerator')
      const doc = generateTriagePdf(claim)
      doc.save(`${claim.id}-triage-report.pdf`)
      showToast('success', 'Report downloaded', `${claim.id}-triage-report.pdf`)
    } catch {
      showToast('error', "Couldn't generate the PDF", 'Please try again.')
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <button
      onClick={handleDownload}
      disabled={isGenerating || !claim.report}
      className="inline-flex items-center gap-1.5 rounded-md border border-slate-faint bg-paper px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-case hover:text-case disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-case"
    >
      {isGenerating ? <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2} /> : <Download className="h-3.5 w-3.5" strokeWidth={2} />}
      {isGenerating ? 'Generating…' : 'Download report'}
    </button>
  )
}
