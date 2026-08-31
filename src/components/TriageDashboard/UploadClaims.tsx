import { forwardRef, useImperativeHandle, useRef, useState } from 'react'
import { PlayCircle } from 'lucide-react'
import { Dropzone } from '@/components/common/Dropzone'
import { DemoModeToggle } from './DemoModeToggle'
import { useToast } from '@/context/ToastContext'
import { nextDemoTemplate, EMPTY_FORM_FIELDS } from '@/data/demoTemplates'
import type { ClaimFormFields, UploadedFile } from '@/types/claim'

export interface UploadClaimsHandle {
  focusUploader: () => void
  triggerAnalysis: () => void
}

interface UploadClaimsProps {
  onSubmit: (args: {
    formFields: ClaimFormFields
    photos: UploadedFile[]
    claimForm: UploadedFile
    estimate: UploadedFile
  }) => void
  isProcessing: boolean
}

const FIELD_LABELS: Record<keyof ClaimFormFields, string> = {
  claimantName: 'Claimant name',
  policyNumber: 'Policy number',
  claimDate: 'Claim date',
  incidentLocation: 'Incident location',
  reportedDamageDescription: 'Reported damage description',
  vehicleOrPropertyId: 'Vehicle / property ID',
}

export const UploadClaims = forwardRef<UploadClaimsHandle, UploadClaimsProps>(function UploadClaims(
  { onSubmit, isProcessing },
  ref,
) {
  const [formFields, setFormFields] = useState<ClaimFormFields>(EMPTY_FORM_FIELDS)
  const [photos, setPhotos] = useState<UploadedFile[]>([])
  const [claimForm, setClaimForm] = useState<UploadedFile[]>([])
  const [estimate, setEstimate] = useState<UploadedFile[]>([])
  const [demoMode, setDemoMode] = useState(false)

  const photosInputRef = useRef<HTMLInputElement>(null)
  const { showToast } = useToast()

  function handleDemoModeToggle(next: boolean) {
    setDemoMode(next)
    if (next) {
      setFormFields(nextDemoTemplate())
      showToast('info', 'Demo Mode enabled', 'Claim fields pre-filled. Attach sample photos and PDFs to run the pipeline.')
    }
  }

  function handleSubmit() {
    if (isProcessing) return

    if (photos.length === 0 || claimForm.length === 0 || estimate.length === 0) {
      showToast(
        'warning',
        'Missing files',
        'Attach at least one damage photo, the claim form (PDF), and the repair estimate (PDF) before running analysis.',
      )
      return
    }
    if (!formFields.claimantName.trim() || !formFields.policyNumber.trim()) {
      showToast('warning', 'Missing claim details', 'Claimant name and policy number are required.')
      return
    }

    onSubmit({ formFields, photos, claimForm: claimForm[0], estimate: estimate[0] })
  }

  useImperativeHandle(ref, () => ({
    focusUploader: () => photosInputRef.current?.focus(),
    triggerAnalysis: handleSubmit,
  }))

  return (
    <div className="rounded-xl border border-slate-faint bg-paper-raised p-5 shadow-card transition-colors sm:p-6">
      {/*
        Stacks explicitly below `sm` instead of relying on `flex-wrap` to
        break mid-row — that left the Demo Mode pill riding off the edge
        of the card on narrower viewports. Below `sm` it's always a
        predictable single column; at `sm` and up there's reliably enough
        room for both on one line.
      */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 className="font-display text-lg font-semibold text-ink">New claim intake</h2>
          <p className="mt-0.5 text-sm text-slate">
            Upload damage photos, the claim form, and the repair estimate to run cross-verification.
          </p>
        </div>
        <DemoModeToggle enabled={demoMode} onToggle={handleDemoModeToggle} />
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Dropzone
          ref={photosInputRef}
          kind="photo"
          multiple
          files={photos}
          onFilesAdded={(f) => setPhotos((prev) => [...prev, ...f])}
          onFileRemoved={(id) => setPhotos((prev) => prev.filter((p) => p.id !== id))}
          title="Damage photos"
          hint="Drag & drop or click — JPG, PNG, WEBP"
          disabled={isProcessing}
        />
        <Dropzone
          kind="claim-form"
          files={claimForm}
          onFilesAdded={setClaimForm}
          onFileRemoved={() => setClaimForm([])}
          title="Claim form"
          hint="Drag & drop or click — PDF"
          disabled={isProcessing}
        />
        <Dropzone
          kind="repair-estimate"
          files={estimate}
          onFilesAdded={setEstimate}
          onFileRemoved={() => setEstimate([])}
          title="Repair estimate"
          hint="Drag & drop or click — PDF"
          disabled={isProcessing}
        />
      </div>

      <fieldset className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3" disabled={isProcessing}>
        <legend className="sr-only">Claim details</legend>
        {(Object.keys(FIELD_LABELS) as (keyof ClaimFormFields)[]).map((key) => (
          <label key={key} className="block text-xs">
            <span className="mb-1 block font-medium text-slate">
              {FIELD_LABELS[key]}
              {(key === 'claimantName' || key === 'policyNumber') && <span className="text-rust"> *</span>}
            </span>
            {key === 'reportedDamageDescription' ? (
              <textarea
                value={formFields[key]}
                onChange={(e) => setFormFields((prev) => ({ ...prev, [key]: e.target.value }))}
                rows={1}
                className="w-full resize-none rounded-md border border-slate-faint bg-paper px-2.5 py-1.5 text-sm text-ink outline-none transition-colors focus:border-case focus:ring-1 focus:ring-case"
              />
            ) : (
              <input
                type={key === 'claimDate' ? 'date' : 'text'}
                value={formFields[key]}
                onChange={(e) => setFormFields((prev) => ({ ...prev, [key]: e.target.value }))}
                className="w-full rounded-md border border-slate-faint bg-paper px-2.5 py-1.5 text-sm text-ink outline-none transition-colors focus:border-case focus:ring-1 focus:ring-case"
              />
            )}
          </label>
        ))}
      </fieldset>

      <div className="mt-5 flex flex-col-reverse gap-3 border-t border-slate-faint pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="hidden font-mono text-[11px] text-slate-light sm:block">
          <kbd className="rounded border border-slate-faint px-1 py-0.5">Ctrl</kbd>+
          <kbd className="rounded border border-slate-faint px-1 py-0.5">U</kbd> focus uploader ·{' '}
          <kbd className="rounded border border-slate-faint px-1 py-0.5">Ctrl</kbd>+
          <kbd className="rounded border border-slate-faint px-1 py-0.5">S</kbd> run analysis
        </p>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={isProcessing}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-ink px-4 py-2 text-sm font-medium text-paper shadow-card transition-all hover:-translate-y-px hover:shadow-raised active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-card focus:outline-none focus:ring-2 focus:ring-case focus:ring-offset-2 focus:ring-offset-paper-raised"
        >
          <PlayCircle className={`h-4 w-4 ${isProcessing ? 'animate-spin' : ''}`} strokeWidth={2} />
          {isProcessing ? 'Analyzing…' : 'Run triage analysis'}
        </button>
      </div>
    </div>
  )
})
