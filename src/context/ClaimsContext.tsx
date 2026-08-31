import { createContext, useCallback, useContext, useMemo, useReducer, type ReactNode } from 'react'
import type { ClaimFiles, ClaimFormFields, ClaimRecord, ClaimStatus, ProcessingStage, TriageReport } from '@/types/claim'

interface ClaimsState {
  claims: ClaimRecord[]
  activeClaimId: string | null
}

type ClaimsAction =
  | { type: 'ADD_CLAIM'; claim: ClaimRecord }
  | { type: 'SET_STAGE'; id: string; stage: ProcessingStage }
  | { type: 'SET_REPORT'; id: string; report: TriageReport }
  | { type: 'SET_ERROR'; id: string; message: string }
  | { type: 'SET_ACTIVE'; id: string | null }
  | { type: 'REMOVE_CLAIM'; id: string }

function deriveStatus(stage: ProcessingStage, report?: TriageReport): ClaimStatus {
  if (stage === 'error') return 'error'
  if (stage !== 'complete') return 'processing'
  if (!report) return 'processing'
  return report.inconsistencies.length > 0 ? 'flagged' : 'clear'
}

function reducer(state: ClaimsState, action: ClaimsAction): ClaimsState {
  switch (action.type) {
    case 'ADD_CLAIM':
      return { claims: [action.claim, ...state.claims], activeClaimId: action.claim.id }
    case 'SET_STAGE':
      return {
        ...state,
        claims: state.claims.map((c) =>
          c.id === action.id ? { ...c, stage: action.stage, status: deriveStatus(action.stage, c.report) } : c,
        ),
      }
    case 'SET_REPORT':
      return {
        ...state,
        claims: state.claims.map((c) =>
          c.id === action.id
            ? { ...c, stage: 'complete', report: action.report, status: deriveStatus('complete', action.report) }
            : c,
        ),
      }
    case 'SET_ERROR':
      return {
        ...state,
        claims: state.claims.map((c) =>
          c.id === action.id ? { ...c, stage: 'error', errorMessage: action.message, status: 'error' } : c,
        ),
      }
    case 'SET_ACTIVE':
      return { ...state, activeClaimId: action.id }
    case 'REMOVE_CLAIM':
      return {
        claims: state.claims.filter((c) => c.id !== action.id),
        activeClaimId: state.activeClaimId === action.id ? null : state.activeClaimId,
      }
    default:
      return state
  }
}

interface ClaimsContextValue {
  claims: ClaimRecord[]
  activeClaim: ClaimRecord | null
  addClaim: (id: string, formFields: ClaimFormFields, files: ClaimFiles) => void
  setStage: (id: string, stage: ProcessingStage) => void
  setReport: (id: string, report: TriageReport) => void
  setError: (id: string, message: string) => void
  setActiveClaimId: (id: string | null) => void
  removeClaim: (id: string) => void
}

const ClaimsContext = createContext<ClaimsContextValue | null>(null)

export function ClaimsProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, { claims: [], activeClaimId: null })

  const addClaim = useCallback((id: string, formFields: ClaimFormFields, files: ClaimFiles) => {
    const claim: ClaimRecord = {
      id,
      createdAt: new Date().toISOString(),
      claimantName: formFields.claimantName || 'Unnamed claimant',
      status: 'processing',
      stage: 'idle',
      formFields,
      files,
    }
    dispatch({ type: 'ADD_CLAIM', claim })
  }, [])

  const setStage = useCallback((id: string, stage: ProcessingStage) => dispatch({ type: 'SET_STAGE', id, stage }), [])
  const setReport = useCallback((id: string, report: TriageReport) => dispatch({ type: 'SET_REPORT', id, report }), [])
  const setError = useCallback((id: string, message: string) => dispatch({ type: 'SET_ERROR', id, message }), [])
  const setActiveClaimId = useCallback((id: string | null) => dispatch({ type: 'SET_ACTIVE', id }), [])
  const removeClaim = useCallback((id: string) => dispatch({ type: 'REMOVE_CLAIM', id }), [])

  const activeClaim = useMemo(
    () => state.claims.find((c) => c.id === state.activeClaimId) ?? null,
    [state.claims, state.activeClaimId],
  )

  const value = useMemo(
    () => ({
      claims: state.claims,
      activeClaim,
      addClaim,
      setStage,
      setReport,
      setError,
      setActiveClaimId,
      removeClaim,
    }),
    [state.claims, activeClaim, addClaim, setStage, setReport, setError, setActiveClaimId, removeClaim],
  )

  return <ClaimsContext.Provider value={value}>{children}</ClaimsContext.Provider>
}

export function useClaims(): ClaimsContextValue {
  const ctx = useContext(ClaimsContext)
  if (!ctx) throw new Error('useClaims must be used within a ClaimsProvider')
  return ctx
}
