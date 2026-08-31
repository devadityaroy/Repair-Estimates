/**
 * Shared domain types for ClaimSight.
 *
 * These mirror the shape the real backend (see AI Architecture in the
 * project brief) would eventually return from the synthesis LLM's
 * structured triage report. Keeping them centralized means the mock
 * service and the real API client can be swapped without touching
 * any component.
 */

export type ProcessingStage =
  | 'idle'
  | 'uploading'
  | 'analyzing-photos'
  | 'extracting-documents'
  | 'cross-checking'
  | 'complete'
  | 'error'

export const STAGE_ORDER = [
  'uploading',
  'analyzing-photos',
  'extracting-documents',
  'cross-checking',
] as const satisfies readonly ProcessingStage[]

export const STAGE_LABELS: Record<ProcessingStage, string> = {
  idle: 'Idle',
  uploading: 'Uploading',
  'analyzing-photos': 'Analyzing Photos',
  'extracting-documents': 'Extracting Documents',
  'cross-checking': 'Cross-checking',
  complete: 'Complete',
  error: 'Failed',
}

export type FileKind = 'photo' | 'claim-form' | 'repair-estimate'

export interface UploadedFile {
  id: string
  file: File
  previewUrl?: string
  kind: FileKind
}

export interface ClaimFormFields {
  claimantName: string
  policyNumber: string
  claimDate: string
  incidentLocation: string
  reportedDamageDescription: string
  vehicleOrPropertyId: string
}

export interface BoundingBox {
  /** normalized 0–1 coordinates, top-left origin */
  x: number
  y: number
  width: number
  height: number
}

export interface PhotoRegionCitation {
  photoId: string
  photoLabel: string
  bbox: BoundingBox
  note: string
}

export interface FormFieldCitation {
  fieldName: string
  value: string
}

export interface EstimateLineItem {
  rowIndex: number
  description: string
  amount: number
  plausible: boolean
}

export type Severity = 'low' | 'medium' | 'high'

export interface Inconsistency {
  id: string
  severity: Severity
  summary: string
  explanation: string
  photoCitation?: PhotoRegionCitation
  formCitation?: FormFieldCitation
  estimateCitation?: EstimateLineItem
}

export interface AnalysisLogEntry {
  id: string
  timestamp: string
  stage: ProcessingStage
  tool: string
  input: string
  output: string
  durationMs: number
}

export interface ClaimPhoto {
  id: string
  label: string
  url: string
}

export interface TriageReport {
  claimId: string
  confidenceScore: number // 0–100, higher = more confident the estimate matches the damage
  summary: string
  inconsistencies: Inconsistency[]
  formFields: FormFieldCitation[]
  estimateLineItems: EstimateLineItem[]
  analysisLog: AnalysisLogEntry[]
  photos: ClaimPhoto[]
  generatedAt: string
}

export type ClaimStatus = 'processing' | 'clear' | 'flagged' | 'error'

/** The original uploaded files, kept around so the report view can still render the source PDFs/photos. */
export interface ClaimFiles {
  photos: UploadedFile[]
  claimForm: UploadedFile
  estimate: UploadedFile
}

export interface ClaimRecord {
  id: string
  createdAt: string
  claimantName: string
  status: ClaimStatus
  stage: ProcessingStage
  errorMessage?: string
  report?: TriageReport
  formFields: ClaimFormFields
  files?: ClaimFiles
}
