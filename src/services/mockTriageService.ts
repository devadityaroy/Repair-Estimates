import type {
  AnalysisLogEntry,
  ClaimFormFields,
  EstimateLineItem,
  Inconsistency,
  ProcessingStage,
  TriageReport,
  UploadedFile,
} from '@/types/claim'
import { makeId } from '@/utils/id'

/**
 * ---------------------------------------------------------------------
 * MOCK SERVICE LAYER
 * ---------------------------------------------------------------------
 * This file stands in for the real backend described in the project
 * brief: an async ingestion queue feeding an image pipeline (object
 * detection + depth/severity), a document pipeline (Document QA +
 * Table QA), and a cross-verification agent whose output is a grounded,
 * citation-backed triage report.
 *
 * Swap this module out for a real API client (e.g. one that calls
 * POST /claims and polls GET /claims/:id) without touching any component
 * — every component only depends on the exported function signatures
 * below and the shared types in `types/claim.ts`.
 */

export class DocumentParsingError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'DocumentParsingError'
  }
}

export interface RunTriageOptions {
  claimId: string
  formFields: ClaimFormFields
  photos: UploadedFile[]
  claimForm: UploadedFile
  estimate: UploadedFile
  onStageChange: (stage: ProcessingStage) => void
  onLogEntry?: (entry: AnalysisLogEntry) => void
  signal?: AbortSignal
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(resolve, ms)
    signal?.addEventListener('abort', () => {
      clearTimeout(t)
      reject(new DOMException('Aborted', 'AbortError'))
    })
  })
}

/** Tiny deterministic hash so the "random" demo scenario is stable per claim id. */
function hash(input: string): number {
  let h = 0
  for (let i = 0; i < input.length; i++) {
    h = (h << 5) - h + input.charCodeAt(i)
    h |= 0
  }
  return Math.abs(h)
}

function logStep(
  entries: AnalysisLogEntry[],
  onLogEntry: ((entry: AnalysisLogEntry) => void) | undefined,
  stage: ProcessingStage,
  tool: string,
  input: string,
  output: string,
  durationMs: number,
) {
  const entry: AnalysisLogEntry = {
    id: makeId('log'),
    timestamp: new Date().toISOString(),
    stage,
    tool,
    input,
    output,
    durationMs,
  }
  entries.push(entry)
  onLogEntry?.(entry)
}

/**
 * Checks for filenames engineers can use to deliberately exercise the
 * failure path during development/QA — e.g. rename a file to
 * "estimate-corrupt.pdf" to see the parsing-failure toast fire.
 */
function shouldSimulateParsingFailure(file: UploadedFile): boolean {
  return /corrupt|unreadable|bad-file|parsefail/i.test(file.file.name)
}

