import { useCallback, useRef, useState } from 'react'
import { useClaims } from '@/context/ClaimsContext'
import { useToast } from '@/context/ToastContext'
import { DocumentParsingError, runTriagePipeline } from '@/services/mockTriageService'
import type { AnalysisLogEntry, ClaimFormFields, UploadedFile } from '@/types/claim'
import { makeId } from '@/utils/id'

interface StartProcessingArgs {
  formFields: ClaimFormFields
  photos: UploadedFile[]
  claimForm: UploadedFile
  estimate: UploadedFile
}

/**
 * Orchestrates a single triage run: creates the claim record, drives it
 * through the mock pipeline's stages, and routes success/failure into the
 * claims store and the toast system respectively. Component code should
 * never call the service layer directly — this hook is the seam.
 */
export function useClaimProcessing() {
  const { addClaim, setStage, setReport, setError } = useClaims()
  const { showToast } = useToast()
  const [isProcessing, setIsProcessing] = useState(false)
  const [liveLog, setLiveLog] = useState<AnalysisLogEntry[]>([])
  const abortRef = useRef<AbortController | null>(null)

  const startProcessing = useCallback(
    async ({ formFields, photos, claimForm, estimate }: StartProcessingArgs) => {
      const claimId = makeId('claim')
      addClaim(claimId, formFields, { photos, claimForm, estimate })
      setIsProcessing(true)
      setLiveLog([])

      const controller = new AbortController()
      abortRef.current = controller

      try {
        const report = await runTriagePipeline({
          claimId,
          formFields,
          photos,
          claimForm,
          estimate,
          onStageChange: (stage) => setStage(claimId, stage),
          onLogEntry: (entry) => setLiveLog((prev) => [...prev, entry]),
          signal: controller.signal,
        })
        setReport(claimId, report)
        if (report.inconsistencies.length > 0) {
          showToast(
            'warning',
            `${report.inconsistencies.length} inconsistenc${report.inconsistencies.length === 1 ? 'y' : 'ies'} flagged`,
            `Claim ${claimId} needs adjuster review.`,
          )
        } else {
          showToast('success', 'Triage complete', `Claim ${claimId} is consistent with the photo evidence.`)
        }
        return claimId
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return null
        }
        const message =
          err instanceof DocumentParsingError
            ? err.message
            : 'Something went wrong while processing this claim. Please try again.'
        setError(claimId, message)
        showToast('error', 'Document parsing failed', message)
        return null
      } finally {
        setIsProcessing(false)
      }
    },
    [addClaim, setStage, setReport, setError, showToast],
  )

  const cancelProcessing = useCallback(() => {
    abortRef.current?.abort()
  }, [])

  return { startProcessing, cancelProcessing, isProcessing, liveLog }
}
