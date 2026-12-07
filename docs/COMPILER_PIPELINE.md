# Garima Raksha Analysis Pipeline — Upload to Verdict, Heatmap, Evidence Kit and Guidance

*Formal specification of how a suspicious photo or short video becomes a calibrated verdict, an explanation, an evidence kit on the user's device and reporting guidance, with nothing kept*

| Field | Value |
|---|---|
| Status | Founding specification, written 2026-12-07. No code exists. Schemas and formulas are notation, not executable code. |
| Parent document | [MASTER_BLUEPRINT.md](MASTER_BLUEPRINT.md) |
| Companion | [ORRERY_SPEC.md](ORRERY_SPEC.md) — the checks that hold this pipeline to its claims |
| Runtimes | App: Next.js PWA in the browser. Service: Python FastAPI with PyTorch or ONNX Runtime for inference. Training: Kaggle notebooks. |
| Versioning | Every result names `pipeline_version`, each detector's `model_id@version+sha8`, `calibration_version`, `findings_version` (the text templates) and `disclaimer_version`. Any change to weights, calibration or templates is a new version. |

> **Evidence tags** are defined in MASTER_BLUEPRINT.md (header note): `[docs]` official source read on 2026-12-07 and linked; `[secondary]` non-official source; `[observed]` a command run on Surya's laptop on 2026-12-07; `[code]` read from source code (none yet); `[unmeasured]` not yet measured or verified. Untagged statements are design decisions; *proposed* items wait on an open question in MASTER_BLUEPRINT.md §19.

## Contents

1. Scope and correctness claims
2. Pipeline overview
3. Stage 0 — The app before upload
4. Stage 1 — Gateway and validation
5. Stage 2 — Decoding and normalisation
6. Stage 3 — Face detection and alignment
7. Stage 4 — Detectors
8. Stage 5 — Score fusion, calibration and the verdict policy
9. Stage 6 — Explanation
10. Stage 7 — Findings text
11. The result schema
12. Stage 8 — The evidence kit
13. Stage 9 — Reporting guidance
14. Logging and telemetry
15. Error and quality codes
16. Verification hooks
17. Probe list (P-01 to P-20)
18. References

---

## 1. Scope and correctness claims

**Input.** One file the user picked (image or short video), the user's answers to the screening questions, the chosen language, and the pipeline version.

**Output.** Either a result (§11) or a named refusal (§15). The service writes nothing; the app builds the kit only when the user asks.

| Claim | Statement | How it is established |
|---|---|---|
| No retention (N) | After a request ends, no byte of the upload, its decoded pixels, its metadata or any hash of it exists on the service's disks, logs or caches | G9 (ORRERY_SPEC.md §10) |
| Totality (T) | For any byte string up to the size limit, the service returns a result or a named refusal within its deadline and never crashes | Fuzz tests in WP04; G12 red team |
| Calibration (C) | Among results shown in a confidence band, the observed rate of manipulation falls inside that band on every test split | G4 |
| Per-type performance (P) | Detection meets G3 per manipulation type on held-out data and G5 after re-encoding | G3, G5, G6 |
| Fairness (F) | Error rates differ across skin-tone and gender groups by no more than the G7 bound | G7 |
| Faithful explanation (X) | The heatmap overlaps ground-truth altered regions per G8 | G8 |
| Kit integrity (K) | The kit's hash equals the SHA-256 of the user's file, and every metadata value in the kit equals an independent reader's value | G10 |
| Screening-aid wording (W) | Every result and kit carries the disclaimer in the user's language | G10, G11 |
| Completeness | Not claimed. New manipulation tools will evade the detectors; the pipeline says "inconclusive" or "no signs found by these detectors", never "authentic" | — |

**Not modelled:** audio; identity of people or tools; intimate content (never tested, E1; not analysed, E2 *proposed*).

---

## 2. Pipeline overview

| Stage | Name | Input → output | Runs in |
|---|---|---|---|
| 0 | Before upload | File → on-device checks, SHA-256, screening answers, consent (§3) | App |
| 1 | Gateway | HTTP request → validated bytes in memory, or a refusal (§4) | Service |
| 2 | Decode | Bytes → pixel arrays, original JPEG data, metadata, quality flags (§5) | Service |
| 3 | Faces | Pixels → face boxes, landmarks, aligned crops (§6) | Service |
| 4 | Detect | Crops and image → per-detector scores and maps (§7) | Service |
| 5 | Fuse | Scores → calibrated probability, band, verdict (§8) | Service |
| 6 | Explain | Maps → heatmap, regions (§9) | Service |
| 7 | Findings | Everything above → plain-language findings in English and Hindi (§10) | Service (templates) |
| 8 | Kit | Result + the user's file + hash → PDF on the device (§12) | App |
| 9 | Guidance | Screening answers → reporting routes (§13) | App, static content |

