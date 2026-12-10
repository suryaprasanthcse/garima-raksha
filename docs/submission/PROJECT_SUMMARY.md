# Garima Raksha

An explainable system for screening suspected image manipulation and helping people report image-based abuse.

**IndiaAI Fellowship (UG), AY 2026–27** · Surya Prasanth R · Nandha Arts and Science College (Autonomous), Erode · Nomination prototype · 8 December 2026

Prototype: https://garima-raksha.netlify.app · Source: https://github.com/suryaprasanthcse/garima-raksha

## Problem

Someone who finds a suspected manipulated photo may need to decide where to report it, preserve a record, and understand what can be checked. Compression and missing context can make a photo difficult to assess. The project combines a cautious first check with reporting guidance in English and Hindi.

## Objectives

Build a mobile-first web app that gives an understandable result, highlights the patterns behind it, and lets the user save a PDF evidence kit. The research phase will test face-manipulation and local-edit detectors, calibrate their confidence bands and evaluate their limitations on documented test splits.

## Current status

**G0 passed.** The toolchain report records successful random-weight forwards on the local GTX 1650 and a Kaggle T4 x2 runtime, storage checks and a static app build. **The nomination prototype is built and uncalibrated.** It combines JPEG error-level analysis, local noise residual and selected metadata to show an inconclusive result. **Trained detectors are pending** and will follow the planned spikes and licence gates. See the [G0 report](../../reports/g0/G0.md) and [S1 report](../../reports/spikes/S1.md).

## Architecture

![The static host delivers app assets. Screening, analysis, the result and the PDF run in the browser.](architecture.svg)

The static site can be served over HTTPS. The existing FastAPI skeleton is reserved for later work and sits outside the prototype flow.

## On-device pipeline

Screening comes before file selection. For an eligible JPEG, PNG or WebP, the browser checks type and size, hashes the original bytes with SHA-256, then reads selected metadata and draws a bounded preview. JPEG re-save differences and a local median noise residual feed the signal map. Fixed templates explain the observations. The PDF includes the hash, time, findings, and a heatmap on a blank outline by default. The user may include the photo.

## Verification plan

The prototype uses code-generated shapes for format, signal and browser tests. Playwright checks that no HTTP request occurs during file selection, analysis and PDF creation in the tested flow. Future verification covers data rights and content safety, detection accuracy by manipulation type, confidence calibration, messaging-app recompression, fairness, cross-dataset generalisation, explanation quality, and evidence-kit and privacy checks.

## Ethics and privacy

The app shows that results are screening aids, not proof. The prototype sends no photo, hash or result over the network. User disclosures about intimate material or possible minors lead to guidance before the file picker opens. The project excludes explicit or intimate material from development and evaluation. Reports and downloads stay under the user’s control.

## Dataset and AIKosh plan

The planned India-context release contains synthetic people only, with documented non-explicit manipulations and recorded re-encodings. The project will verify generator and asset licences, review content, define splits by identity, and publish a datasheet with known limitations. Any AIKosh submission will go through the institution. Public research data for detector work requires separate licence and content-safety clearance.

## Milestones and fellowship tranches

**Nomination / M0:** Show the browser-only prototype and submit the project proposal through the institution.

**Tranche 1 / M1:** Close the toolchain and data-rights foundations. Run the remaining spikes and document access, licences and safeguards.

**Tranche 2 / M2:** Produce baseline detector, calibration, robustness and fairness results. Prepare the guide-endorsed progress report and the grade-sheet evidence required by the fellowship.

**Final / M3–M5:** Review the release gates, submit the synthetic dataset to AIKosh through the institution, and deliver the final report signed by the guide.

## References

[IndiaAI Fellowship guidelines](https://fellowship.indiaai.gov.in/downloadPublicDocument/guidelines) · [AIKosh call for datasets](https://aikosh.indiaai.gov.in/static/datasets_EOI.pdf) · [Project blueprint](../MASTER_BLUEPRINT.md)
