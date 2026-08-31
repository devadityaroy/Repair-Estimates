interface ProgressBarProps {
  value: number // 0–100
  tone?: 'case' | 'teal' | 'rust' | 'amber'
  label?: string
}

const TONE_CLASS: Record<NonNullable<ProgressBarProps['tone']>, string> = {
  case: 'bg-case',
  teal: 'bg-teal',
  rust: 'bg-rust',
  amber: 'bg-amber',
}

export function ProgressBar({ value, tone = 'case', label }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value))
  return (
    <div className="w-full">
      {label && (
        <div className="mb-1.5 flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-slate">
          <span>{label}</span>
          <span>{Math.round(clamped)}%</span>
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={Math.round(clamped)}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-1.5 w-full overflow-hidden rounded-full bg-slate-faint"
      >
        <div
          className={`h-full rounded-full transition-all duration-500 ease-out ${TONE_CLASS[tone]}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  )
}