```text
 file --(app: type/size sniff, SHA-256 via WebCrypto, screening Qs, consent)-->
    | intimate=yes or minor=maybe  --> guidance + on-device kit (hash, EXIF only); nothing uploaded
    v
 HTTPS POST raw bytes --(gateway: limits, magic bytes, rate)--> memory buffer
   --(decode: EXIF first, pixel cap, frames)--> arrays + JPEG tables + quality flags
   --(faces)--> crops ---------> D-FACE: p_face per face + CAM
   --(whole image)-----------> D-EDIT: s_edit + pixel map
   --(signals)----------------> D-SIG: ELA, noise, JPEG history, metadata, provenance
   --(fusion + calibration)--> p, band, verdict (manipulated | inconclusive | no signs found)
   --(explain + findings)----> heatmap PNG, regions, findings EN/HI
   --> JSON response; buffers released; logs carry ids, timings, codes only
 app: show result -> optional kit PDF (built on device) -> guidance
```

---

## 3. Stage 0 — The app before upload

### 3.1 Screening questions

Asked before any upload, in the user's language:

| Question | Answer → effect |
|---|---|
| "Are you 18 or older?" | No → guidance for minors only (§13, route set G-MINOR); nothing uploaded (E3) |
| "Could anyone in this image or video be under 18?" | Yes or not sure → G-MINOR; nothing uploaded (E3) |
| "Does it show nudity or intimate content?" | Yes → G-INTIMATE and an on-device kit with hash and metadata only; nothing uploaded (*proposed*, Q2) |
| "Is this image of you, or do you have the person's agreement?" | No → a notice explaining why consent matters; the choice to proceed follows Q3 |

### 3.2 Notice and consent

