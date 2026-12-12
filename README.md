# Garima Raksha

This English and Hindi nomination prototype screens photos for unusual patterns and provides reporting guidance. It runs in the browser and produces an uncalibrated, inconclusive result. AI assistance was used to build and check the prototype.

- **Live prototype:** [garima-raksha.netlify.app](https://garima-raksha.netlify.app)
- **Source code:** [github.com/suryaprasanthcse/garima-raksha](https://github.com/suryaprasanthcse/garima-raksha)
- **Project proposal:** [PROPOSAL_ONE_PAGE.pdf](docs/submission/PROPOSAL_ONE_PAGE.pdf) · **Project summary:** [PROJECT_SUMMARY.pdf](docs/submission/PROJECT_SUMMARY.pdf)

## Run the static prototype

To try the prototype without installing anything, open the [live prototype](https://garima-raksha.netlify.app). To run it on your own machine, use these commands from the repository root with Node.js 24 and Python available:

```powershell
npm --prefix app ci --no-audit --no-fund
npm --prefix app run build
npm --prefix app run preview
```

While the preview runs, open `http://127.0.0.1:3000/` in a browser on the same machine. On the built checkout, `npm --prefix app run preview` is the single start command. The static export is **`app/out/`**, ready to upload to a static host such as Netlify. Serve the site over HTTPS for Web Crypto and PWA installation outside localhost.

Generate the demo’s geometric JPEG with `npm --prefix app run demo:fixture`. This creates `tmp_uploads/synthetic-shapes.jpg` in a Git-ignored directory. Use the installed Edge on Windows or install Playwright Chromium on another platform. See the [walkthrough](docs/submission/DEMO_SCRIPT.md) and [submission PDF](docs/submission/PROJECT_SUMMARY.pdf).

## What the prototype does

The browser screens before opening the chooser, checks one JPEG, PNG or WebP up to 15 MB and 40 MP, hashes the original bytes, and reads selected EXIF and metadata. It compares a bounded preview (up to 640 px on the long side) to an in-memory JPEG re-save and measures the local median noise residual. These signals illustrate the flow. Editor, camera and compression tags alone cannot establish manipulation, so this build always shows **Inconclusive · B3**.

The browser draws the heatmap and assembles the PDF. The PDF defaults to a blank outline and includes a photo only if explicitly selected. Intimate or possibly underage cases get guidance without opening the file picker. The service worker stores the application shell and its assets. The test checks that no HTTP request occurs from file selection through analysis and PDF generation on the tested browser.

## Checks and future service

```powershell
npm --prefix app run lint
npm --prefix app test
uv run --no-sync ruff check .
uv run --no-sync ruff format --check .
uv run --no-sync pytest
```

The future FastAPI service still has its health endpoint and can be started independently with `uv run --no-sync uvicorn service.gateway.main:app --no-access-log` in the locked Python environment. The measured toolchain status is in the [G0 report](reports/g0/G0.md). The prototype does not claim the later model, phone-installation or production privacy gates.

Regenerate the submission PDFs and architecture SVG with `uv run --with reportlab==4.4.9 python tool/render_submission.py`.

## Spec notes for review

- The proposal describes video as part of the planned product. Blueprint Q20 limits the scope to images until M3.
- The submission prototype uses disclosure-based screening and provides guidance only on the intimate path. The full pipeline spec also describes a reduced kit for that path. D-009 records the browser-only placement for the nomination.
- The government source confirms the national portal URL. A direct portal check was unavailable, and a direct Instagram grievance page required login. The guide uses the verified GAC officer directory.

## Licence

Copyright 2026 Surya Prasanth R.

Licensed under the [Apache License, Version 2.0](LICENSE). Third-party components keep their own licences, and datasets used later in the project are governed by their own terms (see `docs/MASTER_BLUEPRINT.md` §8).
