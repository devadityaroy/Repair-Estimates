interface ConfidenceScoreProps {
  score: number // 0–100
}

function toneFor(score: number): { var: string; text: string; label: string } {
  if (score >= 75) return { var: '--color-teal', text: 'text-teal', label: 'High confidence match' }
  if (score >= 45) return { var: '--color-amber', text: 'text-amber', label: 'Needs adjuster review' }
  return { var: '--color-rust', text: 'text-rust', label: 'Low confidence — likely inflated' }
}

const RADIUS = 42
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export function ConfidenceScore({ score }: ConfidenceScoreProps) {
  const clamped = Math.max(0, Math.min(100, score))
  const tone = toneFor(clamped)
  const offset = CIRCUMFERENCE * (1 - clamped / 100)

  return (
    <div className="flex items-center gap-4">
      <svg width="100" height="100" viewBox="0 0 100 100" className="shrink-0 -rotate-90">
        <circle cx="50" cy="50" r={RADIUS} fill="none" stroke="rgb(var(--color-slate-faint))" strokeWidth="8" />
        <circle
          cx="50"
          cy="50"
          r={RADIUS}
          fill="none"
          stroke={`rgb(var(${tone.var}))`}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 700ms ease-out, stroke 200ms ease-out' }}
        />
        <text
          x="50"
          y="55"
          textAnchor="middle"
          style={{
            transform: 'rotate(90deg)',
            transformOrigin: '50px 50px',
            fill: 'rgb(var(--color-ink))',
            fontWeight: 700,
            fontSize: '22px',
            fontFamily: 'Roboto Slab, serif',
          }}
        >
          {Math.round(clamped)}
        </text>
      </svg>
      <div>
        <p className="font-mono text-[11px] uppercase tracking-wider text-slate">Confidence score</p>
        <p className={`mt-0.5 font-display text-sm font-semibold ${tone.text}`}>{tone.label}</p>
        <p className="mt-1 text-xs text-slate">
          Estimate–photo agreement, weighted by severity and the number of flagged line items.
        </p>
      </div>
    </div>
  )
}
