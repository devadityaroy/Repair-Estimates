import { jsPDF } from 'jspdf'
import type { ClaimRecord, TriageReport } from '@/types/claim'
import { formatCurrency, formatDateTime } from '@/utils/formatters'

const MARGIN = 48
const PAGE_WIDTH = 612 // US Letter, points

function addWrappedText(doc: jsPDF, text: string, x: number, y: number, maxWidth: number, lineHeight = 14): number {
  const lines = doc.splitTextToSize(text, maxWidth)
  doc.text(lines, x, y)
  return y + lines.length * lineHeight
}

/**
 * Generates a structured, offline-readable PDF summary of a triage report
 * using jsPDF (pure client-side, no server round-trip). This stands in for
 * a "generate a PDF" backend endpoint — the layout logic here is exactly
 * what a template-based server-side renderer would need too.
 */
export function generateTriagePdf(claim: ClaimRecord): jsPDF {
  const report = claim.report as TriageReport
  const doc = new jsPDF({ unit: 'pt', format: 'letter' })
  let y = MARGIN

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(18)
  doc.text('ClaimSight — Triage Report', MARGIN, y)
  y += 22

  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(90, 97, 108)
  doc.text(`Claim ${report.claimId}  ·  Generated ${formatDateTime(report.generatedAt)}`, MARGIN, y)
  y += 26
  doc.setTextColor(28, 36, 48)

  // Confidence score
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.text('Confidence Score', MARGIN, y)
  doc.setFont('helvetica', 'normal')
  doc.text(`${report.confidenceScore}/100`, PAGE_WIDTH - MARGIN - 40, y)
  y += 16

  doc.setFontSize(10)
  y = addWrappedText(doc, report.summary, MARGIN, y, PAGE_WIDTH - MARGIN * 2)
  y += 12

  // Claimant details
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.text('Claim Details', MARGIN, y)
  y += 16
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  report.formFields.forEach((f) => {
    if (y > 720) {
      doc.addPage()
      y = MARGIN
    }
    doc.setFont('helvetica', 'bold')
    doc.text(`${f.fieldName}:`, MARGIN, y)
    doc.setFont('helvetica', 'normal')
    y = addWrappedText(doc, f.value, MARGIN + 140, y, PAGE_WIDTH - MARGIN * 2 - 140)
    y += 2
  })
  y += 10

  // Estimate line items
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.text('Repair Estimate Line Items', MARGIN, y)
  y += 16
  doc.setFontSize(10)
  report.estimateLineItems.forEach((item) => {
    if (y > 720) {
      doc.addPage()
      y = MARGIN
    }
    doc.setFont('helvetica', item.plausible ? 'normal' : 'bold')
    doc.setTextColor(item.plausible ? 28 : 166, item.plausible ? 36 : 64, item.plausible ? 48 : 46)
    doc.text(`Row ${item.rowIndex} · ${item.plausible ? 'Plausible' : 'Flagged'}`, MARGIN, y)
    doc.setTextColor(28, 36, 48)
    doc.setFont('helvetica', 'normal')
    y = addWrappedText(doc, `${item.description} — ${formatCurrency(item.amount)}`, MARGIN, y + 13, PAGE_WIDTH - MARGIN * 2)
    y += 8
  })
  y += 10

  // Inconsistencies
  if (y > 650) {
    doc.addPage()
    y = MARGIN
  }
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.text(`Flagged Inconsistencies (${report.inconsistencies.length})`, MARGIN, y)
  y += 16
  doc.setFontSize(10)

  if (report.inconsistencies.length === 0) {
    doc.setFont('helvetica', 'normal')
    doc.text('None detected.', MARGIN, y)
    y += 14
  }

  report.inconsistencies.forEach((inc, i) => {
    if (y > 680) {
      doc.addPage()
      y = MARGIN
    }
    doc.setFont('helvetica', 'bold')
    doc.text(`${i + 1}. [${inc.severity.toUpperCase()}] ${inc.summary}`, MARGIN, y)
    y += 14
    doc.setFont('helvetica', 'normal')
    y = addWrappedText(doc, inc.explanation, MARGIN, y, PAGE_WIDTH - MARGIN * 2)
    if (inc.photoCitation) {
      doc.setFont('helvetica', 'italic')
      y = addWrappedText(
        doc,
        `Cites: ${inc.photoCitation.photoLabel} (region), form field "${inc.formCitation?.fieldName}", estimate row ${inc.estimateCitation?.rowIndex}.`,
        MARGIN,
        y + 2,
        PAGE_WIDTH - MARGIN * 2,
      )
      doc.setFont('helvetica', 'normal')
    }
    y += 14
  })

  return doc
}
