# ClaimSight — Claims Triage Console

A multimodal property-damage claims triage UI: upload damage photos, a claim
form, and a repair estimate, and get back a grounded, citation-backed
inconsistency report — the way a human adjuster would cross-check them.

This repo is the **frontend console**. It ships with a fully functional
mock pipeline (`src/services/mockTriageService.ts`) that simulates the async
multimodal backend described in the project brief (object detection, depth
estimation, Document QA, Table QA, VQA, and a grounded synthesis +
verification pass), so the whole UI is demoable with zero backend setup.

## Quick start

```bash
npm install
npm run dev
```

Open the printed local URL (default `http://localhost:5173`). Then either:

- Fill in the claim details and drop in a few photos + two PDFs, or
- Toggle **Demo Mode** (top-right of the intake card) to pre-fill the claim
  fields, then attach any sample photos/PDFs you have on hand and click
  **Run triage analysis**.

Try renaming a PDF to include the word `corrupt` (e.g. `estimate-corrupt.pdf`)
before uploading it — that deliberately trips the parsing-failure path so you
can see the error toast and the failed-stage UI.

Use the sun/moon button in the header to switch between light and dark
theme. The choice is remembered (`localStorage`) and otherwise follows your
OS setting on first visit.

## Theming

Every color in the UI is a semantic token (`ink`, `paper`, `paper-raised`,
`slate`, `case`, `rust`, `teal`, `amber`) backed by a CSS custom property in
`src/index.css`, with one value set under `:root` (light) and another under
`.dark` (dark). `tailwind.config.js` wires each token to
`rgb(var(--color-x) / <alpha-value>)`, so ordinary utility classes like
`bg-paper` or `text-ink/70` automatically repaint for both themes — no
`dark:` variants scattered through components. `ThemeContext` just toggles
a `dark` class on `<html>`; a small inline script in `index.html` applies
the stored/system preference before React mounts, to avoid a flash of the
wrong theme.

To add a new color, add both a `:root` and `.dark` value in `index.css` and
map it in `tailwind.config.js` the same way — every component that uses it
will theme correctly automatically.

One deliberate exception: the fullscreen photo lightbox always uses a fixed
dark scrim (`black`/`white`), not the `ink`/`paper` tokens — a photo viewer
should stay dark regardless of app theme, the same convention any photo app
follows.

## Scripts

| Command           | Purpose                                      |
| ------------------ | --------------------------------------------- |
| `npm run dev`      | Start the Vite dev server with HMR            |
| `npm run build`    | Type-check (`tsc -b`) and build for production |
| `npm run preview`  | Preview the production build locally          |
| `npm run lint`     | Type-check only, no build output              |

## Project structure

```
src/
  types/claim.ts            Shared domain types (the "API contract")
  context/
    ClaimsContext.tsx        Claim history + active claim state (useReducer)
    ToastContext.tsx          Toast notification state
    ThemeContext.tsx           Light/dark theme state, persisted + system-aware
  services/
    mockTriageService.ts       Mock async pipeline — swap for a real API client
    pdfReportGenerator.ts       Client-side PDF report generation (jsPDF)
    exportService.ts            CSV / JSON export
  hooks/
    useClaimProcessing.ts       Orchestrates a triage run; routes errors to toasts
    useKeyboardShortcuts.ts     Ctrl/Cmd+U (focus uploader), Ctrl/Cmd+S (run)
  components/
    ErrorBoundary.tsx           App-wide render-error fallback
    Toast/                      Toast + ToastContainer
    common/                     Dropzone, ProgressBar, StatusBadge,
                                 SeverityBadge, EvidenceTag, ThemeToggle
                                 (shared primitives)
    TriageDashboard/            Page shell, intake form, Demo Mode, stage tracker
    TriageResults/               Confidence score, inconsistency list, photo
                                 lightbox, PDF viewer, analysis log, export/PDF
    ClaimsHistory/               Session claim history sidebar
  data/demoTemplates.ts          Demo Mode sample claim values
  utils/                         id, formatters, file validation
```

Every component is intentionally single-purpose and under ~200 lines so the
codebase stays easy to navigate and extend.

## Swapping in the real backend

Nothing outside `src/services/mockTriageService.ts` and
`src/hooks/useClaimProcessing.ts` knows the pipeline is mocked. To connect a
real API:

1. Implement a `runTriagePipeline(options): Promise<TriageReport>` with the
   same signature in a new file, e.g. `services/apiTriageService.ts`, calling
   your real `POST /claims` + polling/streaming endpoint and mapping
   responses onto the `TriageReport` shape in `types/claim.ts`.
2. Swap the import in `useClaimProcessing.ts`.
3. Everything else — the UI, the citation-jump-to-photo/document behavior,
   exports, PDF generation — keeps working unchanged, since it only depends
   on the shared types.

## Known limitations (by design, for a frontend-only demo)

- **PDF citation jump** uses the browser's native PDF viewer with a
  `#page=N` URL fragment. It jumps to a page, not a highlighted region — a
  real backend would return exact bounding boxes from the Document QA /
  Table QA tools to drive true in-document highlighting.
- **Photo bounding boxes** in the mock scenario are fixed coordinates for
  demo purposes; a real object-detection model would return per-image boxes.
- **State is in-memory only** (React context, no persistence). Refreshing
  the page clears claim history — add a backend or `localStorage`-backed
  persistence layer if you need it to survive reloads.

## Tech stack

React 18 · TypeScript · Vite · Tailwind CSS (CSS-variable theming) · lucide-react · jsPDF (lazy-loaded)
