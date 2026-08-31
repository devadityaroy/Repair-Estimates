import type { TriageReport } from '@/types/claim'

function download(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

/** Exports the structured triage report as pretty-printed JSON. */
export function exportReportAsJson(report: TriageReport) {
  download(`${report.claimId}-triage-report.json`, JSON.stringify(report, null, 2), 'application/json')
}

function csvEscape(value: string | number): string {
  const str = String(value)
  if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`
  return str
}

/**
 * Exports a flattened CSV: one row per inconsistency, with the report-level
 * fields repeated on each row so the file stands alone for spreadsheet
 * analysis. Also appends a summary header block.
 */
export function exportReportAsCsv(report: TriageReport) {
  const headerRows = [
    ['Claim ID', report.claimId],
    ['Confidence Score', String(report.confidenceScore)],
    ['Generated At', report.generatedAt],
    ['Summary', report.summary],
    [],
  ]

  const columns = ['Severity', 'Summary', 'Explanation', 'Photo Citation', 'Form Field Citation', 'Estimate Line Citation']
  const rows =
    report.inconsistencies.length > 0
      ? report.inconsistencies.map((inc) => [
          inc.severity,
          inc.summary,
          inc.explanation,
          inc.photoCitation ? `${inc.photoCitation.photoLabel} (bbox ${JSON.stringify(inc.photoCitation.bbox)})` : '',
          inc.formCitation ? `${inc.formCitation.fieldName} = "${inc.formCitation.value}"` : '',
          inc.estimateCitation
            ? `Row ${inc.estimateCitation.rowIndex}: ${inc.estimateCitation.description} ($${inc.estimateCitation.amount})`
            : '',
        ])
      : [['—', 'No inconsistencies detected', '', '', '', '']]

  const csvLines = [
    ...headerRows.map((r) => r.map(csvEscape).join(',')),
    columns.map(csvEscape).join(','),
    ...rows.map((r) => r.map(csvEscape).join(',')),
  ]

  download(`${report.claimId}-triage-report.csv`, csvLines.join('\n'), 'text/csv')
}
