import { useState } from 'react'
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Download,
  Sheet,
  FileSearch,
  Printer,
  TriangleAlert,
} from 'lucide-react'
import { format, label, type Line, type RecordData } from './model'
import { download, Picture, Source } from './Source'
export function Results({
  record,
  edit,
  save,
  saved,
}: {
  record: RecordData
  edit: () => void
  save: (scenario: string[]) => void
  saved: boolean
}) {
  const { report: r, draft } = record
  const { rates, quote, asOf } = r.pricing
  const [line, show] = useState<Line>()
  const [quantities, change] = useState(record.scenario ?? rates.map((x) => String(x.qty)))
  const dirty = quantities.some((q, i) => q !== (record.scenario?.[i] ?? String(rates[i].qty)))
  const valid = quantities.every((q) => Number(q) > 0 && Number(q) <= 100000)
  function csv() {
    const rows = [
      ['Check', 'Finding', 'Details', 'Evidence'],
      ...r.findings.map((f) => [
        f.kind,
        f.title,
        f.detail,
        f.refs.map((i) => label(r.lines[i]) + ' — ' + r.lines[i].text).join(' | '),
      ]),
      ...r.passed.map((p) => [
        'Match',
        p.label,
        '',
        p.refs.map((i) => label(r.lines[i]) + ' — ' + r.lines[i].text).join(' | '),
      ]),
    ]
    const text = rows
      .map((row) => row.map((s) => '"' + s.replace(/"/g, '""') + '"').join(','))
      .join('\r\n')
    download(
      new Blob(['\ufeff', text], { type: 'text/csv;charset=utf-8' }),
      'ClaimSight-' + record.id + '.csv',
    )
  }
  const title = draft.details.name || r.fields.find((f) => f.label === 'Claimant name')?.value
  function cite(refs: number[]) {
    return (
      <div className="citations">
        {refs.map((id) => (
          <button key={id} onClick={() => show(r.lines[id])}>
            <span>
              {label(r.lines[id])} · {id + 1}
            </span>
            {r.lines[id].text}
          </button>
        ))}
      </div>
    )
  }
  function links(refs: number[]) {
    return (
      <div className="sourceLinks">
        {refs.map((id) => (
          <button key={id} title={r.lines[id].text} onClick={() => show(r.lines[id])}>
            {label(r.lines[id])} · {id + 1}
          </button>
        ))}
      </div>
    )
  }
  const photoIds = r.lines.flatMap((l, i) => (l.source === 'photo' ? [i] : []))
  const scope = [
    draft.details.description.trim() ? 'Description' : '',
    draft.photos.length ? draft.photos.length + ' photo' + (draft.photos.length === 1 ? '' : 's') : '',
    draft.claim ? 'claim form' : '',
    draft.estimate ? 'repair estimate' : '',
  ].filter(Boolean)
  return (
    <>
      <div className="heading">
        <div>
          <h1>Assessment report</h1>
          <p>
            {draft.sample ? 'Sample · ' : ''}
            {title ? title + ' · ' : ''}
            {new Date(record.created).toLocaleString('en-IN')} · {r.elapsed < 0.01 ? '<0.01' : r.elapsed}{' '}
            s
          </p>
        </div>
        <div className="tools hidePrint">
          <button className="btn" onClick={edit}>
            <ArrowLeft />
            Refine
          </button>
          <button
            className="btn"
            onClick={() => save(quantities)}
            disabled={(saved && !dirty) || !valid}
          >
            <Bookmark />
            {saved && !dirty ? 'Saved' : 'Save locally'}
          </button>
          <button
            className="btn"
            title="Export JSON"
            aria-label="Export JSON"
            onClick={() =>
              download(
                new Blob(
                  [
                    JSON.stringify(
                      {
                        created: record.created,
                        details: draft.details,
                        report: r,
                        scenarioQuantities: quantities,
                      },
                      null,
                      2,
                    ),
                  ],
                  { type: 'application/json' },
                ),
                'ClaimSight-' + record.id + '.json',
              )
            }
          >
            <Download />
          </button>
          {r.findings.length + r.passed.length > 0 && (
            <button
              className="btn"
              title="Export checks as CSV"
              aria-label="Export checks as CSV"
              onClick={csv}
            >
              <Sheet />
            </button>
          )}
          <button
            className="btn"
            title="Print or save PDF"
            aria-label="Print or save PDF"
            onClick={() => window.print()}
          >
            <Printer />
          </button>
        </div>
      </div>
      <div className="columns report">
        <div className="stack">
          <section className="panel">
            <h2>
              <FileSearch />
              Repair estimate
            </h2>
            {quote && (
              <div className="entry">
                <small>Submitted total · unverified</small>
                <h3 className="amount">{format(quote.amount)}</h3>
                {cite([quote.ref])}
              </div>
            )}
            {rates.map((rate, i) => {
              const q = Number(quantities[i])
              const changed = rate.qty !== q
              return (
                <div className="entry" key={rate.label}>
                  <strong>{rate.label}</strong>
                  <small>
                    {changed
                      ? 'Edited quantity'
                      : rate.measured
                        ? 'Based on supplied measurements'
                        : 'Illustrative range · quantity assumed'}
                  </small>
                  <h3 className="amount">
                    {q > 0 && q <= 100000
                      ? format(q * rate.low) + ' – ' + format(q * rate.high)
                      : 'Enter a valid quantity'}
                  </h3>
                  <div className="qty">
                    <input
                      aria-label={rate.label + ' quantity'}
                      type="number"
                      min="0.01"
                      step="any"
                      max="100000"
                      value={quantities[i]}
                      onChange={(e) => change(quantities.map((x, j) => (j === i ? e.target.value : x)))}
                    />
                    {rate.unit} × {format(rate.low)}–{format(rate.high)} per {rate.unit}
                  </div>
                  <p>
                    {changed
                      ? 'Your adjusted scenario.'
                      : rate.measured
                        ? ''
                        : 'Edit the quantity to match the damage.'}{' '}
                    {rate.detail}
                  </p>
                  <small>
                    Rate source ·{' '}
                    <a href={rate.url} target="_blank" rel="noreferrer">
                      {rate.publisher}
                    </a>{' '}
                    · {asOf}
                  </small>
                  {links(rate.refs)}
                </div>
              )
            })}
            {!rates.length && (
              <p>
                {quote
                  ? 'No independent rate matches the submitted scope.'
                  : 'Insufficient evidence for a supported INR estimate. Describe the damaged part and size, or add an itemised quote.'}
              </p>
            )}
            <p className="muted">
              Reference ranges cover only the named work. Local prices and minimum charges vary. Confirm
              with a repairer before making a claim decision.
            </p>
          </section>
          <section className="panel">
            <h2>
              <TriangleAlert />
              Review findings <small>{r.findings.length}</small>
            </h2>
            {r.findings.length === 0 && (
              <p>
                No conflicts surfaced in the available checks. Missing evidence and unrecognised details
                may leave issues unresolved.
              </p>
            )}
            {r.findings.map((f, i) => (
              <article className="entry" key={i}>
                <small className="flag">{f.kind}</small>
                <h3>{f.title}</h3>
                <p>{f.detail}</p>
                {cite(f.refs)}
              </article>
            ))}
            {!!r.passed.length && (
              <details className="checks">
                <summary>
                  <CheckCircle2 />
                  {r.passed.length} matching checks
                </summary>
                {r.passed.map((p, i) => (
                  <div key={i} className="entry">
                    <strong>{p.label}</strong>
                    {cite(p.refs)}
                  </div>
                ))}
              </details>
            )}
          </section>
        </div>
        <aside className="stack">
          <section className="panel">
            <h2>Evidence reviewed</h2>
            <p>{scope.join(' · ')}</p>
            {photoIds.map((i) => (
              <button key={i} className="photoResult" onClick={() => show(r.lines[i])}>
                <Picture file={draft.photos[r.lines[i].index!]} />
                <span>
                  <strong>{label(r.lines[i])}</strong>
                  {r.lines[i].text}
                </span>
              </button>
            ))}
            {!!photoIds.length && (
              <small>{r.model} · Confirm visual observations against the originals.</small>
            )}
            {r.notes.map((s, i) => (
              <p className="notice" key={i}>
                {s}
              </p>
            ))}
            {(!draft.claim || !draft.estimate || !draft.photos.length) && (
              <p className="notice">
                Add{' '}
                {new Intl.ListFormat('en-IN', { type: 'disjunction' }).format(
                  [
                    !draft.claim ? 'a claim form' : '',
                    !draft.estimate ? 'a repair estimate' : '',
                    !draft.photos.length ? 'damage photos' : '',
                  ].filter(Boolean),
                )}{' '}
                to cross-check more of the evidence.
              </p>
            )}
          </section>
          {!!r.items.length && (
            <section className="panel">
              <h2>Estimate lines</h2>
              {r.items.map((item) => (
                <div key={item.ref} className="entry">
                  {cite([item.ref])}
                  <p>
                    {item.parts.length
                      ? (item.mentions.length
                          ? 'Mentioned in loss details'
                          : 'No matching term in loss details') +
                        ' · ' +
                        (item.matches.length
                          ? 'Photo term match'
                          : photoIds.some((id) => r.lines[id].analyzed)
                            ? 'No visual match'
                            : 'No photo comparison')
                      : 'Manual scope review'}
                  </p>
                  {links(item.mentions.concat(item.matches))}
                </div>
              ))}
              <small>
                Matching terms indicate overlap only. They do not establish cost or repair necessity.
              </small>
            </section>
          )}
          {r.lines.some((l) => l.source !== 'photo') && (
            <section className="panel hidePrint">
              <h2>Source text</h2>
              {(['intake', 'claim', 'estimate'] as const).map((s) => {
                const ids = r.lines.flatMap((l, i) => (l.source === s ? [i] : []))
                return ids.length ? (
                  <details className="checks" key={s}>
                    <summary>
                      {s === 'claim'
                        ? 'Claim form'
                        : s === 'estimate'
                          ? 'Repair estimate'
                          : 'Your entry'}{' '}
                      · {ids.length} {ids.length === 1 ? 'line' : 'lines'}
                    </summary>
                    {cite(ids)}
                  </details>
                ) : null
              })}
            </section>
          )}
        </aside>
      </div>
      {line && <Source line={line} draft={draft} close={() => show(undefined)} />}
    </>
  )
}