- A standalone notice in English or Hindi says: what is sent (the file only), why (to check for signs of manipulation), what is kept (nothing), what comes back, that the result is a screening aid and not proof, and a contact address. The DPDP Rules require standalone, clear consent notices that explain the specific purpose [`[docs]`](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2190014&reg=3&lang=2).
- The "Analyse" button is the affirmative action; there is no pre-ticked box. Consent under the Act must be "free, specific, informed, unconditional and unambiguous with a clear affirmative action" [`[docs]`](https://www.trai.gov.in/sites/default/files/2024-09/DPDT_11082024.pdf).

### 3.3 On-device work

| Step | Detail |
|---|---|
| Type sniff | Read the first bytes and accept only JPEG, PNG, WebP, MP4, WebM signatures; the extension is ignored |
| Size check | Image ≤ 15 MB, video ≤ 50 MB `[unmeasured: limits]`. Over the limit → refuse with an explanation. **The app never re-encodes or resizes before upload**, because recompression destroys the JPEG traces D-EDIT relies on |
| Hash | SHA-256 over the exact file bytes with the browser's Web Crypto API; time on the Mi 11X for 50 MB is probe P-12 |
| Metadata preview | EXIF read in the browser for the on-device kit path (F3) and to cross-check the service (G10) |

**Outputs:** `{ file_bytes, sha256, mime, size, screening_answers, language }`, held in page memory.
**Failure handling:** unsupported type, oversize, or hash failure → a message; nothing sent.
**Logged:** nothing. The app has no analytics.

---

## 4. Stage 1 — Gateway and validation

### 4.1 Request

`POST /v1/analyse` with the raw file as the body (`Content-Type` set to the sniffed type), and headers `X-GR-Language: en|hi`, `X-GR-Client: <app version>`. No cookies, no identifiers, no hash of the file.

### 4.2 Checks, in order

| Check | Rule | Refusal code |
|---|---|---|
| Method and path | Only `POST /v1/analyse` and `GET /v1/health` | `E-ROUTE` |
| Rate | At most 10 analyses per client address per 10 minutes `[unmeasured]`, counted in memory with no address written anywhere; counters expire after the window | `E-RATE` (HTTP 429) |
| Length | `Content-Length` present and ≤ the limit; the body read is capped at the limit even if the header lies | `E-SIZE` |
| Magic bytes | The body's signature matches the declared type and the allowlist | `E-TYPE` |
| Deadline | Each request has a 60 s deadline for images and 120 s for videos `[unmeasured]` | `E-TIMEOUT` |

### 4.3 Memory-only handling

- The body is read into a bounded in-memory buffer. The service does **not** use multipart upload helpers that may spool large files to temporary files on disk; whether the chosen framework spools, and how to stop it, is probe P-10.
- No temporary files: decoding uses in-memory streams; video demuxing reads from memory (P-15).
- At the end of the request, buffers are dropped and the response is sent with `Cache-Control: no-store`.

**Inputs:** HTTP request. **Outputs:** `AnalysisRequest { request_id, media_kind, bytes, language, client_version }`.
**Failure handling:** a refusal code with a short message; HTTP 400, 413, 415, 429 or 504.
**Logged:** request ID (random UUID v4), route, media kind, size rounded to the nearest MB, outcome code, duration. Never: bytes, filename, address, headers other than the client version.

---

## 5. Stage 2 — Decoding and normalisation

### 5.1 Metadata first

Before any pixel transform, read:

- EXIF (camera make and model, capture date and time, software, orientation, GPS presence, thumbnail), XMP and IPTC fields;
- for JPEG, the quantisation tables, subsampling and progressive flag, and the DCT data needed by D-EDIT;
- for video, the container's encoder tags, duration, frame rate and resolution;
- provenance manifests (C2PA Content Credentials) if present — reader availability in Python is probe P-16.

### 5.2 Image decoding

| Step | Rule |
|---|---|
| Pixel cap | Read the header dimensions first; refuse above 40 megapixels before decoding (decompression-bomb guard, probe P-14) → `E-BOMB` |
| Decode | To 8-bit RGB arrays in memory; alpha dropped and noted; colour profile noted, not applied |
| Orientation | EXIF orientation is applied to a copy used for faces and display; D-EDIT receives the original grid and JPEG data so no resampling touches the evidence |
| Working copies | A display copy with the long side ≤ 2048 px for maps; D-EDIT at native resolution up to its memory limit (S5), otherwise tiled `[unmeasured]` |

### 5.3 Video decoding

- Accept ≤ 30 s `[unmeasured]`; longer → `E-DURATION`, with the app offering to analyse the first 30 s.
- Sample 16 frames uniformly, plus every scene-cut keyframe up to 24 frames in total `[unmeasured]`.
- Faces are tracked across sampled frames by box overlap, so one person's scores are aggregated as one track (§8.2).
- D-EDIT runs on 4 evenly spaced frames `[unmeasured]`.
- Demuxing from memory, never from a file path (P-15). The decoding library's licence is checked in S4 `[unmeasured]`.

### 5.4 Quality flags

| Flag | Condition `[unmeasured: every threshold set in S6 and G5]` | Effect |
|---|---|---|
| `Q-LOWRES` | Short side < 256 px | Verdict forced to "inconclusive" |
| `Q-SMALLFACE` | Every face < 64 px wide | D-FACE result marked low-reliability; verdict at most "inconclusive" for M1 |
| `Q-HEAVYJPEG` | Estimated JPEG quality < 50 from the quantisation tables | Band widened; verdict at most "inconclusive" unless p ≥ 0.98 |
| `Q-SCREENSHOT` | No camera EXIF and dimensions match a common screen size | Finding added: screenshots remove original traces |
| `Q-RECOMPRESSED` | Evidence of more than one JPEG compression | Finding added; not a verdict |
| `Q-OOD` | The fused feature vector is far from the training distribution (distance above the 99th percentile of validation) | Verdict forced to "inconclusive" |

**Outputs:** `DecodedMedia { frames[], jpeg_data | null, metadata, quality_flags[] }`.
**Failure handling:** decode error → `E-DECODE`; pixel cap → `E-BOMB`; duration → `E-DURATION`.
**Logged:** media kind, pixel dimensions rounded to the nearest 100 px, frame count, quality-flag codes, stage time.

---

## 6. Stage 3 — Face detection and alignment

| Field | Value |
|---|---|
| Detector | Chosen in S2 by licence first, then recall. InsightFace's pretrained models are non-commercial research only [`[docs]`](https://github.com/deepinsight/insightface) and are not used. MediaPipe's face detector returns a box and six keypoints [`[docs]`](https://developers.google.com/edge/mediapipe/solutions/vision/face_detector); its licence is S2 `[unmeasured]` |
| Inputs | Orientation-corrected frames |
| Outputs | `Face { box, landmarks[5..6], score, track_id }`, at most 8 faces per frame, plus an aligned crop per face: similarity transform on the eye centres, margin 1.3× the box so the blending boundary of a swap stays inside the crop `[unmeasured]` |
| Thresholds | Detection score ≥ 0.6 `[unmeasured]` |
| Failure handling | No face → D-FACE skipped, `F-NOFACE` finding; detector error → stage code `E-FACE`, the pipeline continues with D-EDIT and the verdict is at most "inconclusive" |
| Logged | Number of faces per frame (capped at 9 = "more than 8"), smallest face width rounded to 16 px, stage time |

---

## 7. Stage 4 — Detectors

Each detector has a card: what it targets, input, output, training data, licence chain and failure handling. A detector enters the product only after G1 (its licence chain) and G3 for its manipulation types.

### 7.1 D-FACE — face swap and reenactment (M1)

| Field | Value |
|---|---|
| Target | Face swap and reenactment, where a face region was blended into or regenerated within a real frame |
| Model | An EfficientNet-family CNN classifier on aligned face crops (B4 at 380 px is the starting point `[unmeasured]`); exported to ONNX for serving (S4) |
| Training data | Real faces from cleared sets (G1); fakes from cleared manipulation sets; **self-blended training samples** made by this project's own code, following the published self-blended-images idea, so the model learns blending boundaries rather than one generator's fingerprint. The SBI authors' code is research-only with commercial use under agreement [`[docs]`](https://github.com/mapooon/SelfBlendedImages), so the product's training code is written from the method description, not copied |
| Augmentation | JPEG and resize ladders measured in S6; blur, noise, colour jitter; balanced sampling across skin-tone groups (G7) |
| Output | `p_face_raw` per face and, per track, the mean of the top-3 frame scores; a Grad-CAM map on the last convolutional block (P-17) via `pytorch-grad-cam` [`[docs]`](https://github.com/jacobgil/pytorch-grad-cam) |
| Baselines in the Orrery | DeepfakeBench detectors (CC BY-NC 4.0 [`[docs]`](https://github.com/SCLBD/DeepfakeBench)), research use only |
| Failure handling | Inference error or timeout → `E-DFACE`; the result continues without M1 and the verdict is at most "inconclusive" |
| Logged | Faces scored, inference time, model version |

### 7.2 D-EDIT — splicing, copy-move, removal and inpainting (M2–M4)

| Field | Value |
|---|---|
| Target | Local edits anywhere in the image |
| Primary candidate | CAT-Net v2, which uses JPEG compression artefacts and, per its README, covers general forgery in v2; code Apache 2.0, weights CC BY 4.0 since 2026-08-05 [`[docs]`](https://github.com/mjkwon2021/CAT-Net). Its published environment is PyTorch 1.1 with CUDA 10.0 [`[docs]`](https://github.com/mjkwon2021/CAT-Net), so S5 ports inference to current PyTorch |
| Non-JPEG inputs | PNG and WebP carry no JPEG history; an RGB-only localiser is needed. Candidates: IML-ViT (MIT [`[docs]`](https://github.com/SunnyHaze/IML-ViT)) if its CASIA training is cleared (Q8), or a model trained in WP07 on cleared data. Until one passes G3, PNG and WebP edits are "inconclusive" for M2–M4 |
| Research comparators | TruFor and Noiseprint ("informational and nonprofit purposes" [`[docs]`](https://github.com/grip-unina/TruFor)); IMDL-BenCo (CC BY 4.0 [`[docs]`](https://github.com/scu-zjz/IMDLBenCo)) for benchmarking |
| Fine-tuning | On cleared data plus India-set edits and the S6 re-encodings |
| Output | Pixel map `m_edit ∈ [0,1]^{H×W}`; image score `s_edit_raw` = mean of the top 1 % of map values `[unmeasured: pooling chosen on validation]` |
| Failure handling | Out of memory → tile at 1024 px with 64 px overlap `[unmeasured]`; error or timeout → `E-DEDIT`, verdict at most "inconclusive" |
| Logged | Tiles used, inference time, model version |

### 7.3 D-SIG — supporting signals

Signals that help a person read the result. They feed the fusion model **only** if adding them improves G3 without hurting G7 on validation; otherwise they appear only as findings.

| Signal | Method | Caveat shown to the user |
|---|---|---|
| Error-level analysis (ELA) | Re-save the decoded image as JPEG at quality 90 in memory, take the absolute difference, scale for display | ELA highlights edges, text and high-contrast areas in untouched photos too; it is a hint, not a finding of manipulation |
| Noise residual | High-pass residual (local median subtraction) and its local variance map | Noise differs naturally between flat and textured areas |
| JPEG history | Estimated quality from quantisation tables; signs of double compression | Social apps recompress every image (measured in S6) |

### 7.4 Metadata and provenance findings

| Finding | Source | Shown as |
|---|---|---|
| Camera make and model, capture time | EXIF | A fact, with the note that EXIF can be edited |
| Editing software tag | EXIF `Software`, XMP history | A fact: "this file says it was saved by <software>" |
| Thumbnail differs from the main image | EXIF thumbnail compared at low resolution | A finding with both thumbnails described, not shown in the kit unless the user opts in (Q7) |
| No metadata | Absence of EXIF | Normal for images from messaging apps (measured in S6); not a sign of manipulation |
| GPS present | EXIF GPS block | "Location data present: yes/no"; values only if the user opts in |
| Provenance label | C2PA manifest, if present (P-16); IPTC digital-source-type values marking AI generation `[unmeasured]` | A fact. The amended IT Rules require labelling and traceable metadata for permitted AI-generated content [`[docs]`](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2295500&reg=1&lang=1), so a label is strong evidence of AI generation, and its absence proves nothing |

### 7.5 M5 — whole-image generation flag

A CLIP-feature linear probe in the style of UnivFD (MIT [`[docs]`](https://github.com/WisconsinAIVision/UniversalFakeDetect)) or a lighter model chosen by S4 latency. Until G3 passes for M5, its output is a flag in the findings ("signs of AI generation: possible / not found"), never part of the verdict (Q9).

---

## 8. Stage 5 — Score fusion, calibration and the verdict policy

### 8.1 Per-detector calibration

Each detector's raw score is calibrated on a **calibration split** that is disjoint from training and test data:

- temperature scaling for D-FACE logits: `p = σ(z / T)`;
- isotonic or Platt scaling for `s_edit_raw`, chosen by validation ECE.

Calibration files are versioned (`calibration_version`) and named in every result.

### 8.2 Fusion

Inputs: `p_face` = max over face tracks (0 if no face), `p_edit`, the quality flags as indicators, and D-SIG features only if §7.3's condition holds.

Two candidate rules, chosen by the Orrery on a **fusion split**:

1. **Max rule:** `p = max(p_face, p_edit)`, then re-calibrated.
2. **Stacker:** logistic regression over the inputs, fitted on the fusion split, then re-calibrated.

The rule with the better G3 and G4 results, and no worse G7, wins; the choice is a `DECISIONS.md` entry. Per-type probabilities stay visible in the result whichever rule wins.

### 8.3 Confidence bands

The calibrated probability `p` is shown as one of five bands, never as a raw number (E9):

| Band | Range of p | English label | Hindi label |
|---|---|---|---|
| B1 | p < 0.10 | Very low chance of manipulation | हेरफेर की बहुत कम संभावना |
| B2 | 0.10 ≤ p < 0.30 | Low chance | कम संभावना |
| B3 | 0.30 ≤ p < 0.70 | Uncertain | अनिश्चित |
| B4 | 0.70 ≤ p < 0.90 | High chance | अधिक संभावना |
| B5 | p ≥ 0.90 | Very high chance | बहुत अधिक संभावना |

Hindi labels are drafts for review (S7, Q16).

### 8.4 Verdict policy (*proposed* three-way, Q1)

| Verdict | Rule | Wording (English) |
|---|---|---|
| Likely manipulated | `p ≥ τ_m`, where τ_m is set on validation so that precision ≥ 0.90 `[unmeasured]`, and no forcing flag | "Signs of manipulation found" |
| Inconclusive | `τ_a < p < τ_m`, or any forcing flag (`Q-LOWRES`, `Q-OOD`, a detector failure), or the media kind is outside what passed G3 | "We can't tell from this file" |
| No signs found | `p ≤ τ_a`, where τ_a is set so that, on validation, at most 10 % of items below it are manipulated `[unmeasured]` | "No signs of manipulation found by these detectors. This does not prove the image is real." |

If Q1 keeps two verdicts, the inconclusive band collapses to a single threshold τ and the forcing flags produce "no verdict" with the reason.

**Inputs:** detector outputs, flags. **Outputs:** `p`, band, verdict, per-type probabilities.
**Failure handling:** missing calibration file → `E-CALIB`, service refuses to start (checked at boot).
**Logged:** verdict and band codes, calibration version. Not the probability.

---

## 9. Stage 6 — Explanation

| Step | Rule |
|---|---|
| Face maps | Grad-CAM for each scored face, normalised to [0, 1], warped back from the aligned crop to image coordinates and masked to the face box |
| Edit map | `m_edit` at display resolution |
| Combined heatmap | Pixel-wise maximum of the face maps and the edit map; values below 0.3 set to zero `[unmeasured]` |
| Regions | Connected components of `heatmap ≥ 0.5` with area ≥ 0.5 % of the image `[unmeasured]`; ranked by mean value; at most 5; each with a box, the detector that produced it and a strength band |
| Rendering | A single-channel PNG, rendered by the app with a colour-blind-safe colour map; two views: **overlay** on the photo (on screen only), and **outline** — the heat on a neutral background with face-box outlines, for the kit by default (Q7) |
| Caveat | Every heatmap view carries: "Highlighted areas are where the detectors found unusual patterns. They are not proof of editing." |

**Faithfulness** is measured, not assumed: G8 compares the thresholded heatmap with ground-truth masks and runs a deletion test (ORRERY_SPEC.md §9).

**Failure handling:** a detector without a map contributes no heat, and the regions list says which detector is missing.
**Logged:** number of regions, stage time.

---

## 10. Stage 7 — Findings text

- **Templates, not a generative model.** Findings come from a fixed, versioned set of sentence templates filled with values from the result (D-004). This keeps every sentence verifiable, translatable and free of invented facts, and costs nothing to run.
- **Each finding** has an ID, a severity (`info`, `notice`, `strong`), English and Hindi text, and a pointer to its evidence (a detector, a metadata field or a flag).
- **Order:** verdict sentence; the screening-aid disclaimer; up to three strongest findings; metadata facts; limitations (quality flags, missing detectors); "what to do next" linking to guidance.
- **Plain language:** sentences of at most 20 words; no jargon without a one-line explanation `[unmeasured: reading-level check in G11]`.
- **Review:** the Hindi set is reviewed by a native speaker before release (S7, Q16); `findings_version` changes with any edit.

Example (English, illustrative only):

> Signs of manipulation found (high chance). This is a screening aid, not proof; final judgement rests with cybercrime officials and courts. The face area shows blending patterns typical of face-swap tools. The file has no camera information, which is normal for images sent through messaging apps. This file was compressed heavily, which makes analysis less certain.

---

## 11. The result schema

```json
{
  "request_id": "uuid",
  "pipeline_version": "0.1.0",
  "server_time_utc": "2027-01-15T10:22:31Z",
  "media": { "kind": "image|video", "width": 1080, "height": 1350, "frames_analysed": 1 },
  "verdict": "manipulated|inconclusive|no_signs_found",
  "band": "B1|B2|B3|B4|B5",
  "per_type": {
    "M1_face": { "band": "B4", "status": "ok|skipped|failed|not_validated" },
    "M2_M4_edit": { "band": "B2", "status": "ok" },
    "M5_generated_flag": { "flag": "possible|not_found|not_run" }
  },
  "quality_flags": ["Q-RECOMPRESSED"],
  "heatmap_png_base64": "<single-channel PNG>",
  "regions": [ { "box": [x, y, w, h], "detector": "D-FACE", "strength": "B4" } ],
  "metadata_findings": [ { "id": "MD-NO-EXIF", "value": null } ],
  "findings": [ { "id": "F-BLEND", "severity": "strong", "en": "...", "hi": "...", "evidence": "D-FACE" } ],
  "versions": {
    "detectors": { "D-FACE": "dface@0.1.0+1a2b3c4d", "D-EDIT": "catnet2-ft@0.1.0+5e6f7a8b" },
    "calibration": "cal@0.1.0", "findings": "tpl@0.1.0", "disclaimer": "disc@1"
  },
  "disclaimer": { "en": "...", "hi": "..." }
}
```

- No hash, filename or EXIF value echoes back except the metadata findings the user's own file contains, which the kit needs (G10 compares them with the app's own reader).
- The probability `p` is not in the response (E9). The Orrery reads it through a separate evaluation entry point that exists only in the harness build.

---

## 12. Stage 8 — The evidence kit

Built **in the browser** when the user taps "Download evidence kit". The service never sees it.

### 12.1 Contents

| Page | Content |
|---|---|
| 1 | Title; the disclaimer in English and Hindi ("This report is a screening aid, not proof. Final judgement rests with cybercrime officials and courts."); file name (editable or removable by the user before download); file size; media type; **SHA-256 of the original file** (computed on the device, §3.3); date and time on the device and the service's UTC time from the result; app, pipeline, detector, calibration and template versions |
| 2 | Verdict and band; per-type results; the heatmap in **outline** view (overlay only if the user opts in, Q7); the regions table |
| 3 | Metadata findings table: field, value as found, plain-language note; GPS values only if the user opts in |
| 4 | Findings in the chosen language, then the other language; limitations; quality flags |
| 5 | Reporting guidance chosen by the screening answers (§13), each route with its verification date; "how to check this hash": `certutil -hashfile <file> SHA256` on Windows, `sha256sum <file>` on Linux and macOS |
| Footer | Page numbers; a SHA-256 of the kit's own result JSON, so later edits to the PDF's text can be detected by recomputing it from the embedded JSON (attached as a PDF file attachment) |

### 12.2 Rules

- The kit is not a legal certificate and says so. Whether it helps meet electronic-evidence requirements under the Bharatiya Sakshya Adhiniyam, 2023 is `[unmeasured]` (Q13).
- No trusted third-party timestamp in v1: sending even a hash of a possibly sensitive image to a timestamp authority is a disclosure, so it waits for a decision.
- The intimate-image path (F3) builds a reduced kit: hash, file size, type, device time, metadata findings, guidance; no analysis, no image.
- Devanagari text must render with correct conjuncts. Whether the chosen PDF library shapes Devanagari is probe P-11; the fallback renders Hindi paragraphs to images inside the PDF with an English text layer.

**Inputs:** the result JSON, the user's file bytes and hash, screening answers, language.
**Outputs:** a PDF in the user's downloads.
**Failure handling:** PDF generation fails → offer the result as a printable page instead.
**Logged:** nothing (client-side, no analytics).

---

## 13. Stage 9 — Reporting guidance

### 13.1 Route sets

The app chooses route sets from the screening answers. Every route shows its source and the date it was last verified; S7 verifies each before release, and any route it cannot verify is removed.

| Route set | When | Routes |
|---|---|---|
| G-ALL | Always | National Cyber Crime Reporting Portal, cybercrime.gov.in, which the government says has a special focus on crimes against women and children and accepts deepfake reports; helpline **1930** [`[docs]`](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2295500&reg=1&lang=1). Local police station [`[secondary]`](https://www.scconline.com/blog/post/2025/11/12/meity-non-consensual-intimate-imagery-sop-24-hour-takedown-policy-scctimes/) |
| G-PLATFORM | The image is on a platform | Report to the platform and its Grievance Officer; if not resolved, appeal to a Grievance Appellate Committee at gac.gov.in [`[docs]`](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2295500&reg=1&lang=1). For sensitive matters such as nudity or impersonation, the amended IT Rules cut the grievance timeline from 24 hours to 2 hours [`[docs]`](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2295500&reg=1&lang=1). Each platform's own reporting page is added only after S7 verifies its URL `[unmeasured]` |
| G-INTIMATE | The user says the image is intimate | **StopNCII.org**, if the person in the image is 18 or older and is the one submitting: it creates hashes on the user's device and sends only the hash, not the image [`[docs]`](https://stopncii.org/how-it-works/); it counts nude or semi-nude deepfakes of the user as NCII [`[docs]`](https://stopncii.org/faq/); it works only on participating public-facing platforms, not encrypted messaging, and does not report to police [`[docs]`](https://stopncii.org/faq/); its partner list is shown with its date [`[docs]`](https://stopncii.org/partners/industry-partners/). Plus G-ALL and G-PLATFORM. MeitY's NCII Standard Operating Procedure (11 November 2025) gives guidance for victims [`[docs]`](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2295500&reg=1&lang=1); its text is read in S7 |
| G-MINOR | The user is under 18 or the image may show a minor | The national portal and 1930 (G-ALL); Take It Down, which StopNCII points to for images taken when the person was under 18 [`[docs]`](https://stopncii.org/faq/). No analysis |
| G-LAW | Always, collapsed by default (Q13) | "Laws the government lists for deepfake cases": IT Act ss. 66C, 66D, 66E, 67, 67A; BNS ss. 319, 336, 353, 111 [`[docs]`](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2295500&reg=1&lang=1); "This is not legal advice" |

### 13.2 Content rules

- Guidance is static content in the app bundle (`messages/en.json`, `messages/hi.json`, `guidance/routes.yaml`), so it works when the service is down.
- Each route record: `{ id, set, title_en, title_hi, body_en, body_hi, url, source_url, verified_on, verified_by }`.
- No route is shown without `verified_on` within the last 90 days at release time (G11).
- The app never sends anything to any route on the user's behalf.

---

## 14. Logging and telemetry

### 14.1 Allowed fields

| Field | Example |
|---|---|
| `request_id` | Random UUID v4, not derived from anything |
| `stage`, `stage_ms` | `decode`, 412 |
| `outcome` | `ok`, `E-DECODE`, `Q-OOD` |
| `media_kind` | `image` |
| `size_mb` | Rounded to the nearest MB |
| `dims_100` | Dimensions rounded to the nearest 100 px |
| `faces` | Count, capped at 9 |
| `verdict`, `band` | Codes only |
| `versions` | Model, calibration, template versions |

### 14.2 Forbidden

Pixels, frames, thumbnails, maps; filenames; any EXIF, XMP, IPTC or C2PA value; any hash of the upload; client IP addresses or user agents; free text; the probability `p`; stack traces that include request data (exception messages are replaced by codes before logging).

### 14.3 Enforcement

- A logging wrapper accepts only the allowed fields by schema; anything else fails the build's tests.
- G9 runs the privacy check: canary images with unique byte patterns and EXIF strings are analysed, then every log, temp directory and disk path is searched for them (ORRERY_SPEC.md §10).
- The hosting platform's own request logs (which may record IP addresses) are part of Q6 `[unmeasured]`.

---

## 15. Error and quality codes

| Code | Stage | Meaning | User message (English, short) |
|---|---|---|---|
| `E-TYPE` | 0, 1 | Not an allowed type | "This file type isn't supported." |
| `E-SIZE` | 0, 1 | Over the size limit | "This file is too large." |
| `E-RATE` | 1 | Too many requests | "Please wait a few minutes." |
| `E-TIMEOUT` | 1 | Deadline passed | "This took too long. Try a shorter clip." |
| `E-ROUTE` | 1 | Unknown route | — |
| `E-DECODE` | 2 | Cannot decode | "This file seems damaged." |
| `E-BOMB` | 2 | Too many pixels | "This image is too large to analyse." |
| `E-DURATION` | 2 | Video too long | "Please choose up to 30 seconds." |
| `E-FACE`, `E-DFACE`, `E-DEDIT` | 3, 4 | A stage failed | Partial result; verdict at most "inconclusive" |
| `E-CALIB` | 5 | Calibration missing | Service does not start |
| `E-INTERNAL` | Any | Unexpected error | "Something went wrong. Nothing was kept." |
| `F-NOFACE` | 3 | No face found | "No face found; we checked the whole image for edits." |
| `Q-*` | 2 | Quality flags (§5.4) | Shown as limitations |

---

## 16. Verification hooks

| Hook | Gate | What it checks |
|---|---|---|
| Data rights and content audit | G1, G2 | Every training and test input (ORRERY_SPEC.md §5–6) |
| Detection per type | G3 | §7 against labels |
| Calibration | G4 | §8.1–8.3 |
| Robustness | G5 | §7 under re-encoding ladders and real round trips |
| Generalisation | G6 | §7 across datasets |
| Fairness | G7 | §7–8 per group |
| Explanation | G8 | §9 against masks |
| No retention | G9 | §4.3, §14 |
| Kit | G10 | §12 |
| App flows | G11 | §3, §13 |
| Red team | G12 | The whole pipeline (ORRERY_SPEC.md §12) |

---

## 17. Probe list (P-01 to P-20)

Expectations are pre-spike; each becomes a measurement linked from its spike report.

| Probe | Behaviour | Method | Expected | Spike | Spec sections |
|---|---|---|---|---|---|
| P-01 | PyTorch with CUDA on the GTX 1650 under the chosen Python | Install from the official selector; `torch.cuda.is_available()`; one forward pass | Works `[unmeasured]` | S1 | MASTER_BLUEPRINT.md §5.1 |
| P-02 | Kaggle GPU memory, disk and output limits | Read inside a session | Recorded `[unmeasured]` | S1 | MASTER_BLUEPRINT.md §13.4 |
| P-03 | Face detector licence and recall | Read licence; run on samples | Permissive and ≥ 0.98 recall `[unmeasured]` | S2 | §6 |
| P-04 | Inference latency: laptop CPU, free host, browser on the Mi 11X | ONNX exports; p50 and p95 | Recorded `[unmeasured]` | S4 | §7 |
| P-05 | CAT-Net on current PyTorch; behaviour on non-JPEG input | Port and run | Runs on JPEG; non-JPEG needs another model `[unmeasured]` | S5 | §7.2 |
| P-06 | WhatsApp photo re-encoding | Send 30 synthetic images to self; compare | Resized and recompressed `[unmeasured]` | S6 | §5.4 |
| P-07 | WhatsApp "document" mode | Same, as documents | Bytes preserved `[unmeasured]` | S6 | §5.4 |
| P-08 | Instagram re-encoding | Post privately; save | Resized and recompressed `[unmeasured]` | S6 | §5.4 |
| P-09 | EXIF after each platform | Read EXIF after P-06 to P-08 | Stripped `[unmeasured]` | S6 | §7.4 |
| P-10 | Does the web framework spool uploads to disk? | Upload 50 MB while watching the temp directory | Raw-body reading avoids disk `[unmeasured]` | S4 | §4.3 |
| P-11 | Devanagari shaping in the browser PDF library | Render test sentences with conjuncts; compare with a reference | Needs a shaping fallback `[unmeasured]` | WP11 | §12.2 |
| P-12 | Web Crypto SHA-256 time for 50 MB on the Mi 11X | Time it | Under 3 s `[unmeasured]` | WP11 | §3.3 |
| P-13 | Service worker never caches the analysis POST or response | Inspect caches after an analysis | Nothing cached `[unmeasured]` | WP11 | §4.3 |
| P-14 | Decompression-bomb guard | Feed a small file with huge declared dimensions | `E-BOMB` before allocation `[unmeasured]` | WP04 | §5.2 |
| P-15 | In-memory video demuxing and peak memory | Demux a 50 MB MP4 from memory | No temp file; peak recorded `[unmeasured]` | S4 | §5.3 |
| P-16 | C2PA manifest reading in Python | Read a sample with Content Credentials | A library with a verified licence exists `[unmeasured]` | WP08 | §7.4 |
| P-17 | Grad-CAM target layer for D-FACE | Compare layers on G8's pointing game | Last convolutional block best `[unmeasured]` | WP10 | §9 |
| P-18 | Host region and its request logs | Read the host's docs and settings | India region, no IP logs, or documented `[unmeasured]` | S4 | §14.3 |
| P-19 | Hindi labels and findings read naturally | Native-speaker review | Revisions recorded `[unmeasured]` | S7 | §8.3, §10 |
| P-20 | Peak memory per analysis fits the host | Measure at 40 MP and at 30 s video | Under the host limit `[unmeasured]` | S4 | §5 |

---

## 18. References

| Source | Used for | Tag |
|---|---|---|
| https://www.pib.gov.in/PressReleasePage.aspx?PRID=2190014&reg=3&lang=2 | Standalone consent notices | `[docs]` |
| https://www.trai.gov.in/sites/default/files/2024-09/DPDT_11082024.pdf | Consent definition (DPDP Act s. 6) | `[docs]` |
| https://www.pib.gov.in/PressReleasePage.aspx?PRID=2295500&reg=1&lang=1 | NCRP, 1930, GAC, grievance timelines, SGI labelling, NCII SoP, laws listed | `[docs]` |
| https://www.scconline.com/blog/post/2025/11/12/meity-non-consensual-intimate-imagery-sop-24-hour-takedown-policy-scctimes/ | NCII SoP details (police station route) | `[secondary]` |
| https://stopncii.org/how-it-works/, https://stopncii.org/faq/, https://stopncii.org/partners/industry-partners/ | On-device hashing, eligibility, deepfakes, limits, partners, Take It Down | `[docs]` |
| https://github.com/deepinsight/insightface | Pretrained model licence (not used) | `[docs]` |
| https://developers.google.com/edge/mediapipe/solutions/vision/face_detector | Face detector outputs | `[docs]` |
| https://github.com/mapooon/SelfBlendedImages | SBI method and licence | `[docs]` |
| https://github.com/jacobgil/pytorch-grad-cam | Grad-CAM library, MIT | `[docs]` |
| https://github.com/SCLBD/DeepfakeBench | Baselines, CC BY-NC 4.0 | `[docs]` |
| https://github.com/mjkwon2021/CAT-Net | D-EDIT candidate, licences, environment | `[docs]` |
| https://github.com/SunnyHaze/IML-ViT | RGB localiser candidate | `[docs]` |
| https://github.com/grip-unina/TruFor | Comparator licence | `[docs]` |
| https://github.com/scu-zjz/IMDLBenCo | Benchmark code | `[docs]` |
| https://github.com/WisconsinAIVision/UniversalFakeDetect | M5 flag candidate | `[docs]` |
