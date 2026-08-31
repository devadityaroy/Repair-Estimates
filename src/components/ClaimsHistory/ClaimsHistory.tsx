import { useState } from 'react'
import { Inbox } from 'lucide-react'
import { ClaimsHistoryItem } from './ClaimsHistoryItem'
import type { ClaimRecord } from '@/types/claim'

interface ClaimsHistoryProps {
  claims: ClaimRecord[]
  activeClaimId: string | null
  onSelect: (id: string) => void
}

/**
 * Toggleable sidebar listing every claim processed this session, with its
 * final triage status and submission date. Collapses to a slim rail on
 * small screens; the toggle button lives in the dashboard header.
 */
export function ClaimsHistory({ claims, activeClaimId, onSelect }: ClaimsHistoryProps) {
  const [filter, setFilter] = useState<'all' | 'flagged' | 'clear' | 'processing' | 'error'>('all')

  const filtered = claims.filter((c) => (filter === 'all' ? true : c.status === filter))

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-1 pb-3">
        <h2 className="font-display text-sm font-semibold text-ink">Claims history</h2>
        <span className="rounded-full bg-paper px-1.5 py-0.5 font-mono text-[11px] text-slate-light">{claims.length}</span>
      </div>

      <div className="mb-3 flex flex-wrap gap-1.5 px-1">
        {(['all', 'flagged', 'clear', 'processing', 'error'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider transition-colors ${
              filter === f ? 'border-case bg-case text-white' : 'border-slate-faint text-slate hover:border-slate-light'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-1">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-2 py-8 text-center">
            <Inbox className="h-5 w-5 text-slate-light" strokeWidth={1.75} />
            <p className="text-xs text-slate-light">
              {claims.length === 0 ? 'No claims processed yet this session.' : 'No claims match this filter.'}
            </p>
          </div>
        ) : (
          <ul className="space-y-1">
            {filtered.map((claim) => (
              <ClaimsHistoryItem key={claim.id} claim={claim} active={claim.id === activeClaimId} onSelect={onSelect} />
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
