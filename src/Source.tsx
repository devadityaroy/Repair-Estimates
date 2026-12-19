import { useEffect, useRef, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { label, type Line, type Draft } from './model'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

export function Picture({ file }: { file: File }) {
  const [url, set] = useState('')
  useEffect(() => {
    const src = URL.createObjectURL(file)
    set(src)
    return () => URL.revokeObjectURL(src)
  }, [file])
  return url ? <img src={url} alt={file.name} /> : null
}
export function Modal({
  children,
  title,
  close,
}: {
  children: ReactNode
  title: string
  close: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="dialogBody">
        <div className="spread">
          <h2>{title}</h2>
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
function Page({ file, page }: { file: File; page: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [message, set] = useState('Opening page…')
  useEffect(() => {
    let off = false,
      dispose = () => {}
    async function draw() {
      const [pdf, bytes] = await Promise.all([import('pdfjs-dist'), file.arrayBuffer()])
      if (off) return
      pdf.GlobalWorkerOptions.workerSrc = worker
      const task = pdf.getDocument({ data: bytes, useSystemFonts: true })
      dispose = () => {
        void task.destroy()
      }
      const doc = await task.promise
      const p = await doc.getPage(page)
      if (off) return
      const scale = 1400 / Math.max(...p.getViewport({ scale: 1 }).viewBox.map(Math.abs), 1)
      const viewport = p.getViewport({ scale })
      const canvas = ref.current!
      canvas.width = viewport.width
      canvas.height = viewport.height
      await p.render({ canvas, viewport }).promise
      if (!off) set('')
    }
    draw().catch(() => {
      if (!off) set('Page preview unavailable. Open the original file below.')
    })
    return () => {
      off = true
      dispose()
    }
  }, [file, page])
  return (
    <>
      {message && <p>{message}</p>}
      <canvas ref={ref} hidden={!!message} />
    </>
  )
}
export function Source({ line, draft, close }: { line: Line; draft: Draft; close: () => void }) {
  const file =
    line.source === 'intake'
      ? null
      : line.source === 'photo'
        ? draft.photos[line.index!]
        : draft[line.source]
  const b = line.box
  return (
    <Modal title={label(line)} close={close}>
      <blockquote>{line.text}</blockquote>
      {file && (
        <>
          <div className="preview">
            {file.type === 'application/pdf' ? (
              <Page file={file} page={line.page!} />
            ) : (
              <Picture file={file} />
            )}
            {b && (
              <div
                className="highlight"
                style={{
                  left: b[0] * 100 + '%',
                  top: b[1] * 100 + '%',
                  width: b[2] * 100 + '%',
                  height: b[3] * 100 + '%',
                }}
              />
            )}
          </div>
          <button className="link" onClick={() => download(file, file.name)}>
            Download {file.name}
          </button>
        </>
      )}
    </Modal>
  )
}
export function download(file: Blob, name: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(file)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
