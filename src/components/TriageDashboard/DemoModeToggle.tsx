import { Sparkles } from 'lucide-react'

interface DemoModeToggleProps {
  enabled: boolean
  onToggle: (next: boolean) => void
}

/**
 * Developer-facing toggle that pre-populates the claim details form with
 * realistic template values, so the pipeline can be exercised repeatedly
 * without hand-typing a claim each time.
 *
 * `shrink-0` + `whitespace-nowrap` keep this pill a fixed, predictable
 * size so it can never get squeezed/pushed off the header row — the
 * header itself controls responsiveness by stacking (see UploadClaims).
 */
export function DemoModeToggle({ enabled, onToggle }: DemoModeToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      onClick={() => onToggle(!enabled)}
      className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1.5 transition-colors focus:outline-none focus:ring-2 focus:ring-case focus:ring-offset-1 ${
        enabled ? 'border-case bg-case-light text-case' : 'border-slate-faint bg-paper text-slate hover:border-slate-light'
      }`}
    >
      <Sparkles className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
      <span className="font-mono text-[11px] uppercase tracking-wider">Demo Mode</span>
      <span
        aria-hidden
        className="relative shrink-0 rounded-full transition-colors"
        style={{ height: '1.125rem', width: '2rem', backgroundColor: enabled ? 'rgb(var(--color-case))' : 'rgb(var(--color-slate-faint))' }}
      >
        <span
          className="absolute top-0.5 rounded-full bg-paper-raised shadow transition-transform"
          style={{ height: '0.875rem', width: '0.875rem', left: '2px', transform: enabled ? 'translateX(15px)' : 'translateX(0)' }}
        />
      </span>
    </button>
  )
}