export async function runTriagePipeline(options: RunTriageOptions): Promise<TriageReport> {
  const { claimId, formFields, photos, claimForm, estimate, onStageChange, onLogEntry, signal } = options
  const analysisLog: AnalysisLogEntry[] = []
  const seed = hash(claimId + formFields.claimantName)

  // ---- Stage 1: Uploading ------------------------------------------------
  onStageChange('uploading')
  const t0 = performance.now()
  await sleep(650, signal)
  logStep(
    analysisLog,
    onLogEntry,
    'uploading',
    'Ingestion Service',
    `${photos.length} photo(s), claim-form.pdf, repair-estimate.pdf`,
    'Files queued to object storage, presigned URLs issued, ingestion job enqueued.',
    performance.now() - t0,
  )

  // ---- Stage 2: Analyzing photos -----------------------------------------
  onStageChange('analyzing-photos')
  const t1 = performance.now()
  await sleep(900, signal)
  const damageBbox = { x: 0.58, y: 0.52, width: 0.3, height: 0.22 }
  logStep(
    analysisLog,
    onLogEntry,
    'analyzing-photos',
    'Object Detection (damage localization)',
    `${photos.length} image(s)`,
    `Localized 1 primary damage region on rear bumper (bbox ${JSON.stringify(damageBbox)}, conf 0.94).`,
    performance.now() - t1,
  )
  const t1b = performance.now()
  await sleep(500, signal)
  const severityLabel = seed % 3 === 0 ? 'moderate' : seed % 3 === 1 ? 'severe' : 'minor'
  logStep(
    analysisLog,
    onLogEntry,
    'analyzing-photos',
    'Depth Estimation (severity)',
    'Detected damage region',
    `Estimated deformation depth 18mm — classified severity: ${severityLabel}.`,
    performance.now() - t1b,
  )

  // ---- Stage 3: Extracting documents -------------------------------------
  onStageChange('extracting-documents')
  const t2 = performance.now()
  await sleep(750, signal)
  if (shouldSimulateParsingFailure(claimForm) || shouldSimulateParsingFailure(estimate)) {
    logStep(
      analysisLog,
      onLogEntry,
      'extracting-documents',
      'Document QA (form field extraction)',
      claimForm.file.name,
      'FAILED — document could not be parsed.',
      performance.now() - t2,
    )
    throw new DocumentParsingError(
      `Couldn't parse "${
        shouldSimulateParsingFailure(claimForm) ? claimForm.file.name : estimate.file.name
      }". The file may be corrupted, password-protected, or not a valid PDF.`,
    )
  }
  logStep(
    analysisLog,
    onLogEntry,
    'extracting-documents',
    'Document QA (form field extraction)',
    claimForm.file.name,
    `Extracted ${Object.keys(formFields).length} fields from claim form.`,
    performance.now() - t2,
  )
  const t2b = performance.now()
  await sleep(650, signal)

  const isScratchScenario = /scratch|minor/i.test(formFields.reportedDamageDescription) || seed % 2 === 0
  const estimateLineItems: EstimateLineItem[] = isScratchScenario
    ? [
        { rowIndex: 1, description: 'Rear bumper cover — replace (OEM)', amount: 612, plausible: false },
        { rowIndex: 2, description: 'Rear bumper — paint & blend', amount: 340, plausible: false },
        { rowIndex: 3, description: 'Parking sensor recalibration', amount: 95, plausible: true },
        { rowIndex: 4, description: 'Shop supplies & disposal fee', amount: 45, plausible: true },
      ]
    : [
        { rowIndex: 1, description: 'Roof shingle repair — 3 bundles', amount: 480, plausible: true },
        { rowIndex: 2, description: 'Gutter section — replace 12ft', amount: 260, plausible: true },
        { rowIndex: 3, description: 'Interior water-stain repaint', amount: 890, plausible: false },
        { rowIndex: 4, description: 'Debris removal & disposal', amount: 120, plausible: true },
      ]
  logStep(
    analysisLog,
    onLogEntry,
    'extracting-documents',
    'Table QA (repair estimate line items)',
    estimate.file.name,
    `Extracted ${estimateLineItems.length} line items totaling ${estimateLineItems
      .reduce((s, i) => s + i.amount, 0)
      .toLocaleString('en-US', { style: 'currency', currency: 'USD' })}.`,
    performance.now() - t2b,
  )

  // ---- Stage 4: Cross-checking --------------------------------------------
  onStageChange('cross-checking')
  const t3 = performance.now()
  await sleep(700, signal)
  logStep(
    analysisLog,
    onLogEntry,
    'cross-checking',
    'VQA (photo ↔ estimate consistency)',
    'Detected damage region vs. line items 1–2',
    isScratchScenario
      ? 'Photo shows a cosmetic scratch with no structural deformation; estimate implies full panel replacement. Low match.'
      : 'Photo shows localized shingle displacement; estimate line 3 references interior repainting not visible in any photo.',
    performance.now() - t3,
  )
  const t3b = performance.now()
  await sleep(550, signal)
  logStep(
    analysisLog,
    onLogEntry,
    'cross-checking',
    'Line-item plausibility checker',
    `${estimateLineItems.length} line items, severity=${severityLabel}`,
    `Flagged ${estimateLineItems.filter((i) => !i.plausible).length} of ${estimateLineItems.length} line items as implausible for detected severity.`,
    performance.now() - t3b,
  )
  const t3c = performance.now()
  await sleep(500, signal)
  logStep(
    analysisLog,
    onLogEntry,
    'cross-checking',
    'Synthesis LLM (grounded)',
    'Tool outputs from detection, depth, document QA, table QA, VQA',
    'Drafted triage summary; verification pass confirmed every claim traces to a tool output.',
    performance.now() - t3c,
  )

  const flaggedItems = estimateLineItems.filter((i) => !i.plausible)
  const inconsistencies: Inconsistency[] = flaggedItems.map((item, idx) => ({
    id: makeId('flag'),
    severity: idx === 0 ? 'high' : 'medium',
    summary: isScratchScenario
      ? `Estimate line ${item.rowIndex} ("${item.description}") exceeds what the photo evidence supports.`
      : `Estimate line ${item.rowIndex} ("${item.description}") isn't grounded in any submitted photo.`,
    explanation: isScratchScenario
      ? `The claim form describes "${formFields.reportedDamageDescription || 'minor cosmetic damage'}," and the damage-detection model localized a shallow, cosmetic-only scratch (est. depth 2mm) with no panel deformation. The repair estimate nonetheless includes a full bumper-cover replacement and repaint, which is typically only warranted for structural deformation or cracking.`
      : `No uploaded photo shows the interior ceiling or wall referenced by this line item. Depth estimation on the exterior roof photos indicates localized, moderate hail pitting consistent with a shingle-level repair — not water intrusion severe enough to require interior repainting.`,
    photoCitation: {
      photoId: photos[0]?.id ?? 'photo-1',
      photoLabel: photos[0]?.file.name ?? 'Photo 1',
      bbox: damageBbox,
      note: isScratchScenario ? 'Localized cosmetic scratch, no deformation' : 'Localized shingle displacement',
    },
    formCitation: {
      fieldName: 'reportedDamageDescription',
      value: formFields.reportedDamageDescription || '(not provided)',
    },
    estimateCitation: item,
  }))

  const confidenceScore = Math.max(
    8,
    Math.min(97, 92 - inconsistencies.length * 22 - (inconsistencies.some((i) => i.severity === 'high') ? 10 : 0)),
  )

  const report: TriageReport = {
    claimId,
    confidenceScore,
    summary:
      inconsistencies.length === 0
        ? 'No material inconsistencies detected. Estimate line items are consistent with the detected damage severity across all photos.'
        : `${inconsistencies.length} inconsistenc${inconsistencies.length === 1 ? 'y' : 'ies'} detected between the repair estimate and the photo evidence. Recommend adjuster review before approval.`,
    inconsistencies,
    formFields: (Object.keys(formFields) as (keyof ClaimFormFields)[]).map((fieldName) => ({
      fieldName,
      value: formFields[fieldName] || '(not provided)',
    })),
    estimateLineItems,
    analysisLog,
    photos: photos.map((p, i) => ({ id: p.id, label: p.file.name || `Photo ${i + 1}`, url: p.previewUrl ?? '' })),
    generatedAt: new Date().toISOString(),
  }

  return report
}
