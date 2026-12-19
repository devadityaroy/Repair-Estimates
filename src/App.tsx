import { useState, useRef, useEffect } from 'react'
import { CircleHelp, Clock, FilePlus2, Trash2 } from 'lucide-react'
import { createStore, del, set, values } from 'idb-keyval'
import { assess, empty, type Draft, type RecordData } from './model'
import { Intake } from './Intake'
import { Results } from './Results'
import { Modal } from './Source'

const db = createStore('claimsight-v2', 'records')
export default function App() {
  const [draft, update] = useState<Draft>(empty)
  const [records, history] = useState<RecordData[]>([])
  const [saved, persist] = useState<string[]>([])
  const [view, select] = useState<'new' | 'history' | RecordData>('new')
  const [help, toggle] = useState(false)
  const [error, warn] = useState('')
  const [stage, progress] = useState('')
  const task = useRef<AbortController>()
  useEffect(() => {
    values<RecordData>(db)
      .then((data) => {
        history((prev) =>
          [...prev, ...data.filter((d) => !prev.some((p) => p.id === d.id))].sort(
            (a, b) => b.created - a.created,
          ),
        )
        persist(data.map((d) => d.id))
      })
      .catch(() => warn('Local history is unavailable. This session still works.'))
  }, [])
  function go(next: typeof view) {
    if (task.current) return
    warn('')
    select(next)
    window.scrollTo(0, 0)
  }
  async function run() {
    if (task.current) return
    if (!(draft.details.description.trim() || draft.claim || draft.estimate || draft.photos.length))
      return warn('Describe the damage or attach at least one photo or document.')
    const controller = new AbortController()
    task.current = controller
    warn('')
    progress('Preparing evidence…')
    try {
      const report = await assess(draft, controller.signal, progress)
      if (controller.signal.aborted) return
      const record = { report, draft, id: crypto.randomUUID(), created: Date.now() }
      history((prev) => [record, ...prev])
      update(empty)
      select(record)
      window.scrollTo(0, 0)
    } catch (e) {
      if (!controller.signal.aborted)
        warn(e instanceof Error ? e.message : 'Review interrupted. Please retry.')
    } finally {
      progress('')
      task.current = undefined
    }
  }
  async function save(item: RecordData) {
    try {
      await set(item.id, item, db)
      persist((ids) => [...new Set([...ids, item.id])])
      history((prev) => prev.map((r) => (r.id === item.id ? item : r)))
      select((current) => (typeof current !== 'string' && current.id === item.id ? item : current))
      warn('')
    } catch {
      warn('Could not save the files in this browser. Check available storage.')
    }
  }
  async function remove(item: RecordData) {
    if (!confirm('Delete this assessment and its saved evidence from this browser?')) return
    try {
      if (saved.includes(item.id)) await del(item.id, db)
      history((prev) => prev.filter((r) => r.id !== item.id))
      persist((ids) => ids.filter((id) => id !== item.id))
    } catch {
      warn('Could not delete the saved record.')
    }
  }
  return (
    <>
      <header>
        <div className="bar">
          <div className="brand">
            <img src="/mark.svg" alt="" />
            ClaimSight
          </div>
          <nav>
            <button
              className={view === 'new' ? 'active' : ''}
              disabled={!!stage}
              onClick={() => go('new')}
            >
              <FilePlus2 />
              New assessment
            </button>
            <button
              className={view === 'history' ? 'active' : ''}
              disabled={!!stage}
              onClick={() => go('history')}
            >
              <Clock />
              History
            </button>
          </nav>
          <div className="status">
            <span>On device</span>
            <button aria-label="Help" onClick={() => toggle(true)}>
              <CircleHelp />
            </button>
          </div>
        </div>
      </header>
      <main>
        {error && view !== 'new' && (
          <div className="error" role="alert">
            {error}
          </div>
        )}
        {view === 'new' ? (
          <Intake
            {...{ draft, set: update, run, stage, error, warn }}
            cancel={() => task.current?.abort()}
          />
        ) : view === 'history' ? (
          <>
            <div className="heading">
              <div>
                <h1>History</h1>
                <p>Only assessments saved locally survive a refresh.</p>
              </div>
              <button className="btn" onClick={() => go('new')}>
                <FilePlus2 />
                New assessment
              </button>
            </div>
            <section className="panel">
              {!records.length && <p>No assessments yet. Run one to see it here.</p>}
              {records.map((item) => (
                <div className="history" key={item.id}>
                  <button onClick={() => go(item)}>
                    <strong>
                      {item.draft.details.name ||
                        item.draft.details.description ||
                        item.draft.claim?.name ||
                        item.draft.estimate?.name ||
                        item.draft.photos[0]?.name}
                    </strong>
                    <small>
                      {new Date(item.created).toLocaleString('en-IN')} · {item.report.findings.length}{' '}
                      findings · {saved.includes(item.id) ? 'Saved locally' : 'This session'}
                    </small>
                  </button>
                  <button aria-label="Delete assessment" onClick={() => remove(item)}>
                    <Trash2 />
                  </button>
                </div>
              ))}
            </section>
          </>
        ) : (
          <Results
            key={view.id}
            record={view}
            edit={() => {
              if (draft !== empty && !confirm('Replace your current draft with this evidence?')) return
              update(view.draft)
              go('new')
            }}
            save={(scenario) => save({ ...view, scenario })}
            saved={saved.includes(view.id)}
          />
        )}
      </main>
      {help && (
        <Modal title="Using ClaimSight" close={() => toggle(false)}>
          <h3>Start with what you have</h3>
          <p>
            Describe the damage, add a photo or submit a document. For example, try “Broken 3 × 4 ft
            window” or “Dented front bumper”. Use square feet for affected areas. Each file can be up to
            15 MB, with 60 MB total and 30 pages per document.
          </p>
          <h3>Check the evidence</h3>
          <p>
            English text and scans work best. Select a source line in the report to see the original. Use
            Refine to add evidence and run a new assessment. The sample uses fictional documents and a
            generated photo.
          </p>
          <h3>Understand the range</h3>
          <p>
            Published Indian rates cover selected glass, paint, tile, waterproofing, plumbing and car
            repairs. Example quantities are editable. Reference ranges are scenarios, not settlement
            recommendations. Use Save locally to keep your edited quantities with the report.
          </p>
          <h3>Privacy</h3>
          <p>
            Processing runs on this computer. Save locally stores the original files and report in this
            browser until deleted. Anyone with access to this browser profile may see them. External rate
            links open the publisher’s website.
          </p>
        </Modal>
      )}
    </>
  )
}
