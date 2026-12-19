import { useRef, useState, type DragEvent, type FormEvent } from 'react'
import {
  ArrowRight,
  ChevronDown,
  IndianRupee,
  FileText,
  FileSpreadsheet,
  ImagePlus,
  Layers,
  LoaderCircle,
  LockKeyhole,
  Paperclip,
  Plus,
  Scan,
  User,
  X,
} from 'lucide-react'
import { empty, sample, type Draft } from './model'
import { Picture } from './Source'

const photos = 'image/jpeg,image/png,image/webp'
type Slot = 'photos' | 'claim' | 'estimate'
export function Intake({
  draft,
  set,
  run,
  cancel,
  stage,
  error,
  warn,
}: {
  draft: Draft
  set: (d: Draft) => void
  run: () => void
  cancel: () => void
  stage: string
  error: string
  warn: (s: string) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [drag, hover] = useState<Slot>()
  const [loading, load] = useState(false)
  const busy = !!stage || loading
  const { details } = draft
  const hasFiles = !!(draft.photos.length || draft.estimate || draft.claim)
  const dirty = hasFiles || Object.values(details).some(Boolean)
  const update = (change: Partial<Draft>) => {
    set({ ...draft, ...change })
    warn('')
  }
  const field = (key: keyof Draft['details']) => ({
    value: details[key],
    onChange: (e: FormEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      update({ details: { ...details, [key]: e.currentTarget.value } }),
  })
  function add(slot: Slot, files: FileList | null) {
    if (busy || !files?.length) return
    const list = Array.from(files)
    if (slot === 'photos' && draft.photos.length + list.length > 10)
      return warn('Choose up to 10 damage photos.')
    if (slot !== 'photos' && list.length > 1) return warn('Add one document at a time.')
    if (
      list.some(
        (f) =>
          !f.size ||
          f.size > 15 * 1024 * 1024 ||
          !(photos + (slot === 'photos' ? '' : ',application/pdf')).split(',').includes(f.type),
      )
    )
      return warn(
        'Choose a valid ' +
          (slot === 'photos' ? 'JPG, PNG or WebP' : 'PDF, JPG, PNG or WebP') +
          ' up to 15 MB per file.',
      )
    const next = { ...draft, [slot]: slot === 'photos' ? [...draft.photos, ...list] : list[0] }
    if (
      [...next.photos, next.claim, next.estimate].reduce((s, f) => s + (f?.size ?? 0), 0) >
      60 * 1024 * 1024
    )
      return warn('Keep the submission under 60 MB.')
    update(next)
  }
  function drop(slot: Slot) {
    return {
      onDragOver: (e: DragEvent) => {
        e.preventDefault()
        hover(slot)
      },
      onDragLeave: () => hover(undefined),
      onDrop: (e: DragEvent) => {
        e.preventDefault()
        hover(undefined)
        add(slot, e.dataTransfer.files)
      },
    }
  }
  async function example() {
    if (dirty && !confirm('Replace this draft with the sample?')) return
    load(true)
    try {
      set(await sample())
      warn('')
    } catch {
      warn('Could not load the sample files.')
    } finally {
      load(false)
    }
  }
  return (
    <>
      <div className="heading">
        <div>
          <h1>New assessment</h1>
          <p>Start with a description or photo. Add documents for a more precise review.</p>
        </div>
        <button className="btn" disabled={busy} onClick={example}>
          <Layers />
          {loading ? 'Loading…' : 'Load sample'}
        </button>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!busy) run()
        }}
      >
        <fieldset disabled={busy} className="columns">
          <section className="panel damage">
            <h2>
              <Scan />
              <label htmlFor="damage">Damage details</label>
            </h2>
            <textarea
              aria-label="Damage details"
              id="damage"
              placeholder="Describe the damage, affected area and measurements…"
              maxLength={1000}
              {...field('description')}
            />
            <div className="counter">{details.description.length} / 1000</div>
            {!!draft.photos.length && (
              <div className="thumbs">
                {draft.photos.map((f, i) => (
                  <div key={i}>
                    <Picture file={f} />
                    <button
                      type="button"
                      aria-label={'Remove photo ' + (i + 1)}
                      onClick={() => update({ photos: draft.photos.filter((_, j) => j !== i) })}
                    >
                      <X />
                    </button>
                  </div>
                ))}
              </div>
            )}
            {draft.photos.length < 10 && (
              <button
                type="button"
                {...drop('photos')}
                className={
                  'drop ' + (drag === 'photos' ? 'hover ' : '') + (draft.photos.length ? 'compact' : '')
                }
                onClick={() => input.current?.click()}
              >
                <span className="tile">
                  <ImagePlus />
                </span>
                <strong>
                  {draft.photos.length ? 'Add more photos' : 'Drop photos here or '}
                  <span>{draft.photos.length ? '' : 'browse'}</span>
                </strong>
                <small>JPG, PNG or WebP · Up to 10 photos</small>
              </button>
            )}
            <input
              hidden
              ref={input}
              type="file"
              multiple
              accept={photos}
              aria-label="Damage photos"
              onChange={(e) => {
                add('photos', e.target.files)
                e.target.value = ''
              }}
            />
          </section>
          <div className="right">
            <section className="panel support">
              <h2>
                <Paperclip />
                Supporting documents <small>Optional</small>
              </h2>
              {(['claim', 'estimate'] as const).map((k) => {
                const title = k === 'claim' ? 'Claim form' : 'Repair estimate'
                const Icon = k === 'claim' ? FileText : FileSpreadsheet
                return (
                  <div key={k} className={'upload ' + (drag === k ? 'hover' : '')} {...drop(k)}>
                    <button type="button" onClick={() => document.getElementById(k)?.click()}>
                      <Icon />
                      <span>
                        <strong>{title}</strong>
                        <small>{draft[k]?.name ?? 'PDF or image'}</small>
                      </span>
                      {!draft[k] && <Plus />}
                    </button>
                    {draft[k] && (
                      <button
                        type="button"
                        aria-label={'Remove ' + title}
                        onClick={() => update({ [k]: undefined })}
                      >
                        <X />
                      </button>
                    )}
                    <input
                      hidden
                      id={k}
                      type="file"
                      aria-label={title}
                      accept={photos + ',application/pdf'}
                      onChange={(e) => {
                        add(k, e.target.files)
                        e.target.value = ''
                      }}
                    />
                  </div>
                )
              })}
              <details>
                <summary>
                  <User />
                  Claim information
                  <ChevronDown />
                </summary>
                {(['name', 'policy', 'date', 'address'] as const).map((k, i) => (
                  <label key={k}>
                    {['Claimant name', 'Policy number', 'Date of loss', 'Property address'][i]}
                    <input type={k === 'date' ? 'date' : 'text'} maxLength={200} {...field(k)} />
                  </label>
                ))}
              </details>
            </section>
            <div className="info">
              <IndianRupee />
              <div>
                <strong>Estimates in INR</strong>
                <small>Based on available evidence and reference rates.</small>
              </div>
            </div>
          </div>
        </fieldset>
        {error && (
          <div className="error" role="alert">
            {error}
          </div>
        )}
        <div className="action">
          <span role="status">
            {stage ? (
              <>
                <LoaderCircle className="spin" />
                {stage}
              </>
            ) : (
              <>
                <LockKeyhole />
                Files stay on this device
              </>
            )}
          </span>
          <div className="tools">
            {stage ? (
              <button type="button" className="btn" onClick={cancel}>
                Cancel
              </button>
            ) : (
              <>
                {dirty && (
                  <button
                    type="button"
                    className="link"
                    disabled={busy}
                    onClick={() => {
                      if (confirm('Clear this draft and its attachments?')) {
                        set(empty)
                        warn('')
                      }
                    }}
                  >
                    Clear
                  </button>
                )}
                <button className="btn primary" disabled={busy} type="submit">
                  Run assessment
                  <ArrowRight />
                </button>
              </>
            )}
          </div>
        </div>
      </form>
    </>
  )
}
