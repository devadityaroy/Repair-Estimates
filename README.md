# ClaimSight

ClaimSight is an on-device property and vehicle damage triage workspace. Start with a description, a damage photo, a claim form or a repair estimate. Add more evidence to compare the scope, quantities, prices and identifying details across sources. Each finding links to the text, original page or photo that prompted it.

**Try it with text alone.** Enter “A 5 × 4 ft living room window shattered.” The clear glass example uses 20 square feet at ₹50–₹70 per square foot, giving ₹1,000–₹1,400 for material alone. Change the area and check the calculation. A photo without measurements gets a clearly labelled example quantity that you can edit.

## Run on macOS

The tested setup uses Apple silicon, Node 26, Python 3.12, Tesseract with English data, and Ollama. Install any missing prerequisites and run these commands from the repository root.

```sh
brew install node python@3.12 tesseract ollama
npm ci
npm run setup
npm run dev
```

Open [ClaimSight](http://127.0.0.1:5173/) or the loopback URL printed by Vite. Setup creates a Python virtual environment and downloads the approximately 1.9 GB Qwen3-VL 2B Instruct model. The first photo request starts local Ollama on port 11439 when needed. Model loading can take time. The app works offline after setup. Text and document checks do not require a running model.

| Command | Purpose |
| --- | --- |
| `npm test` | Exercise document extraction, OCR, arithmetic, evidence matching, pricing and failure handling |
| `npm run lint` | Type-check the client and local service |
| `npm run build` | Type-check and create the web bundle |
| `npm run preview` | Serve the built UI with its local analysis endpoint |

This is a single-user, loopback application. The static bundle alone cannot process claims. Keep the project, Python environment and local service together. Do not expose the Vite servers as a public insurance service.

## Assess a claim

1. Describe the damage or attach evidence. Up to ten JPG, PNG or WebP photos are supported. Each document slot accepts an unlocked PDF or an image. Files are limited to 15 MB each, 60 MB per submission, 30 pages per PDF and 40 megapixels per photo.
2. Choose **Run assessment**. The report separates the submitted total, independent reference ranges, evidence gaps and discrepancies. Select a citation to inspect its source. Page citations highlight the extracted line. Photo citations open the original image. Small numbers following the source label identify entries in the evidence list.
3. Choose **Refine** to carry the original evidence into a new assessment. Add a measurement or a quote, or correct the description, and rerun. Earlier reports remain in History for the session.
4. **Save locally** stores the report, original files and current scenario quantities in IndexedDB for this browser profile and origin. Unsaved assessments disappear on refresh. Delete saved assessments in History. Anyone with access to the profile may be able to read them. Export JSON for structured data, CSV for checks, or print the report to PDF. Downloaded copies are independent of History.

**Load sample** attaches fictional records and an AI-generated broken-window image. The sample uses the ordinary analysis path. Its form claims ₹1,320 and excludes roof damage. The estimate bills ₹8,000 for roof work and states ₹10,320, although the rows sum to ₹9,320. The expected review catches the scope conflict, the ₹1,000 arithmetic difference and the ₹9,000 difference between the claimed and quoted totals.

## What runs locally

- [Local endpoint](vite.config.ts) accepts same-origin submissions and streams progress from a separate Python process. The app processes one review at a time and does not write uploaded files to a server-side claim database.
- [Evidence extraction](engine/evidence.py) reconstructs rows and page positions using PyMuPDF. Scans and form widgets use local Tesseract OCR. Pillow normalises orientation, checks the decoded image and creates a reduced, metadata-free model input. The vision model sees each distinct photo independently without the claim narrative, estimate or filenames.
- [Checks](engine/checks.py) compare labelled fields, dates, explicit exclusions, recurring rows, amounts and component mentions. Monetary arithmetic uses integer minor units. A missing visual match prompts review. It cannot establish that damage is absent.
- [Pricing](engine/pricing.py) maps supported scopes to published rates. It reads explicit measurements such as “20 sq ft” or “5 x 4 ft”. Unknown or conflicting quantities use editable examples. No area, depth, severity or repair cost is measured from pixels. Unmarked quote amounts are assumed to be INR with a warning. Foreign currencies are not converted.
- [Review orchestration](engine/review.py) checks citation references before returning the report. No score depends on names, IDs, filenames or random scenarios.

## INR reference rates

These are snapshots checked on 19 December 2026. Each rate has a source and a scope in the app. They are illustrative Indian benchmarks. They do not include all charges, reflect every locality or update automatically.

| Reference scope | Source |
| --- | --- |
| Clear window glass, 4–6 mm | [GlassQuick](https://glassquick.in/glass/clear-glass/5mm-clear-glass) |
| Interior emulsion painting | [Asian Paints](https://www.asianpaints.com/resources/tools/paint-quotation-tool.html) |
| Vitrified tile material | [Livspace](https://www.livspace.com/in/magazine/materials101-types-of-tiles) |
| Waterproofing | [NoBroker](https://www.nobroker.in/painting-services/asian-paints-painting-cost-calculator) |
| Dent repair per panel, Mumbai | [GoMechanic](https://gomechanic.in/mumbai/car-dent-paint) |
| Accessible plumbing leak labour | [NoBroker community](https://www.nobroker.in/forum/how-much-do-plumbers-charge-per-hour/) |
| Hatchback windscreen and door glass, New Delhi | [CarVaidya](https://www.carvaidya.com/car-buy-windshield-glass-replacement%2Bin-new-delhi) |

## Limits and verification

English text and clearly labelled, horizontally aligned tables work best. Complex layouts, handwriting, incomplete scans, negation, ambiguous dates and unfamiliar terms can be misread. A model observation can be wrong. Check highlighted amounts, actual measurements, materials and hidden damage with a qualified reviewer. There is no accuracy benchmark against adjudicated Indian claims. This tool cannot approve claims, determine coverage, establish fraud or set a settlement.

The automated tests include actual PDFs and a rasterised scan. Tests substitute controlled observations for the vision model so they can run offline without a model download. For an end-to-end check, run the sample with the model installed and verify that the observation describes the broken window. Remove the photos and rerun to confirm that no visual evidence is asserted. If vision fails, rerun setup, check port 11439 and retry. If a scan fails, verify that `tesseract --list-langs` includes `eng`.
