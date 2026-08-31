import { forwardRef, useImperativeHandle, useMemo, useState } from 'react'
import { FileText, Receipt } from 'lucide-react'
import type { EstimateLineItem, FormFieldCitation, UploadedFile } from '@/types/claim'
import { formatCurrency } from '@/utils/formatters'

export interface PDFViewerHandle {
  openEstimateRow: (rowIndex: number) => void
  openClaimForm: () => void
}

interface PDFViewerPanelProps {
  claimForm: UploadedFile | null
  estimate: UploadedFile | null
  estimateLineItems: EstimateLineItem[]
  formFields: FormFieldCitation[]
}

type DocKey = 'claim-form' | 'repair-estimate'

/**
 * Renders the source PDF using the browser's native PDF viewer inside an
 * <iframe>/<object>, and drives navigation via the `#page=N` URL fragment
 * that Chrome, Firefox, and Edge all honor. A citation click sets the
 * active document + page and highlights the referenced row/field in the
 * side panel — a real backend would supply the exact bbox/page from the
 * Document QA / Table QA tools rather than the page-1 default used here.
 */
export const PDFViewerPanel = forwardRef<PDFViewerHandle, PDFViewerPanelProps>(function PDFViewerPanel(
  { claimForm, estimate, estimateLineItems, formFields },
  ref,
) {
  const [activeDoc, setActiveDoc] = useState<DocKey>('repair-estimate')
  const [page, setPage] = useState(1)
  const [highlightRow, setHighlightRow] = useState<number | null>(null)

  useImperativeHandle(ref, () => ({
    openEstimateRow: (rowIndex: number) => {
      setActiveDoc('repair-estimate')
      setPage(1)
      setHighlightRow(rowIndex)
    },
    openClaimForm: () => {
      setActiveDoc('claim-form')
      setPage(1)
      setHighlightRow(null)
    },
  }))

  const activeFile = activeDoc === 'claim-form' ? claimForm : estimate
  const objectUrl = useMemo(() => (activeFile ? URL.createObjectURL(activeFile.file) : null), [activeFile])

  if (!claimForm && !estimate) {
    return (
      <p className="rounded-md border border-slate-faint bg-paper p-4 text-sm text-slate">
        No documents were submitted with this claim.
      </p>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
      <div className="overflow-hidden rounded-lg border border-slate-faint bg-paper transition-colors">
        <div className="flex items-center justify-between border-b border-slate-faint bg-paper-raised px-3 py-2">
          <div className="flex gap-1.5">
            <button
              onClick={() => {
                setActiveDoc('claim-form')
                setHighlightRow(null)
              }}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                activeDoc === 'claim-form' ? 'bg-case text-white' : 'text-slate hover:bg-slate-faint'
              }`}
              disabled={!claimForm}
            >
              <FileText className="h-3 w-3" strokeWidth={2} /> Claim form
            </button>
            <button
              onClick={() => setActiveDoc('repair-estimate')}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                activeDoc === 'repair-estimate' ? 'bg-case text-white' : 'text-slate hover:bg-slate-faint'
              }`}
              disabled={!estimate}
            >
              <Receipt className="h-3 w-3" strokeWidth={2} /> Repair estimate
            </button>
          </div>
          <span className="font-mono text-[10px] text-slate-light">page {page}</span>
        </div>

        {objectUrl ? (
          <object data={`${objectUrl}#page=${page}`} type="application/pdf" className="h-[480px] w-full">
            <p className="p-4 text-sm text-slate">
              Your browser can&apos;t preview PDFs inline.{' '}
              <a href={objectUrl} target="_blank" rel="noreferrer" className="text-case underline">
                Open the file directly
              </a>
              .
            </p>
          </object>
        ) : (
          <p className="p-4 text-sm text-slate">This document wasn&apos;t submitted with the claim.</p>
        )}
      </div>

      <div className="space-y-3">
        <div>
          <p className="mb-1.5 font-mono text-[11px] uppercase tracking-wider text-slate">Claim form fields</p>
          <ul className="space-y-1 rounded-md border border-slate-faint bg-paper p-2.5 text-xs">
            {formFields.map((f) => (
              <li key={f.fieldName} className="flex justify-between gap-2">
                <span className="text-slate">{f.fieldName}</span>
                <span className="truncate text-right text-ink">{f.value}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="mb-1.5 font-mono text-[11px] uppercase tracking-wider text-slate">Estimate line items</p>
          <ul className="space-y-1">
            {estimateLineItems.map((item) => (
              <li
                key={item.rowIndex}
                className={`rounded-md border px-2.5 py-1.5 text-xs transition-colors ${
                  highlightRow === item.rowIndex
                    ? 'border-case bg-case-light'
                    : item.plausible
                      ? 'border-slate-faint bg-paper'
                      : 'border-rust/30 bg-rust-light'
                }`}
              >
                <div className="flex justify-between gap-2">
                  <span className="text-ink">Row {item.rowIndex}</span>
                  <span className="font-mono text-slate">{formatCurrency(item.amount)}</span>
                </div>
                <p className="mt-0.5 text-slate">{item.description}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
})
