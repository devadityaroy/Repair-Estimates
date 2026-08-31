import { forwardRef, useState, type DragEvent } from 'react'
import { FileText, Image as ImageIcon, UploadCloud, X } from 'lucide-react'
import { useToast } from '@/context/ToastContext'
import type { FileKind, UploadedFile } from '@/types/claim'
import { ACCEPT_ATTR, validateFile } from '@/utils/fileValidation'
import { makeId } from '@/utils/id'

interface DropzoneProps {
  kind: FileKind
  multiple?: boolean
  files: UploadedFile[]
  onFilesAdded: (files: UploadedFile[]) => void
  onFileRemoved: (id: string) => void
  title: string
  hint: string
  disabled?: boolean
}

/**
 * Generic drag-and-drop + click-to-browse uploader. Used for damage photos
 * (multiple, images) and the claim form / repair estimate (single, PDF).
 * Every rejected file routes through the toast system rather than failing
 * silently, per the "unsupported file format" requirement.
 */
export const Dropzone = forwardRef<HTMLInputElement, DropzoneProps>(function Dropzone(
  { kind, multiple = false, files, onFilesAdded, onFileRemoved, title, hint, disabled },
  ref,
) {
  const [isDragActive, setIsDragActive] = useState(false)
  const { showToast } = useToast()
  const KindIcon = kind === 'photo' ? ImageIcon : FileText

  function processFileList(fileList: FileList | File[]) {
    const incoming = Array.from(fileList)
    const accepted: UploadedFile[] = []

    for (const file of incoming) {
      const result = validateFile(file, kind)
      if (!result.valid) {
        showToast('error', 'Unsupported file format', result.reason)
        continue
      }
      accepted.push({
        id: makeId('file'),
        file,
        kind,
        previewUrl: kind === 'photo' ? URL.createObjectURL(file) : undefined,
      })
    }

    if (accepted.length > 0) {
      onFilesAdded(multiple ? accepted : [accepted[accepted.length - 1]])
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setIsDragActive(false)
    if (disabled) return
    processFileList(e.dataTransfer.files)
  }

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault()
          if (!disabled) setIsDragActive(true)
        }}
        onDragLeave={() => setIsDragActive(false)}
        onDrop={handleDrop}
        className={`relative rounded-lg border-2 border-dashed p-4 text-center transition-colors ${
          disabled
            ? 'cursor-not-allowed border-slate-faint bg-paper opacity-60'
            : isDragActive
              ? 'border-case bg-case-light'
              : 'border-slate-faint bg-paper hover:border-slate-light hover:bg-paper-raised'
        }`}
      >
        <input
          ref={ref}
          type="file"
          accept={ACCEPT_ATTR[kind]}
          multiple={multiple}
          disabled={disabled}
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) processFileList(e.target.files)
            e.target.value = ''
          }}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
          aria-label={title}
        />
        <span
          className={`mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
            isDragActive ? 'bg-case text-white' : 'bg-slate-faint text-slate'
          }`}
        >
          {isDragActive ? <UploadCloud className="h-4 w-4" strokeWidth={2} /> : <KindIcon className="h-4 w-4" strokeWidth={2} />}
        </span>
        <p className="text-sm font-medium text-ink">{title}</p>
        <p className="mt-0.5 text-xs text-slate">{hint}</p>
      </div>

      {files.length > 0 && (
        <ul className="mt-2 space-y-1.5">
          {files.map((f) => (
            <li
              key={f.id}
              className="flex items-center justify-between gap-2 rounded-md border border-slate-faint bg-paper-raised px-2.5 py-1.5 text-xs transition-colors"
            >
              <div className="flex min-w-0 items-center gap-2">
                {f.previewUrl ? (
                  <img src={f.previewUrl} alt="" className="h-7 w-7 shrink-0 rounded object-cover" />
                ) : (
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-slate-faint text-slate">
                    <FileText className="h-3.5 w-3.5" strokeWidth={2} />
                  </span>
                )}
                <span className="truncate text-ink">{f.file.name}</span>
                <span className="shrink-0 text-slate-light">{(f.file.size / 1024).toFixed(0)}KB</span>
              </div>
              <button
                type="button"
                onClick={() => onFileRemoved(f.id)}
                className="shrink-0 rounded p-1 text-slate transition-colors hover:bg-rust-light hover:text-rust focus:outline-none focus:ring-2 focus:ring-case"
                aria-label={`Remove ${f.file.name}`}
              >
                <X className="h-3 w-3" strokeWidth={2} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
})
