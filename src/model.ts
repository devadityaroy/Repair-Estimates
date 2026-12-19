export type Details = {
  name: string
  policy: string
  date: string
  address: string
  description: string
}
export type Draft = { details: Details; photos: File[]; claim?: File; estimate?: File; sample?: boolean }
export const empty: Draft = {
  details: { name: '', policy: '', date: '', address: '', description: '' },
  photos: [],
}
export type Line = {
  source: 'claim' | 'estimate' | 'photo' | 'intake'
  text: string
  page?: number
  box?: number[]
  ocr?: boolean
  index?: number
  analyzed?: boolean
  parts?: string[]
}
export type Rate = {
  label: string
  low: number
  high: number
  qty: number
  unit: string
  detail: string
  publisher: string
  url: string
  refs: number[]
  measured: boolean
}
export type Report = {
  lines: Line[]
  notes: string[]
  model: string
  elapsed: number
  findings: { title: string; detail: string; refs: number[]; kind: string }[]
  passed: { label: string; refs: number[] }[]
  items: {
    ref: number
    label: string
    cents: number
    unit: string
    parts: string[]
    matches: number[]
    mentions: number[]
  }[]
  fields: { label: string; value: string; ref: number }[]
  pricing: { rates: Rate[]; quote: null | { ref: number; amount: number }; asOf: string }
}
export type RecordData = {
  scenario?: string[]
  id: string
  created: number
  draft: Draft
  report: Report
}
export const format = (n: number) =>
  n.toLocaleString('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })
export function label(l: Line) {
  if (l.source === 'intake') return 'Your entry'
  if (l.source === 'photo') return 'Photo ' + (l.index! + 1)
  return (l.source === 'claim' ? 'Claim form' : 'Estimate') + ' · p. ' + l.page + (l.ocr ? ' · OCR' : '')
}
export async function assess(draft: Draft, signal: AbortSignal, progress: (stage: string) => void) {
  const body = new FormData()
  body.set('details', JSON.stringify(draft.details))
  for (const key of ['claim', 'estimate'] as const) if (draft[key]) body.set(key, draft[key])
  for (const file of draft.photos) body.append('photo', file)
  const res = await fetch('/api/review', {
    method: 'POST',
    body,
    signal,
    headers: { 'X-ClaimSight': 'review' },
  })
  if (!res.ok) throw Error((await res.text()) || 'Unable to connect to local processing.')
  const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += value
    const lines = buffer.split('\n')
    buffer = lines.pop()!
    for (const s of lines) {
      if (!s) continue
      const event = JSON.parse(s)
      if (event.error) throw Error(event.error)
      if (event.stage) progress(event.stage)
      if (event.report) return event.report as Report
    }
  }
  throw Error('Local processing stopped before the report was complete.')
}
export async function sample(): Promise<Draft> {
  const [photo, claim, estimate] = await Promise.all(
    ['window.webp', 'claim.pdf', 'estimate.pdf'].map(async (name) => {
      const response = await fetch('/sample/' + name)
      if (!response.ok) throw Error('Sample unavailable.')
      const file = await response.blob()
      return new File([file], name, { type: file.type })
    }),
  )
  return {
    sample: true,
    photos: [photo],
    claim,
    estimate,
    details: {
      name: 'Aditi Mehta',
      date: '2026-09-14',
      address: '48 Lake Road, Pune, Maharashtra',
      policy: 'POL-2846',
      description: 'A rock shattered a 12 sq ft living room window. The frame appears intact.',
    },
  }
}
