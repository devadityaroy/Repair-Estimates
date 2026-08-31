/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: 'rgb(var(--color-ink) / <alpha-value>)',
        paper: 'rgb(var(--color-paper) / <alpha-value>)',
        'paper-raised': 'rgb(var(--color-paper-raised) / <alpha-value>)',
        slate: {
          DEFAULT: 'rgb(var(--color-slate) / <alpha-value>)',
          light: 'rgb(var(--color-slate-light) / <alpha-value>)',
          faint: 'rgb(var(--color-slate-faint) / <alpha-value>)',
        },
        case: {
          DEFAULT: 'rgb(var(--color-case) / <alpha-value>)',
          light: 'rgb(var(--color-case-light) / <alpha-value>)',
        },
        rust: {
          DEFAULT: 'rgb(var(--color-rust) / <alpha-value>)',
          light: 'rgb(var(--color-rust-light) / <alpha-value>)',
        },
        teal: {
          DEFAULT: 'rgb(var(--color-teal) / <alpha-value>)',
          light: 'rgb(var(--color-teal-light) / <alpha-value>)',
        },
        amber: {
          DEFAULT: 'rgb(var(--color-amber) / <alpha-value>)',
          light: 'rgb(var(--color-amber-light) / <alpha-value>)',
        },
      },
      fontFamily: {
        display: ['"Roboto Slab"', 'serif'],
        body: ['"Inter"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
      borderRadius: {
        sm: '3px',
        DEFAULT: '5px',
        md: '6px',
        lg: '10px',
        xl: '14px',
      },
      boxShadow: {
        card: '0 1px 2px rgb(var(--color-ink) / 0.06), 0 1px 0 rgb(var(--color-ink) / 0.04)',
        raised: '0 12px 32px -8px rgb(var(--color-ink) / 0.22), 0 2px 8px rgb(var(--color-ink) / 0.08)',
        'glow-case': '0 0 0 3px rgb(var(--color-case) / 0.15)',
      },
      backgroundImage: {
        'grain-fade': 'radial-gradient(circle at 20% -10%, rgb(var(--color-case) / 0.08), transparent 45%)',
      },
      keyframes: {
        'fade-in': { from: { opacity: 0 }, to: { opacity: 1 } },
        'slide-up': { from: { opacity: 0, transform: 'translateY(6px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
      },
      animation: {
        'fade-in': 'fade-in 200ms ease-out',
        'slide-up': 'slide-up 250ms ease-out',
      },
    },
  },
  plugins: [],
}
